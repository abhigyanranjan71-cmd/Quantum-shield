import mongoose from 'mongoose';
import { env } from './env.js';

let isConnected = false;

export async function connectDB() {
  if (isConnected) {
    return mongoose.connection;
  }

  try {
    const conn = await mongoose.connect(env.MONGODB_URI, {
      serverSelectionTimeoutMS: 5000,
      autoIndex: true
    });

    isConnected = true;
    console.log(`[MongoDB] Connected successfully to ${conn.connection.host}/${conn.connection.name}`);

    mongoose.connection.on('error', (err) => {
      console.error(`[MongoDB] Connection error:`, err);
    });

    mongoose.connection.on('disconnected', () => {
      console.warn(`[MongoDB] Disconnected. Attempting reconnection...`);
      isConnected = false;
    });

    return conn;
  } catch (error) {
    console.error(`[MongoDB] Initial connection failed:`, error.message);
    throw error;
  }
}

export async function disconnectDB() {
  if (isConnected) {
    await mongoose.disconnect();
    isConnected = false;
    console.log(`[MongoDB] Connection closed gracefully.`);
  }
}
