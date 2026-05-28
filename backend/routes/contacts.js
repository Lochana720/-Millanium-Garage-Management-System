const express = require('express');
const router = express.Router();
const Contact = require('../models/Contact');
const { protect, admin } = require('../middleware/auth');
const { body, validationResult } = require('express-validator');
const emailService = require('../services/EmailService');

// @route   POST /api/contacts
// @desc    Submit a contact message (public)
// @access  Public
router.post(
  '/',
  [
    body('name').trim().isLength({ min: 2, max: 100 }).withMessage('Name must be between 2 and 100 characters'),
    body('email').trim().isEmail().withMessage('Please provide a valid email address'),
    body('phone').optional().trim().isLength({ max: 20 }).withMessage('Phone number cannot exceed 20 characters'),
    body('subject').trim().isLength({ min: 5, max: 200 }).withMessage('Subject must be between 5 and 200 characters'),
    body('message').trim().isLength({ min: 10, max: 2000 }).withMessage('Message must be between 10 and 2000 characters')
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { name, email, phone, subject, message } = req.body;

      // Get IP address
      const ipAddress = req.ip || req.connection.remoteAddress;

      // Create contact
      const contact = new Contact({
        name,
        email,
        phone,
        subject,
        message,
        ipAddress,
        user: req.user ? req.user._id : null // If user is logged in, save reference
      });

      await contact.save();

      // Send notification email to admin (non-blocking)
      emailService.sendContactNotificationToAdmin({
        name: contact.name,
        email: contact.email,
        phone: contact.phone,
        subject: contact.subject,
        message: contact.message,
        ipAddress: contact.ipAddress
      }).catch(err => console.error('Failed to send admin notification email:', err));

      res.status(201).json({
        message: 'Your message has been sent successfully. We will get back to you soon!',
        contactId: contact._id
      });
    } catch (error) {
      console.error('Error submitting contact:', error);
      res.status(500).json({ message: 'Server error while submitting contact message' });
    }
  }
);

// @route   GET /api/contacts
// @desc    Get all contact messages (admin only)
// @access  Private (Admin)
router.get('/', protect, admin, async (req, res) => {
  try {
    const { status, search } = req.query;
    let query = {};

    // Filter by status
    if (status && status !== 'all') {
      query.status = status;
    }

    // Search by name, email, or subject
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { subject: { $regex: search, $options: 'i' } }
      ];
    }

    const contacts = await Contact.find(query)
      .populate('user', 'firstName lastName email')
      .populate('repliedBy', 'firstName lastName')
      .sort({ createdAt: -1 });

    // Get statistics
    const stats = {
      total: await Contact.countDocuments(),
      new: await Contact.countDocuments({ status: 'new' }),
      read: await Contact.countDocuments({ status: 'read' }),
      replied: await Contact.countDocuments({ status: 'replied' }),
      archived: await Contact.countDocuments({ status: 'archived' })
    };

    res.json({
      count: contacts.length,
      contacts,
      stats
    });
  } catch (error) {
    console.error('Error fetching contacts:', error);
    res.status(500).json({ message: 'Server error while fetching contacts' });
  }
});

// @route   GET /api/contacts/:id
// @desc    Get single contact message
// @access  Private (Admin)
router.get('/:id', protect, admin, async (req, res) => {
  try {
    const contact = await Contact.findById(req.params.id)
      .populate('user', 'firstName lastName email phone')
      .populate('repliedBy', 'firstName lastName');

    if (!contact) {
      return res.status(404).json({ message: 'Contact message not found' });
    }

    // Mark as read if it's new
    if (contact.status === 'new') {
      contact.status = 'read';
      await contact.save();
    }

    res.json(contact);
  } catch (error) {
    console.error('Error fetching contact:', error);
    res.status(500).json({ message: 'Server error while fetching contact message' });
  }
});

// @route   PATCH /api/contacts/:id/reply
// @desc    Reply to a contact message
// @access  Private (Admin)
router.patch(
  '/:id/reply',
  protect,
  admin,
  [
    body('reply').trim().isLength({ min: 10, max: 2000 }).withMessage('Reply must be between 10 and 2000 characters')
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { reply, adminNotes } = req.body;

      const contact = await Contact.findById(req.params.id)
        .populate('user', 'firstName lastName email')
        .populate('repliedBy', 'firstName lastName');

      if (!contact) {
        return res.status(404).json({ message: 'Contact message not found' });
      }

      contact.reply = reply;
      contact.status = 'replied';
      contact.repliedBy = req.user._id;
      contact.repliedAt = new Date();

      if (adminNotes) {
        contact.adminNotes = adminNotes;
      }

      await contact.save();

      // Send email to customer with reply (non-blocking)
      emailService.sendContactReplyToCustomer(
        contact.email,
        contact.name,
        {
          subject: contact.subject,
          reply: reply,
          originalMessage: contact.message
        }
      ).catch(err => console.error('Failed to send reply email to customer:', err));

      res.json({
        message: 'Reply sent successfully',
        contact
      });
    } catch (error) {
      console.error('Error replying to contact:', error);
      res.status(500).json({ message: 'Server error while replying to contact message' });
    }
  }
);

// @route   PATCH /api/contacts/:id/status
// @desc    Update contact message status
// @access  Private (Admin)
router.patch('/:id/status', protect, admin, async (req, res) => {
  try {
    const { status } = req.body;

    if (!['new', 'read', 'replied', 'archived'].includes(status)) {
      return res.status(400).json({ message: 'Invalid status' });
    }

    const contact = await Contact.findById(req.params.id);

    if (!contact) {
      return res.status(404).json({ message: 'Contact message not found' });
    }

    contact.status = status;
    await contact.save();

    res.json({
      message: 'Status updated successfully',
      contact
    });
  } catch (error) {
    console.error('Error updating contact status:', error);
    res.status(500).json({ message: 'Server error while updating contact status' });
  }
});

// @route   PATCH /api/contacts/:id/notes
// @desc    Update admin notes
// @access  Private (Admin)
router.patch('/:id/notes', protect, admin, async (req, res) => {
  try {
    const { adminNotes } = req.body;

    const contact = await Contact.findById(req.params.id);

    if (!contact) {
      return res.status(404).json({ message: 'Contact message not found' });
    }

    contact.adminNotes = adminNotes;
    await contact.save();

    res.json({
      message: 'Notes updated successfully',
      contact
    });
  } catch (error) {
    console.error('Error updating notes:', error);
    res.status(500).json({ message: 'Server error while updating notes' });
  }
});

// @route   DELETE /api/contacts/:id
// @desc    Delete a contact message
// @access  Private (Admin)
router.delete('/:id', protect, admin, async (req, res) => {
  try {
    const contact = await Contact.findById(req.params.id);

    if (!contact) {
      return res.status(404).json({ message: 'Contact message not found' });
    }

    await contact.deleteOne();

    res.json({ message: 'Contact message deleted successfully' });
  } catch (error) {
    console.error('Error deleting contact:', error);
    res.status(500).json({ message: 'Server error while deleting contact message' });
  }
});

module.exports = router;
