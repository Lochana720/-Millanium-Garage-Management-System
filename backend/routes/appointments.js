const express = require('express');
const { body, validationResult } = require('express-validator');
const Appointment = require('../models/Appointment');
const User = require('../models/User');
const Employee = require('../models/Employee');
const { protect, admin, customerOrAdmin } = require('../middleware/auth');
const emailService = require('../services/EmailService');
const AppointmentService = require('../services/AppointmentService');

const router = express.Router();
const appointmentService = new AppointmentService();

// @desc    Get customer's appointments
// @route   GET /api/appointments/customer
// @access  Private/Customer
router.get('/customer', protect, customerOrAdmin, async (req, res) => {
  try {
    const appointments = await Appointment.find({ customer: req.user.id })
      .populate('assignedEmployee', 'firstName lastName position')
      .sort({ appointmentDate: 1 });

    res.json(appointments);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error fetching customer appointments' });
  }
});

// @desc    Get available time slots for a date
// @route   GET /api/appointments/available-slots
// @access  Private
router.get('/available-slots', protect, async (req, res) => {
  try {
    const { date } = req.query;
    
    if (!date) {
      return res.status(400).json({ message: 'Date is required' });
    }

    const startDate = new Date(date);
    const endDate = new Date(date);
    endDate.setDate(endDate.getDate() + 1);

    // Get existing appointments for the date
    const existingAppointments = await Appointment.find({
      appointmentDate: {
        $gte: startDate,
        $lt: endDate
      }
    }).select('timeSlot');

    // All available time slots
    const allSlots = [
      '08:00', '09:00', '10:00', '11:00', '12:00',
      '13:00', '14:00', '15:00', '16:00', '17:00'
    ];

    // Count appointments per time slot
    const slotCounts = {};
    existingAppointments.forEach(apt => {
      slotCounts[apt.timeSlot] = (slotCounts[apt.timeSlot] || 0) + 1;
    });

    // Filter available slots (max 3 appointments per hour)
    const availableSlots = allSlots.filter(slot => (slotCounts[slot] || 0) < 3);

    res.json(availableSlots);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error fetching available slots' });
  }
});

// @desc    Get all appointments
// @route   GET /api/appointments
// @access  Private
router.get('/', protect, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const status = req.query.status || '';
    const date = req.query.date || '';

    let query = {};

    // If user is customer, only show their appointments
    if (req.user.role === 'customer') {
      query.customer = req.user.id;
    }

    if (status) {
      query.status = status;
    }

    if (date) {
      const startDate = new Date(date);
      const endDate = new Date(date);
      endDate.setDate(endDate.getDate() + 1);
      
      query.appointmentDate = {
        $gte: startDate,
        $lt: endDate
      };
    }

    const appointments = await Appointment.find(query)
      .populate('customer', 'firstName lastName email phone')
      .populate('assignedEmployee', 'firstName lastName employeeId position')
      .sort({ appointmentDate: 1, timeSlot: 1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Appointment.countDocuments(query);

    res.json({
      appointments,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error fetching appointments' });
  }
});

// @desc    Get appointment by ID
// @route   GET /api/appointments/:id
// @access  Private
router.get('/:id', protect, customerOrAdmin, async (req, res) => {
  try {
    const appointment = await Appointment.findById(req.params.id)
      .populate('customer', 'firstName lastName email phone address')
      .populate('assignedEmployee', 'firstName lastName employeeId position specialization')
      .populate('jobCreated');

    if (!appointment) {
      return res.status(404).json({ message: 'Appointment not found' });
    }

    // If user is customer, ensure they can only see their own appointments
    if (req.user.role === 'customer' && appointment.customer._id.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Access denied' });
    }

    res.json({ appointment });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error fetching appointment' });
  }
});

// @desc    Create new appointment
// @route   POST /api/appointments
// @access  Private
router.post('/', protect, [
  body('appointmentDate').isISO8601().withMessage('Valid appointment date is required'),
  body('timeSlot').isIn(['09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00']).withMessage('Invalid time slot'),
  body('serviceType').notEmpty().withMessage('Service type is required'),
  body('vehicle.make').trim().notEmpty().withMessage('Vehicle make is required'),
  body('vehicle.model').trim().notEmpty().withMessage('Vehicle model is required'),
  body('vehicle.year').isInt({ min: 1900, max: new Date().getFullYear() + 1 }).withMessage('Valid year is required'),
  body('vehicle.licensePlate').trim().notEmpty().withMessage('License plate is required'),
  body('description').trim().notEmpty().withMessage('Description is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        message: 'Validation failed', 
        errors: errors.array() 
      });
    }

    const {
      appointmentDate,
      timeSlot,
      serviceType,
      vehicle,
      description,
      priority,
      estimatedDuration,
      guestCustomer,
      assignedEmployee
    } = req.body;

    // Check if appointment date is in the future
    const appointmentDateTime = new Date(appointmentDate);
    const now = new Date();
    
    if (appointmentDateTime <= now) {
      return res.status(400).json({ message: 'Appointment date must be in the future' });
    }

    // Determine if this is a guest appointment (admin booking for walk-in customer)
    const isGuestAppointment = guestCustomer && guestCustomer.name && req.user.role === 'admin';

    const appointment = await Appointment.create({
      customer: isGuestAppointment ? null : req.user.id,
      guestCustomer: isGuestAppointment ? guestCustomer : null,
      appointmentDate: appointmentDateTime,
      timeSlot,
      serviceType,
      vehicle,
      description,
      priority: priority || 'Medium',
      assignedEmployee: assignedEmployee || null,
      estimatedDuration: estimatedDuration || 60
    });

    const populatedAppointment = await Appointment.findById(appointment._id)
      .populate('customer', 'firstName lastName email phone');

    // Send appointment confirmation email
    try {
      let customerEmail, customerName;
      
      if (populatedAppointment.guestCustomer && populatedAppointment.guestCustomer.email) {
        // Guest customer
        customerEmail = populatedAppointment.guestCustomer.email;
        customerName = populatedAppointment.guestCustomer.name;
      } else if (populatedAppointment.customer && populatedAppointment.customer.email) {
        // Registered customer
        customerEmail = populatedAppointment.customer.email;
        customerName = `${populatedAppointment.customer.firstName} ${populatedAppointment.customer.lastName}`;
      }
      
      if (customerEmail) {
        await appointmentService.sendAppointmentConfirmation(
          customerEmail,
          customerName,
          {
            date: populatedAppointment.appointmentDate,
            time: populatedAppointment.timeSlot,
            serviceType: populatedAppointment.serviceType,
            vehicle: populatedAppointment.vehicle,
            notes: populatedAppointment.description
          }
        );
        console.log(`Appointment confirmation email sent to ${customerEmail}`);
      }
    } catch (emailError) {
      console.error('Failed to send appointment confirmation email:', emailError);
      // Don't fail the request if email fails
    }

    res.status(201).json({
      message: 'Appointment created successfully',
      appointment: populatedAppointment
    });
  } catch (error) {
    if (error.statusCode === 400) {
      return res.status(400).json({ message: error.message });
    }
    console.error(error);
    res.status(500).json({ message: 'Server error creating appointment' });
  }
});

// @desc    Update appointment
// @route   PUT /api/appointments/:id
// @access  Private
router.put('/:id', protect, async (req, res) => {
  try {
    const appointment = await Appointment.findById(req.params.id)
      .populate('customer', 'firstName lastName email phone');

    if (!appointment) {
      return res.status(404).json({ message: 'Appointment not found' });
    }

    // Customers can only update their own appointments
    if (req.user.role === 'customer' && appointment.customer._id.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Access denied' });
    }

    // Store original appointment details for email notification
    const originalAppointment = {
      date: appointment.appointmentDate,
      time: appointment.timeSlot,
      serviceType: appointment.serviceType,
      vehicle: appointment.vehicle,
      notes: appointment.description
    };

    // Check if date or time is being changed (rescheduling)
    const isRescheduled = (req.body.appointmentDate && req.body.appointmentDate !== appointment.appointmentDate.toISOString()) ||
                         (req.body.timeSlot && req.body.timeSlot !== appointment.timeSlot);

    // Admins can update any appointment
    if (req.user.role === 'admin') {
      // Validate assigned employee exists if provided
      if (req.body.assignedEmployee) {
        const employeeExists = await Employee.findById(req.body.assignedEmployee);
        if (!employeeExists) {
          return res.status(404).json({ message: 'Employee not found' });
        }
      }
    }

    // Update appointment fields
    const allowedUpdates = req.user.role === 'admin' 
      ? Object.keys(req.body) 
      : ['appointmentDate', 'timeSlot', 'serviceType', 'vehicle', 'description', 'priority'];

    allowedUpdates.forEach(key => {
      if (req.body[key] !== undefined) {
        appointment[key] = req.body[key];
      }
    });

    await appointment.save();

    const updatedAppointment = await Appointment.findById(appointment._id)
      .populate('customer', 'firstName lastName email phone')
      .populate('assignedEmployee', 'firstName lastName employeeId position');

    // Send rescheduling email if appointment was rescheduled
    if (isRescheduled && updatedAppointment.customer && updatedAppointment.customer.email) {
      try {
        const customerName = `${updatedAppointment.customer.firstName} ${updatedAppointment.customer.lastName}`;
        const newAppointment = {
          date: updatedAppointment.appointmentDate,
          time: updatedAppointment.timeSlot,
          serviceType: updatedAppointment.serviceType,
          vehicle: updatedAppointment.vehicle,
          notes: updatedAppointment.description
        };

        await appointmentService.sendAppointmentReschedule(
          updatedAppointment.customer.email,
          customerName,
          originalAppointment,
          newAppointment
        );
        console.log(`Appointment reschedule email sent to ${updatedAppointment.customer.email}`);
      } catch (emailError) {
        console.error('Error sending appointment reschedule email:', emailError);
        // Don't fail the update if email fails
      }
    }

    res.json({
      message: 'Appointment updated successfully',
      appointment: updatedAppointment
    });
  } catch (error) {
    if (error.statusCode === 400) {
      return res.status(400).json({ message: error.message });
    }
    console.error(error);
    res.status(500).json({ message: 'Server error updating appointment' });
  }
});

// @desc    Update appointment status
// @route   PUT /api/appointments/:id/status
// @access  Private/Admin
router.put('/:id/status', protect, admin, [
  body('status').isIn(['Scheduled', 'Confirmed', 'In Progress', 'Completed', 'Cancelled', 'No Show']).withMessage('Invalid status')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        message: 'Validation failed', 
        errors: errors.array() 
      });
    }

    const { status, note } = req.body;

    const appointment = await Appointment.findById(req.params.id);

    if (!appointment) {
      return res.status(404).json({ message: 'Appointment not found' });
    }

    appointment.status = status;

    // Add note if provided
    if (note) {
      appointment.notes.push({
        text: note,
        addedBy: `${req.user.firstName} ${req.user.lastName}`,
        addedAt: new Date()
      });
    }

    await appointment.save();

    const updatedAppointment = await Appointment.findById(appointment._id)
      .populate('customer', 'firstName lastName email phone')
      .populate('assignedEmployee', 'firstName lastName employeeId position');

    res.json({
      message: 'Appointment status updated successfully',
      appointment: updatedAppointment
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error updating appointment status' });
  }
});

// @desc    Get available time slots for a date
// @route   GET /api/appointments/available-slots/:date
// @access  Private
router.get('/available-slots/:date', protect, async (req, res) => {
  try {
    const date = new Date(req.params.date);
    const timeSlots = ['09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00'];
    
    const availableSlots = [];

    for (const slot of timeSlots) {
      const hour = parseInt(slot.split(':')[0]);
      const startOfHour = new Date(date.getFullYear(), date.getMonth(), date.getDate(), hour, 0, 0);
      const endOfHour = new Date(date.getFullYear(), date.getMonth(), date.getDate(), hour, 59, 59);
      
      const existingAppointments = await Appointment.countDocuments({
        appointmentDate: {
          $gte: startOfHour,
          $lte: endOfHour
        },
        status: { $nin: ['Cancelled', 'No Show'] }
      });
      
      if (existingAppointments < 3) {
        availableSlots.push({
          timeSlot: slot,
          available: 3 - existingAppointments
        });
      }
    }

    res.json({ availableSlots });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error fetching available slots' });
  }
});

// @desc    Cancel appointment
// @route   DELETE /api/appointments/:id
// @access  Private
router.delete('/:id', protect, async (req, res) => {
  try {
    const appointment = await Appointment.findById(req.params.id)
      .populate('customer', 'firstName lastName email phone');

    if (!appointment) {
      return res.status(404).json({ message: 'Appointment not found' });
    }

    // Customers can only cancel their own appointments
    if (req.user.role === 'customer' && appointment.customer._id.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Access denied' });
    }

    // Update status to cancelled instead of deleting
    appointment.status = 'Cancelled';
    await appointment.save();

    // Send cancellation email
    if (appointment.customer && appointment.customer.email) {
      try {
        const customerName = `${appointment.customer.firstName} ${appointment.customer.lastName}`;
        await appointmentService.sendAppointmentCancellation(
          appointment.customer.email,
          customerName,
          {
            date: appointment.appointmentDate,
            time: appointment.timeSlot,
            serviceType: appointment.serviceType,
            vehicle: appointment.vehicle,
            notes: appointment.description
          }
        );
        console.log(`Appointment cancellation email sent to ${appointment.customer.email}`);
      } catch (emailError) {
        console.error('Error sending appointment cancellation email:', emailError);
        // Don't fail the cancellation if email fails
      }
    }

    res.json({ message: 'Appointment cancelled successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error cancelling appointment' });
  }
});

module.exports = router;
