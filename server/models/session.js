import mongoose from 'mongoose';

const sessionSchema = new mongoose.Schema({
  email: String,
  token: String,
  createdAt: { type: Date, default: Date.now, expires: 86400 },
});

export default mongoose.model('Session', sessionSchema);
