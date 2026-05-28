const Notification = require('../models/Notification');

class NotificationService {
  // Create notification when job status changes
  static async createJobStatusNotification(job, previousStatus = null) {
    try {
      const { type, title, message } = this.getNotificationContent(job.status, previousStatus);
      
      const notification = new Notification({
        user: job.customer,
        job: job._id,
        type,
        title,
        message: `${message} for your ${job.vehicleInfo?.make} ${job.vehicleInfo?.model} (${job.jobNumber})`
      });

      await notification.save();
      console.log(`Notification created for job ${job.jobNumber} - Status: ${job.status}`);
      
      return notification;
    } catch (error) {
      console.error('Error creating job status notification:', error);
    }
  }

  // Create notification when new job is created
  static async createJobCreatedNotification(job) {
    try {
      const notification = new Notification({
        user: job.customer,
        job: job._id,
        type: 'info',
        title: 'New Service Request Created',
        message: `Your service request has been created for ${job.vehicleInfo?.make} ${job.vehicleInfo?.model} (${job.jobNumber}). We'll review it and get back to you soon.`
      });

      await notification.save();
      console.log(`Job creation notification sent for ${job.jobNumber}`);
      
      return notification;
    } catch (error) {
      console.error('Error creating job creation notification:', error);
    }
  }

  // Create notification when job is assigned to employee
  static async createJobAssignedNotification(job, employee) {
    try {
      const notification = new Notification({
        user: job.customer,
        job: job._id,
        type: 'info',
        title: 'Technician Assigned',
        message: `${employee.firstName} ${employee.lastName} has been assigned to your service request (${job.jobNumber})`
      });

      await notification.save();
      console.log(`Job assignment notification sent for ${job.jobNumber}`);
      
      return notification;
    } catch (error) {
      console.error('Error creating job assignment notification:', error);
    }
  }

  // Get notification content based on job status
  static getNotificationContent(status, previousStatus) {
    switch (status?.toLowerCase()) {
      case 'pending':
        return {
          type: 'info',
          title: 'Service Request Received',
          message: 'Your service request has been received and is under review'
        };
      
      case 'confirmed':
        return {
          type: 'success',
          title: 'Service Confirmed',
          message: 'Your service request has been confirmed'
        };
      
      case 'scheduled':
        return {
          type: 'info',
          title: 'Service Scheduled',
          message: 'Your service has been scheduled'
        };
      
      case 'in progress':
        return {
          type: 'info',
          title: 'Service In Progress',
          message: 'Your vehicle service is now in progress'
        };
      
      case 'waiting for parts':
        return {
          type: 'warning',
          title: 'Waiting for Parts',
          message: 'Your service is temporarily on hold while we order required parts'
        };
      
      case 'parts arrived':
        return {
          type: 'info',
          title: 'Parts Arrived',
          message: 'Required parts have arrived and we can continue with your service'
        };
      
      case 'quality check':
        return {
          type: 'info',
          title: 'Quality Check',
          message: 'Your vehicle is undergoing final quality checks'
        };
      
      case 'completed':
        return {
          type: 'success',
          title: 'Service Completed',
          message: 'Your vehicle service has been completed successfully'
        };
      
      case 'ready for pickup':
      case 'delivered':
        return {
          type: 'success',
          title: 'Ready for Pickup',
          message: 'Your vehicle is ready for pickup'
        };
      
      case 'picked up':
        return {
          type: 'success',
          title: 'Service Complete',
          message: 'Thank you for choosing our service. Your vehicle has been picked up'
        };
      
      case 'cancelled':
        return {
          type: 'error',
          title: 'Service Cancelled',
          message: 'Your service request has been cancelled'
        };
      
      case 'on hold':
        return {
          type: 'warning',
          title: 'Service On Hold',
          message: 'Your service has been temporarily placed on hold'
        };
      
      default:
        return {
          type: 'info',
          title: 'Status Update',
          message: `Your service status has been updated to ${status}`
        };
    }
  }

  // Delete old notifications (older than 30 days)
  static async cleanupOldNotifications() {
    try {
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      const result = await Notification.deleteMany({
        createdAt: { $lt: thirtyDaysAgo },
        read: true
      });

      console.log(`Cleaned up ${result.deletedCount} old notifications`);
      return result.deletedCount;
    } catch (error) {
      console.error('Error cleaning up old notifications:', error);
    }
  }

  // Mark notifications as read for a specific job
  static async markJobNotificationsAsRead(userId, jobId) {
    try {
      await Notification.updateMany(
        { user: userId, job: jobId, read: false },
        { read: true }
      );
    } catch (error) {
      console.error('Error marking job notifications as read:', error);
    }
  }
}

module.exports = NotificationService;
