const express = require('express');
const router = express.Router();
const Feedback = require('../models/Feedback');
const Job = require('../models/Job');
const { protect, admin, customerOrAdmin } = require('../middleware/auth');
const { body, validationResult } = require('express-validator');

// @route   POST /api/feedback
// @desc    Submit feedback for a delivered job (customers only)
// @access  Private (Customer)
router.post(
  '/',
  protect,
  [
    body('job').isMongoId().withMessage('Valid job ID is required'),
    body('rating').isInt({ min: 1, max: 5 }).withMessage('Rating must be between 1 and 5'),
    body('comment').trim().isLength({ min: 10, max: 500 }).withMessage('Comment must be between 10 and 500 characters')
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { job: jobId, rating, comment } = req.body;

      // Verify job exists and belongs to customer
      const job = await Job.findById(jobId);
      if (!job) {
        return res.status(404).json({ message: 'Job not found' });
      }

      // Check if customer owns this job
      if (job.customer && job.customer.toString() !== req.user._id.toString()) {
        return res.status(403).json({ message: 'You can only provide feedback for your own jobs' });
      }

      // Only allow feedback for delivered jobs
      if (job.status !== 'Delivered') {
        return res.status(400).json({ message: 'Feedback can only be submitted for delivered jobs' });
      }

      // Check if feedback already exists
      const existingFeedback = await Feedback.findOne({ job: jobId, customer: req.user._id });
      if (existingFeedback) {
        return res.status(400).json({ message: 'You have already submitted feedback for this job' });
      }

      // Create feedback
      const feedback = new Feedback({
        job: jobId,
        customer: req.user._id,
        rating,
        comment,
        vehicleInfo: {
          make: job.vehicle.make,
          model: job.vehicle.model,
          year: job.vehicle.year
        },
        serviceType: job.serviceType
      });

      await feedback.save();

      // Update job to mark it has feedback
      job.hasFeedback = true;
      await job.save();

      // Populate customer info for response
      await feedback.populate('customer', 'firstName lastName email');
      await feedback.populate('job', 'jobNumber serviceType');

      res.status(201).json({
        message: 'Feedback submitted successfully. It will be reviewed by admin.',
        feedback
      });
    } catch (error) {
      console.error('Error submitting feedback:', error);
      res.status(500).json({ message: 'Server error while submitting feedback' });
    }
  }
);

// @route   GET /api/feedback
// @desc    Get all feedback (admin) or customer's own feedback
// @access  Private
router.get('/', protect, async (req, res) => {
  try {
    const { status, pushed, jobId } = req.query;
    let query = {};

    // If not admin, only show customer's own feedback
    if (req.user.role !== 'admin') {
      query.customer = req.user._id;
    } else {
      // Admin filters
      if (status === 'approved') {
        query.isApproved = true;
      } else if (status === 'pending') {
        query.isApproved = false;
      }

      if (pushed === 'true') {
        query.isPushedToHomepage = true;
      } else if (pushed === 'false') {
        query.isPushedToHomepage = false;
      }
    }

    if (jobId) {
      query.job = jobId;
    }

    const feedback = await Feedback.find(query)
      .populate('customer', 'firstName lastName email')
      .populate('job', 'jobNumber serviceType status')
      .populate('approvedBy', 'firstName lastName')
      .populate('pushedToHomepageBy', 'firstName lastName')
      .sort({ createdAt: -1 });

    res.json({
      count: feedback.length,
      feedback
    });
  } catch (error) {
    console.error('Error fetching feedback:', error);
    res.status(500).json({ message: 'Server error while fetching feedback' });
  }
});

// @route   GET /api/feedback/homepage
// @desc    Get feedback pushed to homepage (public)
// @access  Public
router.get('/homepage', async (req, res) => {
  try {
    const feedback = await Feedback.find({
      isApproved: true,
      isPushedToHomepage: true
    })
      .populate('customer', 'firstName lastName')
      .select('customer rating comment vehicleInfo serviceType createdAt')
      .sort({ pushedToHomepageAt: -1 })
      .limit(50); // Limit to most recent 50

    res.json({
      count: feedback.length,
      reviews: feedback
    });
  } catch (error) {
    console.error('Error fetching homepage reviews:', error);
    res.status(500).json({ message: 'Server error while fetching reviews' });
  }
});

// @route   GET /api/feedback/:id
// @desc    Get single feedback
// @access  Private
router.get('/:id', protect, customerOrAdmin, async (req, res) => {
  try {
    const feedback = await Feedback.findById(req.params.id)
      .populate('customer', 'firstName lastName email phone')
      .populate('job', 'jobNumber serviceType status vehicle')
      .populate('approvedBy', 'firstName lastName')
      .populate('pushedToHomepageBy', 'firstName lastName');

    if (!feedback) {
      return res.status(404).json({ message: 'Feedback not found' });
    }

    // If customer, verify ownership
    if (req.user.role !== 'admin' && feedback.customer._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Access denied' });
    }

    res.json(feedback);
  } catch (error) {
    console.error('Error fetching feedback:', error);
    res.status(500).json({ message: 'Server error while fetching feedback' });
  }
});

// @route   PATCH /api/feedback/:id/approve
// @desc    Approve feedback (admin only)
// @access  Private (Admin)
router.patch('/:id/approve', protect, admin, async (req, res) => {
  try {
    const { adminNotes } = req.body;

    const feedback = await Feedback.findById(req.params.id)
      .populate('customer', 'firstName lastName email')
      .populate('job', 'jobNumber serviceType');

    if (!feedback) {
      return res.status(404).json({ message: 'Feedback not found' });
    }

    if (feedback.isApproved) {
      return res.status(400).json({ message: 'Feedback is already approved' });
    }

    feedback.isApproved = true;
    feedback.approvedBy = req.user._id;
    feedback.approvedAt = new Date();
    
    if (adminNotes) {
      feedback.adminNotes = adminNotes;
    }

    await feedback.save();

    res.json({
      message: 'Feedback approved successfully',
      feedback
    });
  } catch (error) {
    console.error('Error approving feedback:', error);
    res.status(500).json({ message: 'Server error while approving feedback' });
  }
});

// @route   PATCH /api/feedback/:id/push-to-homepage
// @desc    Push approved feedback to homepage (admin only)
// @access  Private (Admin)
router.patch('/:id/push-to-homepage', protect, admin, async (req, res) => {
  try {
    const feedback = await Feedback.findById(req.params.id)
      .populate('customer', 'firstName lastName email')
      .populate('job', 'jobNumber serviceType');

    if (!feedback) {
      return res.status(404).json({ message: 'Feedback not found' });
    }

    if (!feedback.isApproved) {
      return res.status(400).json({ message: 'Feedback must be approved before pushing to homepage' });
    }

    if (feedback.isPushedToHomepage) {
      return res.status(400).json({ message: 'Feedback is already on homepage' });
    }

    feedback.isPushedToHomepage = true;
    feedback.pushedToHomepageBy = req.user._id;
    feedback.pushedToHomepageAt = new Date();

    await feedback.save();

    res.json({
      message: 'Feedback pushed to homepage successfully',
      feedback
    });
  } catch (error) {
    console.error('Error pushing feedback to homepage:', error);
    res.status(500).json({ message: 'Server error while pushing feedback to homepage' });
  }
});

// @route   PATCH /api/feedback/:id/remove-from-homepage
// @desc    Remove feedback from homepage (admin only)
// @access  Private (Admin)
router.patch('/:id/remove-from-homepage', protect, admin, async (req, res) => {
  try {
    const feedback = await Feedback.findById(req.params.id)
      .populate('customer', 'firstName lastName email')
      .populate('job', 'jobNumber serviceType');

    if (!feedback) {
      return res.status(404).json({ message: 'Feedback not found' });
    }

    if (!feedback.isPushedToHomepage) {
      return res.status(400).json({ message: 'Feedback is not on homepage' });
    }

    feedback.isPushedToHomepage = false;
    feedback.pushedToHomepageBy = null;
    feedback.pushedToHomepageAt = null;

    await feedback.save();

    res.json({
      message: 'Feedback removed from homepage successfully',
      feedback
    });
  } catch (error) {
    console.error('Error removing feedback from homepage:', error);
    res.status(500).json({ message: 'Server error while removing feedback from homepage' });
  }
});

// @route   DELETE /api/feedback/:id
// @desc    Delete feedback (admin only)
// @access  Private (Admin)
router.delete('/:id', protect, admin, async (req, res) => {
  try {
    const feedback = await Feedback.findById(req.params.id);

    if (!feedback) {
      return res.status(404).json({ message: 'Feedback not found' });
    }

    // Update job to mark no feedback
    const job = await Job.findById(feedback.job);
    if (job) {
      job.hasFeedback = false;
      await job.save();
    }

    await feedback.deleteOne();

    res.json({ message: 'Feedback deleted successfully' });
  } catch (error) {
    console.error('Error deleting feedback:', error);
    res.status(500).json({ message: 'Server error while deleting feedback' });
  }
});

module.exports = router;
