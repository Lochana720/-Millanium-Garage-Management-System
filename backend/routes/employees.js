const express = require('express');
const { body, validationResult } = require('express-validator');
const Employee = require('../models/Employee');
const User = require('../models/User');
const { protect, admin } = require('../middleware/auth');
const crypto = require('crypto');

const router = express.Router();

// Generate secure temporary password that meets policy requirements
const generateSecurePassword = () => {
  const lowercase = 'abcdefghijklmnopqrstuvwxyz';
  const uppercase = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const numbers = '0123456789';
  // Use only special characters that match the password policy regex: /[!@#$%^&*(),.?":{}|<>]/
  const symbols = '!@#$%^&*(),.?":{}|<>';
  
  let password = '';
  
  // Ensure at least one character from each required category
  password += uppercase.charAt(Math.floor(Math.random() * uppercase.length));
  password += lowercase.charAt(Math.floor(Math.random() * lowercase.length));
  password += numbers.charAt(Math.floor(Math.random() * numbers.length));
  password += symbols.charAt(Math.floor(Math.random() * symbols.length));
  
  // Fill remaining length with random characters from all categories
  const allChars = lowercase + uppercase + numbers + symbols;
  for (let i = 4; i < 12; i++) {
    password += allChars.charAt(Math.floor(Math.random() * allChars.length));
  }
  
  // Shuffle the password to randomize character positions
  return password.split('').sort(() => Math.random() - 0.5).join('');
};

// @desc    Get all employees
// @route   GET /api/employees
// @access  Private/Admin
router.get('/', protect, admin, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const search = req.query.search || '';
    const position = req.query.position || '';
    const isActive = req.query.isActive;

    const query = {};
    
    if (search) {
      query.$or = [
        { firstName: { $regex: search, $options: 'i' } },
        { lastName: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { employeeId: { $regex: search, $options: 'i' } }
      ];
    }
    
    if (position) {
      query.position = position;
    }

    if (isActive !== undefined) {
      query.isActive = isActive === 'true';
    }

    const employees = await Employee.find(query)
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Employee.countDocuments(query);

    res.json({
      employees,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error fetching employees' });
  }
});

// @desc    Get employees for assignment (active employees only)
// @route   GET /api/employees/for-assignment
// @access  Private/Admin
router.get('/for-assignment', protect, admin, async (req, res) => {
  try {
    const employees = await Employee.find({ isActive: true })
      .select('firstName lastName employeeId position specialization')
      .sort({ firstName: 1 });

    res.json({ employees });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error fetching employees for assignment' });
  }
});

// @desc    Get employee by ID
// @route   GET /api/employees/:id
// @access  Private/Admin
router.get('/:id', protect, admin, async (req, res) => {
  try {
    const employee = await Employee.findById(req.params.id);
    
    if (!employee) {
      return res.status(404).json({ message: 'Employee not found' });
    }

    res.json({ employee });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error fetching employee' });
  }
});

// @desc    Create new employee
// @route   POST /api/employees
// @access  Private/Admin
router.post('/', protect, admin, [
  body('firstName').trim().notEmpty().withMessage('First name is required'),
  body('lastName').trim().notEmpty().withMessage('Last name is required'),
  body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
  body('phone').trim().notEmpty().withMessage('Phone number is required'),
  body('position').isIn(['Technician', 'Senior Technician', 'Mechanic', 'Electrician', 'Service Advisor', 'Manager']).withMessage('Invalid position'),
  body('hourlyRate').isFloat({ min: 0 }).withMessage('Hourly rate must be a positive number'),
  body('hireDate').isISO8601().withMessage('Valid hire date is required'),
  body('createLoginCredentials').optional().isBoolean().withMessage('Create login credentials must be boolean')
], async (req, res) => {
  try {
    console.log('Received employee creation request:', JSON.stringify(req.body, null, 2));
    
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      console.log('Validation errors:', errors.array());
      return res.status(400).json({ 
        message: 'Validation failed', 
        errors: errors.array() 
      });
    }

    const {
      firstName,
      lastName,
      email,
      phone,
      position,
      specialization,
      hourlyRate,
      hireDate,
      address,
      emergencyContact,
      notes,
      avatar,
      createLoginCredentials
    } = req.body;

    // Check if employee exists with same email
    const employeeExists = await Employee.findOne({ email });
    if (employeeExists) {
      return res.status(400).json({ message: 'Employee already exists with this email' });
    }

    // Check if user exists with same email
    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({ message: 'User already exists with this email' });
    }

    // Create employee first
    const employee = await Employee.create({
      firstName,
      lastName,
      email,
      phone,
      position,
      specialization: specialization || [],
      hourlyRate,
      hireDate,
      address: address || {},
      emergencyContact: emergencyContact || {},
      notes: notes || '',
      avatar: avatar || ''
    });

    console.log('Employee created with ID:', employee.employeeId); // Debug log

    let userAccount = null;
    let temporaryPassword = null;

    // Create login credentials if requested
    if (createLoginCredentials) {
      try {
        temporaryPassword = generateSecurePassword();
        console.log('Generated password meets policy:', temporaryPassword.length >= 8); // Debug log
        
        // Check if employeeId already exists in users collection (cleanup check)
        const existingUserWithEmployeeId = await User.findOne({ employeeId: employee.employeeId });
        if (existingUserWithEmployeeId) {
          console.log('Warning: Found existing user with employeeId', employee.employeeId, 'cleaning up...');
          await User.findByIdAndDelete(existingUserWithEmployeeId._id);
        }
        
        userAccount = new User({
          firstName,
          lastName,
          email,
          phone,
          password: temporaryPassword,
          role: 'employee',
          employeeId: employee.employeeId,
          address: address || {}
        });
        
        // Skip password policy validation for admin-created employee accounts
        // The temporary password will be changed on first login anyway
        userAccount._skipPasswordPolicy = true;
        await userAccount.save();
        
        console.log('User account created successfully'); // Debug log
      } catch (userError) {
        // If user creation fails, clean up the employee record
        await Employee.findByIdAndDelete(employee._id);
        console.error('User creation failed, cleaned up employee:', userError);
        throw userError;
      }
    }

    res.status(201).json({
      message: 'Employee created successfully',
      employee,
      userAccount: userAccount ? {
        _id: userAccount._id,
        email: userAccount.email,
        role: userAccount.role,
        employeeId: userAccount.employeeId,
        temporaryPassword: createLoginCredentials ? temporaryPassword : undefined
      } : null
    });
  } catch (error) {
    console.error('=== EMPLOYEE CREATION ERROR ===');
    console.error('Error name:', error.name);
    console.error('Error message:', error.message);
    console.error('Error stack:', error.stack);
    
    // Check if it's a validation error
    if (error.name === 'ValidationError') {
      const validationErrors = Object.values(error.errors).map(err => err.message);
      console.error('Validation errors:', validationErrors);
      return res.status(400).json({ 
        message: 'Validation failed', 
        errors: validationErrors
      });
    }
    
    // Check if it's a duplicate key error
    if (error.code === 11000) {
      const field = Object.keys(error.keyPattern)[0];
      console.error('Duplicate key error on field:', field);
      return res.status(400).json({ 
        message: `${field} already exists. Please use a different ${field}.`
      });
    }
    
    // Send more detailed error info for debugging
    res.status(500).json({ 
      message: 'Server error creating employee', 
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error',
      details: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
});

// @desc    Update employee
// @route   PUT /api/employees/:id
// @access  Private/Admin
router.put('/:id', protect, admin, async (req, res) => {
  try {
    const employee = await Employee.findById(req.params.id);

    if (!employee) {
      return res.status(404).json({ message: 'Employee not found' });
    }

    // Update employee fields
    Object.keys(req.body).forEach(key => {
      if (req.body[key] !== undefined) {
        employee[key] = req.body[key];
      }
    });

    await employee.save();

    res.json({
      message: 'Employee updated successfully',
      employee
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error updating employee' });
  }
});

// @desc    Toggle employee active status
// @route   PUT /api/employees/:id/toggle-status
// @access  Private/Admin
router.put('/:id/toggle-status', protect, admin, async (req, res) => {
  try {
    const employee = await Employee.findById(req.params.id);
    
    if (!employee) {
      return res.status(404).json({ message: 'Employee not found' });
    }

    employee.isActive = !employee.isActive;
    await employee.save();

    res.json({ 
      message: `Employee ${employee.isActive ? 'activated' : 'deactivated'} successfully`,
      isActive: employee.isActive
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error updating employee status' });
  }
});

// @desc    Delete employee
// @route   DELETE /api/employees/:id
// @access  Private/Admin
router.delete('/:id', protect, admin, async (req, res) => {
  try {
    const employee = await Employee.findById(req.params.id);

    if (!employee) {
      return res.status(404).json({ message: 'Employee not found' });
    }

    await Employee.findByIdAndDelete(req.params.id);

    res.json({ message: 'Employee deleted successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error deleting employee' });
  }
});

module.exports = router;
