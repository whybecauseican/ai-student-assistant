import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true },
  name: { type: String },
  createdAt: { type: Date, default: Date.now },
  course: { type: String },
  id_number: { type: String }, // Student ID number for external API access
  display_id_number: { type: String, default: null }, // Masked/alias ID for UI display
  spending_limit: { type: Number, default: 5.0 }, // Default $5 spending limit per user
  total_spent: { type: Number, default: 0.0 }, // Total amount spent by user
  total_tokens_used: { type: Number, default: 0 }, // Total tokens consumed by user
  // Add any other fields you want to store from Microsoft/SSO here
});

export default mongoose.model('User', userSchema); 