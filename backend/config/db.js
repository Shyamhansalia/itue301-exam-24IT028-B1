const mongoose = require('mongoose');

const MAX_ATTEMPTS = 5;

module.exports = async function connectDB() {
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      await mongoose.connect(process.env.MONGO_URI);
      console.log('[DB] MongoDB connected');
      return;
    } catch (err) {
      const retryable = ['MongoNetworkError', 'MongooseServerSelectionError', 'MongoServerSelectionError'].includes(err.name);
      if (!retryable || attempt === MAX_ATTEMPTS) throw err;
      const delay = Math.min(1000 * 2 ** (attempt - 1), 8000);
      console.error(`[DB] Connection attempt ${attempt} failed; retrying in ${delay / 1000}s: ${err.message}`);
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }
};
