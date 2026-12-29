const mongoose = require('mongoose');

let memoryServer = null;

async function connectDB(uri) {
  const mongoUri = uri || process.env.MONGO_URI;

  if (process.env.USE_IN_MEMORY_DB === 'true') {
    const { MongoMemoryServer } = require('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create();
    const memUri = memoryServer.getUri();
    await mongoose.connect(memUri);
    console.log('Connected to in-memory MongoDB (local dev mode — data resets on restart)');
    return;
  }

  if (!mongoUri) {
    throw new Error('MONGO_URI is not defined in environment variables');
  }

  await mongoose.connect(mongoUri);
  console.log('Connected to MongoDB');
}

module.exports = connectDB;
