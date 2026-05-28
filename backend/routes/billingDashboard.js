const express = require('express');
const mongoose = require('mongoose');
const { Payment, Invoice } = require('../models/Payment');
const Job = require('../models/Job');
const { protect, admin } = require('../middleware/auth');

const router = express.Router();

// @desc    Get billing dashboard overview
// @route   GET /api/billing-dashboard/overview
// @access  Private/Admin
router.get('/overview', protect, admin, async (req, res) => {
  try {
    const now = new Date();
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfYear = new Date(now.getFullYear(), 0, 1);

    // Invoice statistics
    const totalInvoices = await Invoice.countDocuments();
    const paidInvoices = await Invoice.countDocuments({ status: 'paid' });
    const pendingInvoices = await Invoice.countDocuments({ 
      status: { $in: ['sent', 'partially_paid'] } 
    });
    const overdueInvoices = await Invoice.countDocuments({ 
      status: 'overdue' 
    });

    // Revenue metrics
    const totalRevenue = await Invoice.aggregate([
      { $match: { status: 'paid' } },
      { $group: { _id: null, total: { $sum: '$totalAmount' } } }
    ]);

    const monthlyRevenue = await Invoice.aggregate([
      { 
        $match: { 
          status: 'paid',
          paidDate: { $gte: startOfMonth }
        } 
      },
      { $group: { _id: null, total: { $sum: '$totalAmount' } } }
    ]);

    const yearlyRevenue = await Invoice.aggregate([
      { 
        $match: { 
          status: 'paid',
          paidDate: { $gte: startOfYear }
        } 
      },
      { $group: { _id: null, total: { $sum: '$totalAmount' } } }
    ]);

    const todayRevenue = await Invoice.aggregate([
      { 
        $match: { 
          status: 'paid',
          paidDate: { $gte: startOfDay }
        } 
      },
      { $group: { _id: null, total: { $sum: '$totalAmount' } } }
    ]);

    // Outstanding balances
    const outstandingBalance = await Invoice.aggregate([
      { 
        $match: { 
          status: { $in: ['sent', 'partially_paid', 'overdue'] } 
        } 
      },
      { $group: { _id: null, total: { $sum: '$balanceAmount' } } }
    ]);

    // Payment method distribution
    const paymentMethodStats = await Payment.aggregate([
      { $match: { status: 'completed' } },
      {
        $group: {
          _id: '$paymentMethod',
          count: { $sum: 1 },
          totalAmount: { $sum: '$amount' }
        }
      },
      { $sort: { totalAmount: -1 } }
    ]);

    // Recent invoice activity (last 7 days)
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const recentInvoiceCount = await Invoice.countDocuments({
      createdAt: { $gte: sevenDaysAgo }
    });

    const recentPaymentCount = await Payment.countDocuments({
      createdAt: { $gte: sevenDaysAgo },
      status: 'completed'
    });

    res.json({
      invoiceStats: {
        total: totalInvoices,
        paid: paidInvoices,
        pending: pendingInvoices,
        overdue: overdueInvoices,
        recentCount: recentInvoiceCount
      },
      revenue: {
        total: totalRevenue[0]?.total || 0,
        monthly: monthlyRevenue[0]?.total || 0,
        yearly: yearlyRevenue[0]?.total || 0,
        today: todayRevenue[0]?.total || 0,
        outstanding: outstandingBalance[0]?.total || 0
      },
      payments: {
        recentCount: recentPaymentCount,
        methodDistribution: paymentMethodStats
      }
    });
  } catch (error) {
    console.error('Billing Dashboard Overview Error:', error);
    res.status(500).json({ 
      message: 'Failed to fetch billing dashboard data',
      error: error.message 
    });
  }
});

// @desc    Get invoice status breakdown
// @route   GET /api/billing-dashboard/invoice-status
// @access  Private/Admin
router.get('/invoice-status', protect, admin, async (req, res) => {
  try {
    const { period = 'month' } = req.query;
    
    let startDate;
    const now = new Date();
    
    switch (period) {
      case 'week':
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case 'month':
        startDate = new Date(now.getFullYear(), now.getMonth(), 1);
        break;
      case 'year':
        startDate = new Date(now.getFullYear(), 0, 1);
        break;
      default:
        startDate = new Date(now.getFullYear(), now.getMonth(), 1);
    }

    // Invoice status distribution over time
    const statusTimeSeries = await Invoice.aggregate([
      { $match: { createdAt: { $gte: startDate } } },
      {
        $group: {
          _id: {
            date: {
              $dateToString: {
                format: period === 'year' ? '%Y-%m' : '%Y-%m-%d',
                date: '$createdAt'
              }
            },
            status: '$status'
          },
          count: { $sum: 1 },
          totalAmount: { $sum: '$totalAmount' }
        }
      },
      { $sort: { '_id.date': 1 } }
    ]);

    // Current status breakdown
    const currentStatusBreakdown = await Invoice.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          totalAmount: { $sum: '$totalAmount' },
          balanceAmount: { $sum: '$balanceAmount' }
        }
      }
    ]);

    res.json({
      timeSeries: statusTimeSeries,
      currentBreakdown: currentStatusBreakdown
    });
  } catch (error) {
    console.error('Invoice Status Error:', error);
    res.status(500).json({ 
      message: 'Failed to fetch invoice status data',
      error: error.message 
    });
  }
});

// @desc    Get revenue metrics and trends
// @route   GET /api/billing-dashboard/revenue-metrics
// @access  Private/Admin
router.get('/revenue-metrics', protect, admin, async (req, res) => {
  try {
    const { period = 'month', months = 6 } = req.query;
    
    const now = new Date();
    let startDate;
    
    if (period === 'custom' && months) {
      startDate = new Date(now);
      startDate.setMonth(startDate.getMonth() - parseInt(months));
    } else {
      startDate = new Date(now.getFullYear(), now.getMonth() - 6, 1);
    }

    // Revenue trend over time
    const revenueTrend = await Invoice.aggregate([
      {
        $match: {
          paidDate: { $gte: startDate },
          status: 'paid'
        }
      },
      {
        $group: {
          _id: {
            year: { $year: '$paidDate' },
            month: { $month: '$paidDate' }
          },
          revenue: { $sum: '$totalAmount' },
          invoiceCount: { $sum: 1 },
          averageInvoiceValue: { $avg: '$totalAmount' }
        }
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } }
    ]);

    // Daily revenue for current month
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const dailyRevenue = await Invoice.aggregate([
      {
        $match: {
          paidDate: { $gte: startOfMonth },
          status: 'paid'
        }
      },
      {
        $group: {
          _id: {
            $dateToString: { format: '%Y-%m-%d', date: '$paidDate' }
          },
          revenue: { $sum: '$totalAmount' },
          count: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    // Revenue by service type
    const revenueByService = await Invoice.aggregate([
      {
        $match: {
          paidDate: { $gte: startDate },
          status: 'paid'
        }
      },
      {
        $lookup: {
          from: 'jobs',
          localField: 'job',
          foreignField: '_id',
          as: 'jobDetails'
        }
      },
      { $unwind: '$jobDetails' },
      {
        $group: {
          _id: '$jobDetails.serviceType',
          revenue: { $sum: '$totalAmount' },
          count: { $sum: 1 },
          averageValue: { $avg: '$totalAmount' }
        }
      },
      { $sort: { revenue: -1 } }
    ]);

    // Payment collection efficiency
    const paymentStats = await Invoice.aggregate([
      {
        $match: {
          issuedDate: { $gte: startDate }
        }
      },
      {
        $group: {
          _id: null,
          totalIssued: { $sum: 1 },
          paidOnTime: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $eq: ['$status', 'paid'] },
                    { $lte: ['$paidDate', '$dueDate'] }
                  ]
                },
                1,
                0
              ]
            }
          },
          paidLate: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $eq: ['$status', 'paid'] },
                    { $gt: ['$paidDate', '$dueDate'] }
                  ]
                },
                1,
                0
              ]
            }
          },
          averageDaysToPay: {
            $avg: {
              $cond: [
                { $eq: ['$status', 'paid'] },
                {
                  $divide: [
                    { $subtract: ['$paidDate', '$issuedDate'] },
                    1000 * 60 * 60 * 24
                  ]
                },
                null
              ]
            }
          }
        }
      }
    ]);

    res.json({
      revenueTrend,
      dailyRevenue,
      revenueByService,
      collectionEfficiency: paymentStats[0] || {
        totalIssued: 0,
        paidOnTime: 0,
        paidLate: 0,
        averageDaysToPay: 0
      }
    });
  } catch (error) {
    console.error('Revenue Metrics Error:', error);
    res.status(500).json({ 
      message: 'Failed to fetch revenue metrics',
      error: error.message 
    });
  }
});

// @desc    Get pending and overdue invoices
// @route   GET /api/billing-dashboard/pending-invoices
// @access  Private/Admin
router.get('/pending-invoices', protect, admin, async (req, res) => {
  try {
    const now = new Date();
    
    // Find overdue invoices
    const overdueInvoices = await Invoice.find({
      dueDate: { $lt: now },
      status: { $in: ['sent', 'partially_paid'] }
    })
      .populate('customer', 'firstName lastName email phone')
      .populate('job', 'jobNumber serviceType')
      .sort({ dueDate: 1 })
      .limit(20);

    // Find pending invoices (not paid, not overdue)
    const pendingInvoices = await Invoice.find({
      dueDate: { $gte: now },
      status: { $in: ['sent', 'partially_paid'] }
    })
      .populate('customer', 'firstName lastName email phone')
      .populate('job', 'jobNumber serviceType')
      .sort({ dueDate: 1 })
      .limit(20);

    // Calculate aging analysis
    const agingAnalysis = await Invoice.aggregate([
      {
        $match: {
          status: { $in: ['sent', 'partially_paid', 'overdue'] }
        }
      },
      {
        $addFields: {
          daysOverdue: {
            $divide: [
              { $subtract: [now, '$dueDate'] },
              1000 * 60 * 60 * 24
            ]
          }
        }
      },
      {
        $group: {
          _id: {
            $switch: {
              branches: [
                { case: { $lte: ['$daysOverdue', 0] }, then: 'current' },
                { case: { $lte: ['$daysOverdue', 30] }, then: '1-30 days' },
                { case: { $lte: ['$daysOverdue', 60] }, then: '31-60 days' },
                { case: { $lte: ['$daysOverdue', 90] }, then: '61-90 days' }
              ],
              default: '90+ days'
            }
          },
          count: { $sum: 1 },
          totalAmount: { $sum: '$balanceAmount' }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    res.json({
      overdue: overdueInvoices,
      pending: pendingInvoices,
      agingAnalysis
    });
  } catch (error) {
    console.error('Pending Invoices Error:', error);
    res.status(500).json({ 
      message: 'Failed to fetch pending invoices',
      error: error.message 
    });
  }
});

// @desc    Get payment activity feed
// @route   GET /api/billing-dashboard/payment-activity
// @access  Private/Admin
router.get('/payment-activity', protect, admin, async (req, res) => {
  try {
    const { limit = 20, days = 7 } = req.query;
    
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - parseInt(days));

    // Recent payments
    const recentPayments = await Payment.find({
      createdAt: { $gte: startDate }
    })
      .populate('customer', 'firstName lastName email')
      .populate('job', 'jobNumber serviceType')
      .populate('processedBy', 'firstName lastName')
      .sort({ createdAt: -1 })
      .limit(parseInt(limit));

    // Payment statistics for the period
    const paymentStats = await Payment.aggregate([
      {
        $match: {
          createdAt: { $gte: startDate },
          status: 'completed'
        }
      },
      {
        $group: {
          _id: {
            $dateToString: { format: '%Y-%m-%d', date: '$createdAt' }
          },
          count: { $sum: 1 },
          totalAmount: { $sum: '$amount' }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    res.json({
      recentPayments,
      dailyStats: paymentStats
    });
  } catch (error) {
    console.error('Payment Activity Error:', error);
    res.status(500).json({ 
      message: 'Failed to fetch payment activity',
      error: error.message 
    });
  }
});

// @desc    Get top customers by revenue
// @route   GET /api/billing-dashboard/top-customers
// @access  Private/Admin
router.get('/top-customers', protect, admin, async (req, res) => {
  try {
    const { limit = 10, period = 'year' } = req.query;
    
    let startDate;
    const now = new Date();
    
    switch (period) {
      case 'month':
        startDate = new Date(now.getFullYear(), now.getMonth(), 1);
        break;
      case 'year':
        startDate = new Date(now.getFullYear(), 0, 1);
        break;
      case 'all':
        startDate = new Date(2000, 0, 1);
        break;
      default:
        startDate = new Date(now.getFullYear(), 0, 1);
    }

    const topCustomers = await Invoice.aggregate([
      {
        $match: {
          status: 'paid',
          paidDate: { $gte: startDate }
        }
      },
      {
        $group: {
          _id: '$customer',
          totalRevenue: { $sum: '$totalAmount' },
          invoiceCount: { $sum: 1 },
          averageInvoiceValue: { $avg: '$totalAmount' }
        }
      },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'customerDetails'
        }
      },
      { $unwind: '$customerDetails' },
      { $sort: { totalRevenue: -1 } },
      { $limit: parseInt(limit) },
      {
        $project: {
          _id: 1,
          totalRevenue: 1,
          invoiceCount: 1,
          averageInvoiceValue: 1,
          'customerDetails.firstName': 1,
          'customerDetails.lastName': 1,
          'customerDetails.email': 1,
          'customerDetails.phone': 1
        }
      }
    ]);

    res.json({ topCustomers });
  } catch (error) {
    console.error('Top Customers Error:', error);
    res.status(500).json({ 
      message: 'Failed to fetch top customers',
      error: error.message 
    });
  }
});

// @desc    Get billing analytics summary
// @route   GET /api/billing-dashboard/analytics
// @access  Private/Admin
router.get('/analytics', protect, admin, async (req, res) => {
  try {
    const now = new Date();
    const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const currentMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    // Current month stats
    const currentMonthStats = await Invoice.aggregate([
      {
        $match: {
          createdAt: { $gte: currentMonth }
        }
      },
      {
        $group: {
          _id: null,
          totalInvoices: { $sum: 1 },
          totalAmount: { $sum: '$totalAmount' },
          paidAmount: { $sum: '$paidAmount' },
          outstandingAmount: { $sum: '$balanceAmount' }
        }
      }
    ]);

    // Last month stats for comparison
    const lastMonthStats = await Invoice.aggregate([
      {
        $match: {
          createdAt: { $gte: lastMonth, $lt: currentMonth }
        }
      },
      {
        $group: {
          _id: null,
          totalInvoices: { $sum: 1 },
          totalAmount: { $sum: '$totalAmount' },
          paidAmount: { $sum: '$paidAmount' }
        }
      }
    ]);

    // Calculate growth percentages
    const current = currentMonthStats[0] || { totalInvoices: 0, totalAmount: 0, paidAmount: 0, outstandingAmount: 0 };
    const previous = lastMonthStats[0] || { totalInvoices: 0, totalAmount: 0, paidAmount: 0 };

    const invoiceGrowth = previous.totalInvoices > 0 
      ? ((current.totalInvoices - previous.totalInvoices) / previous.totalInvoices * 100).toFixed(2)
      : 0;

    const revenueGrowth = previous.paidAmount > 0
      ? ((current.paidAmount - previous.paidAmount) / previous.paidAmount * 100).toFixed(2)
      : 0;

    // Average invoice value
    const avgInvoiceValue = current.totalInvoices > 0
      ? (current.totalAmount / current.totalInvoices).toFixed(2)
      : 0;

    // Collection rate
    const collectionRate = current.totalAmount > 0
      ? ((current.paidAmount / current.totalAmount) * 100).toFixed(2)
      : 0;

    res.json({
      currentMonth: {
        ...current,
        avgInvoiceValue: parseFloat(avgInvoiceValue),
        collectionRate: parseFloat(collectionRate)
      },
      growth: {
        invoices: parseFloat(invoiceGrowth),
        revenue: parseFloat(revenueGrowth)
      }
    });
  } catch (error) {
    console.error('Billing Analytics Error:', error);
    res.status(500).json({ 
      message: 'Failed to fetch billing analytics',
      error: error.message 
    });
  }
});

module.exports = router;
