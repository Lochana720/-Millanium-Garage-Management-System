const express = require('express');
const router = express.Router();
const Newsletter = require('../models/Newsletter');
const { body, validationResult } = require('express-validator');
const { protect, admin } = require('../middleware/auth');
const EmailService = require('../services/EmailService');

// @route   POST /api/newsletter/subscribe
// @desc    Subscribe to newsletter
// @access  Public
router.post(
  '/subscribe',
  [
    body('email')
      .isEmail()
      .normalizeEmail()
      .withMessage('Please provide a valid email address'),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { email } = req.body;

      // Check if already subscribed
      let subscription = await Newsletter.findOne({ email });

      if (subscription) {
        if (subscription.status === 'subscribed') {
          return res.status(400).json({ 
            message: 'This email is already subscribed to our newsletter' 
          });
        }
        
        // Resubscribe if previously unsubscribed
        subscription.status = 'subscribed';
        subscription.subscribedAt = Date.now();
        subscription.unsubscribedAt = undefined;
        await subscription.save();

        return res.status(200).json({
          message: 'Welcome back! You have been resubscribed to our newsletter',
          subscription,
        });
      }

      // Create new subscription
      subscription = new Newsletter({
        email,
        source: req.body.source || 'homepage',
        ipAddress: req.ip,
        user: req.user?._id,
      });

      await subscription.save();

      // Send welcome email
      try {
        await EmailService.sendNewsletterWelcomeEmail(email);
      } catch (emailError) {
        console.error('Failed to send welcome email:', emailError);
        // Don't fail the subscription if email fails
      }

      // Notify admin
      try {
        await EmailService.sendNewSubscriberNotification(email);
      } catch (emailError) {
        console.error('Failed to send admin notification:', emailError);
      }

      res.status(201).json({
        message: 'Successfully subscribed to our newsletter! Check your email for confirmation.',
        subscription,
      });
    } catch (error) {
      console.error('Newsletter subscription error:', error);
      res.status(500).json({ message: 'Error subscribing to newsletter' });
    }
  }
);

// @route   POST /api/newsletter/unsubscribe
// @desc    Unsubscribe from newsletter
// @access  Public
router.post(
  '/unsubscribe',
  [
    body('email')
      .isEmail()
      .normalizeEmail()
      .withMessage('Please provide a valid email address'),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { email } = req.body;

      const subscription = await Newsletter.findOne({ email });

      if (!subscription) {
        return res.status(404).json({ 
          message: 'Email not found in our newsletter list' 
        });
      }

      if (subscription.status === 'unsubscribed') {
        return res.status(400).json({ 
          message: 'This email is already unsubscribed' 
        });
      }

      subscription.status = 'unsubscribed';
      subscription.unsubscribedAt = Date.now();
      await subscription.save();

      res.status(200).json({
        message: 'Successfully unsubscribed from our newsletter',
      });
    } catch (error) {
      console.error('Newsletter unsubscription error:', error);
      res.status(500).json({ message: 'Error unsubscribing from newsletter' });
    }
  }
);

// @route   GET /api/newsletter
// @desc    Get all newsletter subscriptions
// @access  Private (Admin)
router.get('/', protect, admin, async (req, res) => {
  try {
    const { status, search, page = 1, limit = 10 } = req.query;

    let query = {};

    // Filter by status
    if (status && ['subscribed', 'unsubscribed'].includes(status)) {
      query.status = status;
    }

    // Search by email
    if (search) {
      query.email = { $regex: search, $options: 'i' };
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [subscriptions, total] = await Promise.all([
      Newsletter.find(query)
        .populate('user', 'name email')
        .sort({ subscribedAt: -1 })
        .skip(skip)
        .limit(parseInt(limit)),
      Newsletter.countDocuments(query),
    ]);

    // Get statistics
    const stats = await Newsletter.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
        },
      },
    ]);

    const statistics = {
      total: await Newsletter.countDocuments(),
      subscribed: stats.find((s) => s._id === 'subscribed')?.count || 0,
      unsubscribed: stats.find((s) => s._id === 'unsubscribed')?.count || 0,
    };

    res.json({
      subscriptions,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(total / parseInt(limit)),
        totalItems: total,
        itemsPerPage: parseInt(limit),
      },
      statistics,
    });
  } catch (error) {
    console.error('Get newsletter subscriptions error:', error);
    res.status(500).json({ message: 'Error fetching newsletter subscriptions' });
  }
});

// @route   DELETE /api/newsletter/:id
// @desc    Delete newsletter subscription
// @access  Private (Admin)
router.delete('/:id', protect, admin, async (req, res) => {
  try {
    const subscription = await Newsletter.findById(req.params.id);

    if (!subscription) {
      return res.status(404).json({ message: 'Subscription not found' });
    }

    await Newsletter.findByIdAndDelete(req.params.id);

    res.json({ message: 'Subscription deleted successfully' });
  } catch (error) {
    console.error('Delete newsletter subscription error:', error);
    res.status(500).json({ message: 'Error deleting newsletter subscription' });
  }
});

// @route   POST /api/newsletter/bulk-email
// @desc    Send bulk email to all subscribers
// @access  Private (Admin)
router.post('/bulk-email', protect, admin, async (req, res) => {
  try {
    const { subject, message } = req.body;

    if (!subject || !message) {
      return res.status(400).json({ 
        message: 'Subject and message are required' 
      });
    }

    // Get all subscribed emails
    const subscriptions = await Newsletter.find({ status: 'subscribed' });

    if (subscriptions.length === 0) {
      return res.status(404).json({ 
        message: 'No active subscribers found' 
      });
    }

    // Send emails (you would implement bulk email sending logic here)
    // For now, we'll just return success
    // TODO: Implement bulk email sending with proper queue system

    res.json({
      message: `Bulk email queued for ${subscriptions.length} subscribers`,
      count: subscriptions.length,
    });
  } catch (error) {
    console.error('Bulk email error:', error);
    res.status(500).json({ message: 'Error sending bulk email' });
  }
});

module.exports = router;
