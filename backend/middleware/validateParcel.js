const mongoose = require('mongoose');

module.exports = function validateParcel(req, res, next) {
  const { originHub, destinationCity, destinationPincode, weightKg, service } = req.body;
  const errors = [];

  if (!mongoose.isValidObjectId(originHub)) errors.push('originHub must be a valid hub id');
  if (!destinationCity || !String(destinationCity).trim()) errors.push('destinationCity is required');
  if (!/^\d{6}$/.test(String(destinationPincode || ''))) errors.push('destinationPincode must be exactly 6 digits');
  const w = Number(weightKg);
  if (weightKg === undefined || weightKg === '' || Number.isNaN(w) || w < 0.1 || w > 30) {
    errors.push('weightKg must be a number between 0.1 and 30');
  }
  if (!['standard', 'express'].includes(service)) errors.push("service must be 'standard' or 'express'");

  if (errors.length) return res.status(400).json({ message: 'Validation failed', errors });
  next();
};
