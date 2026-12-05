import dns from 'node:dns';
import mongoose from 'mongoose';

const CONNECT_OPTIONS = { serverSelectionTimeoutMS: 10000 };

async function attemptConnect(mongoUri) {
  const conn = await mongoose.connect(mongoUri, CONNECT_OPTIONS);
  console.log(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
  return true;
}

/**
 * Connect to MongoDB using MONGO_URI from environment variables.
 * Retries SRV lookups with public DNS resolvers when local DNS blocks SRV queries.
 * Logs a warning instead of crashing when MongoDB is unavailable.
 */
export async function connectDB() {
  const mongoUri = process.env.MONGO_URI;
  if (!mongoUri) {
    console.warn('MONGO_URI is not set; continuing without MongoDB persistence.');
    return false;
  }

  try {
    return await attemptConnect(mongoUri);
  } catch (error) {
    if (mongoUri.startsWith('mongodb+srv://') && error?.message?.includes('querySrv')) {
      try {
        dns.setServers(['8.8.8.8', '1.1.1.1']);
        return await attemptConnect(mongoUri);
      } catch (retryError) {
        console.warn(
          `MongoDB unavailable (${retryError.message}); continuing without DB persistence.`
        );
        return false;
      }
    }

    console.warn(
      `MongoDB unavailable (${error.message}); continuing without DB persistence.`
    );
    return false;
  }
}
