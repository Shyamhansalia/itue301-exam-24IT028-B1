const mongoose = require('mongoose');

const customerSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Name is required'], trim: true },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Email is not valid'],
    },
    // select:false => never returned by queries unless asked for explicitly
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ['customer', 'agent', 'admin'], default: 'customer' },
  },
  { timestamps: true }
);

// Safety net: even if a hash is loaded, strip it from JSON output.
customerSchema.set('toJSON', {
  transform: (doc, ret) => {
    delete ret.passwordHash;
    delete ret.__v;
    return ret;
  },
});

// Third argument forces the exact collection name "Customer"
module.exports = mongoose.model('Customer', customerSchema, 'Customer');
