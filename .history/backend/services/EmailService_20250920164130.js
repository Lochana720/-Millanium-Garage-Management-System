const nodemailer = require('nodemailer');
require('dotenv').config();

class EmailService {
  constructor() {
    this.transporter = nodemailer.createTransport({
      service: 'gmail',
      host: 'smtp.gmail.com',
      port: 587,
      secure: false, // true for 465, false for other ports
      auth: {
        user: process.env.SMTP_USER || 'yomalravinga.cr@gmail.com',
        pass: process.env.SMTP_PASS || 'yckr aqou vivs ifkd'
      },
      tls: {
        rejectUnauthorized: false
      }
    });

    // Verify connection configuration
    this.transporter.verify((error, success) => {
      if (error) {
        console.error('Email service configuration error:', error);
      } else {
        console.log('Email service is ready to send messages');
      }
    });
  }

  async sendJobStatusUpdate(customerEmail, customerName, jobData) {
    try {
      const mailOptions = {
        from: {
          name: 'Millanium Werksatt',
          address: process.env.SMTP_USER || 'yomalravinga.cr@gmail.com'
        },
        to: customerEmail,
        subject: `Job Update - ${jobData.jobNumber}`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <div style="background-color: #f8f9fa; padding: 20px; border-radius: 8px;">
              <h2 style="color: #ff6b35; margin-bottom: 20px;">Job Status Update</h2>
              
              <p>Dear ${customerName},</p>
              
              <p>We wanted to update you on the status of your vehicle service:</p>
              
              <div style="background-color: white; padding: 15px; border-radius: 5px; margin: 20px 0;">
                <h3 style="color: #333; margin-top: 0;">Job Details</h3>
                <p><strong>Job Number:</strong> ${jobData.jobNumber}</p>
                <p><strong>Vehicle:</strong> ${jobData.vehicle?.make} ${jobData.vehicle?.model} (${jobData.vehicle?.year})</p>
                <p><strong>Service Type:</strong> ${jobData.serviceType}</p>
                <p><strong>Current Status:</strong> <span style="color: #ff6b35; font-weight: bold;">${jobData.status}</span></p>
                ${jobData.description ? `<p><strong>Description:</strong> ${jobData.description}</p>` : ''}
                ${jobData.estimatedCompletionDate ? `<p><strong>Estimated Completion:</strong> ${new Date(jobData.estimatedCompletionDate).toLocaleDateString()}</p>` : ''}
              </div>
              
              <p>If you have any questions or concerns, please don't hesitate to contact us.</p>
              
              <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #dee2e6;">
                <p style="margin: 5px 0;"><strong>Millanium Werksatt</strong></p>
                <p style="margin: 5px 0; color: #666;">Your trusted automotive service partner</p>
                <p style="margin: 5px 0; color: #666;">Email: ${process.env.SMTP_USER || 'yomalravinga.cr@gmail.com'}</p>
              </div>
            </div>
          </div>
        `
      };

      const result = await this.transporter.sendMail(mailOptions);
      console.log('Job status email sent successfully:', result.messageId);
      return { success: true, messageId: result.messageId };
    } catch (error) {
      console.error('Error sending job status email:', error);
      return { success: false, error: error.message };
    }
  }

  async sendAppointmentConfirmation(customerEmail, customerName, appointmentData) {
    try {
      const mailOptions = {
        from: {
          name: 'Millanium Werksatt',
          address: process.env.SMTP_USER || 'yomalravinga.cr@gmail.com'
        },
        to: customerEmail,
        subject: 'Appointment Confirmation - Millanium Werksatt',
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <div style="background-color: #f8f9fa; padding: 20px; border-radius: 8px;">
              <h2 style="color: #ff6b35; margin-bottom: 20px;">Appointment Confirmed</h2>
              
              <p>Dear ${customerName},</p>
              
              <p>Your appointment has been confirmed. Here are the details:</p>
              
              <div style="background-color: white; padding: 15px; border-radius: 5px; margin: 20px 0;">
                <h3 style="color: #333; margin-top: 0;">Appointment Details</h3>
                <p><strong>Date:</strong> ${new Date(appointmentData.date).toLocaleDateString()}</p>
                <p><strong>Time:</strong> ${appointmentData.time}</p>
                <p><strong>Service Type:</strong> ${appointmentData.serviceType}</p>
                <p><strong>Vehicle:</strong> ${appointmentData.vehicle?.make} ${appointmentData.vehicle?.model}</p>
                ${appointmentData.notes ? `<p><strong>Notes:</strong> ${appointmentData.notes}</p>` : ''}
              </div>
              
              <p>Please arrive 10 minutes before your scheduled time. If you need to reschedule or cancel, please contact us at least 24 hours in advance.</p>
              
              <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #dee2e6;">
                <p style="margin: 5px 0;"><strong>Millanium Werksatt</strong></p>
                <p style="margin: 5px 0; color: #666;">Your trusted automotive service partner</p>
                <p style="margin: 5px 0; color: #666;">Email: ${process.env.SMTP_USER || 'yomalravinga.cr@gmail.com'}</p>
              </div>
            </div>
          </div>
        `
      };

      const result = await this.transporter.sendMail(mailOptions);
      console.log('Appointment confirmation email sent successfully:', result.messageId);
      return { success: true, messageId: result.messageId };
    } catch (error) {
      console.error('Error sending appointment confirmation email:', error);
      return { success: false, error: error.message };
    }
  }

  async sendAdminNotification(subject, message, additionalData = {}) {
    try {
      const adminEmail = process.env.ADMIN_EMAIL || 'yomalravinga.cr@gmail.com';
      
      const mailOptions = {
        from: {
          name: 'Millanium Werksatt System',
          address: process.env.SMTP_USER || 'yomalravinga.cr@gmail.com'
        },
        to: adminEmail,
        subject: `[Admin Alert] ${subject}`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <div style="background-color: #f8f9fa; padding: 20px; border-radius: 8px;">
              <h2 style="color: #dc3545; margin-bottom: 20px;">Admin Notification</h2>
              
              <div style="background-color: white; padding: 15px; border-radius: 5px; margin: 20px 0;">
                <h3 style="color: #333; margin-top: 0;">${subject}</h3>
                <p>${message}</p>
                
                ${Object.keys(additionalData).length > 0 ? `
                  <div style="margin-top: 15px; padding-top: 15px; border-top: 1px solid #dee2e6;">
                    <h4 style="color: #666; margin-bottom: 10px;">Additional Information:</h4>
                    ${Object.entries(additionalData).map(([key, value]) => 
                      `<p><strong>${key}:</strong> ${value}</p>`
                    ).join('')}
                  </div>
                ` : ''}
              </div>
              
              <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #dee2e6;">
                <p style="margin: 5px 0; color: #666;">Timestamp: ${new Date().toLocaleString()}</p>
                <p style="margin: 5px 0; color: #666;">Millanium Werksatt Management System</p>
              </div>
            </div>
          </div>
        `
      };

      const result = await this.transporter.sendMail(mailOptions);
      console.log('Admin notification email sent successfully:', result.messageId);
      return { success: true, messageId: result.messageId };
    } catch (error) {
      console.error('Error sending admin notification email:', error);
      return { success: false, error: error.message };
    }
  }

  async sendWelcomeEmail(customerEmail, customerName) {
    try {
      const mailOptions = {
        from: {
          name: 'Millanium Werksatt',
          address: process.env.SMTP_USER || 'yomalravinga.cr@gmail.com'
        },
        to: customerEmail,
        subject: 'Welcome to Millanium Werksatt!',
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <div style="background-color: #f8f9fa; padding: 20px; border-radius: 8px;">
              <h2 style="color: #ff6b35; margin-bottom: 20px;">Welcome to Millanium Werksatt!</h2>
              
              <p>Dear ${customerName},</p>
              
              <p>Thank you for choosing Millanium Werksatt for your automotive service needs. We're excited to have you as a valued customer!</p>
              
              <div style="background-color: white; padding: 15px; border-radius: 5px; margin: 20px 0;">
                <h3 style="color: #333; margin-top: 0;">What's Next?</h3>
                <ul style="color: #666; line-height: 1.6;">
                  <li>Log into your customer portal to view your service history</li>
                  <li>Schedule appointments online for your convenience</li>
                  <li>Track the progress of your vehicle services in real-time</li>
                  <li>Receive updates and notifications about your vehicle</li>
                </ul>
              </div>
              
              <p>Our team of experienced technicians is committed to providing you with the highest quality automotive service. If you have any questions, please don't hesitate to reach out.</p>
              
              <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #dee2e6;">
                <p style="margin: 5px 0;"><strong>Millanium Werksatt</strong></p>
                <p style="margin: 5px 0; color: #666;">Your trusted automotive service partner</p>
                <p style="margin: 5px 0; color: #666;">Email: ${process.env.SMTP_USER || 'yomalravinga.cr@gmail.com'}</p>
              </div>
            </div>
          </div>
        `
      };

      const result = await this.transporter.sendMail(mailOptions);
      console.log('Welcome email sent successfully:', result.messageId);
      return { success: true, messageId: result.messageId };
    } catch (error) {
      console.error('Error sending welcome email:', error);
      return { success: false, error: error.message };
    }
  }

  async sendJobCreationNotification(customerEmail, customerName, jobData) {
    try {
      const mailOptions = {
        from: {
          name: 'Millanium Werksatt',
          address: process.env.SMTP_USER || 'yomalravinga.cr@gmail.com'
        },
        to: customerEmail,
        subject: `New Service Job Created - ${jobData.jobNumber}`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <div style="background-color: #f8f9fa; padding: 20px; border-radius: 8px;">
              <h2 style="color: #ff6b35; margin-bottom: 20px;">New Service Job Created</h2>
              
              <p>Dear ${customerName},</p>
              
              <p>We're pleased to inform you that a new service job has been created for your vehicle. Here are the details:</p>
              
              <div style="background-color: white; padding: 15px; border-radius: 5px; margin: 20px 0;">
                <h3 style="color: #333; margin-top: 0;">Job Details</h3>
                <p><strong>Job Number:</strong> ${jobData.jobNumber}</p>
                <p><strong>Vehicle:</strong> ${jobData.vehicle?.make} ${jobData.vehicle?.model} (${jobData.vehicle?.year})</p>
                <p><strong>License Plate:</strong> ${jobData.vehicle?.licensePlate}</p>
                <p><strong>Service Type:</strong> ${jobData.serviceType}</p>
                <p><strong>Priority:</strong> ${jobData.priority}</p>
                <p><strong>Status:</strong> <span style="color: #ff6b35; font-weight: bold;">${jobData.status}</span></p>
                ${jobData.description ? `<p><strong>Service Description:</strong> ${jobData.description}</p>` : ''}
                ${jobData.estimatedCompletionDate ? `<p><strong>Estimated Completion:</strong> ${new Date(jobData.estimatedCompletionDate).toLocaleDateString()}</p>` : ''}
                ${jobData.assignedEmployee ? `<p><strong>Assigned Technician:</strong> ${jobData.assignedEmployee.firstName} ${jobData.assignedEmployee.lastName}</p>` : '<p><strong>Technician:</strong> Will be assigned shortly</p>'}
              </div>
              
              <div style="background-color: #e3f2fd; padding: 15px; border-radius: 5px; margin: 20px 0; border-left: 4px solid #2196f3;">
                <h4 style="color: #1976d2; margin-top: 0;">What happens next?</h4>
                <ul style="color: #333; line-height: 1.6; margin: 10px 0;">
                  <li>Our technician will begin working on your vehicle</li>
                  <li>You'll receive email updates as the job progresses</li>
                  <li>You can track the status in your customer portal</li>
                  <li>We'll notify you when your vehicle is ready for pickup</li>
                </ul>
              </div>
              
              <p>We appreciate your trust in Millanium Werksatt. If you have any questions about this service job, please don't hesitate to contact us.</p>
              
              <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #dee2e6;">
                <p style="margin: 5px 0;"><strong>Millanium Werksatt</strong></p>
                <p style="margin: 5px 0; color: #666;">Your trusted automotive service partner</p>
                <p style="margin: 5px 0; color: #666;">Email: ${process.env.SMTP_USER || 'yomalravinga.cr@gmail.com'}</p>
              </div>
            </div>
          </div>
        `
      };

      const result = await this.transporter.sendMail(mailOptions);
      console.log('Job creation email sent successfully:', result.messageId);
      return { success: true, messageId: result.messageId };
    } catch (error) {
      console.error('Error sending job creation email:', error);
      return { success: false, error: error.message };
    }
  }

  async sendPaymentConfirmation(customerEmail, customerName, paymentData) {
    try {
      const mailOptions = {
        from: {
          name: 'Millanium Werksatt',
          address: process.env.SMTP_USER || 'yomalravinga.cr@gmail.com'
        },
        to: customerEmail,
        subject: `Payment Confirmation - ${paymentData.transactionId}`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <div style="background-color: #f8f9fa; padding: 20px; border-radius: 8px;">
              <h2 style="color: #28a745; margin-bottom: 20px;">Payment Confirmation</h2>
              
              <p>Dear ${customerName},</p>
              
              <p>We have successfully received your payment. Here are the details:</p>
              
              <div style="background-color: white; padding: 15px; border-radius: 5px; margin: 20px 0;">
                <h3 style="color: #333; margin-top: 0;">Payment Details</h3>
                <p><strong>Transaction ID:</strong> ${paymentData.transactionId}</p>
                <p><strong>Job Number:</strong> ${paymentData.jobNumber}</p>
                <p><strong>Payment Type:</strong> ${paymentData.paymentType}</p>
                <p><strong>Amount:</strong> <span style="color: #28a745; font-weight: bold;">LKR ${paymentData.amount.toLocaleString()}</span></p>
                <p><strong>Payment Method:</strong> ${paymentData.paymentMethod.replace('_', ' ').toUpperCase()}</p>
                <p><strong>Date:</strong> ${new Date().toLocaleDateString()}</p>
              </div>
              
              <div style="background-color: #d4edda; padding: 15px; border-radius: 5px; margin: 20px 0; border-left: 4px solid #28a745;">
                <p style="color: #155724; margin: 0;"><strong>Thank you for your payment!</strong> This confirmation serves as your receipt.</p>
              </div>
              
              <p>You can view your payment history and job status in your customer portal.</p>
              
              <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #dee2e6;">
                <p style="margin: 5px 0;"><strong>Millanium Werksatt</strong></p>
                <p style="margin: 5px 0; color: #666;">Your trusted automotive service partner</p>
                <p style="margin: 5px 0; color: #666;">Email: ${process.env.SMTP_USER || 'yomalravinga.cr@gmail.com'}</p>
              </div>
            </div>
          </div>
        `
      };

      const result = await this.transporter.sendMail(mailOptions);
      console.log('Payment confirmation email sent successfully:', result.messageId);
      return { success: true, messageId: result.messageId };
    } catch (error) {
      console.error('Error sending payment confirmation email:', error);
      return { success: false, error: error.message };
    }
  }

  async sendInvoiceEmail(customerEmail, customerName, invoiceData) {
    try {
      const mailOptions = {
        from: {
          name: 'Millanium Werksatt',
          address: process.env.SMTP_USER || 'yomalravinga.cr@gmail.com'
        },
        to: customerEmail,
        subject: `Invoice ${invoiceData.invoiceNumber} - Job ${invoiceData.jobNumber}`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <div style="background-color: #f8f9fa; padding: 20px; border-radius: 8px;">
              <h2 style="color: #ff6b35; margin-bottom: 20px;">Invoice Ready</h2>
              
              <p>Dear ${customerName},</p>
              
              <p>Your vehicle service has been completed! Please find your invoice details below:</p>
              
              <div style="background-color: white; padding: 15px; border-radius: 5px; margin: 20px 0;">
                <h3 style="color: #333; margin-top: 0;">Invoice Details</h3>
                <p><strong>Invoice Number:</strong> ${invoiceData.invoiceNumber}</p>
                <p><strong>Job Number:</strong> ${invoiceData.jobNumber}</p>
                <p><strong>Total Amount:</strong> <span style="color: #ff6b35; font-weight: bold;">LKR ${invoiceData.totalAmount.toLocaleString()}</span></p>
                <p><strong>Balance Due:</strong> <span style="color: ${invoiceData.balanceAmount > 0 ? '#dc3545' : '#28a745'}; font-weight: bold;">LKR ${invoiceData.balanceAmount.toLocaleString()}</span></p>
                <p><strong>Due Date:</strong> ${new Date(invoiceData.dueDate).toLocaleDateString()}</p>
              </div>
              
              ${invoiceData.balanceAmount > 0 ? `
                <div style="background-color: #fff3cd; padding: 15px; border-radius: 5px; margin: 20px 0; border-left: 4px solid #ffc107;">
                  <h4 style="color: #856404; margin-top: 0;">Payment Required</h4>
                  <p style="color: #856404; margin: 0;">Please contact us to complete your payment or visit our office.</p>
                </div>
              ` : `
                <div style="background-color: #d4edda; padding: 15px; border-radius: 5px; margin: 20px 0; border-left: 4px solid #28a745;">
                  <h4 style="color: #155724; margin-top: 0;">Payment Complete</h4>
                  <p style="color: #155724; margin: 0;">Thank you! Your payment has been received in full.</p>
                </div>
              `}
              
              <p>You can view the complete invoice and make payments through your customer portal.</p>
              
              <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #dee2e6;">
                <p style="margin: 5px 0;"><strong>Millanium Werksatt</strong></p>
                <p style="margin: 5px 0; color: #666;">Your trusted automotive service partner</p>
                <p style="margin: 5px 0; color: #666;">Email: ${process.env.SMTP_USER || 'yomalravinga.cr@gmail.com'}</p>
              </div>
            </div>
          </div>
        `
      };

      const result = await this.transporter.sendMail(mailOptions);
      console.log('Invoice email sent successfully:', result.messageId);
      return { success: true, messageId: result.messageId };
    } catch (error) {
      console.error('Error sending invoice email:', error);
      return { success: false, error: error.message };
    }
  }

  async sendPasswordResetEmail(customerEmail, customerName, resetData) {
    try {
      const mailOptions = {
        from: {
          name: 'Millanium Werksatt',
          address: process.env.SMTP_USER || 'yomalravinga.cr@gmail.com'
        },
        to: customerEmail,
        subject: 'Password Reset Request - Millanium Werksatt',
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <div style="background-color: #f8f9fa; padding: 20px; border-radius: 8px;">
              <h2 style="color: #dc3545; margin-bottom: 20px;">🔒 Password Reset Request</h2>
              
              <p>Dear ${customerName},</p>
              
              <p>We received a request to reset your password for your Millanium Werksatt account. If you made this request, please click the button below to reset your password:</p>
              
              <div style="text-align: center; margin: 30px 0;">
                <a href="${resetData.resetUrl}" 
                   style="display: inline-block; background-color: #ff6b35; color: white; padding: 15px 30px; text-decoration: none; border-radius: 5px; font-weight: bold; font-size: 16px;">
                   Reset My Password
                </a>
              </div>
              
              <div style="background-color: #fff3cd; padding: 15px; border-radius: 5px; margin: 20px 0; border-left: 4px solid #ffc107;">
                <p style="color: #856404; margin: 0;"><strong>⚠️ Important Security Information:</strong></p>
                <ul style="color: #856404; margin: 10px 0 0 20px;">
                  <li>This link will expire in ${resetData.expirationTime}</li>
                  <li>If you didn't request this reset, please ignore this email</li>
                  <li>Never share this link with anyone</li>
                  <li>For security, this is a one-time use link</li>
                </ul>
              </div>
              
              <p>If the button doesn't work, you can copy and paste this link into your browser:</p>
              <p style="word-break: break-all; background-color: #f8f9fa; padding: 10px; border-radius: 4px; font-family: monospace;">
                ${resetData.resetUrl}
              </p>
              
              <p>If you did not request a password reset, please disregard this email. Your password will remain unchanged.</p>
              
              <div style="background-color: #d1ecf1; padding: 15px; border-radius: 5px; margin: 20px 0; border-left: 4px solid #17a2b8;">
                <p style="color: #0c5460; margin: 0;"><strong>🛡️ Account Security Tip:</strong> Always use a strong, unique password and never share your login credentials with others.</p>
              </div>
              
              <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #dee2e6;">
                <p style="margin: 5px 0;"><strong>Millanium Werksatt</strong></p>
                <p style="margin: 5px 0; color: #666;">Your trusted automotive service partner</p>
                <p style="margin: 5px 0; color: #666;">Email: ${process.env.SMTP_USER || 'yomalravinga.cr@gmail.com'}</p>
                <p style="margin: 5px 0; color: #666; font-size: 12px;">This is an automated message, please do not reply.</p>
              </div>
            </div>
          </div>
        `
      };

      const result = await this.transporter.sendMail(mailOptions);
      console.log('Password reset email sent successfully:', result.messageId);
      return { success: true, messageId: result.messageId };
    } catch (error) {
      console.error('Error sending password reset email:', error);
      return { success: false, error: error.message };
    }
  }

  async sendPasswordChangeConfirmation(customerEmail, customerName) {
    try {
      const mailOptions = {
        from: {
          name: 'Millanium Werksatt',
          address: process.env.SMTP_USER || 'yomalravinga.cr@gmail.com'
        },
        to: customerEmail,
        subject: 'Password Changed Successfully - Millanium Werksatt',
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <div style="background-color: #f8f9fa; padding: 20px; border-radius: 8px;">
              <h2 style="color: #28a745; margin-bottom: 20px;">✅ Password Changed Successfully</h2>
              
              <p>Dear ${customerName},</p>
              
              <p>Your password has been successfully changed for your Millanium Werksatt account.</p>
              
              <div style="background-color: #d4edda; padding: 15px; border-radius: 5px; margin: 20px 0; border-left: 4px solid #28a745;">
                <p style="color: #155724; margin: 0;"><strong>✓ Security Confirmation:</strong></p>
                <ul style="color: #155724; margin: 10px 0 0 20px;">
                  <li>Your password was changed on ${new Date().toLocaleString()}</li>
                  <li>Your account security has been updated</li>
                  <li>You can now log in with your new password</li>
                </ul>
              </div>
              
              <div style="background-color: #fff3cd; padding: 15px; border-radius: 5px; margin: 20px 0; border-left: 4px solid #ffc107;">
                <p style="color: #856404; margin: 0;"><strong>⚠️ Didn't change your password?</strong></p>
                <p style="color: #856404; margin: 10px 0 0 0;">If you did not initiate this password change, please contact our support team immediately at ${process.env.SMTP_USER || 'yomalravinga.cr@gmail.com'} or call our office during business hours.</p>
              </div>
              
              <p>For your security, remember to:</p>
              <ul style="color: #666;">
                <li>Keep your password confidential</li>
                <li>Use a unique password for your account</li>
                <li>Log out of shared devices</li>
                <li>Contact us if you notice any suspicious activity</li>
              </ul>
              
              <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #dee2e6;">
                <p style="margin: 5px 0;"><strong>Millanium Werksatt</strong></p>
                <p style="margin: 5px 0; color: #666;">Your trusted automotive service partner</p>
                <p style="margin: 5px 0; color: #666;">Email: ${process.env.SMTP_USER || 'yomalravinga.cr@gmail.com'}</p>
                <p style="margin: 5px 0; color: #666; font-size: 12px;">This is an automated message, please do not reply.</p>
              </div>
            </div>
          </div>
        `
      };

      const result = await this.transporter.sendMail(mailOptions);
      console.log('Password change confirmation email sent successfully:', result.messageId);
      return { success: true, messageId: result.messageId };
    } catch (error) {
      console.error('Error sending password change confirmation email:', error);
      return { success: false, error: error.message };
    }
  }
}

module.exports = new EmailService();
