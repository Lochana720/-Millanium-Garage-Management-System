const mongoose = require('mongoose');

const employeeSchema = new mongoose.Schema({
  firstName: {
    type: String,
    required: [true, 'First name is required'],
    trim: true,
    maxlength: [50, 'First name cannot exceed 50 characters']
  },
  lastName: {
    type: String,
    required: [true, 'Last name is required'],
    trim: true,
    maxlength: [50, 'Last name cannot exceed 50 characters']
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, 'Please enter a valid email']
  },
  phone: {
    type: String,
    required: [true, 'Phone number is required'],
    trim: true
  },
  employeeId: {
    type: String,
    unique: true
  },
  position: {
    type: String,
    required: [true, 'Position is required'],
    enum: ['Technician', 'Senior Technician', 'Mechanic', 'Electrician', 'Service Advisor', 'Manager']
  },
  specialization: [{
    type: String,
    enum: ['Engine Repair', 'Transmission', 'Brakes', 'Electrical', 'Body Work', 'Diagnostics', 'Oil Change', 'Tire Service']
  }],
  hourlyRate: {
    type: Number,
    required: [true, 'Hourly rate is required'],
    min: [0, 'Hourly rate cannot be negative']
  },
  hireDate: {
    type: Date,
    required: [true, 'Hire date is required']
  },
  avatar: {
    type: String,
    default: ''
  },
  isActive: {
    type: Boolean,
    default: true
  },
  address: {
    street: { type: String, trim: true },
    city: { type: String, trim: true },
    state: { type: String, trim: true },
    zipCode: { type: String, trim: true },
    country: { type: String, trim: true, default: 'Germany' }
  },
  emergencyContact: {
    name: { type: String, trim: true },
    phone: { type: String, trim: true },
    relationship: { type: String, trim: true }
  },
  notes: {
    type: String,
    maxlength: [500, 'Notes cannot exceed 500 characters']
  }
}, {
  timestamps: true
});

// Generate employee ID before saving
employeeSchema.pre('save', async function(next) {
  if (!this.employeeId) {
    try {
      // Find the highest existing employee ID
      const lastEmployee = await mongoose.model('Employee')
        .findOne({}, { employeeId: 1 })
        .sort({ employeeId: -1 })
        .lean();
      
      let nextNumber = 1;
      
      if (lastEmployee && lastEmployee.employeeId) {
        // Extract the number from the last employee ID (e.g., "EMP0008" -> 8)
        const lastNumber = parseInt(lastEmployee.employeeId.replace('EMP', ''));
        nextNumber = lastNumber + 1;
      }
      
      // Generate new employee ID with padding
      this.employeeId = `EMP${String(nextNumber).padStart(4, '0')}`;
      
      console.log('Generated new employeeId:', this.employeeId);
    } catch (error) {
      console.error('Error generating employeeId:', error);
      return next(error);
    }
  }
  next();
});

module.exports = mongoose.model('Employee', employeeSchema);
