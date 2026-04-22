const mongoose = require('mongoose');

let isConnected = false;

async function connectDatabase() {
  if (isConnected) {
    return mongoose.connection;
  }

  const mongoUri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/farmer_ai';

  try {
    await mongoose.connect(mongoUri, {
      dbName: process.env.MONGODB_DB_NAME || undefined,
    });

    isConnected = true;
    console.log('MongoDB connected successfully');

    mongoose.connection.on('disconnected', () => {
      isConnected = false;
      console.log('MongoDB disconnected');
    });

    mongoose.connection.on('error', (error) => {
      console.error('MongoDB connection error:', error.message);
    });

    return mongoose.connection;
  } catch (error) {
    isConnected = false;
    throw error;
  }
}

module.exports = connectDatabase;
