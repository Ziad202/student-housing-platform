const { randomUUID } = require('node:crypto');
const multer = require('multer');
const sharp = require('sharp');
const { fail, objectBody, propertyInput } = require('./validation');

const maxPhotos = 8;
const upload = multer({
  limits: { files: maxPhotos, fileSize: 8 * 1024 * 1024, fields: 1, fieldSize: 100 * 1024 },
}).array('photos', maxPhotos);

function propertyBody(req) {
  if (!req.is('multipart/form-data')) return objectBody(req.body);
  let body;
  try {
    body = JSON.parse(req.body?.property);
  } catch {
    fail(400, 'Send valid property details with the photos.');
  }
  return objectBody(body);
}

async function encodePhoto(file, filename) {
  let photo;
  try {
    const image = sharp(file.buffer, { limitInputPixels: 40_000_000 });
    const { format } = await image.metadata();
    if (!['jpeg', 'png', 'webp'].includes(format)) fail(400, 'Upload JPEG, PNG or WebP photos.');
    photo = await image.autoOrient().resize(1600, 1600, { fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 82 }).toBuffer({ resolveWithObject: true });
  } catch (error) {
    if (error.status === 400) throw error;
    fail(400, 'A photo could not be read. Choose a valid JPEG, PNG or WebP image.');
  }
  if (photo.data.length > 1.5 * 1024 * 1024) fail(400, 'An uploaded photo is too large after resizing.');
  return { filename, data: photo.data, width: photo.info.width, height: photo.info.height };
}

async function propertyWithPhotos(body, property, files = []) {
  const base = `/property-photos/${property.id}/`;
  const uploads = new Map();
  let images = body.images;
  if (Array.isArray(images)) {
    images = images.map((image) => {
      if (!image || !Object.hasOwn(image, 'uploadIndex')) return image;
      const { uploadIndex } = image;
      if (!Number.isInteger(uploadIndex) || !files[uploadIndex] || uploads.has(uploadIndex)) {
        fail(400, 'Each uploaded photo must appear once in the gallery.');
      }
      const filename = `${randomUUID()}.webp`;
      uploads.set(uploadIndex, filename);
      return { src: base + filename };
    });
  }
  if (uploads.size !== files.length) fail(400, 'Include every uploaded photo in the gallery.');

  const input = propertyInput({ ...body, images });
  const existing = new Map((property.photoAssets || []).map((asset) => [base + asset.filename, asset]));
  const incoming = new Set(Array.from(uploads.values(), (filename) => base + filename));
  const usedPaths = new Set();
  for (const image of input.images) {
    if (!image.src.startsWith('/property-photos/')) continue;
    if (!existing.has(image.src) && !incoming.has(image.src)) fail(400, 'An uploaded photo is no longer available for this property.');
    usedPaths.add(image.src);
  }
  if (usedPaths.size > maxPhotos) fail(400, 'Use up to 8 uploaded photos per property.');

  for (const [index, filename] of uploads) {
    const { data, width, height } = await encodePhoto(files[index], filename);
    const src = base + filename;
    existing.set(src, { filename, data });
    const image = input.images.find((entry) => entry.src === src);
    Object.assign(image, { width, height });
  }
  property.set({ ...input, photoAssets: Array.from(usedPaths, (src) => existing.get(src)) });
}

module.exports = { upload, propertyBody, propertyWithPhotos, MulterError: multer.MulterError };
