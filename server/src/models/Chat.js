import mongoose from 'mongoose';

const ChatSchema = new mongoose.Schema({
  isGroupChat: {
    type: Boolean,
    default: false
  },
  participants: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    joinedAt: {
      type: Date,
      default: Date.now
    },
    role: {
      type: String,
      enum: ['member', 'admin', 'moderator'],
      default: 'member'
    }
  }],
  chatName: {
    type: String,
    trim: true
  },
  chatImage: {
    type: String,
    default: ''
  },
  lastMessage: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Message',
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  }
}, {
  timestamps: true
});

// Ensure one-on-one chats are unique
ChatSchema.index({ 
  participants: 1, 
  isGroupChat: 1 
}, { 
  unique: true, 
  partialFilterExpression: { isGroupChat: false } 
});

export default mongoose.model('Chat', ChatSchema);