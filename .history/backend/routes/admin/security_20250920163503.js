const express = require('express');
const { body, validationResult } = require('express-validator');
const User = require('../../models/User');
const { protect, admin } = require('../../middleware/auth');
const { analyzeRequestLocation, formatLocation } = require('../../utils/geoLocation');

const router = express.Router();

// @desc    Get security dashboard metrics
// @route   GET /api/admin/security/dashboard
// @access  Private/Admin
router.get('/dashboard', protect, admin, async (req, res) => {
  try {
    const now = new Date();
    const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);
    const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    // Count locked accounts
    const lockedAccounts = await User.countDocuments({
      'accountSecurity.lockUntil': { $gt: now }
    });

    // Count accounts with recent failed attempts
    const accountsWithFailedAttempts = await User.countDocuments({
      'accountSecurity.failedLoginAttempts': { $gt: 0 }
    });

    // Get recent security events
    const recentFailedAttempts = await User.aggregate([
      {
        $match: {
          'accountSecurity.loginHistory.timestamp': { $gte: oneDayAgo },
          'accountSecurity.loginHistory.success': false
        }
      },
      {
        $unwind: '$accountSecurity.loginHistory'
      },
      {
        $match: {
          'accountSecurity.loginHistory.timestamp': { $gte: oneDayAgo },
          'accountSecurity.loginHistory.success': false
        }
      },
      {
        $group: {
          _id: '$accountSecurity.loginHistory.ip',
          count: { $sum: 1 },
          lastAttempt: { $max: '$accountSecurity.loginHistory.timestamp' },
          userAgent: { $last: '$accountSecurity.loginHistory.userAgent' },
          location: { $last: '$accountSecurity.loginHistory.location' }
        }
      },
      {
        $sort: { count: -1 }
      },
      {
        $limit: 10
      }
    ]);

    // Get login attempt trends (hourly for last 24 hours)
    const loginTrends = await User.aggregate([
      {
        $unwind: '$accountSecurity.loginHistory'
      },
      {
        $match: {
          'accountSecurity.loginHistory.timestamp': { $gte: oneDayAgo }
        }
      },
      {
        $group: {
          _id: {
            hour: { $hour: '$accountSecurity.loginHistory.timestamp' },
            success: '$accountSecurity.loginHistory.success'
          },
          count: { $sum: 1 }
        }
      },
      {
        $sort: { '_id.hour': 1 }
      }
    ]);

    // Get geographic distribution
    const geoDistribution = await User.aggregate([
      {
        $unwind: '$accountSecurity.loginHistory'
      },
      {
        $match: {
          'accountSecurity.loginHistory.timestamp': { $gte: oneWeekAgo }
        }
      },
      {
        $group: {
          _id: '$accountSecurity.loginHistory.location.country',
          attempts: { $sum: 1 },
          failedAttempts: {
            $sum: {
              $cond: ['$accountSecurity.loginHistory.success', 0, 1]
            }
          }
        }
      },
      {
        $sort: { attempts: -1 }
      },
      {
        $limit: 10
      }
    ]);

    res.json({
      overview: {
        lockedAccounts,
        accountsWithFailedAttempts,
        totalUsers: await User.countDocuments({ isActive: true })
      },
      recentActivity: {
        topAttackingIPs: recentFailedAttempts,
        loginTrends,
        geoDistribution
      },
      timeRange: {
        from: oneDayAgo,
        to: now
      }
    });

  } catch (error) {
    console.error('Security dashboard error:', error);
    res.status(500).json({ message: 'Error fetching security metrics' });
  }
});

// @desc    Get locked accounts
// @route   GET /api/admin/security/locked-accounts
// @access  Private/Admin
router.get('/locked-accounts', protect, admin, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const now = new Date();

    const lockedUsers = await User.find({
      'accountSecurity.lockUntil': { $gt: now }
    })
    .select('firstName lastName email accountSecurity.lockUntil accountSecurity.failedLoginAttempts accountSecurity.lastFailedLogin')
    .sort({ 'accountSecurity.lockUntil': -1 })
    .limit(limit * 1)
    .skip((page - 1) * limit);

    const totalLocked = await User.countDocuments({
      'accountSecurity.lockUntil': { $gt: now }
    });

    const lockedAccountsData = lockedUsers.map(user => ({
      id: user._id,
      name: `${user.firstName} ${user.lastName}`,
      email: user.email,
      lockUntil: user.accountSecurity?.lockUntil,
      failedAttempts: user.accountSecurity?.failedLoginAttempts || 0,
      lastFailedLogin: user.accountSecurity?.lastFailedLogin,
      timeRemaining: Math.max(0, Math.ceil((user.accountSecurity?.lockUntil - now) / (1000 * 60))) // minutes
    }));

    res.json({
      accounts: lockedAccountsData,
      totalPages: Math.ceil(totalLocked / limit),
      currentPage: page,
      total: totalLocked
    });

  } catch (error) {
    console.error('Locked accounts fetch error:', error);
    res.status(500).json({ message: 'Error fetching locked accounts' });
  }
});

// @desc    Unlock user account
// @route   POST /api/admin/security/unlock-account
// @access  Private/Admin
router.post('/unlock-account', protect, admin, [
  body('userId').notEmpty().withMessage('User ID is required'),
  body('reason').optional().isLength({ max: 200 }).withMessage('Reason cannot exceed 200 characters')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { userId, reason = 'Admin unlock' } = req.body;

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Check if account is actually locked
    const isLocked = user.accountSecurity?.lockUntil && user.accountSecurity.lockUntil > new Date();
    
    if (!isLocked) {
      return res.status(400).json({ message: 'Account is not currently locked' });
    }

    // Unlock the account
    if (!user.accountSecurity) {
      user.accountSecurity = {};
    }
    
    user.accountSecurity.failedLoginAttempts = 0;
    user.accountSecurity.lockUntil = undefined;
    
    // Add unlock event to login history
    if (!user.accountSecurity.loginHistory) {
      user.accountSecurity.loginHistory = [];
    }
    
    const locationData = analyzeRequestLocation(req);
    
    user.accountSecurity.loginHistory.unshift({
      ip: locationData.ip,
      userAgent: `ADMIN_UNLOCK by ${req.user.email}`,
      location: locationData.location,
      timestamp: new Date(),
      success: true,
      action: 'admin_unlock',
      reason
    });

    await user.save();

    // Log admin action
    console.log(`Account unlocked by admin: ${req.user.email} unlocked ${user.email} - Reason: ${reason}`);

    res.json({
      message: 'Account unlocked successfully',
      user: {
        id: user._id,
        name: `${user.firstName} ${user.lastName}`,
        email: user.email
      },
      unlockedBy: req.user.email,
      reason,
      timestamp: new Date()
    });

  } catch (error) {
    console.error('Account unlock error:', error);
    res.status(500).json({ message: 'Error unlocking account' });
  }
});

// @desc    Bulk unlock accounts
// @route   POST /api/admin/security/bulk-unlock
// @access  Private/Admin
router.post('/bulk-unlock', protect, admin, [
  body('userIds').isArray({ min: 1 }).withMessage('At least one user ID is required'),
  body('reason').optional().isLength({ max: 200 }).withMessage('Reason cannot exceed 200 characters')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { userIds, reason = 'Admin bulk unlock' } = req.body;
    const results = [];
    let successCount = 0;
    let errorCount = 0;

    for (const userId of userIds) {
      try {
        const user = await User.findById(userId);
        
        if (!user) {
          results.push({
            userId,
            success: false,
            error: 'User not found'
          });
          errorCount++;
          continue;
        }

        // Check if account is locked
        const isLocked = user.accountSecurity?.lockUntil && user.accountSecurity.lockUntil > new Date();
        
        if (!isLocked) {
          results.push({
            userId,
            email: user.email,
            success: false,
            error: 'Account is not locked'
          });
          errorCount++;
          continue;
        }

        // Unlock the account
        if (!user.accountSecurity) {
          user.accountSecurity = {};
        }
        
        user.accountSecurity.failedLoginAttempts = 0;
        user.accountSecurity.lockUntil = undefined;
        
        // Add unlock event to login history
        if (!user.accountSecurity.loginHistory) {
          user.accountSecurity.loginHistory = [];
        }
        
        const locationData = analyzeRequestLocation(req);
        
        user.accountSecurity.loginHistory.unshift({
          ip: locationData.ip,
          userAgent: `ADMIN_BULK_UNLOCK by ${req.user.email}`,
          location: locationData.location,
          timestamp: new Date(),
          success: true,
          action: 'admin_bulk_unlock',
          reason
        });

        await user.save();

        results.push({
          userId,
          email: user.email,
          name: `${user.firstName} ${user.lastName}`,
          success: true
        });
        successCount++;

      } catch (userError) {
        console.error(`Bulk unlock error for user ${userId}:`, userError);
        results.push({
          userId,
          success: false,
          error: 'Processing error'
        });
        errorCount++;
      }
    }

    // Log bulk admin action
    console.log(`Bulk unlock by admin: ${req.user.email} - Success: ${successCount}, Errors: ${errorCount} - Reason: ${reason}`);

    res.json({
      message: `Bulk unlock completed: ${successCount} successful, ${errorCount} failed`,
      results,
      summary: {
        total: userIds.length,
        successful: successCount,
        failed: errorCount
      },
      unlockedBy: req.user.email,
      reason,
      timestamp: new Date()
    });

  } catch (error) {
    console.error('Bulk unlock error:', error);
    res.status(500).json({ message: 'Error performing bulk unlock' });
  }
});

// @desc    Get security events for a user
// @route   GET /api/admin/security/user-events/:userId
// @access  Private/Admin
router.get('/user-events/:userId', protect, admin, async (req, res) => {
  try {
    const { userId } = req.params;
    const limit = parseInt(req.query.limit) || 20;

    const user = await User.findById(userId)
      .select('firstName lastName email accountSecurity.loginHistory accountSecurity.failedLoginAttempts accountSecurity.lockUntil');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const loginHistory = user.accountSecurity?.loginHistory || [];
    const recentEvents = loginHistory
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
      .slice(0, limit)
      .map(event => ({
        timestamp: event.timestamp,
        ip: event.ip,
        userAgent: event.userAgent,
        location: formatLocation(event.location),
        success: event.success,
        action: event.action || (event.success ? 'login' : 'failed_login'),
        reason: event.reason
      }));

    const currentStatus = {
      isLocked: user.accountSecurity?.lockUntil && user.accountSecurity.lockUntil > new Date(),
      lockUntil: user.accountSecurity?.lockUntil,
      failedAttempts: user.accountSecurity?.failedLoginAttempts || 0
    };

    res.json({
      user: {
        id: user._id,
        name: `${user.firstName} ${user.lastName}`,
        email: user.email
      },
      currentStatus,
      recentEvents,
      totalEvents: loginHistory.length
    });

  } catch (error) {
    console.error('User events fetch error:', error);
    res.status(500).json({ message: 'Error fetching user security events' });
  }
});

// @desc    Reset user security data
// @route   POST /api/admin/security/reset-user-security
// @access  Private/Admin
router.post('/reset-user-security', protect, admin, [
  body('userId').notEmpty().withMessage('User ID is required'),
  body('reason').notEmpty().withMessage('Reason is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { userId, reason } = req.body;

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Reset all security data
    user.accountSecurity = {
      failedLoginAttempts: 0,
      lockUntil: undefined,
      lastFailedLogin: undefined,
      loginHistory: [{
        ip: analyzeRequestLocation(req).ip,
        userAgent: `ADMIN_SECURITY_RESET by ${req.user.email}`,
        location: analyzeRequestLocation(req).location,
        timestamp: new Date(),
        success: true,
        action: 'admin_security_reset',
        reason
      }]
    };

    await user.save();

    // Log admin action
    console.log(`Security reset by admin: ${req.user.email} reset security for ${user.email} - Reason: ${reason}`);

    res.json({
      message: 'User security data reset successfully',
      user: {
        id: user._id,
        name: `${user.firstName} ${user.lastName}`,
        email: user.email
      },
      resetBy: req.user.email,
      reason,
      timestamp: new Date()
    });

  } catch (error) {
    console.error('Security reset error:', error);
    res.status(500).json({ message: 'Error resetting user security data' });
  }
});

module.exports = router;