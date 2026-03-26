const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
  sender: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  receiver: {
    // For direct messages
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null,
  },
  group: {
    // For group messages
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Group',
    default: null,
  },
  content: {
    type: String,
    default: '',
  },
  messageType: {
    type: String,
    enum: ['text', 'image', 'video', 'document', 'audio'],
    default: 'text',
  },
  mediaUrl: {
    type: String,
    default: '',
  },
  mediaName: {
    type: String,
    default: '',
  },
  mediaSize: {
    type: Number,
    default: 0,
  },
  // Encrypted content (stored as ciphertext)
  encryptedContent: {
    type: String,
    default: '',
  },
  isEncrypted: {
    type: Boolean,
    default: false,
  },
  readBy: [{
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    readAt: { type: Date, default: Date.now },
  }],
  deliveredTo: [{
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    deliveredAt: { type: Date, default: Date.now },
  }],
  isDeleted: {
    type: Boolean,
    default: false,
  },
  replyTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Message',
    default: null,
  },
}, { timestamps: true });

// Index for fast queries
messageSchema.index({ sender: 1, receiver: 1, createdAt: -1 });
messageSchema.index({ group: 1, createdAt: -1 });

module.exports = mongoose.model('Message', messageSchema);
