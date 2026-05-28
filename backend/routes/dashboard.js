const express = require('express');
const mongoose = require('mongoose');
const Job = require('../models/Job');
const User = require('../models/User');
const Employee = require('../models/Employee');
const Appointment = require('../models/Appointment');
const { protect, admin, customerOrAdmin } = require('../middleware/auth');

const router = express.Router();

// @desc    Get admin dashboard data
// @route   GET /api/dashboard/admin
// @access  Private/Admin
router.get('/admin', protect, admin, async (req, res) => {
  try {
    // Get current date ranges
    const now = new Date();
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfWeek = new Date(now.getFullYear(), now.getMonth(), now.getDate() - now.getDay());
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfYear = new Date(now.getFullYear(), 0, 1);

    // Basic counts
    const totalJobs = await Job.countDocuments();
    const totalCustomers = await User.countDocuments({ role: 'customer' });
    const totalEmployees = await Employee.countDocuments();
    const totalAppointments = await Appointment.countDocuments();

    // Today's data
    const todayJobs = await Job.countDocuments({
      createdAt: { $gte: startOfDay }
    });
    const todayAppointments = await Appointment.countDocuments({
      appointmentDate: { $gte: startOfDay, $lt: new Date(startOfDay.getTime() + 24 * 60 * 60 * 1000) }
    });

    // Job status distribution
    const jobStatusCounts = await Job.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]);

    // Monthly revenue calculation
    const monthlyRevenue = await Job.aggregate([
      {
        $match: {
          status: { $in: ['Completed', 'Delivered'] },
          actualCompletionDate: { $gte: startOfMonth }
        }
      },
      {
        $group: {
          _id: null,
          total: { $sum: '$actualCost.total' }
        }
      }
    ]);

    // Yearly revenue calculation
    const yearlyRevenue = await Job.aggregate([
      {
        $match: {
          status: { $in: ['Completed', 'Delivered'] },
          actualCompletionDate: { $gte: startOfYear }
        }
      },
      {
        $group: {
          _id: null,
          total: { $sum: '$actualCost.total' }
        }
      }
    ]);

    // Monthly revenue trend (last 6 months)
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    const monthlyTrend = await Job.aggregate([
      {
        $match: {
          status: { $in: ['Completed', 'Delivered'] },
          actualCompletionDate: { $gte: sixMonthsAgo }
        }
      },
      {
        $group: {
          _id: {
            year: { $year: '$actualCompletionDate' },
            month: { $month: '$actualCompletionDate' }
          },
          revenue: { $sum: '$actualCost.total' },
          jobCount: { $sum: 1 }
        }
      },
      {
        $sort: { '_id.year': 1, '_id.month': 1 }
      }
    ]);

    // Recent jobs
    const recentJobs = await Job.find()
      .populate('customer', 'firstName lastName')
      .populate('assignedEmployee', 'firstName lastName')
      .sort({ createdAt: -1 })
      .limit(5)
      .select('jobNumber vehicle.make vehicle.model status priority createdAt');

    // Recent appointments
    const recentAppointments = await Appointment.find()
      .populate('customer', 'firstName lastName')
      .sort({ appointmentDate: 1 })
      .limit(5)
      .select('customer vehicle.make vehicle.model appointmentDate timeSlot status');

    // Top employees by completed jobs
    const topEmployees = await Job.aggregate([
      {
        $match: {
          status: { $in: ['Completed', 'Delivered'] },
          assignedEmployee: { $ne: null },
          actualCompletionDate: { $gte: startOfMonth }
        }
      },
      {
        $group: {
          _id: '$assignedEmployee',
          completedJobs: { $sum: 1 },
          totalRevenue: { $sum: '$actualCost.total' }
        }
      },
      {
        $lookup: {
          from: 'employees',
          localField: '_id',
          foreignField: '_id',
          as: 'employee'
        }
      },
      {
        $unwind: '$employee'
      },
      {
        $sort: { completedJobs: -1 }
      },
      {
        $limit: 5
      }
    ]);

    // Service type popularity
    const serviceTypeStats = await Job.aggregate([
      {
        $group: {
          _id: '$serviceType',
          count: { $sum: 1 },
          averageRevenue: { $avg: '$actualCost.total' }
        }
      },
      {
        $sort: { count: -1 }
      }
    ]);

    res.json({
      overview: {
        totalJobs,
        totalCustomers,
        totalEmployees,
        totalAppointments,
        todayJobs,
        todayAppointments
      },
      revenue: {
        monthly: monthlyRevenue[0]?.total || 0,
        yearly: yearlyRevenue[0]?.total || 0,
        trend: monthlyTrend
      },
      jobStatusCounts,
      recentJobs,
      recentAppointments,
      topEmployees,
      serviceTypeStats
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error fetching admin dashboard data' });
  }
});

// @desc    Get customer dashboard data
// @route   GET /api/dashboard/customer
// @access  Private/Customer
router.get('/customer', protect, customerOrAdmin, async (req, res) => {
  try {
    const customerId = req.user.id;

    // Customer's jobs
    const jobs = await Job.find({ customer: customerId })
      .populate('assignedEmployee', 'firstName lastName position')
      .sort({ createdAt: -1 })
      .limit(10);

    // Customer's appointments
    const appointments = await Appointment.find({ customer: customerId })
      .populate('assignedEmployee', 'firstName lastName position')
      .sort({ appointmentDate: -1 })
      .limit(10);

    // Job status summary
    const jobStatusCounts = await Job.aggregate([
      {
        $match: { customer: new mongoose.Types.ObjectId(customerId) }
      },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]);

    // Total spending
    const totalSpending = await Job.aggregate([
      {
        $match: {
          customer: new mongoose.Types.ObjectId(customerId),
          status: { $in: ['Completed', 'Delivered'] }
        }
      },
      {
        $group: {
          _id: null,
          total: { $sum: '$actualCost.total' }
        }
      }
    ]);

    // Recent activities (combine jobs and appointments)
    const recentJobs = await Job.find({ customer: customerId })
      .sort({ createdAt: -1 })
      .limit(3)
      .select('jobNumber status createdAt vehicle description');

    const recentAppointments = await Appointment.find({ customer: customerId })
      .sort({ appointmentDate: -1 })
      .limit(3)
      .select('appointmentDate timeSlot status vehicle serviceType');

    // Vehicle summary
    const user = await User.findById(customerId).select('vehicles');
    const vehicleCount = user.vehicles.length;

    // Upcoming appointments
    const upcomingAppointments = await Appointment.find({
      customer: customerId,
      appointmentDate: { $gte: new Date() },
      status: { $in: ['Scheduled', 'Confirmed'] }
    })
      .sort({ appointmentDate: 1 })
      .limit(3);

    res.json({
      overview: {
        totalJobs: jobs.length,
        totalAppointments: appointments.length,
        vehicleCount,
        totalSpending: totalSpending[0]?.total || 0
      },
      jobs,
      appointments: upcomingAppointments,
      jobStatusCounts,
      recentActivities: {
        jobs: recentJobs,
        appointments: recentAppointments
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error fetching customer dashboard data' });
  }
});

// @desc    Get calendar events for admin
// @route   GET /api/dashboard/calendar
// @access  Private/Admin
router.get('/calendar', protect, admin, async (req, res) => {
  try {
    const { start, end } = req.query;
    
    const startDate = start ? new Date(start) : new Date();
    const endDate = end ? new Date(end) : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); // 30 days from now

    // Get appointments
    const appointments = await Appointment.find({
      appointmentDate: { $gte: startDate, $lte: endDate }
    })
      .populate('customer', 'firstName lastName')
      .populate('assignedEmployee', 'firstName lastName')
      .select('appointmentDate timeSlot customer vehicle serviceType status assignedEmployee');

    // Get job deadlines
    const jobs = await Job.find({
      estimatedCompletionDate: { $gte: startDate, $lte: endDate },
      status: { $nin: ['Completed', 'Delivered', 'Cancelled'] }
    })
      .populate('customer', 'firstName lastName')
      .populate('assignedEmployee', 'firstName lastName')
      .select('jobNumber estimatedCompletionDate customer vehicle status priority assignedEmployee');

    // Format events for calendar
    const events = [
      ...appointments.map(apt => ({
        id: apt._id,
        title: `${apt.customer?.firstName || 'Walk-in'} ${apt.customer?.lastName || ''} - ${apt.serviceType}`,
        start: apt.appointmentDate,
        end: new Date(apt.appointmentDate.getTime() + 60 * 60 * 1000), // 1 hour duration
        type: 'appointment',
        status: apt.status,
        customer: apt.customer,
        vehicle: apt.vehicle,
        assignedEmployee: apt.assignedEmployee
      })),
      ...jobs.map(job => ({
        id: job._id,
        title: `${job.jobNumber} - ${job.vehicle.make} ${job.vehicle.model}`,
        start: job.estimatedCompletionDate,
        end: job.estimatedCompletionDate,
        type: 'job_deadline',
        status: job.status,
        priority: job.priority,
        customer: job.customer,
        assignedEmployee: job.assignedEmployee
      }))
    ];

    res.json({ events });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error fetching calendar data' });
  }
});

// @desc    Get dashboard statistics for charts
// @route   GET /api/dashboard/stats
// @access  Private/Admin
router.get('/stats', protect, admin, async (req, res) => {
  try {
    const { period = 'month' } = req.query;
    
    let startDate;
    const now = new Date();
    
    switch (period) {
      case 'week':
        startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 7);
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

    // Revenue and job completion over time
    const timeSeriesData = await Job.aggregate([
      {
        $match: {
          actualCompletionDate: { $gte: startDate },
          status: { $in: ['Completed', 'Delivered'] }
        }
      },
      {
        $group: {
          _id: {
            $dateToString: {
              format: period === 'year' ? '%Y-%m' : '%Y-%m-%d',
              date: '$actualCompletionDate'
            }
          },
          revenue: { $sum: '$actualCost.total' },
          jobCount: { $sum: 1 }
        }
      },
      {
        $sort: { _id: 1 }
      }
    ]);

    // Employee performance
    const employeePerformance = await Job.aggregate([
      {
        $match: {
          actualCompletionDate: { $gte: startDate },
          status: { $in: ['Completed', 'Delivered'] },
          assignedEmployee: { $ne: null }
        }
      },
      {
        $group: {
          _id: '$assignedEmployee',
          completedJobs: { $sum: 1 },
          totalRevenue: { $sum: '$actualCost.total' },
          avgCompletionTime: {
            $avg: {
              $divide: [
                { $subtract: ['$actualCompletionDate', '$startDate'] },
                1000 * 60 * 60 * 24 // Convert to days
              ]
            }
          }
        }
      },
      {
        $lookup: {
          from: 'employees',
          localField: '_id',
          foreignField: '_id',
          as: 'employee'
        }
      },
      {
        $unwind: '$employee'
      },
      {
        $sort: { completedJobs: -1 }
      }
    ]);

    res.json({
      timeSeriesData,
      employeePerformance
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error fetching dashboard statistics' });
  }
});

module.exports = router;
