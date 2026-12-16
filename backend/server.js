const { resolve } = require('node:path');
const { randomUUID } = require('node:crypto');
const express = require('express');
const { Types } = require('mongoose');
const connect = require('./database');
const { Property, categories } = require('./models/Property');
const { Reservation, pendingStatus, decisionStatuses, cancelledStatus, refundStatuses } = require('./models/Reservation');
const { fail, objectBody, id, reservationInput } = require('./validation');
const { upload, propertyBody, propertyWithPhotos, MulterError } = require('./property-photos');

const app = express();
app.disable('x-powered-by');
app.use('/api', express.json());

// The academic demo uses one Express process. Serialize writes to each property
// so reservation creation cannot interleave with that property's deletion.
const pendingWrites = new Map();

async function withPropertyWrite(propertyId, operation) {
  const previous = pendingWrites.get(propertyId) ?? Promise.resolve();
  const result = previous.then(operation);
  const settled = result.then(() => {}, () => {});
  pendingWrites.set(propertyId, settled);
  try {
    return await result;
  } finally {
    if (pendingWrites.get(propertyId) === settled) pendingWrites.delete(propertyId);
  }
}

async function getProperty(propertyId) {
  const property = await Property.findById(propertyId);
  if (!property) fail(404, 'Property not found.');
  return property;
}

app.get('/api/properties', async (req, res) => {
  const { category } = req.query;
  const filter = {};
  if (category !== undefined) {
    if (typeof category !== 'string' || !Object.hasOwn(categories, category)) {
      fail(400, 'Category must be Flex or Residence.');
    }
    filter.category = category;
  }
  res.json(await Property.find(filter).sort({ slug: 1 }));
});

app.get('/api/properties/:id', async (req, res) => {
  res.json(await getProperty(id(req.params.id)));
});

app.post('/api/properties', upload, async (req, res) => {
  const body = propertyBody(req);
  const slug = body.slug ?? `property-${randomUUID()}`;
  if (typeof slug !== 'string') fail(400, 'The property slug must be text.');
  const property = new Property({ slug });
  await propertyWithPhotos(body, property, req.files);
  res.status(201).json(await property.save());
});

app.put('/api/properties/:id', upload, async (req, res) => {
  const propertyId = id(req.params.id);
  const property = await withPropertyWrite(propertyId, async () => {
    const existing = await Property.findById(propertyId).select('+photoAssets');
    if (!existing) fail(404, 'Property not found.');
    await propertyWithPhotos(propertyBody(req), existing, req.files);
    return existing.save();
  });
  res.json(property);
});

app.get('/property-photos/:id/:filename', async (req, res) => {
  const propertyId = id(req.params.id);
  const { filename } = req.params;
  if (!/^[a-f0-9-]{36}\.webp$/.test(filename)) fail(404, 'Photo not found.');
  const property = await Property.collection.findOne(
    { _id: new Types.ObjectId(propertyId), 'photoAssets.filename': filename },
    { projection: { 'photoAssets.$': 1 }, promoteBuffers: true },
  );
  if (!property) fail(404, 'Photo not found.');
  res.set('Cache-Control', 'public, max-age=31536000, immutable');
  res.type('image/webp').send(property.photoAssets[0].data);
});

app.delete('/api/properties/:id', async (req, res) => {
  const propertyId = id(req.params.id);
  await withPropertyWrite(propertyId, async () => {
    const property = await getProperty(propertyId);
    if (await Reservation.exists({ propertyId })) fail(409, 'This property has reservation requests and cannot be deleted.');
    await property.deleteOne();
  });
  res.json({ message: 'Property deleted.' });
});

app.get('/api/reservations', async (_req, res) => {
  res.json(await Reservation.find().sort({ createdAt: -1 }));
});

app.post('/api/reservations', async (req, res) => {
  const body = objectBody(req.body);
  const propertyId = id(body.propertyId);
  const reservation = await withPropertyWrite(propertyId, async () => {
    const property = await getProperty(propertyId);
    return Reservation.create(reservationInput(body, property));
  });
  res.status(201).json(reservation);
});

app.patch('/api/reservations/:id/status', async (req, res) => {
  const reservationId = id(req.params.id, 'reservation');
  const { status } = objectBody(req.body);
  if (!decisionStatuses.includes(status)) fail(400, 'Choose Approved or Rejected.');

  const reservation = await Reservation.findOneAndUpdate(
    { _id: reservationId, status: { $in: [pendingStatus, status, null] } },
    { $set: { status } },
    { returnDocument: 'after', runValidators: true },
  );
  if (reservation) return res.json(reservation);
  if (await Reservation.exists({ _id: reservationId })) {
    fail(409, 'This reservation request has already been reviewed.');
  }
  fail(404, 'Reservation request not found.');
});

app.patch('/api/reservations/:id', async (req, res) => {
  const _id = id(req.params.id, 'reservation');
  const { action, refundStatus, amount } = objectBody(req.body);
  const now = new Date();
  const filter = { _id, archivedAt: null };
  let update;

  switch (action) {
    case 'cancel':
      if (![refundStatuses.pending, refundStatuses.none].includes(refundStatus)) {
        fail(400, 'Choose whether a refund is due.');
      }
      filter.status = 'Approved';
      update = { $set: { status: cancelledStatus, cancelledAt: now, 'refund.status': refundStatus } };
      break;
    case 'refund':
      if (!Number.isFinite(amount) || amount <= 0 || Math.round(amount * 100) / 100 !== amount) {
        fail(400, 'Enter a positive refund amount with up to two decimal places.');
      }
      filter.status = cancelledStatus;
      filter['refund.status'] = refundStatuses.pending;
      filter.total = { $gte: amount };
      update = { $set: { refund: { status: refundStatuses.complete, amount, completedAt: now } } };
      break;
    case 'archive':
      filter.status = { $in: ['Rejected', cancelledStatus] };
      filter['refund.status'] = { $ne: refundStatuses.pending };
      update = { $set: { archivedAt: now } };
      break;
    case 'restore':
      filter.archivedAt = { $type: 'date' };
      update = { $unset: { archivedAt: 1 } };
      break;
    default:
      fail(400, 'Choose a reservation action.');
  }

  const reservation = await Reservation.findOneAndUpdate(filter, update, {
    returnDocument: 'after', runValidators: true,
  });
  if (reservation) return res.json(reservation);
  const current = await Reservation.findById(_id);
  if (!current) fail(404, 'Reservation request not found.');
  if (action === 'refund' && amount > current.total) fail(400, 'Refund amount cannot exceed the reservation total.');
  if (action === 'archive' && current.refund?.status === refundStatuses.pending) {
    fail(409, 'Record the completed refund before archiving this reservation.');
  }
  fail(409, 'This action is unavailable for the current reservation status.');
});

app.use('/api', (_req, res) => res.status(404).json({ message: 'API route not found.' }));
app.use(express.static(resolve(__dirname, '../frontend')));
app.use((error, _req, res, next) => {
  if (res.headersSent) return next(error);
  if (error instanceof MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') return res.status(413).json({ message: 'Each photo must be 8 MB or smaller.' });
    return res.status(400).json({ message: 'Send property details and up to 8 photos.' });
  }
  if (error.name === 'ValidationError') {
    return res.status(400).json({ message: Object.values(error.errors).map((entry) => entry.message).join(' ') });
  }
  if (error.code === 11000 && error.keyPattern?.slug) {
    return res.status(400).json({ message: 'This property slug is already in use.' });
  }
  if (error.type === 'entity.parse.failed') return res.status(400).json({ message: 'Invalid JSON body.' });
  if (error.status >= 400 && error.status < 500) return res.status(error.status).json({ message: error.message });
  console.error(error);
  res.status(500).json({ message: 'The server could not complete the request.' });
});

async function start() {
  await connect();
  await Promise.all([Property.init(), Reservation.init()]);
  const port = Number(process.env.PORT ?? 3000);
  const host = process.env.HOST || '127.0.0.1';
  const server = app.listen(port, host, () => {
    console.log(`Student Housing Platform is running at http://${host}:${server.address().port}`);
  });
  server.on('error', (error) => {
    console.error('Could not listen:', error.message);
    process.exit(1);
  });
}

if (require.main === module) {
  start().catch((error) => {
    console.error('Could not start the application:', error.message);
    process.exit(1);
  });
}

module.exports = app;
