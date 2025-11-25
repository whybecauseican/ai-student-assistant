import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema({
  text: String,
  sender: String,
  timestamp: {
    type: Date,
    default: Date.now
  },
  model: {
    type: String,
    default: null
  },
  modelId: {
    type: String,
    default: null
  }
//   embedding: {
//     type: [Number],
//     index: true,
//     sparse: true
//   },
//   metadata: {
//     type: Map,
//     of: String,
//     default: new Map()
//   },
//   role: {
//     type: String,
//     enum: ['user', 'assistant', 'system'],
//     default: 'user'
//   },
//   importance: {
//     type: Number,
//     default: 0
//   }
});

const conversationSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
//   CONVO_ID: {
//     type: String,
//     required: true,
//     unique: true
//   },
  messages: [messageSchema],
  createdAt: {
    type: Date,
    default: Date.now,
    expires: null // Disable TTL to prevent automatic deletion
  },
  lastActive: {
    type: Date,
    default: Date.now
  },
  retentionPolicy: {
    type: String,
    enum: ['permanent', 'archive'],
    default: 'permanent'
  },
//   context: {
//     type: Map,
//     of: String,
//     default: new Map()
//   },
//   summary: String,
//   userInfo: {
//     name: String,
//     role: String,
//     preferences: Map,
//     lastInteraction: Date
//   },
//   tags: [String],
//   isImportant: {
//     type: Boolean,
//     default: false
//   },
  isDeleted: {
    type: Boolean,
    default: false
  }
});

// Add indexes for better query performance
conversationSchema.index({ userId: 1 });
conversationSchema.index({ createdAt: -1 });
conversationSchema.index({ lastActive: -1 });
// conversationSchema.index({ 'userInfo.name': 1 });
// conversationSchema.index({ tags: 1 });
conversationSchema.index({ retentionPolicy: 1 });

// Ensure messages are never automatically deleted
// conversationSchema.set('autoRemove', false);

// Update lastActive for the timestamp on each message
conversationSchema.pre('save', function(next) {
  this.lastActive = new Date();
  next();
});

export default mongoose.model('Conversation', conversationSchema);
