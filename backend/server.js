require('dotenv').config();
const connectDB = require('./config/db');
require('./events/notificationListener'); // registers the SMS listener
const app = require('./app');

const PORT = process.env.PORT || 5000;
connectDB()
  .then(() => app.listen(PORT, () => console.log(`[Server] Listening on http://localhost:${PORT}`)))
  .catch((err) => {
    console.error('[DB] Connection failed:', err.message);
    process.exit(1);
  });
