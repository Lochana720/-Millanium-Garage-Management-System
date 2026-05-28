const express = require('express');
const { body, validationResult } = require('express-validator');
const mongoose = require('mongoose');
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
    // Accept either registration or licensePlate for compatibility
    body().custom(body => {
      if (!body.registration && !body.licensePlate) {
        throw new Error('Either registration or licensePlate is required');
      }
      return true;
    }),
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

    // Map incoming fields to the vehicle model
    const vehicleData = {
      make: req.body.make,
      model: req.body.model,
      year: req.body.year,
      licensePlate: req.body.licensePlate || req.body.registration,
      registration: req.body.registration || req.body.licensePlate,
      vin: req.body.vin || '',
      color: req.body.color || '',
      mileage: req.body.mileage || 0,
      notes: req.body.notes || '',
      owner: owner._id
    };

    const vehicle = new Vehicle(vehicleData);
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

// Get a single vehicle
router.get('/:id', protect, async (req, res) => {
  const vehicle = await Vehicle.findById(req.params.id).populate('owner', 'firstName lastName email');
  if (!vehicle) return res.status(404).json({ message: 'Vehicle not found' });
  if (req.user.role !== 'admin' && !vehicle.owner.equals(req.user._id)) {
    return res.status(403).json({ message: 'Not authorized' });
  }
  res.json(vehicle);
});

// Update a vehicle
router.put('/:id', protect, async (req, res) => {
  try {
    console.log('Update request for vehicle ID:', req.params.id);
    console.log('Request body:', req.body);
    console.log('User:', req.user.role, req.user._id);
    
    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      console.log('Invalid ObjectId format:', req.params.id);
      return res.status(400).json({ message: 'Invalid vehicle ID format' });
    }
    
    // First try to find in Vehicle collection
    let vehicle = await Vehicle.findById(req.params.id);
    
    if (vehicle) {
      // Vehicle found in Vehicle collection
      console.log('Found vehicle in Vehicle collection:', vehicle._id, 'Owner:', vehicle.owner);
      
      // Admin can update any vehicle, owner can update their own
      if (req.user.role !== 'admin') {
        if (!vehicle.owner || !vehicle.owner.equals(req.user._id)) {
          return res.status(403).json({ message: 'Not authorized' });
        }
      }
      
      // Update fields
      const allowedFields = ['make', 'model', 'year', 'licensePlate', 'registration', 'vin', 'color', 'mileage', 'notes'];
      allowedFields.forEach(field => {
        if (req.body[field] !== undefined) {
          vehicle[field] = req.body[field];
        }
      });
      
      await vehicle.save();
      return res.json(vehicle);
    }
    
    // If not found in Vehicle collection, search in embedded vehicles
    console.log('Vehicle not in collection, searching embedded vehicles...');
    const users = await User.find({ 'vehicles._id': req.params.id });
    
    if (users.length === 0) {
      console.log('Vehicle not found anywhere with ID:', req.params.id);
      return res.status(404).json({ message: 'Vehicle not found' });
    }
    
    const user = users[0];
    console.log('Found vehicle in user:', user._id, user.firstName, user.lastName);
    
    // Admin can update any vehicle, owner can update their own
    if (req.user.role !== 'admin' && !user._id.equals(req.user._id)) {
      return res.status(403).json({ message: 'Not authorized' });
    }
    
    // Update embedded vehicle
    const vehicleIndex = user.vehicles.findIndex(v => v._id.toString() === req.params.id);
    if (vehicleIndex === -1) {
      return res.status(404).json({ message: 'Vehicle not found' });
    }
    
    const allowedFields = ['make', 'model', 'year', 'licensePlate', 'registration', 'vin', 'color', 'mileage', 'notes'];
    allowedFields.forEach(field => {
      if (req.body[field] !== undefined) {
        user.vehicles[vehicleIndex][field] = req.body[field];
      }
    });
    
    await user.save();
    
    // Return updated vehicle with owner info
    const updatedVehicle = user.vehicles[vehicleIndex].toObject();
    updatedVehicle.owner = {
      _id: user._id,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email
    };
    
    res.json(updatedVehicle);
  } catch (err) {
    console.error('Update vehicle error:', err);
    res.status(500).json({ message: 'Failed to update vehicle', error: err.message });
  }
});

// Delete a vehicle
router.delete('/:id', protect, async (req, res) => {
  try {
    console.log('Delete request for vehicle ID:', req.params.id);
    console.log('User:', req.user.role, req.user._id);
    
    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      console.log('Invalid ObjectId format:', req.params.id);
      return res.status(400).json({ message: 'Invalid vehicle ID format' });
    }
    
    // First try to find in Vehicle collection
    let vehicle = await Vehicle.findById(req.params.id);
    
    if (vehicle) {
      // Vehicle found in Vehicle collection
      console.log('Found vehicle in Vehicle collection:', vehicle._id, 'Owner:', vehicle.owner);
      
      // Admin can delete any vehicle, owner can delete their own
      if (req.user.role !== 'admin') {
        if (!vehicle.owner || !vehicle.owner.equals(req.user._id)) {
          return res.status(403).json({ message: 'Not authorized' });
        }
      }
      
      // Use deleteOne() instead of deprecated remove()
      await vehicle.deleteOne();
      
      // Also remove from owner's vehicles array if exists
      if (vehicle.owner) {
        await User.findByIdAndUpdate(vehicle.owner, {
          $pull: { vehicles: vehicle._id }
        });
      }
      
      console.log('Vehicle deleted successfully from Vehicle collection:', req.params.id);
      return res.json({ message: 'Vehicle deleted successfully' });
    }
    
    // If not found in Vehicle collection, search in embedded vehicles
    console.log('Vehicle not in collection, searching embedded vehicles...');
    const users = await User.find({ 'vehicles._id': req.params.id });
    
    if (users.length === 0) {
      console.log('Vehicle not found anywhere with ID:', req.params.id);
      return res.status(404).json({ message: 'Vehicle not found' });
    }
    
    const user = users[0];
    console.log('Found vehicle in user:', user._id, user.firstName, user.lastName);
    
    // Admin can delete any vehicle, owner can delete their own
    if (req.user.role !== 'admin' && !user._id.equals(req.user._id)) {
      return res.status(403).json({ message: 'Not authorized' });
    }
    
    // Remove embedded vehicle
    user.vehicles = user.vehicles.filter(v => v._id.toString() !== req.params.id);
    await user.save();
    
    console.log('Vehicle deleted successfully from user embedded vehicles:', req.params.id);
    res.json({ message: 'Vehicle deleted successfully' });
  } catch (err) {
    console.error('Delete vehicle error:', err);
    res.status(500).json({ message: 'Failed to delete vehicle', error: err.message });
  }
});

module.exports = router;