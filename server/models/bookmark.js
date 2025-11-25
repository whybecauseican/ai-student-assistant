import mongoose from 'mongoose';

const bookmarkSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    conversationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Conversation',
      required: true,
      index: true,
    },
    messageId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },
    messageText: {
      type: String,
      required: true,
      maxlength: 5000,
    },
    messageSender: {
      type: String,
      enum: ['user', 'assistant', 'bot', 'system'],
      default: 'assistant',
    },
    summary: {
      type: String,
      default: null,
      maxlength: 500,
    },
    messageTimestamp: {
      type: Date,
      default: null,
    },
    messageIndex: {
      type: Number,
      default: null,
    },
    metadata: {
      type: Map,
      of: String,
      default: new Map(),
    },
  },
  {
    timestamps: {
      createdAt: 'savedAt',
      updatedAt: 'updatedAt',
    },
  }
);

bookmarkSchema.index({ userId: 1, conversationId: 1, savedAt: -1 });

export default mongoose.model('Bookmark', bookmarkSchema);

