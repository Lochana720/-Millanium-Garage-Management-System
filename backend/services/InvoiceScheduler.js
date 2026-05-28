const { Invoice } = require('../models/Payment');
const emailService = require('./EmailService');

/**
 * Invoice Scheduler Service
 * Handles automated tasks like marking invoices overdue and sending reminders
 */

class InvoiceScheduler {
  constructor() {
    this.isRunning = false;
  }

  /**
   * Start the scheduler to run periodic tasks
   */
  start() {
    if (this.isRunning) {
      console.log('Invoice scheduler is already running');
      return;
    }

    this.isRunning = true;
    console.log('📅 Invoice Scheduler started');

    // Run immediately on start
    this.checkOverdueInvoices();

    // Schedule to run every 6 hours
    this.intervalId = setInterval(() => {
      this.checkOverdueInvoices();
    }, 6 * 60 * 60 * 1000); // 6 hours in milliseconds

    // Also schedule daily reminder at 9 AM (if needed)
    this.scheduleDailyReminders();
  }

  /**
   * Stop the scheduler
   */
  stop() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
    this.isRunning = false;
    console.log('Invoice scheduler stopped');
  }

  /**
   * Check for overdue invoices and update their status
   */
  async checkOverdueInvoices() {
    try {
      const now = new Date();
      console.log(`Checking for overdue invoices at ${now.toISOString()}`);

      // Find invoices that are past due date but not marked as overdue
      const result = await Invoice.updateMany(
        {
          dueDate: { $lt: now },
          status: { $in: ['sent', 'partially_paid'] }
        },
        {
          $set: { status: 'overdue' }
        }
      );

      if (result.modifiedCount > 0) {
        console.log(`✅ Marked ${result.modifiedCount} invoices as overdue`);
        
        // Optionally send notifications for newly overdue invoices
        await this.notifyOverdueInvoices();
      } else {
        console.log('No invoices to mark as overdue');
      }
    } catch (error) {
      console.error('Error checking overdue invoices:', error);
    }
  }

  /**
   * Send notifications for overdue invoices
   */
  async notifyOverdueInvoices() {
    try {
      // Find recently marked overdue invoices (within last day)
      const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
      
      const overdueInvoices = await Invoice.find({
        status: 'overdue',
        updatedAt: { $gte: oneDayAgo }
      })
        .populate('customer', 'firstName lastName email')
        .populate('job', 'jobNumber');

      for (const invoice of overdueInvoices) {
        if (invoice.customer && invoice.customer.email) {
          try {
            await emailService.sendOverdueInvoiceReminder(
              invoice.customer.email,
              `${invoice.customer.firstName} ${invoice.customer.lastName}`,
              {
                invoiceNumber: invoice.invoiceNumber,
                jobNumber: invoice.job?.jobNumber,
                dueDate: invoice.dueDate,
                balanceAmount: invoice.balanceAmount,
                daysOverdue: Math.ceil((Date.now() - invoice.dueDate) / (1000 * 60 * 60 * 24))
              }
            );
            console.log(`Sent overdue notice for invoice ${invoice.invoiceNumber}`);
          } catch (emailError) {
            console.error(`Failed to send overdue notice for invoice ${invoice.invoiceNumber}:`, emailError);
          }
        }
      }
    } catch (error) {
      console.error('Error notifying overdue invoices:', error);
    }
  }

  /**
   * Schedule daily reminders for invoices due soon
   */
  scheduleDailyReminders() {
    // Calculate time until next 9 AM
    const now = new Date();
    const next9AM = new Date();
    next9AM.setHours(9, 0, 0, 0);
    
    if (now > next9AM) {
      // If it's past 9 AM today, schedule for tomorrow
      next9AM.setDate(next9AM.getDate() + 1);
    }

    const timeUntil9AM = next9AM - now;

    setTimeout(() => {
      this.sendUpcomingDueReminders();
      
      // Schedule to repeat every 24 hours
      setInterval(() => {
        this.sendUpcomingDueReminders();
      }, 24 * 60 * 60 * 1000);
    }, timeUntil9AM);

    console.log(`Daily reminders scheduled for ${next9AM.toISOString()}`);
  }

  /**
   * Send reminders for invoices due in the next 3 days
   */
  async sendUpcomingDueReminders() {
    try {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      const threeDaysLater = new Date(today);
      threeDaysLater.setDate(threeDaysLater.getDate() + 3);

      const upcomingInvoices = await Invoice.find({
        dueDate: { $gte: today, $lte: threeDaysLater },
        status: { $in: ['sent', 'partially_paid'] }
      })
        .populate('customer', 'firstName lastName email')
        .populate('job', 'jobNumber');

      console.log(`Found ${upcomingInvoices.length} invoices due in next 3 days`);

      for (const invoice of upcomingInvoices) {
        if (invoice.customer && invoice.customer.email) {
          try {
            const daysUntilDue = Math.ceil((invoice.dueDate - today) / (1000 * 60 * 60 * 24));
            
            await emailService.sendInvoiceReminder(
              invoice.customer.email,
              `${invoice.customer.firstName} ${invoice.customer.lastName}`,
              {
                invoiceNumber: invoice.invoiceNumber,
                jobNumber: invoice.job?.jobNumber,
                dueDate: invoice.dueDate,
                balanceAmount: invoice.balanceAmount,
                daysUntilDue
              }
            );
            console.log(`Sent reminder for invoice ${invoice.invoiceNumber}`);
          } catch (emailError) {
            console.error(`Failed to send reminder for invoice ${invoice.invoiceNumber}:`, emailError);
          }
        }
      }
    } catch (error) {
      console.error('Error sending upcoming due reminders:', error);
    }
  }

  /**
   * Manually trigger overdue check (can be called from an API endpoint)
   */
  async triggerOverdueCheck() {
    return await this.checkOverdueInvoices();
  }
}

// Create singleton instance
const invoiceScheduler = new InvoiceScheduler();

module.exports = invoiceScheduler;
