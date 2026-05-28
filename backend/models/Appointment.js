const mongoose = require('mongoose');

const appointmentSchema = new mongoose.Schema({
  customer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: false,
    default: null
  },
  guestCustomer: {
    name: { type: String },
    email: { type: String },
    phone: { type: String }
  },
  appointmentDate: {
    type: Date,
    required: [true, 'Appointment date is required']
  },
  timeSlot: {
    type: String,
    required: [true, 'Time slot is required'],
    enum: ['09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00']
  },
  serviceType: {
    type: String,
    required: true,
    enum: ['Oil Change', 'Brake Service', 'Engine Repair', 'Transmission', 'Electrical', 'Body Work', 'Diagnostics', 'Tire Service', 'General Maintenance', 'Consultation', 'Maintenance', 'Repair', 'Inspection', 'Engine Diagnostic', 'Other']
  },
  vehicle: {
    make: { type: String, required: true },
    model: { type: String, required: true },
    year: { type: Number, required: true },
    licensePlate: { type: String, required: true }
  },
  description: {
    type: String,
    required: [true, 'Description is required'],
    maxlength: [500, 'Description cannot exceed 500 characters']
  },
  status: {
    type: String,
    enum: ['Scheduled', 'Confirmed', 'In Progress', 'Completed', 'Cancelled', 'No Show'],
    default: 'Scheduled'
  },
  assignedEmployee: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Employee',
    default: null
  },
  priority: {
    type: String,
    enum: ['Low', 'Medium', 'High'],
    default: 'Medium'
  },
  estimatedDuration: {
    type: Number, // in minutes
    default: 60
  },
  notes: [{
    text: { type: String, required: true },
    addedBy: { type: String, required: true },
    addedAt: { type: Date, default: Date.now }
  }],
  reminderSent: {
    type: Boolean,
    default: false
  },
  jobCreated: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Job',
    default: null
  }
}, {
  timestamps: true
});

// Index for efficient querying
appointmentSchema.index({ appointmentDate: 1, timeSlot: 1 });
appointmentSchema.index({ customer: 1 });
appointmentSchema.index({ status: 1 });

// Validate appointment slot availability (max 3 per hour)
appointmentSchema.pre('save', async function(next) {
  if (this.isNew || this.isModified('appointmentDate') || this.isModified('timeSlot')) {
    const appointmentStart = new Date(this.appointmentDate);
    const year = appointmentStart.getFullYear();
    const month = appointmentStart.getMonth();
    const day = appointmentStart.getDate();
    const hour = parseInt(this.timeSlot.split(':')[0]);
    
    const startOfHour = new Date(year, month, day, hour, 0, 0);
    const endOfHour = new Date(year, month, day, hour, 59, 59);
    
    const existingAppointments = await mongoose.model('Appointment').countDocuments({
      appointmentDate: {
        $gte: startOfHour,
        $lte: endOfHour
      },
      status: { $nin: ['Cancelled', 'No Show'] },
      _id: { $ne: this._id } // Exclude current appointment for updates
    });
    
    if (existingAppointments >= 3) {
      const error = new Error('This time slot is fully booked. Maximum 3 appointments per hour.');
      error.statusCode = 400;
      return next(error);
    }
  }
  next();
});

module.exports = mongoose.model('Appointment', appointmentSchema);
