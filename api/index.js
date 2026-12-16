const { createHash, timingSafeEqual } = require('node:crypto');
const { resolve } = require('node:path');
const express = require('express');
const connect = require('../backend/database');
const backend = require('../backend/server');
const { Property } = require('../backend/models/Property');
const { Reservation } = require('../backend/models/Reservation');

const app = express();
app.disable('x-powered-by');
let connection;

function digest(value) {
  return createHash('sha256').update(value).digest();
}

function requireAdmin(req, res, next) {
  res.set('Cache-Control', 'no-store');
  const password = process.env.SAKAN_ADMIN_PASSWORD;
  const expected = password && `Basic ${Buffer.from(`admin:${password}`).toString('base64')}`;
  if (!expected || !timingSafeEqual(digest(req.get('authorization') || ''), digest(expected))) {
    return res.set('WWW-Authenticate', 'Basic realm="Sakan Administration", charset="UTF-8"')
      .status(401).json({ message: 'Sign in to access Sakan Administration.' });
  }
  if (req.get('sec-fetch-site') === 'cross-site' && !['GET', 'HEAD'].includes(req.method)) {
    return res.status(403).json({ message: 'Use the administration page to make changes.' });
  }
  next();
}

app.get('/admin.html', requireAdmin, (_req, res) => {
  res.sendFile(resolve(__dirname, '../frontend/admin.html'));
});

app.use(async (req, res, next) => {
  const pathname = req.path.toLowerCase();
  const publicRead = ['GET', 'HEAD'].includes(req.method) &&
    (/^\/api\/properties(?:\/[^/]+)?\/?$/.test(pathname) || pathname.startsWith('/property-photos/'));
  const publicCreate = req.method === 'POST' && /^\/api\/reservations\/?$/.test(pathname);
  if (!publicRead && !publicCreate) return requireAdmin(req, res, next);
  next();
});

app.use(async (_req, res, next) => {
  if (!process.env.MONGO_URI && !process.env.MONGODB_URI) {
    return res.status(503).json({ message: 'The hosted database is not configured.' });
  }
  process.env.MONGO_URI ||= process.env.MONGODB_URI;
  try {
    connection ||= connect()
      .then(() => Promise.all([Property.init(), Reservation.init()]))
      .catch((error) => {
        connection = undefined;
        throw error;
      });
    await connection;
    next();
  } catch (error) {
    console.error('Database connection failed:', error.name);
    res.status(503).json({ message: 'The database is temporarily unavailable.' });
  }
});

app.use(backend);

module.exports = (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const route = url.searchParams.get('__sakan_route');
  if (route?.startsWith('/') && !route.startsWith('//')) {
    url.searchParams.delete('__sakan_route');
    url.pathname = route;
    req.url = url.pathname + url.search;
  }
  return app(req, res);
};
