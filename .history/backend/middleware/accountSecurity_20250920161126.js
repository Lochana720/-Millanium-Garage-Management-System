const User = require('../models/User');
const rateLimit = require('express-rate-limit');

// Rate limiting for authentication endpoints
const createAuthRateLimit = (maxAttempts = 5, windowMinutes = 15) => {
  return rateLimit({
    windowMs: windowMinutes * 60 * 1000,
    max: maxAttempts,
    keyGenerator: (req) => {
      // Use email if provided, otherwise fall back to IP
      return req.body?.email || req.ip;
    },
    handler: (req, res) => {
      res.status(429).json({
        message: 'Too many authentication attempts',
        retryAfter: Math.round(windowMinutes * 60),
        details: 'Please try again later or contact support if you continue to have issues'
      });
    },
    standardHeaders: true,
    legacyHeaders: false,
    skipSuccessfulRequests: true // Don't count successful requests
  });
};

// Account lockout protection middleware
const accountLockoutProtection = async (req, res, next) => {
  try {
    const { email } = req.body;
    
    if (!email) {
      return res.status(400).json({ message: 'Email is required' });
    }
    
    // Find user by email
    const user = await User.findOne({ email: email.toLowerCase() });
    
    if (!user) {
      // Don't reveal if user exists or not
      return res.status(401).json({ message: 'Invalid credentials' });
    }
    
    // Check if account is locked
    if (user.isLocked) {
      const lockTimeRemaining = Math.ceil((user.accountSecurity.lockUntil - Date.now()) / (1000 * 60));
      return res.status(423).json({
        message: 'Account is temporarily locked due to too many failed login attempts',
        lockTimeRemaining: `${lockTimeRemaining} minutes`,
        details: 'Please try again later or contact support for assistance'
      });
    }
    
    // Check if account is deactivated
    if (!user.isActive) {
      return res.status(401).json({ 
        message: 'Account is deactivated',
        details: 'Please contact support for assistance'
      });
    }
    
    // Attach user to request for further processing
    req.user = user;
    next();
    
  } catch (error) {
    console.error('Account lockout protection error:', error);
    res.status(500).json({ message: 'Security check failed' });
  }
};

// Track login attempt (success or failure)
const trackLoginAttempt = (success = false) => {
  return async (req, res, next) => {
    try {
      if (!req.user) return next();
      
      const ip = req.ip || req.connection.remoteAddress || 'unknown';
      const userAgent = req.get('User-Agent') || 'unknown';
      
      if (success) {
        await req.user.resetLoginAttempts(ip, userAgent);
      } else {
        await req.user.incLoginAttempts(ip, userAgent);
      }
      
      next();
    } catch (error) {
      console.error('Login attempt tracking error:', error);
      // Don't block the request if tracking fails
      next();
    }
  };
};

// Suspicious activity detection
const detectSuspiciousActivity = async (req, res, next) => {
  try {
    const ip = req.ip || req.connection.remoteAddress;
    const userAgent = req.get('User-Agent');
    
    // Check for rapid login attempts from same IP
    const recentAttempts = await User.countDocuments({
      'accountSecurity.loginHistory.ip': ip,
      'accountSecurity.loginHistory.timestamp': {
        $gte: new Date(Date.now() - 10 * 60 * 1000) // Last 10 minutes
      },
      'accountSecurity.loginHistory.success': false
    });
    
    if (recentAttempts > 10) {
      return res.status(429).json({
        message: 'Suspicious activity detected',
        details: 'Too many failed login attempts from this location'
      });
    }
    
    // Log suspicious patterns (this could be expanded)
    if (recentAttempts > 5) {
      console.warn(`Suspicious activity detected from IP: ${ip}, Failed attempts: ${recentAttempts}`);
    }
    
    next();
  } catch (error) {
    console.error('Suspicious activity detection error:', error);
    next(); // Don't block legitimate requests
  }
};

// Password change validation middleware
const validatePasswordChange = async (req, res, next) => {
  try {
    const { newPassword, currentPassword } = req.body;
    
    if (!newPassword || !currentPassword) {
      return res.status(400).json({
        message: 'Both current and new passwords are required'
      });
    }
    
    // Get user with password field
    const user = await User.findById(req.user.id).select('+password');
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    // Verify current password
    const isCurrentPasswordValid = await user.comparePassword(currentPassword);
    if (!isCurrentPasswordValid) {
      return res.status(400).json({ message: 'Current password is incorrect' });
    }
    
    // Validate new password strength
    const validation = user.validatePasswordStrength(newPassword);
    if (!validation.isValid) {
      return res.status(400).json({
        message: 'Password does not meet security requirements',
        errors: validation.errors,
        requirements: validation.strength
      });
    }
    
    // Check if password is in history
    const isInHistory = await user.constructor.schema.methods.isPasswordInHistory?.call(
      user,
      newPassword,
      user.passwordHistory?.map(p => p.hash) || []
    );
    
    if (isInHistory) {
      return res.status(400).json({
        message: 'Password was recently used. Please choose a different password.'
      });
    }
    
    req.validatedUser = user;
    next();
    
  } catch (error) {
    console.error('Password validation error:', error);
    res.status(500).json({ message: 'Password validation failed' });
  }
};

// Admin account protection
const protectAdminAccount = async (req, res, next) => {
  try {
    if (req.user && req.user.role === 'admin') {
      // Additional security checks for admin accounts
      const ip = req.ip || req.connection.remoteAddress;
      
      // Log all admin actions
      console.log(`Admin action: ${req.method} ${req.path} by ${req.user.email} from ${ip}`);
      
      // Check for admin account lockout (stricter rules)
      if (req.user.accountSecurity?.failedLoginAttempts > 3) {
        return res.status(423).json({
          message: 'Admin account security lock activated',
          details: 'Contact system administrator'
        });
      }
    }
    
    next();
  } catch (error) {
    console.error('Admin protection error:', error);
    next();
  }
};

module.exports = {
  createAuthRateLimit,
  accountLockoutProtection,
  trackLoginAttempt,
  detectSuspiciousActivity,
  validatePasswordChange,
  protectAdminAccount
};