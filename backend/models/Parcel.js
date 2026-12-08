const mongoose = require('mongoose');

const STATUSES = ['booked', 'in-transit', 'out-for-delivery', 'delivered', 'cancelled'];

const parcelSchema = new mongoose.Schema(
  {
    trackingId: { type: String, required: true, unique: true },
    customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true },
    originHub: { type: mongoose.Schema.Types.ObjectId, ref: 'Hub', required: true },
    destinationCity: { type: String, required: [true, 'Destination city is required'], trim: true },
    destinationPincode: {
      type: String,
      required: [true, 'Destination pincode is required'],
      match: [/^\d{6}$/, 'Pincode must be exactly 6 digits'],
    },
    weightKg: {
      type: Number,
      required: [true, 'Weight is required'],
      min: [0.1, 'Weight must be at least 0.1 kg'],
      max: [30, 'Weight cannot exceed 30 kg'],
    },
    service: { type: String, enum: ['standard', 'express'], default: 'standard' },
    charge: { type: Number, required: true, min: 0 },
    status: { type: String, enum: STATUSES, default: 'booked' },
  },
  { timestamps: true }
);

// Speeds up "my parcels, newest first"
parcelSchema.index({ customerId: 1, createdAt: -1 });

module.exports = mongoose.model('Parcel', parcelSchema, 'Parcel');
