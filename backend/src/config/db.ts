import mongoose from 'mongoose';

/**
 * Connects to Azure Cosmos DB (MongoDB API) when MONGODB_URI is configured.
 * Skips connection without crashing when MONGODB_URI is unset.
 */
export const connectDB = async (): Promise<void> => {
  const mongoUri = process.env.MONGODB_URI?.trim();

  if (!mongoUri) {
    console.warn('MONGODB_URI not set, skipping DB connection for now');
    return;
  }

  try {
    await mongoose.connect(mongoUri);
    console.log('Cosmos DB Connected');
  } catch (error) {
    console.error('Failed to connect to Cosmos DB:', error);
  }
};
