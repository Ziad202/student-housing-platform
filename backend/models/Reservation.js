const { Schema, model } = require('mongoose');
const { policies, publicRecord } = require('./Property');

const pendingStatus = 'Pending approval';
const decisionStatuses = ['Approved', 'Rejected'];
const cancelledStatus = 'Cancelled';
const refundStatuses = {
  pending: 'Refund pending',
  complete: 'Refunded',
  none: 'No refund due',
};

const reservationSchema = new Schema({
  propertyId: { type: Schema.Types.ObjectId, ref: 'Property', required: true, index: true },
  studentName: { type: String, trim: true, required: true },
  email: { type: String, trim: true, lowercase: true, required: true },
  phone: { type: String, trim: true, required: true },
  university: { type: String, trim: true, required: true },
  faculty: { type: String, trim: true, required: true },
  eligibility: { type: String, enum: policies, required: true },
  start: { type: Date, required: true },
  end: Date,
  months: { type: Number, min: 1, validate: Number.isSafeInteger },
  guests: { type: Number, min: 1, validate: Number.isSafeInteger, required: true },
  notes: { type: String, trim: true, default: '' },
  acknowledge: { type: Boolean, required: true, validate: (value) => value === true },
  total: { type: Number, min: 0, required: true },
  reference: { type: String, required: true, unique: true },
  status: { type: String, enum: [pendingStatus, ...decisionStatuses, cancelledStatus], default: pendingStatus },
  cancelledAt: Date,
  refund: {
    status: { type: String, enum: Object.values(refundStatuses) },
    amount: { type: Number, min: 0.01 },
    completedAt: Date,
  },
  archivedAt: Date,
}, {
  timestamps: { createdAt: true, updatedAt: false },
  versionKey: false,
  toJSON: { transform: publicRecord },
});

const Reservation = model('Reservation', reservationSchema);

module.exports = { Reservation, pendingStatus, decisionStatuses, cancelledStatus, refundStatuses };
