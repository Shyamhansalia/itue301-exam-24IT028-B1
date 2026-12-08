const Customer = require('../models/Customer');
const Hub = require('../models/Hub');
const Parcel = require('../models/Parcel');

exports.getDashboard = async (req, res, next) => {
  try {
    const [customers, agents, hubs, parcels] = await Promise.all([
      Customer.find({ role: 'customer' }).select('name email role createdAt').sort('name').lean(),
      Customer.find({ role: 'agent' }).select('name email role createdAt').sort('name').lean(),
      Hub.find().sort('name').lean(),
      Parcel.find()
        .sort({ createdAt: -1 })
        .populate('originHub', 'name city pincode isOperational')
        .populate('customerId', 'name email')
        .lean(),
    ]);
    res.json({ customers, agents, hubs, parcels });
  } catch (err) {
    next(err);
  }
};
