const mongoose = require('mongoose');

const jobSchema = new mongoose.Schema({
  jobNumber: {
    type: String,
    unique: true,
    required: false // Auto-generated in pre-save hook
  },
  customer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null // Can be null for walk-in customers
  },
  // Customer info for non-registered customers
  customerInfo: {
    firstName: { type: String, trim: true },
    lastName: { type: String, trim: true },
    phone: { type: String, trim: true },
    email: { type: String, trim: true }
  },
  vehicle: {
    make: { type: String, required: true },
    model: { type: String, required: true },
    year: { type: Number, required: true },
    licensePlate: { type: String, required: true },
    vin: { type: String },
    color: { type: String },
    mileage: { type: Number }
  },
  serviceType: {
    type: String,
    required: true
  },
  description: {
    type: String,
    required: [true, 'Job description is required'],
    maxlength: [1000, 'Description cannot exceed 1000 characters']
  },
  priority: {
    type: String,
    enum: ['Low', 'Medium', 'High', 'Emergency'],
    default: 'Medium'
  },
  status: {
    type: String,
    enum: ['Pending', 'In Progress', 'Waiting for Parts', 'Quality Check', 'Completed', 'Delivered', 'Cancelled'],
    default: 'Pending'
  },
  assignedEmployee: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Employee',
    default: null
  },
  estimatedCost: {
    labor: { type: Number, default: 0 },
    parts: { type: Number, default: 0 },
    total: { type: Number, default: 0 }
  },
  actualCost: {
    labor: { type: Number, default: 0 },
    parts: { type: Number, default: 0 },
    total: { type: Number, default: 0 }
  },
  partsUsed: [{
    name: { type: String, required: true },
    partNumber: { type: String },
    quantity: { type: Number, required: true },
    unitPrice: { type: Number, required: true },
    supplier: { type: String }
  }],
  laborHours: {
    estimated: { type: Number, default: 0 },
    actual: { type: Number, default: 0 }
  },
  startDate: {
    type: Date,
    default: Date.now
  },
  estimatedCompletionDate: {
    type: Date
  },
  actualCompletionDate: {
    type: Date
  },
  notes: [{
    text: { type: String, required: true },
    addedBy: { type: String, required: true }, // Admin or Employee name
    addedAt: { type: Date, default: Date.now },
    isVisibleToCustomer: { type: Boolean, default: true }
  }],
  images: [{
    url: { type: String, required: true },
    description: { type: String },
    uploadedAt: { type: Date, default: Date.now }
  }],
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  // Employee-specific fields for job progress tracking
  progressPercentage: {
    type: Number,
    min: 0,
    max: 100,
    default: 0
  },
  employeeNotes: {
    type: String,
    maxlength: [2000, 'Employee notes cannot exceed 2000 characters']
  },
  // allocated items
  allocatedItems: [
    {
      category: { type: String, required: true },
      itemName: { type: String, required: true },
      quantity: { type: Number, required: true , default: 1},
    }
  ],
  // Feedback tracking
  hasFeedback: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

// Generate job number before saving
jobSchema.pre('save', async function(next) {
  if (!this.jobNumber) {
    try {
      const year = new Date().getFullYear();
      const yearPrefix = `MW-${year}-`;
      
      // Find the highest existing job number for this year
      const latestJob = await mongoose.model('Job')
        .findOne({ 
          jobNumber: { $regex: `^${yearPrefix}` } 
        })
        .sort({ jobNumber: -1 })
        .select('jobNumber');
      
      let nextNumber = 1;
      if (latestJob && latestJob.jobNumber) {
        // Extract the numeric part and increment
        const numericPart = latestJob.jobNumber.split('-')[2];
        nextNumber = parseInt(numericPart) + 1;
      }
      
      this.jobNumber = `${yearPrefix}${String(nextNumber).padStart(4, '0')}`;
    } catch (error) {
      console.error('Error generating job number:', error);
      // Fallback to timestamp-based number
      const timestamp = Date.now().toString().slice(-6);
      this.jobNumber = `MW-${new Date().getFullYear()}-${timestamp}`;
    }
  }
  next();
});

// Calculate total costs
jobSchema.pre('save', function(next) {
  this.estimatedCost.total = this.estimatedCost.labor + this.estimatedCost.parts;
  this.actualCost.total = this.actualCost.labor + this.actualCost.parts;
  next();
});

module.exports = mongoose.model('Job', jobSchema);
