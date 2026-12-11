import mongoose from 'mongoose';

const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/strot';
type ConnectionCache = { connection: typeof mongoose | null; pending: Promise<typeof mongoose> | null };
const scope = globalThis as typeof globalThis & { strotMongo?: ConnectionCache };
const cached = scope.strotMongo ??= { connection: null, pending: null };

export default async function dbConnect() {
  if (cached.connection) return cached.connection;
  cached.pending ??= mongoose.connect(uri, { bufferCommands: false, serverSelectionTimeoutMS: 8000 });
  try {
    cached.connection = await cached.pending;
  } catch (error) {
    cached.pending = null;
    throw error;
  }
  return cached.connection;
}
