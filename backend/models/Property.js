const { Schema, model } = require('mongoose');

const categories = { Flex: 'night', Residence: 'month' };
const policies = ['Male', 'Female'];
const bookingUnits = ['room', 'bed', 'apartment'];
const isMoney = (value) => Number.isFinite(value) && value <= Number.MAX_SAFE_INTEGER / 100;

function publicRecord(_document, record) {
  record.id = record._id.toString();
  delete record._id;
  delete record.photoAssets;
  return record;
}

const imageSchema = new Schema({
  src: { type: String, required: true },
  srcSet: { type: String, default: '' },
  avifSrcSet: String,
  alt: String,
  width: Number,
  height: Number,
}, { _id: false });

const photoAssetSchema = new Schema({
  filename: { type: String, required: true },
  data: { type: Buffer, required: true },
}, { _id: false });

const propertySchema = new Schema({
  slug: { type: String, required: true, unique: true, immutable: true, match: /^[a-z0-9]+(?:-[a-z0-9]+)*$/ },
  name: { type: String, trim: true, required: true },
  area: { type: String, trim: true, required: true },
  description: { type: String, trim: true, required: true },
  category: { type: String, enum: Object.keys(categories), required: true },
  rate: { type: Number, min: 0.01, validate: isMoney, required: true },
  rateUnit: { type: String, enum: Object.values(categories), required: true },
  bookingUnit: { type: String, enum: bookingUnits, required: true },
  capacity: { type: Number, min: 1, validate: Number.isSafeInteger, required: true },
  policy: { type: String, enum: policies, required: true },
  lat: { type: Number, min: -90, max: 90, required: true },
  lng: { type: Number, min: -180, max: 180, required: true },
  amenities: { type: [String], default: [] },
  rules: { type: [String], default: [] },
  available: { type: Boolean, default: true },
  fee: { type: Number, min: 0, validate: isMoney, default: 0 },
  feeLabel: { type: String, trim: true, default: '' },
  images: { type: [imageSchema], default: [] },
  photoAssets: { type: [photoAssetSchema], select: false },
  beds: { type: String, trim: true, default: '' },
  kitchen: { type: String, trim: true, default: '' },
  bathroom: { type: String, trim: true, default: '' },
  privacy: { type: String, trim: true, default: '' },
}, { timestamps: true, versionKey: false, toJSON: { transform: publicRecord } });

propertySchema.pre('validate', function () {
  if (Object.hasOwn(categories, this.category) && categories[this.category] !== this.rateUnit) {
    this.invalidate('rateUnit', 'The rate unit must match the stay category.');
  }
});

module.exports = { Property: model('Property', propertySchema), categories, policies, bookingUnits, publicRecord };
