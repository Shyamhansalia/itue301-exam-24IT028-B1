require('dotenv').config();
const connectDB = require('./config/db');
require('./events/notificationListener'); // registers the SMS listener
const app = require('./app');

const PORT = process.env.PORT || 5000;
const MAX_DB_ATTEMPTS = 5;

async function connectWithRetry(attempt = 1) {
  try {
    await connectDB();
  } catch (err) {
    if (attempt >= MAX_DB_ATTEMPTS) throw err;
    const delay = Math.min(1000 * 2 ** (attempt - 1), 8000);
    console.error(`[DB] Connection attempt ${attempt} failed; retrying in ${delay / 1000}s: ${err.message}`);
    await new Promise((resolve) => setTimeout(resolve, delay));
    return connectWithRetry(attempt + 1);
  }
}

connectWithRetry()
  .then(() => app.listen(PORT, () => console.log(`[Server] Listening on http://localhost:${PORT}`)))
  .catch((err) => {
    console.error('[DB] Connection failed:', err.message);
    process.exit(1);
  });
