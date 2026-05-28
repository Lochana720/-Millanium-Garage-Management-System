const mongoose = require('mongoose');

// Counter schema & model
const counterSchema = new mongoose.Schema({
  _id: { type: String, required: true },
  seq: { type: Number, default: 0 }
});

const Counter = mongoose.model('Counter', counterSchema);

// Function to generate auto partNumber
async function generatePartNumber() {
  const counter = await Counter.findByIdAndUpdate(
    { _id: 'partNumber' },
    { $inc: { seq: 1 } },
    { new: true, upsert: true }
  );

  return `PN-${String(counter.seq).padStart(6, '0')}`;
}

module.exports = generatePartNumber;
