const express = require('express');
const { body, validationResult } = require('express-validator');
const Vehicle = require('../models/Vehicle');
const User = require('../models/User');
const { protect } = require('../middleware/auth');

const router = express.Router();

// Create a vehicle
router.post(
  '/',
  protect,
  [
    body('make').notEmpty(),
    body('model').notEmpty(),
    body('year').isInt({ min: 1900 }),
    body('registration').notEmpty(),
    body('owner').notEmpty()
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }
    const owner = await User.findOne({ _id: req.body.owner, role: 'customer' });
    if (!owner) {
      return res.status(400).json({ message: 'Owner must be a valid customer.' });
    }
    const vehicle = new Vehicle({ ...req.body });
    await vehicle.save();
    owner.vehicles = owner.vehicles || [];
    owner.vehicles.push(vehicle._id);
    await owner.save();
    res.status(201).json(vehicle);
  }
);

// Get all vehicles (admin) or user's vehicles (customer)
router.get('/', protect, async (req, res) => {
  if (req.user.role === 'admin') {
    const vehicles = await Vehicle.find().populate('owner', 'firstName lastName email');
    return res.json(vehicles);
  }
  const vehicles = await Vehicle.find({ owner: req.user._id });
  res.json(vehicles);
});

// Update, Delete, Get by ID (see your current file for full code)
module.exports = router;