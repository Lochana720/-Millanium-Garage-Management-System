const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const vehicleSchema = new Schema({
  make: { type: String, required: true },           // e.g., Toyota
  model: { type: String, required: true },          // e.g., Corolla
  year: { type: Number, required: true },           // e.g., 2020
  registration: { type: String, required: true },   // e.g., ABC-1234
  vin: { type: String },                            // Optional: Vehicle Identification Number
  color: { type: String },
  owner: { type: Schema.Types.ObjectId, ref: 'User', required: true }, // Reference to User
  notes: { type: String },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Vehicle', vehicleSchema);