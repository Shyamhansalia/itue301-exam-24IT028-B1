const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const Customer = require('../models/Customer');

exports.register = async (req, res, next) => {
  try {
    const { name, email, password } = req.body; // role in body is deliberately ignored
    if (!name || !email || !password || String(password).length < 6) {
      return res.status(400).json({ message: 'Name, email and a password of at least 6 characters are required' });
    }
    const passwordHash = await bcrypt.hash(String(password), 10);
    const user = await Customer.create({ name, email, passwordHash, role: 'customer' });
    res.status(201).json({ user });
  } catch (err) {
    next(err);
  }
};

exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ message: 'Email and password are required' });

    const user = await Customer.findOne({ email: String(email).toLowerCase() }).select('+passwordHash');
    const ok = user && (await bcrypt.compare(String(password), user.passwordHash));
    if (!ok) return res.status(401).json({ message: 'Invalid email or password' });

    const token = jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '1h' });
    res.json({ token, user }); // toJSON removes passwordHash
  } catch (err) {
    next(err);
  }
};
