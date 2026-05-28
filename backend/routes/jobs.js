const express = require('express');
const { body, validationResult } = require('express-validator');
const Job = require('../models/Job');
const User = require('../models/User');
const Employee = require('../models/Employee');
const Inventory = require('../models/Inventory');
const { protect, admin, customerOrAdmin } = require('../middleware/auth');
const emailService = require('../services/EmailService');
const mongoose = require('mongoose');

const router = express.Router();

// @desc    Get employee's assigned jobs
// @route   GET /api/jobs/employee
// @access  Private/Employee
router.get('/employee', protect, async (req, res) => {
  try {
    if (req.user.role !== 'employee') {
      return res.status(403).json({ message: 'Access denied. Employee role required.' });
    }

    // Find employee record to get employee ObjectId
    const Employee = require('../models/Employee');
    const employee = await Employee.findOne({ email: req.user.email });
    
    if (!employee) {
      return res.status(404).json({ message: 'Employee record not found' });
    }

    const jobs = await Job.find({ assignedEmployee: employee._id })
      .populate('customer', 'firstName lastName email phone')
      .populate('assignedEmployee', 'firstName lastName employeeId position')
      .populate('createdBy', 'firstName lastName')
      .sort({ createdAt: -1 });

    res.json(jobs);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error fetching employee jobs' });
  }
});

// --- NEW ROUTE: Update employee job status and allocate items ---
// @desc    Employee updates job status, progress, notes, and allocates inventory
// @route   PATCH /api/jobs/employee/:id
// @access  Private/Employee
router.patch('/employee/:id', protect, async (req, res) => {
  const { id } = req.params;
  const { status, progressPercentage, employeeNotes, newAllocations } = req.body;

  console.log('=== EMPLOYEE JOB UPDATE ===');
  console.log('Job ID:', id);
  console.log('Received data:', { status, progressPercentage, employeeNotes, newAllocations: newAllocations?.length || 0 });

  // Check if the user is an employee
  if (req.user.role !== 'employee') {
    // This addresses a potential 403 error for non-employees
    return res.status(403).json({ message: 'Access denied. Employee role required for job updates.' });
  }

  const session = await mongoose.startSession();
  
  try {
    session.startTransaction();

    const job = await Job.findById(id).session(session);
    if (!job) {
      throw new Error('Job not found');
    }
    
    console.log('Current job progress:', job.progressPercentage);
    
    // Ensure the employee is assigned to the job before allowing update
    const employee = await Employee.findOne({ email: req.user.email }).session(session);
    if (!employee || job.assignedEmployee.toString() !== employee._id.toString()) {
        await session.abortTransaction();
        return res.status(403).json({ message: 'You are not authorized to update this job.' });
    }


    // Update standard job fields
    job.status = status;
    job.progressPercentage = progressPercentage;
    job.employeeNotes = employeeNotes;

    console.log('Updated job progress to:', job.progressPercentage);

    // Process new inventory allocations
    if (newAllocations && newAllocations.length > 0) {
      for (const alloc of newAllocations) {
        // Find inventory item by name (unique field is best)
        const inventoryItem = await Inventory.findOne({ name: alloc.itemName }).session(session);

        if (!inventoryItem) {
          throw new Error(`Item "${alloc.itemName}" not found in inventory.`);
        }

        // Stock check
        if (inventoryItem.stock.currentQuantity < alloc.quantity) {
          throw new Error(`Insufficient stock for ${alloc.itemName}. Only ${inventoryItem.stock.currentQuantity} available.`);
        }

        // Trigger low-stock email
        const originalQuantity = inventoryItem.stock.currentQuantity;
        
        // DECREMENT STOCK
        inventoryItem.stock.currentQuantity -= alloc.quantity;
        
        // Check if the stock has just crossed the low-stock threshold (<= 10)
        if (originalQuantity > 10 && inventoryItem.stock.currentQuantity <= 10) {
          try {
            const adminEmail = process.env.ADMIN_EMAIL;
            if (adminEmail) {
                console.log(`Item '${inventoryItem.name}' stock is low (${inventoryItem.stock.currentQuantity}) due to employee allocation. Triggering alert.`);
                
                // Call the low-stock alert function
                emailService.sendLowStockAlert(adminEmail, {
                    name: inventoryItem.name,
                    partNumber: inventoryItem.partNumber,
                    currentQuantity: inventoryItem.stock.currentQuantity,
                    unit: inventoryItem.stock.unit
                });
            } else {
                console.warn('ADMIN_EMAIL not set in .env. Skipping low stock alert.');
            }
          } catch (emailError) {
            console.error('Failed to send low stock alert email, but continuing with transaction:', emailError);
          }
        }
        
        // Add usage history record
        inventoryItem.usageHistory.unshift({
            quantity: alloc.quantity,
            jobNumber: job.jobNumber,
            usedBy: `${req.user.firstName} ${req.user.lastName}`, // Assuming user info is available
            reason: 'Allocated to job'
        });

        await inventoryItem.save({ session });
        
        // ADD ALLOCATION TO JOB
        job.allocatedItems.push({
          category: alloc.category,
          itemName: alloc.itemName,
          quantity: alloc.quantity,
        });
      }
      job.markModified('allocatedItems');
    }

    await job.save({ session });
    
    console.log('Job saved successfully. Final progress:', job.progressPercentage);
    
    // Commit if all inventory and job updates succeeded
    await session.commitTransaction();
    
    console.log('✓ Transaction committed successfully');
    
    res.status(200).json({ message: 'Job and inventory updated successfully', job });

  } catch (error) {
    // Rollback if any step failed (e.g., stock check, save error)
    await session.abortTransaction();
    console.error('Job/Inventory Transaction Aborted:', error.message);
    res.status(400).json({ message: error.message || 'Failed to update job due to transaction error.' });
  } finally {
    session.endSession();
  }
});

// --- NEW ROUTE: Delete allocated item and return to inventory ---
// @desc    Employee deletes an allocated item from a job
// @route   DELETE /api/jobs/employee/:jobId/allocations/:allocationId
// @access  Private/Employee
router.delete('/employee/:jobId/allocations/:allocationId', protect, async (req, res) => {
  const { jobId, allocationId } = req.params;

  if (req.user.role !== 'employee') {
    return res.status(403).json({ message: 'Access denied. Employee role required.' });
  }

  const session = await mongoose.startSession();
  try {
    session.startTransaction();

    const job = await Job.findById(jobId).session(session);
    if (!job) {
      throw new Error('Job not found.');
    }

    // Authorization check
    const employee = await Employee.findOne({ email: req.user.email }).session(session);
    if (!employee || !job.assignedEmployee || job.assignedEmployee.toString() !== employee._id.toString()) {
      throw new Error('You are not authorized to modify this job.');
    }

    // Find the specific allocated item in the job's array
    const allocationToRemove = job.allocatedItems.id(allocationId);
    if (!allocationToRemove) {
      throw new Error('Allocated item not found on this job.');
    }

    // Find the corresponding inventory item
    const inventoryItem = await Inventory.findOne({ name: allocationToRemove.itemName }).session(session);
    if (!inventoryItem) {
      // If the original item was deleted from inventory, we should still allow removal from the job
      console.warn(`Inventory item "${allocationToRemove.itemName}" not found while returning stock from job ${job.jobNumber}. It might have been deleted. Proceeding to remove from job only.`);
    } else {
      // Return the quantity to the inventory
      inventoryItem.stock.currentQuantity += allocationToRemove.quantity;

      // Add a usage history record for traceability
      inventoryItem.usageHistory.unshift({
        quantity: allocationToRemove.quantity,
        jobNumber: job.jobNumber,
        usedBy: `${req.user.firstName} ${req.user.lastName}`,
        reason: 'Returned to stock from job',
      });
      await inventoryItem.save({ session });
    }
    
    // Remove the item from the job's allocatedItems array
    job.allocatedItems.pull({ _id: allocationId });
    await job.save({ session });
    
    await session.commitTransaction();
    res.status(200).json({ message: 'Item removed and stock updated successfully.' });

  } catch (error) {
    await session.abortTransaction();
    console.error('Failed to remove allocated item:', error.message);
    res.status(400).json({ message: error.message || 'Failed to remove item.' });
  } finally {
    session.endSession();
  }
});

// @desc    Get customer's jobs
// @route   GET /api/jobs/customer
// @access  Private/Customer
router.get('/customer', protect, customerOrAdmin, async (req, res) => {
  try {
    const jobs = await Job.find({ customer: req.user.id })
      .populate('assignedEmployee', 'firstName lastName position')
      .sort({ createdAt: -1 });

    res.json(jobs);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error fetching customer jobs' });
  }
});

// @desc    Get all jobs
// @route   GET /api/jobs
// @access  Private
router.get('/', protect, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const status = req.query.status || '';
    const search = req.query.search || '';
    const priority = req.query.priority || '';

    let query = {};

    // If user is customer, only show their jobs
    if (req.user.role === 'customer') {
      query.customer = req.user.id;
    }

    if (status) {
      query.status = status;
    }

    if (priority) {
      query.priority = priority;
    }

    if (search) {
      query.$or = [
        { jobNumber: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { 'vehicle.make': { $regex: search, $options: 'i' } },
        { 'vehicle.model': { $regex: search, $options: 'i' } },
        { 'vehicle.licensePlate': { $regex: search, $options: 'i' } },
        { 'customerInfo.firstName': { $regex: search, $options: 'i' } },
        { 'customerInfo.lastName': { $regex: search, $options: 'i' } }
      ];
    }

    const jobs = await Job.find(query)
      .populate('customer', 'firstName lastName email phone')
      .populate('assignedEmployee', 'firstName lastName employeeId position')
      .populate('createdBy', 'firstName lastName')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    // Fetch invoice status for each job
    const { Invoice } = require('../models/Payment');
    console.log('=== FETCHING INVOICES FOR JOBS ===');
    console.log('Total jobs to check:', jobs.length);
    
    const jobsWithInvoices = await Promise.all(jobs.map(async (job) => {
      const jobObj = job.toObject();
      try {
        const invoice = await Invoice.findOne({ job: job._id });
        console.log(`Job ${job.jobNumber} (${job._id}):`, invoice ? `Invoice found - Status: ${invoice.status}` : 'No invoice');
        if (invoice) {
          jobObj.invoice = {
            _id: invoice._id,
            status: invoice.status,
            totalAmount: invoice.totalAmount,
            paidAmount: invoice.paidAmount,
            balanceAmount: invoice.balanceAmount
          };
        }
      } catch (err) {
        console.error(`Error fetching invoice for job ${job._id}:`, err);
      }
      return jobObj;
    }));

    const total = await Job.countDocuments(query);

    res.json({
      jobs: jobsWithInvoices,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error fetching jobs' });
  }
});

// @desc    Get job by ID
// @route   GET /api/jobs/:id
// @access  Private
router.get('/:id', protect, customerOrAdmin, async (req, res) => {
  try {
    const job = await Job.findById(req.params.id)
      .populate('customer', 'firstName lastName email phone address vehicles')
      .populate('assignedEmployee', 'firstName lastName employeeId position specialization')
      .populate('createdBy', 'firstName lastName');

    if (!job) {
      return res.status(404).json({ message: 'Job not found' });
    }

    // If user is customer, ensure they can only see their own jobs
    if (req.user.role === 'customer' && job.customer && job.customer._id.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Access denied' });
    }

    res.json({ job });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error fetching job' });
  }
});

// @desc    Create new job
// @route   POST /api/jobs
// @access  Private/Admin
router.post('/', protect, admin, [
  body('vehicle.make').trim().notEmpty().withMessage('Vehicle make is required'),
  body('vehicle.model').trim().notEmpty().withMessage('Vehicle model is required'),
  body('vehicle.year').isInt({ min: 1900, max: new Date().getFullYear() + 1 }).withMessage('Valid year is required'),
  body('vehicle.licensePlate').trim().notEmpty().withMessage('License plate is required'),
  body('serviceType').notEmpty().withMessage('Service type is required'),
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
      customer,
      customerInfo,
      vehicle,
      serviceType,
      description,
      priority,
      assignedEmployee,
      estimatedCost,
      laborHours,
      estimatedCompletionDate
    } = req.body;

    // Validate customer exists if customer ID is provided
    if (customer) {
      const customerExists = await User.findById(customer);
      if (!customerExists) {
        return res.status(404).json({ message: 'Customer not found' });
      }
    }

    // Validate assigned employee exists if provided
    if (assignedEmployee) {
      const employeeExists = await Employee.findById(assignedEmployee);
      if (!employeeExists) {
        return res.status(404).json({ message: 'Employee not found' });
      }
    }

    // Auto-add vehicle to customer's profile if customer is selected and vehicle info provided
    let vehicleAddedMessage = '';
    if (customer && vehicle) {
      try {
        console.log('Auto-adding vehicle to customer profile...');
        console.log('Customer ID:', customer);
        console.log('Vehicle data:', vehicle);
        
        const customerUser = await User.findById(customer);
        if (customerUser) {
          console.log('Customer found:', customerUser.firstName, customerUser.lastName);
          console.log('Current vehicles count:', customerUser.vehicles.length);
          
          // Check if vehicle already exists for this customer
          const existingVehicle = customerUser.vehicles.find(v => 
            v.licensePlate.toLowerCase().trim() === vehicle.licensePlate.toLowerCase().trim() ||
            (v.make.toLowerCase().trim() === vehicle.make.toLowerCase().trim() && 
             v.model.toLowerCase().trim() === vehicle.model.toLowerCase().trim() && 
             v.year === vehicle.year)
          );

          // If vehicle doesn't exist, add it to customer's profile
          if (!existingVehicle) {
            customerUser.vehicles.push({
              make: vehicle.make.trim(),
              model: vehicle.model.trim(),
              year: parseInt(vehicle.year),
              licensePlate: vehicle.licensePlate.trim().toUpperCase(),
              vin: vehicle.vin ? vehicle.vin.trim() : '',
              mileage: vehicle.mileage ? parseInt(vehicle.mileage) : 0,
              notes: `Added automatically from job creation on ${new Date().toLocaleDateString()}`
            });
            await customerUser.save();
            console.log(`✅ Vehicle ${vehicle.make} ${vehicle.model} (${vehicle.licensePlate}) added to customer ${customerUser.firstName} ${customerUser.lastName}`);
            console.log('New vehicles count:', customerUser.vehicles.length);
            vehicleAddedMessage = `. Vehicle ${vehicle.make} ${vehicle.model} (${vehicle.licensePlate}) has been automatically added to ${customerUser.firstName} ${customerUser.lastName}'s profile.`;
          } else {
            console.log(`ℹ️ Vehicle ${vehicle.make} ${vehicle.model} (${vehicle.licensePlate}) already exists for customer ${customerUser.firstName} ${customerUser.lastName}`);
          }
        } else {
          console.log('❌ Customer not found with ID:', customer);
        }
      } catch (vehicleError) {
        console.error('❌ Error adding vehicle to customer profile:', vehicleError);
        // Don't fail the job creation if vehicle addition fails
      }
    }

    const job = await Job.create({
      customer: customer || null,
      customerInfo: customerInfo || {},
      vehicle,
      serviceType,
      description,
      priority: priority || 'Medium',
      assignedEmployee: assignedEmployee || null,
      estimatedCost: estimatedCost || { labor: 0, parts: 0, total: 0 },
      laborHours: laborHours || { estimated: 0, actual: 0 },
      estimatedCompletionDate,
      createdBy: req.user.id
    });

    const populatedJob = await Job.findById(job._id)
      .populate('customer', 'firstName lastName email phone')
      .populate('assignedEmployee', 'firstName lastName employeeId position')
      .populate('createdBy', 'firstName lastName');

    // Send job creation notification email to customer
    try {
      if (populatedJob.customer && populatedJob.customer.email) {
        const customerName = `${populatedJob.customer.firstName} ${populatedJob.customer.lastName}`;
        await emailService.sendJobCreationNotification(
          populatedJob.customer.email,
          customerName,
          {
            jobNumber: populatedJob.jobNumber,
            status: populatedJob.status,
            vehicle: populatedJob.vehicle,
            serviceType: populatedJob.serviceType,
            description: populatedJob.description,
            priority: populatedJob.priority,
            estimatedCompletionDate: populatedJob.estimatedCompletionDate,
            assignedEmployee: populatedJob.assignedEmployee
          }
        );
        console.log(`Job creation email sent to ${populatedJob.customer.email}`);
      }
    } catch (emailError) {
      console.error('Failed to send job creation email:', emailError);
      // Don't fail the request if email fails
    }

    res.status(201).json({
      message: 'Job created successfully' + vehicleAddedMessage,
      job: populatedJob
    });
  } catch (error) {
    console.error('Job creation error:', error);
    console.error('Error details:', {
      message: error.message,
      stack: error.stack,
      code: error.code,
      name: error.name
    });
    
    // Provide more specific error messages
    if (error.code === 11000) {
      return res.status(400).json({ 
        message: 'Duplicate job number error. Please try again.',
        error: 'Duplicate key error'
      });
    }
    
    if (error.name === 'ValidationError') {
      const validationErrors = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({ 
        message: 'Validation failed',
        errors: validationErrors
      });
    }
    
    res.status(500).json({ 
      message: 'Server error creating job',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// @desc    Update job
// @route   PUT /api/jobs/:id
// @access  Private/Admin
router.put('/:id', protect, admin, async (req, res) => {
  try {
    const job = await Job.findById(req.params.id);

    if (!job) {
      return res.status(404).json({ message: 'Job not found' });
    }

    // Validate assigned employee exists if provided
    if (req.body.assignedEmployee) {
      const employeeExists = await Employee.findById(req.body.assignedEmployee);
      if (!employeeExists) {
        return res.status(404).json({ message: 'Employee not found' });
      }
    }

    // Update job fields
    Object.keys(req.body).forEach(key => {
      if (req.body[key] !== undefined) {
        // Handle empty strings for ObjectId fields
        if (key === 'assignedEmployee' && req.body[key] === '') {
          job[key] = null;
        } else {
          job[key] = req.body[key];
        }
      }
    });

    await job.save();

    const updatedJob = await Job.findById(job._id)
      .populate('customer', 'firstName lastName email phone')
      .populate('assignedEmployee', 'firstName lastName employeeId position')
      .populate('createdBy', 'firstName lastName');

    res.json({
      message: 'Job updated successfully',
      job: updatedJob
    });
  } catch (error) {
    console.error('Error updating job:', error);
    res.status(500).json({ message: 'Server error updating job' });
  }
});

// @desc    Update job status
// @route   PUT /api/jobs/:id/status
// @access  Private/Admin
router.put('/:id/status', protect, admin, [
  body('status').isIn(['Pending', 'In Progress', 'Waiting for Parts', 'Quality Check', 'Completed', 'Delivered', 'Cancelled']).withMessage('Invalid status')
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

    const job = await Job.findById(req.params.id);

    if (!job) {
      return res.status(404).json({ message: 'Job not found' });
    }

    job.status = status;

    // Add completion date if status is completed or delivered
    if (status === 'Completed' || status === 'Delivered') {
      job.actualCompletionDate = new Date();
    }

    // Add note if provided
    if (note) {
      job.notes.push({
        text: note,
        addedBy: `${req.user.firstName} ${req.user.lastName}`,
        addedAt: new Date(),
        isVisibleToCustomer: true
      });
    }

    await job.save();

    const updatedJob = await Job.findById(job._id)
      .populate('customer', 'firstName lastName email phone')
      .populate('assignedEmployee', 'firstName lastName employeeId position');

    // Send email notification to customer about job status update
    try {
      if (updatedJob.customer && updatedJob.customer.email) {
        const customerName = `${updatedJob.customer.firstName} ${updatedJob.customer.lastName}`;
        await emailService.sendJobStatusUpdate(
          updatedJob.customer.email,
          customerName,
          {
            jobNumber: updatedJob.jobNumber,
            status: updatedJob.status,
            vehicle: updatedJob.vehicle,
            serviceType: updatedJob.serviceType,
            description: updatedJob.description,
            estimatedCompletionDate: updatedJob.estimatedCompletionDate
          }
        );
        console.log(`Job status update email sent to ${updatedJob.customer.email}`);
      }
    } catch (emailError) {
      console.error('Failed to send job status update email:', emailError);
      // Don't fail the request if email fails
    }

    res.json({
      message: 'Job status updated successfully',
      job: updatedJob
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error updating job status' });
  }
});

// @desc    Update job status by employee
// @route   PUT /api/jobs/:id/employee-status
// @access  Private/Employee
router.put('/:id/employee-status', protect, [
  body('status').isIn(['Pending', 'In Progress', 'Waiting for Parts', 'Quality Check', 'Completed']).withMessage('Invalid status'),
  body('progressPercentage').optional().isInt({ min: 0, max: 100 }).withMessage('Progress percentage must be between 0 and 100')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        message: 'Validation failed', 
        errors: errors.array() 
      });
    }

    // Only employees can use this endpoint
    if (req.user.role !== 'employee') {
      return res.status(403).json({ message: 'Access denied. Employee role required.' });
    }

    const { status, progressPercentage, employeeNotes } = req.body;

    const job = await Job.findById(req.params.id);

    if (!job) {
      return res.status(404).json({ message: 'Job not found' });
    }

    // Find employee record to verify assignment
    const Employee = require('../models/Employee');
    const employee = await Employee.findOne({ email: req.user.email });
    
    if (!employee) {
      return res.status(404).json({ message: 'Employee record not found' });
    }

    // Check if the job is assigned to this employee
    if (!job.assignedEmployee || job.assignedEmployee.toString() !== employee._id.toString()) {
      return res.status(403).json({ message: 'You can only update jobs assigned to you' });
    }

    // Update job fields
    job.status = status;
    if (progressPercentage !== undefined) {
      job.progressPercentage = progressPercentage;
    }

    // Add completion date if status is completed
    if (status === 'Completed') {
      job.actualCompletionDate = new Date();
    }

    // Add employee notes if provided
    if (employeeNotes) {
      job.employeeNotes = employeeNotes;
      
      // Also add as a general note for tracking
      job.notes.push({
        text: `Employee Update: ${employeeNotes}`,
        addedBy: `${employee.firstName} ${employee.lastName}`,
        addedAt: new Date(),
        isVisibleToCustomer: false
      });
    }

    await job.save();

    const updatedJob = await Job.findById(job._id)
      .populate('customer', 'firstName lastName email phone')
      .populate('assignedEmployee', 'firstName lastName employeeId position');

    // Send email notification to customer about job status update
    try {
      if (updatedJob.customer && updatedJob.customer.email && status === 'Completed') {
        const customerName = `${updatedJob.customer.firstName} ${updatedJob.customer.lastName}`;
        await emailService.sendJobStatusUpdate(
          updatedJob.customer.email,
          customerName,
          {
            jobNumber: updatedJob.jobNumber,
            status: updatedJob.status,
            vehicle: updatedJob.vehicle,
            serviceType: updatedJob.serviceType,
            description: updatedJob.description,
            estimatedCompletionDate: updatedJob.estimatedCompletionDate
          }
        );
        console.log(`Job completion email sent to ${updatedJob.customer.email}`);
      }
    } catch (emailError) {
      console.error('Failed to send job status update email:', emailError);
      // Don't fail the request if email fails
    }

    res.json({
      message: 'Job updated successfully',
      job: updatedJob
    });
  } catch (error) {
    console.error('Error updating job status by employee:', error);
    res.status(500).json({ message: 'Server error updating job status' });
  }
});

// @desc    Add note to job
// @route   POST /api/jobs/:id/notes
// @access  Private/Admin
router.post('/:id/notes', protect, admin, [
  body('text').trim().notEmpty().withMessage('Note text is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        message: 'Validation failed', 
        errors: errors.array() 
      });
    }

    const { text, isVisibleToCustomer = true } = req.body;

    const job = await Job.findById(req.params.id);

    if (!job) {
      return res.status(404).json({ message: 'Job not found' });
    }

    job.notes.push({
      text,
      addedBy: `${req.user.firstName} ${req.user.lastName}`,
      addedAt: new Date(),
      isVisibleToCustomer
    });

    await job.save();

    res.json({
      message: 'Note added successfully',
      note: job.notes[job.notes.length - 1]
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error adding note' });
  }
});

// @desc    Add parts to job
// @route   POST /api/jobs/:id/parts
// @access  Private/Admin
router.post('/:id/parts', protect, admin, [
  body('name').trim().notEmpty().withMessage('Part name is required'),
  body('quantity').isInt({ min: 1 }).withMessage('Quantity must be at least 1'),
  body('unitPrice').isFloat({ min: 0 }).withMessage('Unit price must be a positive number')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        message: 'Validation failed', 
        errors: errors.array() 
      });
    }

    const job = await Job.findById(req.params.id);

    if (!job) {
      return res.status(404).json({ message: 'Job not found' });
    }

    const part = {
      name: req.body.name,
      partNumber: req.body.partNumber || '',
      quantity: req.body.quantity,
      unitPrice: req.body.unitPrice,
      supplier: req.body.supplier || ''
    };

    job.partsUsed.push(part);

    // Recalculate parts cost
    job.actualCost.parts = job.partsUsed.reduce((total, part) => {
      return total + (part.quantity * part.unitPrice);
    }, 0);

    await job.save();

    res.json({
      message: 'Part added successfully',
      part: job.partsUsed[job.partsUsed.length - 1]
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error adding part' });
  }
});

// @desc    Delete job
// @route   DELETE /api/jobs/:id
// @access  Private/Admin
router.delete('/:id', protect, admin, async (req, res) => {
  try {
    const job = await Job.findById(req.params.id);

    if (!job) {
      return res.status(404).json({ message: 'Job not found' });
    }

    await Job.findByIdAndDelete(req.params.id);

    res.json({ message: 'Job deleted successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error deleting job' });
  }
});

module.exports = router;
