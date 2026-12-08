require('dotenv').config();
const bcrypt = require('bcrypt');
const crypto = require('crypto');
const connectDB = require('./config/db');
const mongoose = require('mongoose');
const Hub = require('./models/Hub');
const Customer = require('./models/Customer');
const Parcel = require('./models/Parcel');
const calculateCharge = require('./utils/calculateCharge');

async function seed() {
  await connectDB();

  const hubs = [
    { name: 'Junagadh Hub', city: 'Junagadh', pincode: '362001', isOperational: true },
    { name: 'Ahmedabad Central Hub', city: 'Ahmedabad', pincode: '380001', isOperational: true },
    { name: 'Surat Hub', city: 'Surat', pincode: '395003', isOperational: false }, // non-operational
  ];
  for (const h of hubs) await Hub.updateOne({ name: h.name }, h, { upsert: true });

  const staff = [
    { name: 'Demo Agent', email: process.env.SEED_AGENT_EMAIL || 'agent@swiftparcel.com', role: 'agent', envKey: 'SEED_AGENT_PASSWORD', legacyPassword: 'Agent@123' },
    { name: 'Demo Admin', email: process.env.SEED_ADMIN_EMAIL || 'admin@swiftparcel.com', role: 'admin', envKey: 'SEED_ADMIN_PASSWORD', legacyPassword: 'Admin@123' },
  ];
  const generatedCredentials = [];
  for (const account of staff) {
    const existing = await Customer.findOne({ email: account.email }).select('+passwordHash');
    const configuredPassword = process.env[account.envKey];
    if (configuredPassword && configuredPassword.length < 8) {
      throw new Error(`${account.envKey} must be at least 8 characters`);
    }

    const legacyPassword = existing && await bcrypt.compare(account.legacyPassword, existing.passwordHash);
    const password = configuredPassword || (!existing || legacyPassword ? crypto.randomBytes(24).toString('base64url') : null);
    const updates = { name: account.name, email: account.email, role: account.role };
    if (password) updates.passwordHash = await bcrypt.hash(password, 12);

    await Customer.updateOne({ email: account.email }, updates, { upsert: true });
    if (password && !configuredPassword) generatedCredentials.push({ email: account.email, password });
  }

  const demoCustomer = {
    name: 'Demo Customer',
    email: 'customer@swiftparcel.com',
    password: 'Customer@123',
  };
  const customerPasswordHash = await bcrypt.hash(demoCustomer.password, 10);
  const customer = await Customer.findOneAndUpdate(
    { email: demoCustomer.email },
    { name: demoCustomer.name, email: demoCustomer.email, passwordHash: customerPasswordHash, role: 'customer' },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  const [junagadhHub, ahmedabadHub] = await Promise.all([
    Hub.findOne({ name: 'Junagadh Hub' }),
    Hub.findOne({ name: 'Ahmedabad Central Hub' }),
  ]);
  const sampleParcels = [
    {
      trackingId: 'SPDEMO0001', originHub: junagadhHub, destinationCity: 'Ahmedabad',
      destinationPincode: '380015', weightKg: 2.5, service: 'standard', status: 'booked',
    },
    {
      trackingId: 'SPDEMO0002', originHub: ahmedabadHub, destinationCity: 'Surat',
      destinationPincode: '395007', weightKg: 1.2, service: 'express', status: 'in-transit',
    },
    {
      trackingId: 'SPDEMO0003', originHub: junagadhHub, destinationCity: 'Rajkot',
      destinationPincode: '360001', weightKg: 4, service: 'standard', status: 'delivered',
    },
  ];
  for (const parcel of sampleParcels) {
    await Parcel.updateOne(
      { trackingId: parcel.trackingId },
      {
        $set: {
          ...parcel,
          customerId: customer._id,
          originHub: parcel.originHub._id,
          charge: calculateCharge(parcel.weightKg, parcel.service),
        },
      },
      { upsert: true, runValidators: true }
    );
  }

  console.log('[Seed] 3 hubs + demo customer + 3 sample parcels + agent + admin ready');
  if (generatedCredentials.length) {
    console.log('[Seed] Save these generated staff passwords now; they are shown only when generated:');
    for (const credential of generatedCredentials) console.log(`  ${credential.email} / ${credential.password}`);
  } else if (staff.some((account) => process.env[account.envKey])) {
    console.log('[Seed] Staff passwords were read from the configured environment variables.');
  }
  await mongoose.disconnect();
}
seed().catch((e) => { console.error(e); process.exit(1); });
