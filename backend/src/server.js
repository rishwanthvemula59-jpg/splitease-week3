require('dotenv').config();
const app = require('./app');
const connectDB = require('./config/db');

const PORT = process.env.PORT || 5000;

async function start() {
  if (!process.env.JWT_SECRET) {
    console.error('Error: JWT_SECRET is not set in your .env file.');
    process.exit(1);
  }

  await connectDB();
  app.listen(PORT, () => {
    console.log(`SplitEasy API running on http://localhost:${PORT}`);
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err.message);
  process.exit(1);
});
