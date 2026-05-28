const mongoose = require('mongoose');

const sessionSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  token: {
    type: String,
    required: true,
    unique: true
  },
  deviceInfo: {
    userAgent: { type: String },
    ip: { type: String },
    browser: { type: String },
    os: { type: String },
    device: { type: String },
    location: {
      country: { type: String },
      city: { type: String },
      region: { type: String }
    }
  },
  isActive: {
    type: Boolean,
    default: true
  },
  lastActivity: {
    type: Date,
    default: Date.now
  },
  expiresAt: {
    type: Date,
    required: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Index for automatic cleanup of expired sessions
sessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

// Index for efficient lookups
sessionSchema.index({ userId: 1, isActive: 1 });
sessionSchema.index({ token: 1 });

// Static method to cleanup expired sessions
sessionSchema.statics.cleanupExpiredSessions = async function() {
  try {
    const result = await this.deleteMany({
      $or: [
        { expiresAt: { $lte: new Date() } },
        { isActive: false }
      ]
    });
    console.log(`Cleaned up ${result.deletedCount} expired/inactive sessions`);
    return result;
  } catch (error) {
    console.error('Error cleaning up sessions:', error);
    throw error;
  }
};

// Method to deactivate session
sessionSchema.methods.deactivate = function() {
  this.isActive = false;
  return this.save();
};

// Method to extend session
sessionSchema.methods.extend = function(additionalTime = 24 * 60 * 60 * 1000) { // 24 hours default
  this.expiresAt = new Date(Date.now() + additionalTime);
  this.lastActivity = new Date();
  return this.save();
};

// Method to update activity
sessionSchema.methods.updateActivity = function() {
  this.lastActivity = new Date();
  return this.save();
};

module.exports = mongoose.model('Session', sessionSchema);