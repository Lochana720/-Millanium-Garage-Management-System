const express = require('express');
const { body, validationResult } = require('express-validator');
const { protect, admin } = require('../middleware/auth');
const emailService = require('../services/EmailService');
const User = require('../models/User');

const router = express.Router();

// @desc    Send custom email to customer
// @route   POST /api/emails/send-to-customer
// @access  Private/Admin
router.post('/send-to-customer', protect, admin, [
  body('customerEmail').isEmail().withMessage('Valid customer email is required'),
  body('subject').trim().notEmpty().withMessage('Subject is required'),
  body('message').trim().notEmpty().withMessage('Message is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        message: 'Validation failed', 
        errors: errors.array() 
      });
    }

    const { customerEmail, subject, message, customerName } = req.body;

    // Verify customer exists
    const customer = await User.findOne({ email: customerEmail, role: 'customer' });
    if (!customer) {
      return res.status(404).json({ message: 'Customer not found with this email' });
    }

    const fullCustomerName = customerName || `${customer.firstName} ${customer.lastName}`;

    const mailOptions = {
      from: {
        name: 'Millanium Werksatt',
        address: process.env.SMTP_USER
      },
      to: customerEmail,
      subject: subject,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <div style="background-color: #f8f9fa; padding: 20px; border-radius: 8px;">
            <h2 style="color: #ff6b35; margin-bottom: 20px;">Message from Millanium Werksatt</h2>
            
            <p>Dear ${fullCustomerName},</p>
            
            <div style="background-color: white; padding: 15px; border-radius: 5px; margin: 20px 0;">
              ${message.replace(/\n/g, '<br>')}
            </div>
            
            <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #dee2e6;">
              <p style="margin: 5px 0;"><strong>Millanium Werksatt</strong></p>
              <p style="margin: 5px 0; color: #666;">Your trusted automotive service partner</p>
              <p style="margin: 5px 0; color: #666;">Email: ${process.env.SMTP_USER}</p>
            </div>
          </div>
        </div>
      `
    };

    const result = await emailService.transporter.sendMail(mailOptions);

    res.json({
      message: 'Email sent successfully',
      messageId: result.messageId,
      recipient: customerEmail
    });
  } catch (error) {
    console.error('Error sending custom email:', error);
    res.status(500).json({ message: 'Failed to send email', error: error.message });
  }
});

// @desc    Send notification to admin
// @route   POST /api/emails/notify-admin
// @access  Private
router.post('/notify-admin', protect, [
  body('subject').trim().notEmpty().withMessage('Subject is required'),
  body('message').trim().notEmpty().withMessage('Message is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        message: 'Validation failed', 
        errors: errors.array() 
      });
    }

    const { subject, message, additionalData } = req.body;

    const result = await emailService.sendAdminNotification(subject, message, {
      'Sent by': `${req.user.firstName} ${req.user.lastName} (${req.user.role})`,
      'User Email': req.user.email,
      ...additionalData
    });

    if (result.success) {
      res.json({
        message: 'Admin notification sent successfully',
        messageId: result.messageId
      });
    } else {
      res.status(500).json({ message: 'Failed to send admin notification', error: result.error });
    }
  } catch (error) {
    console.error('Error sending admin notification:', error);
    res.status(500).json({ message: 'Failed to send admin notification', error: error.message });
  }
});

// @desc    Test email configuration
// @route   POST /api/emails/test
// @access  Private/Admin
router.post('/test', protect, admin, async (req, res) => {
  try {
    const testEmail = req.body.testEmail || req.user.email;

    const mailOptions = {
      from: {
        name: 'Millanium Werksatt',
        address: process.env.SMTP_USER
      },
      to: testEmail,
      subject: 'Email Configuration Test - Millanium Werksatt',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <div style="background-color: #f8f9fa; padding: 20px; border-radius: 8px;">
            <h2 style="color: #ff6b35; margin-bottom: 20px;">Email Test Successful! ✅</h2>
            
            <p>Congratulations! Your email configuration is working correctly.</p>
            
            <div style="background-color: white; padding: 15px; border-radius: 5px; margin: 20px 0;">
              <h3 style="color: #333; margin-top: 0;">Test Details</h3>
              <p><strong>Test performed at:</strong> ${new Date().toLocaleString()}</p>
              <p><strong>Sent to:</strong> ${testEmail}</p>
              <p><strong>SMTP Server:</strong> smtp.gmail.com</p>
              <p><strong>Configuration:</strong> ✅ Working</p>
            </div>
            
            <p>Your Millanium Werksatt email system is ready to send notifications to customers and administrators.</p>
            
            <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #dee2e6;">
              <p style="margin: 5px 0;"><strong>Millanium Werksatt</strong></p>
              <p style="margin: 5px 0; color: #666;">Email System Test</p>
            </div>
          </div>
        </div>
      `
    };

    const result = await emailService.transporter.sendMail(mailOptions);

    res.json({
      message: 'Test email sent successfully! Check your inbox.',
      messageId: result.messageId,
      testEmail: testEmail
    });
  } catch (error) {
    console.error('Email test failed:', error);
    res.status(500).json({ 
      message: 'Email test failed', 
      error: error.message,
      details: 'Please check your SMTP configuration in the .env file'
    });
  }
});

// @desc    Send low stock notification to admin
// @route   POST /api/emails/notify-low-stock
// @access  Private/Admin
router.post('/notify-low-stock', protect, admin, [
    body('name').notEmpty().withMessage('Item name is required'),
    body('partNumber').notEmpty().withMessage('Part number is required'),
    body('currentQuantity').isNumeric().withMessage('Current quantity is required'),
    body('unit').notEmpty().withMessage('Unit is required'),
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                message: 'Validation failed',
                errors: errors.array()
            });
        }

        const adminEmail = process.env.ADMIN_EMAIL;
        if (!adminEmail) {
            console.warn('ADMIN_EMAIL not set in .env. Skipping low stock notification.');
            return res.status(400).json({ message: 'Admin email is not configured.' });
        }
        
        const itemData = req.body;

        const result = await emailService.sendLowStockAlert(adminEmail, itemData);

        if (result.success) {
            res.json({
                message: 'Low stock alert sent successfully',
                messageId: result.messageId
            });
        } else {
            res.status(500).json({ message: 'Failed to send low stock alert', error: result.error });
        }

    } catch (error) {
        console.error('Error in /notify-low-stock route:', error);
        res.status(500).json({ message: 'Server error while sending notification', error: error.message });
    }
});

module.exports = router;
