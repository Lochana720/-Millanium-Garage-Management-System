const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const vehicleSchema = new Schema({
  make: { type: String, required: true },
  model: { type: String, required: true },
  year: { type: Number, required: true },
  // Modern field name
  licensePlate: { type: String },
  // Backwards-compatible field used in various frontend components
  registration: { type: String },
  vin: { type: String },
  color: { type: String },
  mileage: { type: Number, default: 0 },
  notes: { type: String },
  owner: { type: Schema.Types.ObjectId, ref: 'User' },
  createdAt: { type: Date, default: Date.now }
});

// Keep registration in sync with licensePlate for compatibility
vehicleSchema.pre('save', function(next) {
  if (!this.registration && this.licensePlate) {
    this.registration = this.licensePlate;
  }
  // If registration exists but licensePlate is empty, copy it as well
  if (!this.licensePlate && this.registration) {
    this.licensePlate = this.registration;
  }
  next();
});

module.exports = mongoose.model('Vehicle', vehicleSchema);