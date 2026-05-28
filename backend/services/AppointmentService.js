const emailService = require('./EmailService');

class AppointmentService {
  constructor() {
    this.emailService = emailService;
  }

  /**
   * Send appointment confirmation email to customer
   * @param {string} customerEmail - Customer's email address
   * @param {string} customerName - Customer's name
   * @param {Object} appointmentData - Appointment details
   */
  async sendAppointmentConfirmation(customerEmail, customerName, appointmentData) {
    try {
      const result = await this.emailService.sendAppointmentConfirmation(
        customerEmail,
        customerName,
        appointmentData
      );
      
      console.log(`Appointment confirmation sent to ${customerEmail}:`, result);
      return result;
    } catch (error) {
      console.error('Error in AppointmentService.sendAppointmentConfirmation:', error);
      throw error;
    }
  }

  /**
   * Send appointment rescheduling notification to customer
   * @param {string} customerEmail - Customer's email address
   * @param {string} customerName - Customer's name
   * @param {Object} originalAppointment - Original appointment details
   * @param {Object} newAppointment - New appointment details
   */
  async sendAppointmentReschedule(customerEmail, customerName, originalAppointment, newAppointment) {
    try {
      const mailOptions = {
        from: {
          name: 'Millanium Werksatt',
          address: process.env.SMTP_USER || 'yomalravinga.cr@gmail.com'
        },
        to: customerEmail,
        subject: 'Appointment Rescheduled - Millanium Werksatt',
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <div style="background-color: #f8f9fa; padding: 20px; border-radius: 8px;">
              <h2 style="color: #ff6b35; margin-bottom: 20px;">Appointment Rescheduled</h2>
              
              <p>Dear ${customerName},</p>
              
              <p>Your appointment has been rescheduled. Please see the updated details below:</p>
              
              <div style="background-color: #fff3cd; border: 1px solid #ffeaa7; padding: 15px; border-radius: 5px; margin: 20px 0;">
                <h3 style="color: #856404; margin-top: 0;">Previous Appointment</h3>
                <p><strong>Date:</strong> ${new Date(originalAppointment.date).toLocaleDateString()}</p>
                <p><strong>Time:</strong> ${originalAppointment.time}</p>
              </div>
              
              <div style="background-color: #d4edda; border: 1px solid #c3e6cb; padding: 15px; border-radius: 5px; margin: 20px 0;">
                <h3 style="color: #155724; margin-top: 0;">New Appointment Details</h3>
                <p><strong>Date:</strong> ${new Date(newAppointment.date).toLocaleDateString()}</p>
                <p><strong>Time:</strong> ${newAppointment.time}</p>
                <p><strong>Service Type:</strong> ${newAppointment.serviceType}</p>
                <p><strong>Vehicle:</strong> ${newAppointment.vehicle?.make} ${newAppointment.vehicle?.model}</p>
                ${newAppointment.notes ? `<p><strong>Notes:</strong> ${newAppointment.notes}</p>` : ''}
              </div>
              
              <p>Please make a note of your new appointment time. If you have any questions or need to make further changes, please contact us.</p>
              
              <p>We apologize for any inconvenience caused by this rescheduling.</p>
              
              <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #dee2e6;">
                <p style="margin: 5px 0;"><strong>Millanium Werksatt</strong></p>
                <p style="margin: 5px 0; color: #666;">Your trusted automotive service partner</p>
                <p style="margin: 5px 0; color: #666;">Email: ${process.env.SMTP_USER || 'yomalravinga.cr@gmail.com'}</p>
                <p style="margin: 5px 0; color: #666;">Phone: +1 (555) 123-4567</p>
              </div>
            </div>
          </div>
        `
      };

      const result = await this.emailService.transporter.sendMail(mailOptions);
      console.log('Appointment reschedule email sent successfully:', result.messageId);
      return { success: true, messageId: result.messageId };
    } catch (error) {
      console.error('Error sending appointment reschedule email:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Send appointment cancellation notification to customer
   * @param {string} customerEmail - Customer's email address
   * @param {string} customerName - Customer's name
   * @param {Object} appointmentData - Cancelled appointment details
   */
  async sendAppointmentCancellation(customerEmail, customerName, appointmentData) {
    try {
      const mailOptions = {
        from: {
          name: 'Millanium Werksatt',
          address: process.env.SMTP_USER || 'yomalravinga.cr@gmail.com'
        },
        to: customerEmail,
        subject: 'Appointment Cancelled - Millanium Werksatt',
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <div style="background-color: #f8f9fa; padding: 20px; border-radius: 8px;">
              <h2 style="color: #dc3545; margin-bottom: 20px;">Appointment Cancelled</h2>
              
              <p>Dear ${customerName},</p>
              
              <p>Your appointment has been cancelled. Here are the details of the cancelled appointment:</p>
              
              <div style="background-color: #f8d7da; border: 1px solid #f5c6cb; padding: 15px; border-radius: 5px; margin: 20px 0;">
                <h3 style="color: #721c24; margin-top: 0;">Cancelled Appointment</h3>
                <p><strong>Date:</strong> ${new Date(appointmentData.date).toLocaleDateString()}</p>
                <p><strong>Time:</strong> ${appointmentData.time}</p>
                <p><strong>Service Type:</strong> ${appointmentData.serviceType}</p>
                <p><strong>Vehicle:</strong> ${appointmentData.vehicle?.make} ${appointmentData.vehicle?.model}</p>
              </div>
              
              <p>If you would like to schedule a new appointment, please contact us or use our online booking system.</p>
              
              <p>Thank you for choosing Millanium Werksatt.</p>
              
              <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #dee2e6;">
                <p style="margin: 5px 0;"><strong>Millanium Werksatt</strong></p>
                <p style="margin: 5px 0; color: #666;">Your trusted automotive service partner</p>
                <p style="margin: 5px 0; color: #666;">Email: ${process.env.SMTP_USER || 'yomalravinga.cr@gmail.com'}</p>
                <p style="margin: 5px 0; color: #666;">Phone: +1 (555) 123-4567</p>
              </div>
            </div>
          </div>
        `
      };

      const result = await this.emailService.transporter.sendMail(mailOptions);
      console.log('Appointment cancellation email sent successfully:', result.messageId);
      return { success: true, messageId: result.messageId };
    } catch (error) {
      console.error('Error sending appointment cancellation email:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Send appointment reminder to customer (24 hours before)
   * @param {string} customerEmail - Customer's email address
   * @param {string} customerName - Customer's name
   * @param {Object} appointmentData - Appointment details
   */
  async sendAppointmentReminder(customerEmail, customerName, appointmentData) {
    try {
      const mailOptions = {
        from: {
          name: 'Millanium Werksatt',
          address: process.env.SMTP_USER || 'yomalravinga.cr@gmail.com'
        },
        to: customerEmail,
        subject: 'Appointment Reminder - Tomorrow - Millanium Werksatt',
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <div style="background-color: #f8f9fa; padding: 20px; border-radius: 8px;">
              <h2 style="color: #0066cc; margin-bottom: 20px;">Appointment Reminder</h2>
              
              <p>Dear ${customerName},</p>
              
              <p>This is a friendly reminder that you have an appointment with us tomorrow:</p>
              
              <div style="background-color: #cce7ff; border: 1px solid #99d6ff; padding: 15px; border-radius: 5px; margin: 20px 0;">
                <h3 style="color: #0066cc; margin-top: 0;">Appointment Details</h3>
                <p><strong>Date:</strong> ${new Date(appointmentData.date).toLocaleDateString()}</p>
                <p><strong>Time:</strong> ${appointmentData.time}</p>
                <p><strong>Service Type:</strong> ${appointmentData.serviceType}</p>
                <p><strong>Vehicle:</strong> ${appointmentData.vehicle?.make} ${appointmentData.vehicle?.model}</p>
                ${appointmentData.notes ? `<p><strong>Notes:</strong> ${appointmentData.notes}</p>` : ''}
              </div>
              
              <div style="background-color: #fff3cd; border: 1px solid #ffeaa7; padding: 15px; border-radius: 5px; margin: 20px 0;">
                <h4 style="color: #856404; margin-top: 0;">Important Reminders:</h4>
                <ul style="color: #856404; margin: 0; padding-left: 20px;">
                  <li>Please arrive 10 minutes before your scheduled time</li>
                  <li>Bring your vehicle registration and any relevant documents</li>
                  <li>If you need to reschedule, please contact us at least 4 hours in advance</li>
                </ul>
              </div>
              
              <p>We look forward to serving you!</p>
              
              <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #dee2e6;">
                <p style="margin: 5px 0;"><strong>Millanium Werksatt</strong></p>
                <p style="margin: 5px 0; color: #666;">Your trusted automotive service partner</p>
                <p style="margin: 5px 0; color: #666;">Email: ${process.env.SMTP_USER || 'yomalravinga.cr@gmail.com'}</p>
                <p style="margin: 5px 0; color: #666;">Phone: +1 (555) 123-4567</p>
              </div>
            </div>
          </div>
        `
      };

      const result = await this.emailService.transporter.sendMail(mailOptions);
      console.log('Appointment reminder email sent successfully:', result.messageId);
      return { success: true, messageId: result.messageId };
    } catch (error) {
      console.error('Error sending appointment reminder email:', error);
      return { success: false, error: error.message };
    }
  }
}

module.exports = AppointmentService;