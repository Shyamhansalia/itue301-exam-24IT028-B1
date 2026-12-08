const Hub = require('../models/Hub');
const cache = require('../config/cache');

const CACHE_KEY = 'hubs';

exports.getHubs = async (req, res, next) => {
  try {
    const cached = cache.get(CACHE_KEY);
    if (cached) {
      res.set('X-Cache', 'HIT');
      return res.json(cached);
    }
    const hubs = await Hub.find().sort('name').lean();
    const body = { hubs };
    // Avoid keeping an initially empty database response after hubs are seeded.
    if (hubs.length > 0) cache.set(CACHE_KEY, body);
    res.set('X-Cache', 'MISS');
    res.json(body);
  } catch (err) {
    next(err);
  }
};

exports.updateHub = async (req, res, next) => {
  try {
    const allowed = ['name', 'city', 'pincode', 'isOperational'];
    const updates = {};
    allowed.forEach((k) => {
      if (req.body[k] !== undefined) updates[k] = req.body[k];
    });
    const hub = await Hub.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true });
    if (!hub) return res.status(404).json({ message: 'Hub not found' });
    cache.del(CACHE_KEY); // invalidate so the next GET is a MISS with fresh data
    res.json({ hub });
  } catch (err) {
    next(err);
  }
};
