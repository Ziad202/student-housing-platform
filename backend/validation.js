const { randomUUID } = require('node:crypto');
const { categories } = require('./models/Property');
const faculties = require('../frontend/data/faculties.json');

const day = 86_400_000;

function fail(status, message) {
  throw Object.assign(new Error(message), { status });
}

function objectBody(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    fail(400, 'Send a JSON object.');
  }
  return body;
}

function text(value, label, required = true) {
  if (typeof value !== 'string' || (required && !value.trim())) {
    fail(400, `${label} must be ${required ? 'non-empty ' : ''}text.`);
  }
  return value.trim();
}

function number(value, label) {
  if (!Number.isFinite(value)) fail(400, `${label} must be a number.`);
  return value;
}

function textList(value, label) {
  if (!Array.isArray(value)) fail(400, `${label} must be a list.`);
  return [...new Set(value.map((entry) => text(entry, label)))];
}

function assetUrl(value) {
  return typeof value === 'string' && /^\/assets\/(?:[\w-]+\/)*[\w.-]+\.(?:avif|gif|jpe?g|png|webp)$/i.test(value);
}

function responsiveSources(value) {
  const sources = text(value ?? '', 'Responsive image URLs', false);
  if (sources && sources.split(',').some((candidate) => {
    const [url, size, ...rest] = candidate.trim().split(/\s+/);
    return !assetUrl(url) || !/^(?:[1-9]\d*w|[1-9]\d*(?:\.\d+)?x)$/.test(size ?? '') || rest.length > 0;
  })) fail(400, 'Use local asset URLs and sizes for responsive images.');
  return sources;
}

function imageList(value) {
  if (!Array.isArray(value)) fail(400, 'Images must be a list.');
  return value.map((entry) => {
    if (!entry || typeof entry.src !== 'string' || (!assetUrl(entry.src) &&
      !/^\/property-photos\/[a-f0-9]{24}\/[a-f0-9-]{36}\.webp$/.test(entry.src))) {
      fail(400, 'Use a bundled image or an uploaded property photo.');
    }
    const image = { src: entry.src, srcSet: responsiveSources(entry.srcSet) };
    if (entry.avifSrcSet !== undefined) image.avifSrcSet = responsiveSources(entry.avifSrcSet);
    if (entry.alt !== undefined) image.alt = text(entry.alt, 'Photo description', false);
    if (entry.width !== undefined || entry.height !== undefined) {
      if (![entry.width, entry.height].every((size) => Number.isSafeInteger(size) && size > 0)) {
        fail(400, 'Include positive integer image width and height together.');
      }
      Object.assign(image, { width: entry.width, height: entry.height });
    }
    return image;
  });
}

function propertyInput(value) {
  const body = objectBody(value);
  const category = text(body.category, 'Category');
  if (!Object.hasOwn(categories, category)) fail(400, 'Category must be Flex or Residence.');
  const rateUnit = body.rateUnit ?? categories[category];
  if (typeof (body.available ?? true) !== 'boolean') fail(400, 'Availability must be true or false.');
  const rate = number(body.rate, 'Rate');
  const fee = number(body.fee ?? 0, 'Fee');
  if ([rate, fee].some((amount) => Math.round(amount * 100) / 100 !== amount)) {
    fail(400, 'Rate and fee must have at most two decimal places.');
  }
  const feeLabel = text(body.feeLabel ?? '', 'Fee label', false);
  if (fee > 0 && !feeLabel) fail(400, 'Enter a label for the one-time fee.');

  return {
    category, rateUnit, rate, fee, feeLabel,
    name: text(body.name, 'Property name'),
    area: text(body.area, 'Area'),
    description: text(body.description, 'Description'),
    bookingUnit: text(body.bookingUnit, 'Booking unit'),
    capacity: number(body.capacity, 'Capacity'),
    policy: text(body.policy, 'Eligibility'),
    lat: number(body.lat, 'Latitude'),
    lng: number(body.lng, 'Longitude'),
    amenities: textList(body.amenities ?? [], 'Amenities'),
    rules: textList(body.rules ?? [], 'House rules'),
    available: body.available ?? true,
    images: imageList(body.images ?? []),
    beds: text(body.beds ?? '', 'Beds', false),
    kitchen: text(body.kitchen ?? '', 'Kitchen', false),
    bathroom: text(body.bathroom ?? '', 'Bathroom', false),
    privacy: text(body.privacy ?? '', 'Privacy', false),
  };
}

function id(value, label = 'property') {
  if (typeof value !== 'string' || !/^[\da-f]{24}$/i.test(value)) {
    fail(400, `Use a valid ${label} ID.`);
  }
  return value.toLowerCase();
}

function date(value, label) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    fail(400, `${label} must be a valid date in YYYY-MM-DD format.`);
  }
  const parsed = new Date(`${value}T00:00:00.000Z`);
  if (!Number.isFinite(parsed.valueOf()) || parsed.toISOString().slice(0, 10) !== value) {
    fail(400, `${label} must be a valid calendar date.`);
  }
  return parsed;
}

function reservationInput(body, property) {
  if (!property.available) fail(400, 'This property is currently unavailable.');
  const eligibility = text(body.eligibility, 'Eligibility');
  if (eligibility !== property.policy) fail(400, 'The request must match the property eligibility policy.');
  const guests = number(body.guests, 'Guest count');
  if (!Number.isSafeInteger(guests) || guests < 1 || guests > property.capacity) {
    fail(400, `Enter a guest count between 1 and ${property.capacity}.`);
  }
  if (body.acknowledge !== true) fail(400, 'Acknowledge the property rules to continue.');

  const faculty = text(body.faculty, 'Faculty');
  if (!faculties.some((entry) => entry.id === faculty)) fail(400, 'Choose a listed faculty.');
  if (body.university !== 'Alexandria University') fail(400, 'Choose Alexandria University.');
  const email = text(body.email, 'Email');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fail(400, 'Enter a valid email address.');
  const phone = text(body.phone, 'Phone');
  if (!/^\+?[\d\s()-]+$/.test(phone) || !/^\d{7,15}$/.test(phone.replace(/\D/g, ''))) {
    fail(400, 'Enter a phone number with 7 to 15 digits.');
  }

  const start = date(body.start, 'Start date');
  const stay = {};
  let duration;
  if (property.category === 'Flex') {
    stay.end = date(body.end, 'End date');
    duration = (stay.end - start) / day;
    if (duration < 1) fail(400, 'The end date must follow the start date.');
  } else {
    stay.months = number(body.months, 'Months');
    if (!Number.isSafeInteger(stay.months) || stay.months < 1) fail(400, 'Enter at least one whole month.');
    duration = stay.months;
  }

  const totalInCents = Math.round(property.rate * 100) * duration + Math.round(property.fee * 100);
  if (!Number.isSafeInteger(totalInCents)) fail(400, 'The stay total is larger than supported.');
  return {
    ...stay, eligibility, guests, start, email, phone, faculty,
    propertyId: property._id,
    university: body.university,
    studentName: text(body.studentName, 'Student name'),
    notes: text(body.notes ?? '', 'Notes', false),
    acknowledge: true,
    total: totalInCents / 100,
    reference: `SH-${randomUUID().toUpperCase()}`,
  };
}

module.exports = { fail, objectBody, propertyInput, id, reservationInput };
