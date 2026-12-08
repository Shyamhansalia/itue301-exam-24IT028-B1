const Hub = require('../models/Hub');
const Parcel = require('../models/Parcel');
const calculateCharge = require('../utils/calculateCharge');
const generateTrackingId = require('../utils/generateTrackingId');
const parcelEvents = require('../events/parcelEvents');

const FLOW = ['booked', 'in-transit', 'out-for-delivery', 'delivered'];

exports.createParcel = async (req, res, next) => {
  try {
    const { originHub, destinationCity, destinationPincode, weightKg, service } = req.body;

    const hub = await Hub.findById(originHub);
    if (!hub) return res.status(400).json({ message: 'Origin hub does not exist' });
    if (!hub.isOperational) return res.status(422).json({ message: `${hub.name} is not operational right now` });

    const weight = Number(weightKg);
    const charge = calculateCharge(weight, service); // always computed on the server

    let parcel;
    for (let attempt = 0; attempt < 5; attempt++) {
      try {
        parcel = await Parcel.create({
          trackingId: generateTrackingId(),
          customerId: req.user._id,
          originHub: hub._id,
          destinationCity,
          destinationPincode,
          weightKg: weight,
          service,
          charge,
        });
        break;
      } catch (err) {
        const trackingCollision = err.code === 11000 && err.keyPattern && err.keyPattern.trackingId;
        if (!trackingCollision) throw err; // retry only on tracking ID collisions
      }
    }
    if (!parcel) return res.status(500).json({ message: 'Could not generate a unique tracking ID' });

    await parcel.populate('originHub', 'name city pincode isOperational');

    // Respond first, notify afterwards. The listener does its slow work later.
    res.status(201).json({ parcel });
    console.log(`[API] ${new Date().toISOString()} response sent for ${parcel.trackingId}`);
    parcelEvents.emit('parcel.booked', parcel);
  } catch (err) {
    next(err);
  }
};

exports.getMyParcels = async (req, res, next) => {
  try {
    const parcels = await Parcel.find({ customerId: req.user._id })
      .sort({ createdAt: -1 })
      .populate('originHub', 'name city pincode isOperational');
    res.json({ parcels });
  } catch (err) {
    next(err);
  }
};

exports.getAllParcels = async (req, res, next) => {
  try {
    const parcels = await Parcel.find()
      .sort({ createdAt: -1 })
      .populate('originHub', 'name city pincode isOperational')
      .populate('customerId', 'name email');
    res.json({ parcels });
  } catch (err) {
    next(err);
  }
};

exports.cancelParcel = async (req, res, next) => {
  try {
    const parcel = await Parcel.findById(req.params.id);
    if (!parcel) return res.status(404).json({ message: 'Parcel not found' });
    if (!parcel.customerId.equals(req.user._id)) {
      return res.status(403).json({ message: 'Only the owner can cancel this parcel' });
    }
    if (parcel.status !== 'booked') {
      return res.status(409).json({ message: `Only booked parcels can be cancelled (current status: ${parcel.status})` });
    }
    parcel.status = 'cancelled';
    await parcel.save();
    await parcel.populate('originHub', 'name city pincode isOperational');
    res.json({ parcel });
  } catch (err) {
    next(err);
  }
};

exports.updateStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    const parcel = await Parcel.findById(req.params.id);
    if (!parcel) return res.status(404).json({ message: 'Parcel not found' });

    const index = FLOW.indexOf(parcel.status);
    if (index === -1 || index === FLOW.length - 1) {
      return res.status(409).json({ message: `Parcel is ${parcel.status} and cannot be updated` });
    }
    const next_ = FLOW[index + 1];
    if (status !== next_) {
      return res.status(409).json({ message: `Invalid transition. ${parcel.status} can only move to ${next_}` });
    }
    parcel.status = status;
    await parcel.save();
    await parcel.populate([
      { path: 'originHub', select: 'name city pincode isOperational' },
      { path: 'customerId', select: 'name email' },
    ]);
    res.json({ parcel });
  } catch (err) {
    next(err);
  }
};
