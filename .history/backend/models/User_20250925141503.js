const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const { validatePassword, isPasswordExpired, isPasswordInHistory } = require('../utils/passwordPolicy');

// Account lockout settings
const MAX_LOGIN_ATTEMPTS = 5;
const LOCK_TIME = 30 * 60 * 1000; // 30 minutes
const PASSWORD_HISTORY_LIMIT = 5;

const userSchema = new mongoose.Schema({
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
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: [8, 'Password must be at least 8 characters']
  },
  passwordHistory: [{
    hash: { type: String, required: true },
    createdAt: { type: Date, default: Date.now }
  }],
  passwordChangedAt: {
    type: Date,
    default: Date.now
  },
  passwordResetToken: {
    type: String
  },
  passwordResetExpires: {
    type: Date
  },
  accountSecurity: {
    failedLoginAttempts: { type: Number, default: 0 },
    lockUntil: { type: Date },
    lastFailedLogin: { type: Date },
    loginHistory: [{
      ip: String,
      userAgent: String,
      location: String,
      timestamp: { type: Date, default: Date.now },
      success: { type: Boolean, default: true }
    }],
    twoFactorEnabled: { type: Boolean, default: false },
    twoFactorSecret: { type: String },
    backupCodes: [String],
    securityQuestions: [{
      question: String,
      answer: String
    }]
  },
  phone: {
    type: String,
    required: [true, 'Phone number is required'],
    trim: true
  },
  address: {
    street: { type: String, trim: true },
    city: { type: String, trim: true },
    state: { type: String, trim: true },
    zipCode: { type: String, trim: true },
    country: { type: String, trim: true, default: 'Germany' }
  },
  role: {
    type: String,
    enum: ['customer', 'admin'],
    default: 'customer'
  },
  avatar: {
    type: String,
    default: ''
  },
  vehicles: [{
    make: { type: String, required: true },
    model: { type: String, required: true },
    year: { type: Number, required: true },
    licensePlate: { type: String, required: true },
    vin: { type: String },
    color: { type: String },
    mileage: { type: Number },
    notes: { type: String }
  }],
  isActive: {
    type: Boolean,
    default: true
  },
  lastLogin: {
    type: Date
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Hash password before saving and manage password history
userSchema.pre('save', async function(next) {
  // Only run when password is modified
  if (!this.isModified('password')) return next();

  // Validate password strength (expects plaintext)
  const userData = {
    firstName: this.firstName,
    lastName: this.lastName,
    email: this.email,
    phone: this.phone
  };

  const validation = validatePassword(this.password, userData);
  if (!validation.isValid) {
    const error = new Error(validation.errors.join('. '));
    error.name = 'ValidationError';
    return next(error);
  }

  // Ensure passwordHistory array exists
  if (!this.passwordHistory) this.passwordHistory = [];

  // Gather previous hashes to check against (include DB stored password if updating)
  const previousHashes = [];
  if (!this.isNew) {
    try {
      const Model = this.constructor;
      const existing = await Model.findById(this._id).select('password passwordHistory').lean();
      if (existing) {
        if (existing.password) previousHashes.push(existing.password);
        if (Array.isArray(existing.passwordHistory)) {
          existing.passwordHistory.forEach(p => { if (p && p.hash) previousHashes.push(p.hash); });
        }
      }
    } catch (err) {
      // If lookup fails, continue with whatever history we already have
      console.error('Error fetching existing password for history check:', err);
    }
  }

  // Also include any hashes already stored in this.passwordHistory
  if (Array.isArray(this.passwordHistory)) {
    this.passwordHistory.forEach(p => { if (p && p.hash) previousHashes.push(p.hash); });
  }

  // Check if new plaintext password matches any previous hashes
  const isInHistory = await isPasswordInHistory(this.password, previousHashes, bcrypt.compare);
  if (isInHistory) {
    const error = new Error('Password was recently used. Please choose a different password.');
    error.name = 'ValidationError';
    return next(error);
  }

  // Move the current persisted hashed password into history (if exists)
  if (!this.isNew) {
    try {
      const Model = this.constructor;
      const existing = await Model.findById(this._id).select('password').lean();
      if (existing && existing.password) {
        this.passwordHistory = this.passwordHistory || [];
        this.passwordHistory.unshift({ hash: existing.password, createdAt: new Date() });
      }
    } catch (err) {
      console.error('Error saving existing password to history:', err);
    }
  }

  // Limit password history
  if (this.passwordHistory.length > PASSWORD_HISTORY_LIMIT) {
    this.passwordHistory = this.passwordHistory.slice(0, PASSWORD_HISTORY_LIMIT);
  }

  // Hash the new plaintext password and set it
  const hashedPassword = await bcrypt.hash(this.password, 12);
  this.password = hashedPassword;
  this.passwordChangedAt = new Date();

  next();
});

// Compare password method
userSchema.methods.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

// Check if account is locked
userSchema.virtual('isLocked').get(function() {
  return !!(this.accountSecurity?.lockUntil && this.accountSecurity.lockUntil > Date.now());
});

// Increment failed login attempts
userSchema.methods.incLoginAttempts = function(ip, userAgent) {
  // Initialize accountSecurity if not exists
  if (!this.accountSecurity) {
    this.accountSecurity = {
      failedLoginAttempts: 0,
      loginHistory: []
    };
  }
  
  // Increment failed attempts
  this.accountSecurity.failedLoginAttempts += 1;
  this.accountSecurity.lastFailedLogin = new Date();
  
  // Add to login history
  this.accountSecurity.loginHistory.unshift({
    ip,
    userAgent,
    timestamp: new Date(),
    success: false
  });
  
  // Lock account if max attempts reached
  if (this.accountSecurity.failedLoginAttempts >= MAX_LOGIN_ATTEMPTS) {
    this.accountSecurity.lockUntil = new Date(Date.now() + LOCK_TIME);
  }
  
  // Keep only last 20 login attempts
  if (this.accountSecurity.loginHistory.length > 20) {
    this.accountSecurity.loginHistory = this.accountSecurity.loginHistory.slice(0, 20);
  }
  
  return this.save();
};

// Reset failed login attempts on successful login
userSchema.methods.resetLoginAttempts = function(ip, userAgent) {
  if (!this.accountSecurity) {
    this.accountSecurity = {
      failedLoginAttempts: 0,
      loginHistory: []
    };
  }
  
  this.accountSecurity.failedLoginAttempts = 0;
  this.accountSecurity.lockUntil = undefined;
  this.lastLogin = new Date();
  
  // Add successful login to history
  this.accountSecurity.loginHistory.unshift({
    ip,
    userAgent,
    timestamp: new Date(),
    success: true
  });
  
  // Keep only last 20 login attempts
  if (this.accountSecurity.loginHistory.length > 20) {
    this.accountSecurity.loginHistory = this.accountSecurity.loginHistory.slice(0, 20);
  }
  
  return this.save();
};

// Check if password needs to be changed
userSchema.methods.needsPasswordChange = function() {
  return isPasswordExpired(this.passwordChangedAt);
};

// Validate password strength
userSchema.methods.validatePasswordStrength = function(password) {
  const userData = {
    firstName: this.firstName,
    lastName: this.lastName,
    email: this.email,
    phone: this.phone
  };
  
  return validatePassword(password, userData);
};

// Generate password reset token
userSchema.methods.createPasswordResetToken = function() {
  const resetToken = crypto.randomBytes(32).toString('hex');
  
  this.passwordResetToken = crypto
    .createHash('sha256')
    .update(resetToken)
    .digest('hex');
  
  // Token expires in 10 minutes
  this.passwordResetExpires = Date.now() + 10 * 60 * 1000;
  
  return resetToken;
};

// Verify password reset token
userSchema.methods.verifyPasswordResetToken = function(token) {
  const hashedToken = crypto
    .createHash('sha256')
    .update(token)
    .digest('hex');
  
  return (
    this.passwordResetToken === hashedToken &&
    this.passwordResetExpires > Date.now()
  );
};

// Clear password reset token
userSchema.methods.clearPasswordResetToken = function() {
  this.passwordResetToken = undefined;
  this.passwordResetExpires = undefined;
};

// Ensure virtuals are included and hide sensitive fields when converting to JSON/Object
userSchema.set('toObject', { virtuals: true });
userSchema.set('toJSON', { 
  virtuals: true,
  transform: (doc, ret) => {
    delete ret.password;
    delete ret.passwordHistory;
    delete ret.passwordResetToken;
    delete ret.passwordResetExpires;
    delete ret.accountSecurity?.twoFactorSecret;
    return ret;
  }
});

module.exports = mongoose.model('User', userSchema);
