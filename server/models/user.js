import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true },
  name: { type: String },
  createdAt: { type: Date, default: Date.now },
  course: { type: String },
  // Add any other fields you want to store from Microsoft/SSO here
});

export default mongoose.model('User', userSchema); 