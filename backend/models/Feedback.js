const mongoose = require('mongoose');

const feedbackSchema = new mongoose.Schema({
  job: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Job',
    required: [true, 'Job reference is required']
  },
  customer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Customer reference is required']
  },
  rating: {
    type: Number,
    required: [true, 'Rating is required'],
    min: [1, 'Rating must be at least 1'],
    max: [5, 'Rating cannot exceed 5']
  },
  comment: {
    type: String,
    required: [true, 'Comment is required'],
    trim: true,
    minlength: [10, 'Comment must be at least 10 characters'],
    maxlength: [500, 'Comment cannot exceed 500 characters']
  },
  // Vehicle info for display purposes
  vehicleInfo: {
    make: String,
    model: String,
    year: Number
  },
  // Service info for context
  serviceType: {
    type: String
  },
  // Admin moderation
  isApproved: {
    type: Boolean,
    default: false
  },
  isPushedToHomepage: {
    type: Boolean,
    default: false
  },
  approvedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  approvedAt: {
    type: Date
  },
  pushedToHomepageBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  pushedToHomepageAt: {
    type: Date
  },
  // Admin notes (optional - for internal use)
  adminNotes: {
    type: String,
    maxlength: [500, 'Admin notes cannot exceed 500 characters']
  }
}, {
  timestamps: true
});

// Index for querying
feedbackSchema.index({ job: 1 });
feedbackSchema.index({ customer: 1 });
feedbackSchema.index({ isApproved: 1 });
feedbackSchema.index({ isPushedToHomepage: 1 });
feedbackSchema.index({ createdAt: -1 });

// Prevent duplicate feedback for same job
feedbackSchema.index({ job: 1, customer: 1 }, { unique: true });

module.exports = mongoose.model('Feedback', feedbackSchema);
