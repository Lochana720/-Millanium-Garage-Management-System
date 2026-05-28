const express = require('express');
const { body, validationResult } = require('express-validator');
const { Payment, Invoice } = require('../models/Payment');
const Job = require('../models/Job');
const User = require('../models/User');
const { protect, admin, customerOrAdmin } = require('../middleware/auth');
const emailService = require('../services/EmailService');
const paypalService = require('../services/PayPalService');
const invoicePDFService = require('../services/InvoicePDFService');

const router = express.Router();

// @desc    Get pending payments for admin approval
// @route   GET /api/payments/pending
// @access  Private/Admin
router.get('/pending', protect, admin, async (req, res) => {
  try {
    const pendingPayments = await Payment.find({ status: 'pending' })
      .populate('job', 'jobNumber')
      .populate('customer', 'firstName lastName email')
      .sort({ createdAt: -1 });

    const count = pendingPayments.length;
    const totalAmount = pendingPayments.reduce((sum, p) => sum + p.amount, 0);

    res.json({
      success: true,
      count,
      totalAmount,
      payments: pendingPayments
    });
  } catch (error) {
    console.error('Error fetching pending payments:', error);
    res.status(500).json({ 
      message: 'Failed to fetch pending payments',
      error: error.message 
    });
  }
});

// @desc    Create advance payment
// @route   POST /api/payments/advance
// @access  Private/Admin
router.post('/advance', protect, admin, [
  body('jobId').isMongoId().withMessage('Valid job ID is required'),
  body('amount').isFloat({ min: 1 }).withMessage('Amount must be greater than 0'),
  body('paymentMethod').isIn(['cash', 'card', 'bank_transfer', 'online']).withMessage('Invalid payment method')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        message: 'Validation failed', 
        errors: errors.array() 
      });
    }

    const { jobId, amount, paymentMethod, notes } = req.body;

    // Verify job exists and belongs to customer (if customer is making payment)
    const job = await Job.findById(jobId).populate('customer', 'firstName lastName email');
    if (!job) {
      return res.status(404).json({ message: 'Job not found' });
    }

    // If customer is making payment, ensure it's their job
    if (req.user.role === 'customer' && job.customer._id.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Access denied. This job does not belong to you' });
    }

    // Check if job already has advance payment
    const existingAdvance = await Payment.findOne({ 
      job: jobId, 
      paymentType: 'advance',
      status: { $in: ['pending', 'completed'] }
    });

    if (existingAdvance) {
      return res.status(400).json({ message: 'Advance payment already exists for this job' });
    }

    // Create advance payment
    const payment = await Payment.create({
      job: jobId,
      customer: job.customer._id,
      paymentType: 'advance',
      amount,
      paymentMethod,
      notes,
      status: paymentMethod === 'online' ? 'pending' : 'completed',
      processedBy: req.user.id,
      processedAt: paymentMethod !== 'online' ? new Date() : undefined
    });

    const populatedPayment = await Payment.findById(payment._id)
      .populate('job', 'jobNumber serviceType')
      .populate('customer', 'firstName lastName email')
      .populate('processedBy', 'firstName lastName');

    // Send payment confirmation email
    try {
      if (job.customer.email) {
        await emailService.sendPaymentConfirmation(
          job.customer.email,
          `${job.customer.firstName} ${job.customer.lastName}`,
          {
            paymentType: 'Advance Payment',
            amount,
            jobNumber: job.jobNumber,
            transactionId: payment.transactionId,
            paymentMethod
          }
        );
      }
    } catch (emailError) {
      console.error('Failed to send payment confirmation email:', emailError);
    }

    res.status(201).json({
      message: 'Advance payment created successfully',
      payment: populatedPayment
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error creating advance payment' });
  }
});

// @desc    Get payments for a job
// @route   GET /api/payments/job/:jobId
// @access  Private
router.get('/job/:jobId', protect, customerOrAdmin, async (req, res) => {
  try {
    const { jobId } = req.params;
    console.log('=== GET JOB PAYMENTS REQUEST ===');
    console.log('Job ID:', jobId);
    console.log('User ID:', req.user.id);
    console.log('User role:', req.user.role);

    // Verify job exists
    const job = await Job.findById(jobId).populate('customer');
    if (!job) {
      console.log('Job not found');
      return res.status(404).json({ message: 'Job not found' });
    }

    console.log('Job found:', job.jobNumber);
    
    // If customer, ensure it's their job
    if (req.user.role === 'customer' && job.customer._id.toString() !== req.user.id) {
      console.log('Access denied - not customer\'s job');
      return res.status(403).json({ message: 'Access denied' });
    }

    const payments = await Payment.find({ job: jobId })
      .populate('processedBy', 'firstName lastName')
      .sort({ createdAt: -1 });

    const totalPaid = payments
      .filter(p => p.status === 'completed')
      .reduce((sum, p) => sum + p.amount, 0);

    res.json({
      payments,
      summary: {
        totalPaid,
        paymentCount: payments.length,
        hasAdvancePayment: payments.some(p => p.paymentType === 'advance' && p.status === 'completed')
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error fetching payments' });
  }
});

// @desc    Create invoice for completed job
// @route   POST /api/payments/invoice
// @access  Private/Admin
router.post('/invoice', protect, admin, [
  body('jobId').isMongoId().withMessage('Valid job ID is required'),
  body('items').isArray().withMessage('Items array is required'),
  body('labor.hours').optional().isFloat({ min: 0 }).withMessage('Labor hours must be non-negative'),
  body('labor.rate').optional().isFloat({ min: 0 }).withMessage('Labor rate must be non-negative')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      console.log('=== INVOICE VALIDATION FAILED ===');
      console.log('Errors:', errors.array());
      return res.status(400).json({ 
        message: 'Validation failed', 
        errors: errors.array() 
      });
    }

    const { jobId, items, labor, parts, tax, discount, notes, dueDate } = req.body;
    
    console.log('=== INVOICE CREATION REQUEST ===');
    console.log('Job ID:', jobId);
    console.log('Items count:', items?.length);
    console.log('Tax:', tax);
    console.log('Labor:', labor);

    // Verify job exists and is completed
    const job = await Job.findById(jobId).populate('customer', 'firstName lastName email');
    if (!job) {
      console.log('❌ Job not found:', jobId);
      return res.status(404).json({ message: 'Job not found' });
    }
    
    console.log('✅ Job found:', job.jobNumber, 'Status:', job.status);
    console.log('Customer:', job.customer ? `${job.customer.firstName} ${job.customer.lastName}` : 'NO CUSTOMER');

    if (job.status !== 'Completed') {
      console.log('❌ Job not completed, status:', job.status);
      return res.status(400).json({ message: 'Invoice can only be created for completed jobs' });
    }

    // Check if job has a customer (required for invoice)
    if (!job.customer) {
      console.log('❌ Job has no customer');
      return res.status(400).json({ 
        message: 'Cannot create invoice: This job does not have a registered customer. Please assign a customer to this job first.' 
      });
    }

    // Check if invoice already exists
    const existingInvoice = await Invoice.findOne({ job: jobId });
    if (existingInvoice) {
      console.log('❌ Invoice already exists:', existingInvoice.invoiceNumber);
      return res.status(400).json({ message: 'Invoice already exists for this job' });
    }

    // Calculate totals
    const itemsTotal = items.reduce((sum, item) => sum + (item.quantity * item.unitPrice), 0);
    const laborTotal = (labor?.hours || 0) * (labor?.rate || 0);
    const partsTotal = parts?.total || 0;
    const subtotal = itemsTotal + laborTotal + partsTotal;
    
    console.log('=== INVOICE CALCULATION DEBUG ===');
    console.log('Items Total:', itemsTotal);
    console.log('Labor Hours:', labor?.hours, 'Rate:', labor?.rate, 'Labor Total:', laborTotal);
    console.log('Parts Total:', partsTotal);
    console.log('Subtotal:', subtotal);
    
    const discountAmount = discount?.type === 'percentage' 
      ? (subtotal * (discount.value / 100))
      : (discount?.value || 0);
    
    const taxAmount = tax?.rate ? ((subtotal - discountAmount) * (tax.rate / 100)) : 0;
    const totalAmount = subtotal - discountAmount + taxAmount;
    
    console.log('Tax Rate:', tax?.rate, 'Tax Amount:', taxAmount);
    console.log('Discount:', discountAmount);
    console.log('Total Amount:', totalAmount);

    // Get existing payments
    const existingPayments = await Payment.find({ 
      job: jobId, 
      status: 'completed' 
    });
    const paidAmount = existingPayments.reduce((sum, p) => sum + p.amount, 0);
    const balanceAmount = Math.max(0, totalAmount - paidAmount);

    // Generate invoice number
    const count = await Invoice.countDocuments();
    const year = new Date().getFullYear();
    const invoiceNumber = `INV-${year}-${String(count + 1).padStart(4, '0')}`;

    // Create invoice
    const invoice = await Invoice.create({
      invoiceNumber,
      job: jobId,
      customer: job.customer._id,
      items: items.map(item => ({
        ...item,
        total: item.quantity * item.unitPrice
      })),
      labor: {
        hours: labor?.hours || 0,
        rate: labor?.rate || 0,
        total: laborTotal
      },
      parts: parts || { items: [], total: 0 },
      subtotal,
      tax: {
        rate: tax?.rate || 0,
        amount: taxAmount
      },
      discount: {
        type: discount?.type || 'fixed',
        value: discount?.value || 0,
        amount: discountAmount
      },
      totalAmount,
      paidAmount,
      balanceAmount,
      status: balanceAmount > 0 ? (paidAmount > 0 ? 'partially_paid' : 'sent') : 'paid',
      dueDate: dueDate ? new Date(dueDate) : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
      payments: existingPayments.map(p => p._id),
      notes,
      createdBy: req.user.id
    });

    // Update job's actual cost to match invoice total
    console.log('=== UPDATING JOB ACTUAL COST ===');
    console.log('Job ID:', jobId);
    console.log('Labor Total:', laborTotal);
    console.log('Parts Total:', partsTotal);
    console.log('Items Total:', itemsTotal);
    console.log('Invoice Total Amount:', totalAmount);
    
    const updatedJob = await Job.findByIdAndUpdate(
      jobId, 
      {
        $set: {
          'actualCost.labor': laborTotal,
          'actualCost.parts': partsTotal + itemsTotal,
          'actualCost.total': totalAmount
        }
      },
      { new: true } // Return the updated document
    );
    
    console.log('Job Updated - Actual Cost:', updatedJob?.actualCost);

    const populatedInvoice = await Invoice.findById(invoice._id)
      .populate('job', 'jobNumber serviceType description status vehicle')
      .populate('customer', 'firstName lastName email phone')
      .populate('createdBy', 'firstName lastName');

    // Fetch payments for this invoice (if any exist)
    const payments = await Payment.find({ 
      _id: { $in: invoice.payments || [] } 
    }).sort({ createdAt: -1 });

    // Generate PDF and send invoice email with attachment
    try {
      if (job.customer && job.customer.email) {
        console.log('📧 Generating PDF and sending invoice email...');
        console.log('Customer email:', job.customer.email);
        console.log('Invoice ID:', populatedInvoice._id);
        
        // Prepare invoice data for PDF generation (matching the structure in download endpoint)
        const pdfData = {
          invoice: {
            invoiceNumber: invoice.invoiceNumber,
            invoiceDate: invoice.invoiceDate,
            dueDate: invoice.dueDate,
            status: invoice.status,
            items: invoice.items || [],
            subtotal: invoice.subtotal || invoice.totalAmount,
            tax: invoice.tax || { rate: 0, amount: 0 },
            discount: invoice.discount || { type: 'fixed', value: 0, amount: 0 },
            totalAmount: invoice.totalAmount,
            paidAmount: invoice.paidAmount,
            balanceAmount: invoice.balanceAmount,
            labor: invoice.labor || { hours: 0, rate: 0, total: 0 },
            parts: invoice.parts || { items: [], total: 0 }
          },
          customer: {
            firstName: job.customer.firstName,
            lastName: job.customer.lastName,
            email: job.customer.email,
            phone: job.customer.phone
          },
          job: {
            jobNumber: job.jobNumber,
            serviceType: job.serviceType,
            description: job.description,
            status: job.status
          },
          vehicle: job.vehicle ? {
            make: job.vehicle.make,
            model: job.vehicle.model,
            year: job.vehicle.year,
            licensePlate: job.vehicle.licensePlate,
            vin: job.vehicle.vin || ''
          } : null,
          payments: payments.map(p => ({
            amount: p.amount,
            paymentMethod: p.paymentMethod,
            status: p.status,
            createdAt: p.createdAt
          }))
        };
        
        // Generate invoice PDF
        const pdfBuffer = await invoicePDFService.generateInvoicePDF(pdfData);
        const filename = `Invoice-${invoice.invoiceNumber}.pdf`;
        
        console.log('✅ PDF generated successfully, size:', pdfBuffer.length, 'bytes');
        
        // Send email with PDF attachment
        await emailService.sendInvoiceWithPDF(
          job.customer.email,
          {
            customerName: `${job.customer.firstName} ${job.customer.lastName}`,
            invoiceNumber: invoice.invoiceNumber,
            jobNumber: job.jobNumber,
            totalAmount,
            balanceAmount,
            dueDate: invoice.dueDate
          },
          pdfBuffer,
          filename
        );
        
        console.log('✅ Invoice email sent successfully with PDF attachment to', job.customer.email);
      } else {
        console.log('⚠️ No customer email found, skipping email notification');
      }
    } catch (emailError) {
      console.error('❌ Failed to send invoice email:', emailError);
      console.error('Error details:', emailError.message);
      console.error('Error stack:', emailError.stack);
      // Don't fail the entire request if email fails
    }

    res.status(201).json({
      message: 'Invoice created successfully',
      invoice: populatedInvoice
    });
  } catch (error) {
    console.error('=== INVOICE CREATION ERROR ===');
    console.error('Error message:', error.message);
    console.error('Error stack:', error.stack);
    
    // Check for specific error types
    if (error.name === 'ValidationError') {
      const validationErrors = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({ 
        message: 'Invoice validation failed',
        errors: validationErrors
      });
    }
    
    if (error.code === 11000) {
      return res.status(400).json({ 
        message: 'Duplicate invoice error. An invoice may already exist for this job.',
        error: 'Duplicate key error'
      });
    }
    
    res.status(500).json({ 
      message: 'Server error creating invoice',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// @desc    Get invoice for a job
// @route   GET /api/payments/invoice/:jobId
// @access  Private
router.get('/invoice/:jobId', protect, customerOrAdmin, async (req, res) => {
  try {
    const { jobId } = req.params;

    // Verify job exists
    const job = await Job.findById(jobId).populate('customer');
    if (!job) {
      return res.status(404).json({ message: 'Job not found' });
    }

    // If customer, ensure it's their job
    if (req.user.role === 'customer' && job.customer._id.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const invoice = await Invoice.findOne({ job: jobId })
      .populate('job', 'jobNumber serviceType vehicle')
      .populate('customer', 'firstName lastName email phone address')
      .populate('payments')
      .populate('createdBy', 'firstName lastName');

    if (!invoice) {
      return res.status(404).json({ message: 'Invoice not found' });
    }

    res.json({ invoice });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error fetching invoice' });
  }
});

// @desc    Process payment for invoice
// @route   POST /api/payments/invoice/:invoiceId/pay
// @access  Private/Admin
router.post('/invoice/:invoiceId/pay', protect, admin, [
  body('amount').isFloat({ min: 0.01 }).withMessage('Amount must be greater than 0'),
  body('paymentMethod').isIn(['cash', 'card', 'bank_transfer', 'online']).withMessage('Invalid payment method')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        message: 'Validation failed', 
        errors: errors.array() 
      });
    }

    const { invoiceId } = req.params;
    const { amount, paymentMethod, notes } = req.body;

    const invoice = await Invoice.findById(invoiceId).populate('customer job');
    if (!invoice) {
      return res.status(404).json({ message: 'Invoice not found' });
    }

    if (amount > invoice.balanceAmount) {
      return res.status(400).json({ message: 'Payment amount exceeds balance amount' });
    }

    // Create payment
    const payment = await Payment.create({
      job: invoice.job._id,
      customer: invoice.customer._id,
      paymentType: amount >= invoice.balanceAmount ? 'full' : 'partial',
      amount,
      paymentMethod,
      notes,
      status: 'completed',
      processedBy: req.user.id,
      processedAt: new Date()
    });

    // Update invoice
    invoice.paidAmount += amount;
    invoice.balanceAmount -= amount;
    invoice.payments.push(payment._id);
    
    if (invoice.balanceAmount <= 0) {
      invoice.status = 'paid';
      invoice.paidDate = new Date();
    } else {
      invoice.status = 'partially_paid';
    }
    
    await invoice.save();

    const populatedPayment = await Payment.findById(payment._id)
      .populate('job', 'jobNumber')
      .populate('customer', 'firstName lastName email');

    res.json({
      message: 'Payment processed successfully',
      payment: populatedPayment,
      invoice: {
        id: invoice._id,
        paidAmount: invoice.paidAmount,
        balanceAmount: invoice.balanceAmount,
        status: invoice.status
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error processing payment' });
  }
});

// @desc    Submit customer payment intent (bank transfer/cash)
// @route   POST /api/payments/customer/submit
// @access  Private/Customer or Admin
router.post('/customer/submit', protect, customerOrAdmin, [
  body('invoiceId').isMongoId().withMessage('Valid invoice ID is required'),
  body('paymentMethod').isIn(['bank_transfer', 'cash']).withMessage('Invalid payment method'),
  body('paymentReference').optional().isString().withMessage('Payment reference must be a string')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        message: 'Validation failed', 
        errors: errors.array() 
      });
    }

    const { invoiceId, paymentMethod, paymentReference } = req.body;

    // Get invoice
    const invoice = await Invoice.findById(invoiceId)
      .populate('customer', 'firstName lastName email')
      .populate('job', 'jobNumber');

    if (!invoice) {
      return res.status(404).json({ message: 'Invoice not found' });
    }

    // Check if customer owns this invoice
    if (req.user.role === 'customer' && invoice.customer._id.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Access denied. This invoice does not belong to you' });
    }

    // Check if invoice has balance
    if (invoice.balanceAmount <= 0) {
      return res.status(400).json({ message: 'Invoice is already paid in full' });
    }

    // Create pending payment
    const payment = await Payment.create({
      job: invoice.job._id,
      customer: invoice.customer._id,
      paymentType: 'full',
      amount: invoice.balanceAmount,
      paymentMethod,
      paymentReference,
      status: 'pending',
      notes: paymentMethod === 'bank_transfer' 
        ? 'Customer submitted bank transfer - awaiting admin verification'
        : 'Customer indicated cash payment - awaiting confirmation at workshop'
    });

    // Add payment to invoice (but don't update paid amounts yet)
    invoice.payments.push(payment._id);
    await invoice.save();

    const populatedPayment = await Payment.findById(payment._id)
      .populate('job', 'jobNumber')
      .populate('customer', 'firstName lastName email');

    // Send pending payment email
    try {
      if (invoice.customer.email) {
        await emailService.sendPaymentPendingEmail(
          invoice.customer.email,
          `${invoice.customer.firstName} ${invoice.customer.lastName}`,
          {
            amount: payment.amount,
            paymentMethod,
            jobNumber: invoice.job.jobNumber,
            transactionId: payment.transactionId,
            paymentReference
          }
        );
      }
    } catch (emailError) {
      console.error('Failed to send pending payment email:', emailError);
    }

    res.status(201).json({
      success: true,
      message: 'Payment submission received. Awaiting admin verification.',
      payment: populatedPayment
    });
  } catch (error) {
    console.error('Customer Payment Submission Error:', error);
    res.status(500).json({ 
      message: 'Failed to submit payment',
      error: error.message 
    });
  }
});

// @desc    Create PayPal order for invoice payment
// @route   POST /api/payments/paypal/create-order
// @access  Private/Customer or Admin
router.post('/paypal/create-order', protect, customerOrAdmin, [
  body('invoiceId').isMongoId().withMessage('Valid invoice ID is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        message: 'Validation failed', 
        errors: errors.array() 
      });
    }

    const { invoiceId } = req.body;

    // Get invoice
    const invoice = await Invoice.findById(invoiceId)
      .populate('customer', 'firstName lastName email')
      .populate('job', 'jobNumber');

    if (!invoice) {
      return res.status(404).json({ message: 'Invoice not found' });
    }

    // Check if customer owns this invoice
    if (req.user.role === 'customer' && invoice.customer._id.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Access denied' });
    }

    // Check if invoice has balance
    if (invoice.balanceAmount <= 0) {
      return res.status(400).json({ message: 'Invoice is already paid in full' });
    }

    // Create PayPal order
    console.log('📦 Creating PayPal order:', {
      invoiceNumber: invoice.invoiceNumber,
      amount: invoice.balanceAmount,
      currency: 'USD',
      businessAccount: process.env.PAYPAL_CLIENT_ID?.substring(0, 20) + '...'
    });

    const paypalOrder = await paypalService.createOrder({
      invoiceNumber: invoice.invoiceNumber,
      amount: invoice.balanceAmount,
      currency: 'USD',
      description: `Payment for Job ${invoice.job.jobNumber}`,
      customerEmail: invoice.customer.email
    });

    console.log('✅ PayPal order created successfully:', paypalOrder.orderId);

    res.json({
      success: true,
      orderId: paypalOrder.orderId,
      invoiceId: invoice._id
    });
  } catch (error) {
    console.error('❌ PayPal Order Creation Error:', {
      message: error.message,
      statusCode: error.statusCode,
      details: error.details || error.response?.data,
      stack: error.stack
    });
    res.status(500).json({ 
      message: 'Failed to create PayPal order',
      error: error.message,
      details: 'Please check if PayPal sandbox Business account has "Payment Receiving" enabled'
    });
  }
});

// @desc    Capture PayPal payment
// @route   POST /api/payments/paypal/capture-payment
// @access  Private/Customer or Admin
router.post('/paypal/capture-payment', protect, customerOrAdmin, [
  body('orderId').notEmpty().withMessage('PayPal order ID is required'),
  body('invoiceId').isMongoId().withMessage('Valid invoice ID is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        message: 'Validation failed', 
        errors: errors.array() 
      });
    }

    const { orderId, invoiceId } = req.body;

    // Get invoice
    const invoice = await Invoice.findById(invoiceId)
      .populate('customer', 'firstName lastName email')
      .populate('job', 'jobNumber serviceType');

    if (!invoice) {
      return res.status(404).json({ message: 'Invoice not found' });
    }

    // Check if customer owns this invoice
    if (req.user.role === 'customer' && invoice.customer._id.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Access denied' });
    }

    // Capture payment from PayPal
    const captureResult = await paypalService.capturePayment(orderId);

    if (!captureResult.success) {
      return res.status(400).json({ 
        message: 'Failed to capture PayPal payment' 
      });
    }

    // Create payment record
    const payment = await Payment.create({
      job: invoice.job._id,
      customer: invoice.customer._id,
      paymentType: captureResult.amount >= invoice.balanceAmount ? 'full' : 'partial',
      amount: captureResult.amount,
      paymentMethod: 'paypal',
      status: 'completed',
      paypalOrderId: orderId,
      paypalTransactionId: captureResult.transactionId,
      paymentReference: `PayPal: ${captureResult.payerEmail}`,
      processedBy: req.user.id,
      processedAt: new Date()
    });

    // Update invoice
    invoice.paidAmount += captureResult.amount;
    invoice.balanceAmount = Math.max(0, invoice.balanceAmount - captureResult.amount);
    invoice.payments.push(payment._id);
    
    if (invoice.balanceAmount <= 0) {
      invoice.status = 'paid';
      invoice.paidDate = new Date();
    } else {
      invoice.status = 'partially_paid';
    }
    
    await invoice.save();

    // Send payment confirmation email
    try {
      if (invoice.customer.email) {
        await emailService.sendPaymentConfirmation(
          invoice.customer.email,
          `${invoice.customer.firstName} ${invoice.customer.lastName}`,
          {
            paymentType: 'Invoice Payment',
            amount: captureResult.amount,
            jobNumber: invoice.job.jobNumber,
            transactionId: payment.transactionId,
            paymentMethod: 'PayPal'
          }
        );
      }
    } catch (emailError) {
      console.error('Failed to send payment confirmation email:', emailError);
    }

    const populatedPayment = await Payment.findById(payment._id)
      .populate('job', 'jobNumber')
      .populate('customer', 'firstName lastName email');

    res.json({
      success: true,
      message: 'Payment processed successfully',
      payment: populatedPayment,
      invoice: {
        id: invoice._id,
        status: invoice.status,
        paidAmount: invoice.paidAmount,
        balanceAmount: invoice.balanceAmount
      }
    });
  } catch (error) {
    console.error('PayPal Payment Capture Error:', error);
    res.status(500).json({ 
      message: 'Failed to process PayPal payment',
      error: error.message 
    });
  }
});

// @desc    Update payment status manually (for bank transfer, cash, etc.)
// @route   PUT /api/payments/:paymentId/status
// @access  Private/Admin
router.put('/:paymentId/status', protect, admin, [
  body('status').isIn(['pending', 'completed', 'failed']).withMessage('Invalid status')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        message: 'Validation failed', 
        errors: errors.array() 
      });
    }

    const { paymentId } = req.params;
    const { status, notes } = req.body;

    const payment = await Payment.findById(paymentId)
      .populate('job', 'jobNumber')
      .populate('customer', 'firstName lastName email');

    if (!payment) {
      return res.status(404).json({ message: 'Payment not found' });
    }

    const oldStatus = payment.status;
    payment.status = status;
    
    if (notes) {
      payment.notes = notes;
    }

    if (status === 'completed' && oldStatus !== 'completed') {
      payment.processedBy = req.user.id;
      payment.processedAt = new Date();
      payment.approvedAt = new Date();

      // Update invoice if this payment is for an invoice
      const invoice = await Invoice.findOne({ payments: payment._id });
      if (invoice) {
        console.log('=== UPDATING INVOICE AFTER PAYMENT APPROVAL ===');
        console.log('Invoice ID:', invoice._id);
        console.log('Payment Amount:', payment.amount);
        console.log('Old Invoice Paid Amount:', invoice.paidAmount);
        
        // Recalculate paid amount from all completed payments
        const completedPayments = await Payment.find({
          _id: { $in: invoice.payments },
          status: 'completed'
        });
        
        console.log('Completed Payments Count (before):', completedPayments.length);
        
        // Add current payment amount to total (since it's not saved as completed yet)
        const totalPaid = completedPayments.reduce((sum, p) => sum + p.amount, 0) + payment.amount;
        
        console.log('Total Paid (calculated):', totalPaid);
        console.log('Invoice Total:', invoice.totalAmount);

        invoice.paidAmount = totalPaid;
        invoice.balanceAmount = Math.max(0, invoice.totalAmount - totalPaid);
        
        console.log('New Balance Amount:', invoice.balanceAmount);
        
        if (invoice.balanceAmount <= 0) {
          invoice.status = 'paid';
          invoice.paidDate = new Date();
          console.log('Invoice Status: PAID');
        } else if (totalPaid > 0) {
          invoice.status = 'partially_paid';
          console.log('Invoice Status: PARTIALLY PAID');
        }
        
        await invoice.save();
        console.log('Invoice updated successfully');
      }
    }

    await payment.save();

    // Send email notification to customer
    try {
      if (payment.customer && payment.customer.email) {
        const customerName = `${payment.customer.firstName} ${payment.customer.lastName}`;
        const paymentData = {
          amount: payment.amount,
          paymentMethod: payment.paymentMethod,
          jobNumber: payment.job.jobNumber,
          transactionId: payment.transactionId || payment.paymentReference,
          paymentReference: payment.paymentReference
        };

        if (status === 'completed' && oldStatus !== 'completed') {
          await emailService.sendPaymentApprovalEmail(
            payment.customer.email,
            customerName,
            paymentData
          );
        } else if (status === 'failed' && oldStatus !== 'failed') {
          await emailService.sendPaymentRejectionEmail(
            payment.customer.email,
            customerName,
            { ...paymentData, reason: notes || 'Payment could not be verified' }
          );
        }
      }
    } catch (emailError) {
      console.error('Failed to send payment status email:', emailError);
      // Don't fail the request if email fails
    }

    res.json({
      success: true,
      message: 'Payment status updated successfully',
      payment
    });
  } catch (error) {
    console.error('Payment Status Update Error:', error);
    res.status(500).json({ 
      message: 'Failed to update payment status',
      error: error.message 
    });
  }
});

// @desc    Create manual payment (bank transfer, cash)
// @route   POST /api/payments/manual
// @access  Private/Admin
router.post('/manual', protect, admin, [
  body('invoiceId').isMongoId().withMessage('Valid invoice ID is required'),
  body('amount').isFloat({ min: 0.01 }).withMessage('Amount must be greater than 0'),
  body('paymentMethod').isIn(['cash', 'bank_transfer', 'card']).withMessage('Invalid payment method')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        message: 'Validation failed', 
        errors: errors.array() 
      });
    }

    const { invoiceId, amount, paymentMethod, paymentReference, notes } = req.body;

    const invoice = await Invoice.findById(invoiceId)
      .populate('customer', 'firstName lastName email')
      .populate('job', 'jobNumber');

    if (!invoice) {
      return res.status(404).json({ message: 'Invoice not found' });
    }

    if (amount > invoice.balanceAmount) {
      return res.status(400).json({ message: 'Payment amount exceeds balance amount' });
    }

    // Create payment
    const payment = await Payment.create({
      job: invoice.job._id,
      customer: invoice.customer._id,
      paymentType: amount >= invoice.balanceAmount ? 'full' : 'partial',
      amount,
      paymentMethod,
      paymentReference,
      notes,
      status: 'completed',
      processedBy: req.user.id,
      processedAt: new Date()
    });

    // Update invoice
    invoice.paidAmount += amount;
    invoice.balanceAmount = Math.max(0, invoice.balanceAmount - amount);
    invoice.payments.push(payment._id);
    
    if (invoice.balanceAmount <= 0) {
      invoice.status = 'paid';
      invoice.paidDate = new Date();
    } else {
      invoice.status = 'partially_paid';
    }
    
    await invoice.save();

    const populatedPayment = await Payment.findById(payment._id)
      .populate('job', 'jobNumber')
      .populate('customer', 'firstName lastName email')
      .populate('processedBy', 'firstName lastName');

    res.status(201).json({
      success: true,
      message: 'Payment recorded successfully',
      payment: populatedPayment,
      invoice: {
        id: invoice._id,
        status: invoice.status,
        paidAmount: invoice.paidAmount,
        balanceAmount: invoice.balanceAmount
      }
    });
  } catch (error) {
    console.error('Manual Payment Error:', error);
    res.status(500).json({ 
      message: 'Failed to record payment',
      error: error.message 
    });
  }
});

// @desc    Generate and download invoice PDF
// @route   GET /api/payments/invoice/:invoiceId/pdf
// @access  Private
router.get('/invoice/:invoiceId/pdf', protect, async (req, res) => {
  try {
    const { invoiceId } = req.params;

    // Fetch invoice with all related data
    const invoice = await Invoice.findById(invoiceId)
      .populate('customer', 'firstName lastName email phone')
      .populate('job', 'jobNumber serviceType description status vehicle');

    if (!invoice) {
      return res.status(404).json({ message: 'Invoice not found' });
    }

    // Authorization check - customer can only view their own invoices
    if (req.user.role === 'customer' && invoice.customer._id.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Access denied' });
    }

    // Fetch payments for this invoice
    const payments = await Payment.find({ 
      _id: { $in: invoice.payments } 
    }).sort({ createdAt: -1 });

    // Prepare data for PDF
    const pdfData = {
      invoice: {
        invoiceNumber: invoice.invoiceNumber,
        invoiceDate: invoice.invoiceDate,
        dueDate: invoice.dueDate,
        status: invoice.status,
        items: invoice.items || [],
        subtotal: invoice.subtotal || invoice.totalAmount,
        tax: invoice.tax || 0,
        discount: invoice.discount || 0,
        totalAmount: invoice.totalAmount,
        paidAmount: invoice.paidAmount,
        balanceAmount: invoice.balanceAmount
      },
      customer: {
        firstName: invoice.customer.firstName,
        lastName: invoice.customer.lastName,
        email: invoice.customer.email,
        phone: invoice.customer.phone
      },
      job: {
        jobNumber: invoice.job.jobNumber,
        serviceType: invoice.job.serviceType,
        description: invoice.job.description,
        status: invoice.job.status
      },
      vehicle: invoice.job.vehicle ? {
        make: invoice.job.vehicle.make,
        model: invoice.job.vehicle.model,
        year: invoice.job.vehicle.year,
        licensePlate: invoice.job.vehicle.licensePlate,
        vin: invoice.job.vehicle.vin
      } : null,
      payments: payments.map(p => ({
        amount: p.amount,
        paymentMethod: p.paymentMethod,
        status: p.status,
        createdAt: p.createdAt
      }))
    };

    // Generate PDF
    const pdfBuffer = await invoicePDFService.generateInvoicePDF(pdfData);

    // Set response headers for PDF download
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=Invoice_${invoice.invoiceNumber}.pdf`);
    res.setHeader('Content-Length', pdfBuffer.length);

    res.send(pdfBuffer);
  } catch (error) {
    console.error('PDF Generation Error:', error);
    res.status(500).json({ 
      message: 'Failed to generate invoice PDF',
      error: error.message 
    });
  }
});

// @desc    Email invoice PDF to customer
// @route   POST /api/payments/invoice/:invoiceId/email
// @access  Private/Admin
router.post('/invoice/:invoiceId/email', protect, admin, async (req, res) => {
  try {
    const { invoiceId } = req.params;

    // Fetch invoice with all related data
    const invoice = await Invoice.findById(invoiceId)
      .populate('customer', 'firstName lastName email phone')
      .populate('job', 'jobNumber serviceType description status vehicle');

    if (!invoice) {
      return res.status(404).json({ message: 'Invoice not found' });
    }

    if (!invoice.customer.email) {
      return res.status(400).json({ message: 'Customer email not found' });
    }

    // Fetch payments for this invoice
    const payments = await Payment.find({ 
      _id: { $in: invoice.payments } 
    }).sort({ createdAt: -1 });

    // Prepare data for PDF
    const pdfData = {
      invoice: {
        invoiceNumber: invoice.invoiceNumber,
        invoiceDate: invoice.invoiceDate,
        dueDate: invoice.dueDate,
        status: invoice.status,
        items: invoice.items || [],
        subtotal: invoice.subtotal || invoice.totalAmount,
        tax: invoice.tax || 0,
        discount: invoice.discount || 0,
        totalAmount: invoice.totalAmount,
        paidAmount: invoice.paidAmount,
        balanceAmount: invoice.balanceAmount
      },
      customer: {
        firstName: invoice.customer.firstName,
        lastName: invoice.customer.lastName,
        email: invoice.customer.email,
        phone: invoice.customer.phone
      },
      job: {
        jobNumber: invoice.job.jobNumber,
        serviceType: invoice.job.serviceType,
        description: invoice.job.description,
        status: invoice.job.status
      },
      vehicle: invoice.job.vehicle ? {
        make: invoice.job.vehicle.make,
        model: invoice.job.vehicle.model,
        year: invoice.job.vehicle.year,
        licensePlate: invoice.job.vehicle.licensePlate,
        vin: invoice.job.vehicle.vin
      } : null,
      payments: payments.map(p => ({
        amount: p.amount,
        paymentMethod: p.paymentMethod,
        status: p.status,
        createdAt: p.createdAt
      }))
    };

    // Generate PDF buffer
    const pdfBuffer = await invoicePDFService.generateInvoicePDF(pdfData);

    // Send email with PDF attachment
    await emailService.sendInvoiceWithPDF(
      invoice.customer.email,
      {
        customerName: `${invoice.customer.firstName} ${invoice.customer.lastName}`,
        invoiceNumber: invoice.invoiceNumber,
        totalAmount: invoice.totalAmount,
        dueDate: invoice.dueDate,
        balanceAmount: invoice.balanceAmount
      },
      pdfBuffer,
      `Invoice_${invoice.invoiceNumber}.pdf`
    );

    // Update invoice status to 'sent' if it was draft
    if (invoice.status === 'draft') {
      invoice.status = 'sent';
      invoice.sentDate = new Date();
      await invoice.save();
    }

    res.json({
      success: true,
      message: `Invoice sent successfully to ${invoice.customer.email}`
    });
  } catch (error) {
    console.error('Email Invoice Error:', error);
    res.status(500).json({ 
      message: 'Failed to email invoice',
      error: error.message 
    });
  }
});

module.exports = router;
