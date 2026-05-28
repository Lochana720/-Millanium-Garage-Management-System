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
      },
      connectionTimeout: 10000, // 10 seconds timeout
      greetingTimeout: 10000
    });

    // Verify connection configuration (non-blocking)
    this.transporter.verify((error, success) => {
      if (error) {
        console.warn('  Email service connection warning:', error.message);
        console.log(' Email notifications will be skipped. App will continue running.');
      } else {
        console.log(' Email service is ready to send messages');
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

  // Send payment approval email
  async sendPaymentApprovalEmail(customerEmail, customerName, paymentData) {
    try {
      const mailOptions = {
        from: `"Millanium Werksatt" <${process.env.SMTP_USER}>`,
        to: customerEmail,
        subject: 'Payment Approved - Millanium Werksatt',
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
              <h1 style="color: white; margin: 0;">Payment Approved</h1>
            </div>
            
            <div style="background-color: #f8f9fa; padding: 30px; border-radius: 0 0 10px 10px;">
              <p style="font-size: 16px; color: #333;">Dear ${customerName},</p>
              
              <p style="font-size: 14px; color: #666;">Great news! Your payment has been approved and processed successfully.</p>
              
              <div style="background-color: white; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #28a745;">
                <h3 style="color: #28a745; margin-top: 0;">Payment Details</h3>
                <table style="width: 100%; border-collapse: collapse;">
                  <tr>
                    <td style="padding: 8px 0; color: #666;">Amount:</td>
                    <td style="padding: 8px 0; text-align: right; font-weight: bold;">$${paymentData.amount?.toFixed(2)}</td>
                  </tr>
                  <tr>
                    <td style="padding: 8px 0; color: #666;">Payment Method:</td>
                    <td style="padding: 8px 0; text-align: right; font-weight: bold;">${paymentData.paymentMethod}</td>
                  </tr>
                  <tr>
                    <td style="padding: 8px 0; color: #666;">Job Number:</td>
                    <td style="padding: 8px 0; text-align: right; font-weight: bold;">${paymentData.jobNumber}</td>
                  </tr>
                  ${paymentData.transactionId ? `
                  <tr>
                    <td style="padding: 8px 0; color: #666;">Transaction ID:</td>
                    <td style="padding: 8px 0; text-align: right; font-weight: bold;">${paymentData.transactionId}</td>
                  </tr>
                  ` : ''}
                  ${paymentData.paymentReference ? `
                  <tr>
                    <td style="padding: 8px 0; color: #666;">Reference:</td>
                    <td style="padding: 8px 0; text-align: right; font-weight: bold;">${paymentData.paymentReference}</td>
                  </tr>
                  ` : ''}
                </table>
              </div>
              
              <p style="font-size: 14px; color: #666;">Thank you for your payment. Your invoice has been updated accordingly.</p>
              
              <div style="text-align: center; margin: 30px 0;">
                <a href="${process.env.FRONTEND_URL || 'http://localhost:3001'}/customer/jobs" 
                   style="background-color: #28a745; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; display: inline-block;">
                  View My Jobs
                </a>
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
      console.log('Payment approval email sent successfully:', result.messageId);
      return { success: true, messageId: result.messageId };
    } catch (error) {
      console.error('Error sending payment approval email:', error);
      return { success: false, error: error.message };
    }
  }

  // Send payment rejection email
  async sendPaymentRejectionEmail(customerEmail, customerName, paymentData) {
    try {
      const mailOptions = {
        from: `"Millanium Werksatt" <${process.env.SMTP_USER}>`,
        to: customerEmail,
        subject: 'Payment Update Required - Millanium Werksatt',
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <div style="background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%); padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
              <h1 style="color: white; margin: 0;">Payment Verification Issue</h1>
            </div>
            
            <div style="background-color: #f8f9fa; padding: 30px; border-radius: 0 0 10px 10px;">
              <p style="font-size: 16px; color: #333;">Dear ${customerName},</p>
              
              <p style="font-size: 14px; color: #666;">We were unable to verify your payment submission. Please review the details below:</p>
              
              <div style="background-color: white; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #dc3545;">
                <h3 style="color: #dc3545; margin-top: 0;">Payment Details</h3>
                <table style="width: 100%; border-collapse: collapse;">
                  <tr>
                    <td style="padding: 8px 0; color: #666;">Amount:</td>
                    <td style="padding: 8px 0; text-align: right; font-weight: bold;">$${paymentData.amount?.toFixed(2)}</td>
                  </tr>
                  <tr>
                    <td style="padding: 8px 0; color: #666;">Payment Method:</td>
                    <td style="padding: 8px 0; text-align: right; font-weight: bold;">${paymentData.paymentMethod}</td>
                  </tr>
                  <tr>
                    <td style="padding: 8px 0; color: #666;">Job Number:</td>
                    <td style="padding: 8px 0; text-align: right; font-weight: bold;">${paymentData.jobNumber}</td>
                  </tr>
                  ${paymentData.reason ? `
                  <tr>
                    <td colspan="2" style="padding: 12px 0; color: #dc3545; background-color: #f8d7da; padding: 10px; border-radius: 4px; margin-top: 10px;">
                      <strong>Reason:</strong> ${paymentData.reason}
                    </td>
                  </tr>
                  ` : ''}
                </table>
              </div>
              
              <p style="font-size: 14px; color: #666;">Please try one of the following options:</p>
              <ul style="color: #666; line-height: 1.8;">
                <li>Submit your payment again with correct details</li>
                <li>Use an alternative payment method (PayPal, Card)</li>
                <li>Contact us for assistance</li>
              </ul>
              
              <div style="text-align: center; margin: 30px 0;">
                <a href="${process.env.FRONTEND_URL || 'http://localhost:3001'}/customer/jobs" 
                   style="background-color: #007bff; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; display: inline-block;">
                  Retry Payment
                </a>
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
      console.log('Payment rejection email sent successfully:', result.messageId);
      return { success: true, messageId: result.messageId };
    } catch (error) {
      console.error('Error sending payment rejection email:', error);
      return { success: false, error: error.message };
    }
  }

  // Send payment pending notification
  async sendPaymentPendingEmail(customerEmail, customerName, paymentData) {
    try {
      const mailOptions = {
        from: `"Millanium Werksatt" <${process.env.SMTP_USER}>`,
        to: customerEmail,
        subject: 'Payment Received - Pending Verification - Millanium Werksatt',
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <div style="background: linear-gradient(135deg, #ffeaa7 0%, #fdcb6e 100%); padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
              <h1 style="color: #2d3436; margin: 0;">Payment Pending Verification</h1>
            </div>
            
            <div style="background-color: #f8f9fa; padding: 30px; border-radius: 0 0 10px 10px;">
              <p style="font-size: 16px; color: #333;">Dear ${customerName},</p>
              
              <p style="font-size: 14px; color: #666;">Thank you for submitting your payment. We have received your payment information and it is currently being verified by our team.</p>
              
              <div style="background-color: white; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #ffc107;">
                <h3 style="color: #f39c12; margin-top: 0;">Payment Submission Details</h3>
                <table style="width: 100%; border-collapse: collapse;">
                  <tr>
                    <td style="padding: 8px 0; color: #666;">Amount:</td>
                    <td style="padding: 8px 0; text-align: right; font-weight: bold;">$${paymentData.amount?.toFixed(2)}</td>
                  </tr>
                  <tr>
                    <td style="padding: 8px 0; color: #666;">Payment Method:</td>
                    <td style="padding: 8px 0; text-align: right; font-weight: bold;">${paymentData.paymentMethod}</td>
                  </tr>
                  <tr>
                    <td style="padding: 8px 0; color: #666;">Job Number:</td>
                    <td style="padding: 8px 0; text-align: right; font-weight: bold;">${paymentData.jobNumber}</td>
                  </tr>
                  ${paymentData.paymentReference ? `
                  <tr>
                    <td style="padding: 8px 0; color: #666;">Reference Number:</td>
                    <td style="padding: 8px 0; text-align: right; font-weight: bold;">${paymentData.paymentReference}</td>
                  </tr>
                  ` : ''}
                </table>
              </div>
              
              <div style="background-color: #fff3cd; padding: 15px; border-radius: 8px; margin: 20px 0;">
                <p style="margin: 0; color: #856404; font-size: 14px;">
                  <strong>⏳ Verification in Progress</strong><br/>
                  Your payment will be verified within 1-2 business days. You will receive a confirmation email once approved.
                </p>
              </div>
              
              <p style="font-size: 14px; color: #666;">If you have any questions, please don't hesitate to contact us.</p>
              
              <div style="text-align: center; margin: 30px 0;">
                <a href="${process.env.FRONTEND_URL || 'http://localhost:3001'}/customer/jobs" 
                   style="background-color: #ffc107; color: #2d3436; padding: 12px 30px; text-decoration: none; border-radius: 5px; display: inline-block; font-weight: bold;">
                  View Payment Status
                </a>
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
      console.log('Payment pending email sent successfully:', result.messageId);
      return { success: true, messageId: result.messageId };
    } catch (error) {
      console.error('Error sending payment pending email:', error);
      return { success: false, error: error.message };
    }
  }


  /**
   * Send invoice with PDF attachment
   */
  async sendInvoiceWithPDF(customerEmail, invoiceData, pdfBuffer, filename) {
    try {
      const mailOptions = {
        from: {
          name: 'Millanium Werksatt',
          address: process.env.SMTP_USER || 'yomalravinga.cr@gmail.com'
        },
        to: customerEmail,
        subject: `Invoice ${invoiceData.invoiceNumber} - Millanium Werksatt`,
        html: `
          <!DOCTYPE html>
          <html>
          <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Invoice</title>
          </head>
          <body style="margin: 0; padding: 0; font-family: 'Segoe UI', Arial, sans-serif; background-color: #f4f7fa;">
            <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="background-color: #f4f7fa; padding: 20px 0;">
              <tr>
                <td align="center">
                  <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="600" style="background-color: #ffffff; border-radius: 12px; box-shadow: 0 4px 6px rgba(0,0,0,0.1); overflow: hidden;">
                    
                    <!-- Header with gradient -->
                    <tr>
                      <td style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 40px 30px; text-align: center;">
                        <h1 style="color: #ffffff; margin: 0; font-size: 28px; font-weight: 600; letter-spacing: -0.5px;">
                          MILLANIUM WERKSATT
                        </h1>
                        <p style="color: rgba(255,255,255,0.9); margin: 8px 0 0 0; font-size: 14px;">
                          Premium Auto Care & Service Center
                        </p>
                      </td>
                    </tr>

                    <!-- Invoice Badge -->
                    <tr>
                      <td style="padding: 30px 30px 20px;">
                        <div style="display: inline-block; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 8px 20px; border-radius: 20px; font-size: 12px; font-weight: 600; letter-spacing: 1px;">
                          INVOICE READY
                        </div>
                      </td>
                    </tr>

                    <!-- Greeting -->
                    <tr>
                      <td style="padding: 0 30px 20px;">
                        <p style="color: #2d3748; font-size: 16px; line-height: 1.6; margin: 0;">
                          Dear <strong>${invoiceData.customerName}</strong>,
                        </p>
                        <p style="color: #4a5568; font-size: 14px; line-height: 1.6; margin: 10px 0 0 0;">
                          Your invoice is ready. Please find the detailed PDF invoice attached to this email.
                        </p>
                      </td>
                    </tr>

                    <!-- Invoice Summary Card -->
                    <tr>
                      <td style="padding: 10px 30px;">
                        <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="background: linear-gradient(135deg, #f7fafc 0%, #edf2f7 100%); border-radius: 8px; border: 1px solid #e2e8f0;">
                          <tr>
                            <td style="padding: 20px;">
                              <h2 style="color: #2d3748; font-size: 18px; margin: 0 0 15px 0; font-weight: 600;">
                                Invoice Summary
                              </h2>
                              
                              <table role="presentation" cellspacing="0" cellpadding="8" border="0" width="100%">
                                <tr>
                                  <td style="color: #718096; font-size: 14px; padding: 8px 0;">Invoice Number:</td>
                                  <td style="color: #2d3748; font-size: 14px; font-weight: 600; text-align: right; padding: 8px 0;">
                                    ${invoiceData.invoiceNumber}
                                  </td>
                                </tr>
                                <tr>
                                  <td style="color: #718096; font-size: 14px; padding: 8px 0;">Invoice Date:</td>
                                  <td style="color: #2d3748; font-size: 14px; font-weight: 600; text-align: right; padding: 8px 0;">
                                    ${new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
                                  </td>
                                </tr>
                                <tr>
                                  <td style="color: #718096; font-size: 14px; padding: 8px 0;">Due Date:</td>
                                  <td style="color: #2d3748; font-size: 14px; font-weight: 600; text-align: right; padding: 8px 0;">
                                    ${new Date(invoiceData.dueDate).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
                                  </td>
                                </tr>
                                <tr style="border-top: 2px solid #cbd5e0;">
                                  <td style="color: #2d3748; font-size: 16px; font-weight: 700; padding: 12px 0 0 0;">Total Amount:</td>
                                  <td style="color: #667eea; font-size: 20px; font-weight: 700; text-align: right; padding: 12px 0 0 0;">
                                    LKR ${Number(invoiceData.totalAmount).toLocaleString('en-LK', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                  </td>
                                </tr>
                                <tr>
                                  <td style="color: #718096; font-size: 14px; padding: 4px 0;">Balance Due:</td>
                                  <td style="color: ${invoiceData.balanceAmount > 0 ? '#e53e3e' : '#38a169'}; font-size: 16px; font-weight: 700; text-align: right; padding: 4px 0;">
                                    LKR ${Number(invoiceData.balanceAmount).toLocaleString('en-LK', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                  </td>
                                </tr>
                              </table>
                            </td>
                          </tr>
                        </table>
                      </td>
                    </tr>

                    <!-- Payment Status Alert -->
                    <tr>
                      <td style="padding: 20px 30px;">
                        ${invoiceData.balanceAmount > 0 ? `
                          <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="background-color: #fff5f5; border-left: 4px solid #fc8181; border-radius: 6px;">
                            <tr>
                              <td style="padding: 20px;">
                                <p style="color: #c53030; font-weight: 600; margin: 0 0 8px 0; font-size: 15px;">
                                  ⚠️ Payment Required
                                </p>
                                <p style="color: #742a2a; font-size: 14px; line-height: 1.5; margin: 0;">
                                  Please complete your payment before the due date to avoid late fees. We accept Cash, Card, Bank Transfer, and Online Payments.
                                </p>
                              </td>
                            </tr>
                          </table>
                        ` : `
                          <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="background-color: #f0fff4; border-left: 4px solid #68d391; border-radius: 6px;">
                            <tr>
                              <td style="padding: 20px;">
                                <p style="color: #276749; font-weight: 600; margin: 0 0 8px 0; font-size: 15px;">
                                  ✓ Payment Complete
                                </p>
                                <p style="color: #22543d; font-size: 14px; line-height: 1.5; margin: 0;">
                                  Thank you! Your payment has been received in full. This invoice is now closed.
                                </p>
                              </td>
                            </tr>
                          </table>
                        `}
                      </td>
                    </tr>

                    <!-- PDF Attachment Notice -->
                    <tr>
                      <td style="padding: 20px 30px;">
                        <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="background-color: #ebf8ff; border: 1px solid #90cdf4; border-radius: 6px;">
                          <tr>
                            <td style="padding: 20px; text-align: center;">
                              <p style="color: #2c5282; font-size: 14px; margin: 0; font-weight: 500;">
                                📎 <strong>Detailed PDF Invoice Attached</strong>
                              </p>
                              <p style="color: #2c5282; font-size: 13px; margin: 8px 0 0 0;">
                                Please download and save the attached PDF for your records
                              </p>
                            </td>
                          </tr>
                        </table>
                      </td>
                    </tr>

                    <!-- Support Info -->
                    <tr>
                      <td style="padding: 20px 30px;">
                        <p style="color: #4a5568; font-size: 14px; line-height: 1.6; margin: 0;">
                          If you have any questions about this invoice or need assistance with payment, please don't hesitate to contact us.
                        </p>
                      </td>
                    </tr>

                    <!-- Footer -->
                    <tr>
                      <td style="background-color: #2d3748; padding: 30px; text-align: center;">
                        <h3 style="color: #ffffff; margin: 0 0 12px 0; font-size: 18px; font-weight: 600;">
                          MILLANIUM WERKSATT
                        </h3>
                        <p style="color: #a0aec0; font-size: 13px; margin: 0; line-height: 1.6;">
                          123 Auto Service Lane, Colombo, Sri Lanka<br>
                          Phone: +94 11 234 5678<br>
                          Email: info@millaniumwerksatt.lk
                        </p>
                        <div style="margin-top: 20px; padding-top: 20px; border-top: 1px solid #4a5568;">
                          <p style="color: #718096; font-size: 12px; margin: 0;">
                            © 2025 Millanium Werksatt. All rights reserved.
                          </p>
                        </div>
                      </td>
                    </tr>

                  </table>
                </td>
              </tr>
            </table>
          </body>
          </html>
        `,
        attachments: [
          {
            filename: filename,
            content: pdfBuffer,
            contentType: 'application/pdf'
          }
        ]
      };

      const result = await this.transporter.sendMail(mailOptions);
      console.log('Invoice PDF email sent successfully:', result.messageId);
      return { success: true, messageId: result.messageId };
    } catch (error) {
      console.error('Error sending invoice PDF email:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Send enhanced payment confirmation with receipt
   */
  async sendEnhancedPaymentConfirmation(customerEmail, paymentData) {
    try {
      const mailOptions = {
        from: {
          name: 'Millanium Werksatt',
          address: process.env.SMTP_USER || 'yomalravinga.cr@gmail.com'
        },
        to: customerEmail,
        subject: `Payment Confirmation - ${paymentData.invoiceNumber}`,
        html: `
          <!DOCTYPE html>
          <html>
          <head>
            <meta charset="UTF-8">
            <title>Payment Confirmation</title>
          </head>
          <body style="margin: 0; padding: 0; font-family: 'Segoe UI', Arial, sans-serif; background-color: #f4f7fa;">
            <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="background-color: #f4f7fa; padding: 20px 0;">
              <tr>
                <td align="center">
                  <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="600" style="background-color: #ffffff; border-radius: 12px; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
                    
                    <!-- Success Header -->
                    <tr>
                      <td style="background: linear-gradient(135deg, #48bb78 0%, #38a169 100%); padding: 40px 30px; text-align: center;">
                        <div style="font-size: 48px; margin-bottom: 10px;">✓</div>
                        <h1 style="color: #ffffff; margin: 0; font-size: 28px; font-weight: 600;">
                          Payment Successful!
                        </h1>
                      </td>
                    </tr>

                    <!-- Content -->
                    <tr>
                      <td style="padding: 30px;">
                        <p style="color: #2d3748; font-size: 16px; margin: 0 0 20px 0;">
                          Dear <strong>${paymentData.customerName}</strong>,
                        </p>
                        <p style="color: #4a5568; font-size: 14px; line-height: 1.6; margin: 0 0 25px 0;">
                          Thank you for your payment. We have successfully received your payment for invoice <strong>${paymentData.invoiceNumber}</strong>.
                        </p>

                        <!-- Payment Details Card -->
                        <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="background: #f7fafc; border-radius: 8px; border: 1px solid #e2e8f0; margin-bottom: 25px;">
                          <tr>
                            <td style="padding: 20px;">
                              <h2 style="color: #2d3748; font-size: 16px; margin: 0 0 15px 0; font-weight: 600;">
                                Payment Receipt
                              </h2>
                              
                              <table role="presentation" cellspacing="0" cellpadding="6" border="0" width="100%">
                                <tr>
                                  <td style="color: #718096; font-size: 14px;">Transaction ID:</td>
                                  <td style="color: #2d3748; font-size: 14px; font-weight: 600; text-align: right;">
                                    ${paymentData.transactionId || 'N/A'}
                                  </td>
                                </tr>
                                <tr>
                                  <td style="color: #718096; font-size: 14px;">Payment Date:</td>
                                  <td style="color: #2d3748; font-size: 14px; font-weight: 600; text-align: right;">
                                    ${new Date().toLocaleString('en-US', { dateStyle: 'long', timeStyle: 'short' })}
                                  </td>
                                </tr>
                                <tr>
                                  <td style="color: #718096; font-size: 14px;">Payment Method:</td>
                                  <td style="color: #2d3748; font-size: 14px; font-weight: 600; text-align: right;">
                                    ${paymentData.paymentMethod}
                                  </td>
                                </tr>
                                <tr style="border-top: 2px solid #cbd5e0;">
                                  <td style="color: #2d3748; font-size: 16px; font-weight: 700; padding-top: 10px;">Amount Paid:</td>
                                  <td style="color: #38a169; font-size: 20px; font-weight: 700; text-align: right; padding-top: 10px;">
                                    LKR ${Number(paymentData.amount).toLocaleString('en-LK', { minimumFractionDigits: 2 })}
                                  </td>
                                </tr>
                                ${paymentData.balanceAmount > 0 ? `
                                <tr>
                                  <td style="color: #718096; font-size: 14px;">Remaining Balance:</td>
                                  <td style="color: #e53e3e; font-size: 14px; font-weight: 600; text-align: right;">
                                    LKR ${Number(paymentData.balanceAmount).toLocaleString('en-LK', { minimumFractionDigits: 2 })}
                                  </td>
                                </tr>
                                ` : ''}
                              </table>
                            </td>
                          </tr>
                        </table>

                        ${paymentData.balanceAmount > 0 ? `
                        <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="background-color: #fffaf0; border-left: 4px solid #ed8936; border-radius: 6px; margin-bottom: 25px;">
                          <tr>
                            <td style="padding: 15px;">
                              <p style="color: #7c2d12; font-size: 14px; margin: 0;">
                                <strong>Note:</strong> A balance of LKR ${Number(paymentData.balanceAmount).toLocaleString('en-LK', { minimumFractionDigits: 2 })} remains on this invoice.
                              </p>
                            </td>
                          </tr>
                        </table>
                        ` : `
                        <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="background-color: #f0fff4; border-left: 4px solid #68d391; border-radius: 6px; margin-bottom: 25px;">
                          <tr>
                            <td style="padding: 15px;">
                              <p style="color: #22543d; font-size: 14px; margin: 0;">
                                <strong>Invoice Paid in Full</strong> - No further payment required. Thank you!
                              </p>
                            </td>
                          </tr>
                        </table>
                        `}

                        <p style="color: #4a5568; font-size: 14px; line-height: 1.6; margin: 0;">
                          This email serves as your payment receipt. Please keep it for your records.
                        </p>
                      </td>
                    </tr>

                    <!-- Footer -->
                    <tr>
                      <td style="background-color: #2d3748; padding: 25px; text-align: center;">
                        <h3 style="color: #ffffff; margin: 0 0 10px 0; font-size: 16px;">
                          MILLANIUM WERKSATT
                        </h3>
                        <p style="color: #a0aec0; font-size: 12px; margin: 0;">
                          Thank you for choosing us!<br>
                          Email: info@millaniumwerksatt.lk | Phone: +94 11 234 5678
                        </p>
                      </td>
                    </tr>

                  </table>
                </td>
              </tr>
            </table>
          </body>
          </html>
        `
      };

      const result = await this.transporter.sendMail(mailOptions);
      console.log('Enhanced payment confirmation sent successfully:', result.messageId);
      return { success: true, messageId: result.messageId };
    } catch (error) {
      console.error('Error sending enhanced payment confirmation:', error);
      return { success: false, error: error.message };
    }
  }

  async sendContactNotificationToAdmin(contactData) {
    try {
      const adminEmail = process.env.ADMIN_EMAIL || 'yomalravinga.cr@gmail.com';
      
      const mailOptions = {
        from: {
          name: 'Millanium Werksatt System',
          address: process.env.SMTP_USER || 'yomalravinga.cr@gmail.com'
        },
        to: adminEmail,
        subject: `New Contact Message: ${contactData.subject}`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <div style="background-color: #f8f9fa; padding: 20px; border-radius: 8px;">
              <h2 style="color: #ff6b35; margin-bottom: 20px;">📧 New Contact Message Received</h2>
              
              <p>A new contact message has been submitted through the website.</p>
              
              <div style="background-color: white; padding: 20px; border-radius: 5px; margin: 20px 0; border-left: 4px solid #ff6b35;">
                <h3 style="color: #333; margin-top: 0;">Contact Information</h3>
                <p><strong>Name:</strong> ${contactData.name}</p>
                <p><strong>Email:</strong> <a href="mailto:${contactData.email}" style="color: #ff6b35;">${contactData.email}</a></p>
                ${contactData.phone ? `<p><strong>Phone:</strong> ${contactData.phone}</p>` : ''}
                <p><strong>Subject:</strong> ${contactData.subject}</p>
              </div>
              
              <div style="background-color: #f8f9fa; padding: 20px; border-radius: 5px; margin: 20px 0;">
                <h3 style="color: #333; margin-top: 0;">Message</h3>
                <p style="white-space: pre-wrap; color: #666;">${contactData.message}</p>
              </div>
              
              <div style="text-align: center; margin: 30px 0;">
                <a href="${process.env.FRONTEND_URL || 'http://localhost:3001'}/admin/contacts" 
                   style="background-color: #ff6b35; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; display: inline-block; font-weight: bold;">
                  View in Admin Dashboard
                </a>
              </div>
              
              <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #dee2e6;">
                <p style="margin: 5px 0; color: #666;">Submitted: ${new Date().toLocaleString()}</p>
                ${contactData.ipAddress ? `<p style="margin: 5px 0; color: #666; font-size: 12px;">IP Address: ${contactData.ipAddress}</p>` : ''}
              </div>
            </div>
          </div>

        `
      };

      const result = await this.transporter.sendMail(mailOptions);
      console.log('Contact notification email sent to admin successfully:', result.messageId);
      return { success: true, messageId: result.messageId };
    } catch (error) {
      console.error('Error sending contact notification email to admin:', error);
      return { success: false, error: error.message };
    }
  }

  async sendContactReplyToCustomer(customerEmail, customerName, replyData) {
    try {
      const mailOptions = {
        from: {
          name: 'Millanium Werksatt',
          address: process.env.SMTP_USER || 'yomalravinga.cr@gmail.com'
        },
        to: customerEmail,
        subject: `Re: ${replyData.subject}`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <div style="background-color: #f8f9fa; padding: 20px; border-radius: 8px;">
              <h2 style="color: #ff6b35; margin-bottom: 20px;">Response to Your Inquiry</h2>
              
              <p>Dear ${customerName},</p>
              
              <p>Thank you for contacting Millanium Werksatt. We have received your message and would like to respond to your inquiry.</p>
              
              <div style="background-color: white; padding: 20px; border-radius: 5px; margin: 20px 0; border-left: 4px solid #ff6b35;">
                <h3 style="color: #333; margin-top: 0;">Our Response</h3>
                <p style="white-space: pre-wrap; color: #666; line-height: 1.6;">${replyData.reply}</p>
              </div>
              
              <div style="background-color: #f8f9fa; padding: 15px; border-radius: 5px; margin: 20px 0;">
                <h4 style="color: #666; margin-top: 0; font-size: 14px;">Your Original Message:</h4>
                <p style="margin: 5px 0; color: #999; font-size: 13px;"><strong>Subject:</strong> ${replyData.subject}</p>
                <p style="white-space: pre-wrap; color: #999; font-size: 13px; margin-top: 10px;">${replyData.originalMessage}</p>
              </div>
              
              <p style="margin-top: 20px;">If you have any further questions or need additional assistance, please don't hesitate to contact us again.</p>
              
              <div style="text-align: center; margin: 30px 0;">
                <a href="${process.env.FRONTEND_URL || 'http://localhost:3001'}/contact" 
                   style="background-color: #ff6b35; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; display: inline-block; font-weight: bold;">
                  Contact Us Again
                </a>
              </div>
              
              <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #dee2e6;">
                <p style="margin: 5px 0;"><strong>Millanium Werksatt</strong></p>
                <p style="margin: 5px 0; color: #666;">Your trusted automotive service partner</p>
                <p style="margin: 5px 0; color: #666;">Email: ${process.env.SMTP_USER || 'yomalravinga.cr@gmail.com'}</p>
                <p style="margin: 5px 0; color: #666;">Phone: +94 123 456 789</p>
                <p style="margin: 5px 0; color: #666;">Address: 123 Main Street, Colombo, Sri Lanka</p>
              </div>
            </div>
          </div>
        `
      };

      const result = await this.transporter.sendMail(mailOptions);
      console.log('Contact reply email sent to customer successfully:', result.messageId);
      return { success: true, messageId: result.messageId };
    } catch (error) {
      console.error('Error sending contact reply email to customer:', error);
      return { success: false, error: error.message };
    }
  }

  // Newsletter Welcome Email
  async sendNewsletterWelcomeEmail(email) {
    try {
      const mailOptions = {
        from: {
          name: 'Millanium Werksatt',
          address: process.env.SMTP_USER || 'yomalravinga.cr@gmail.com'
        },
        to: email,
        subject: 'Welcome to Millanium Werksatt Newsletter! 🚗',
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <div style="background: linear-gradient(135deg, #ff6b35 0%, #ff8a65 100%); padding: 40px 20px; text-align: center; border-radius: 8px 8px 0 0;">
              <h1 style="color: white; margin: 0; font-size: 32px;">Welcome Aboard! 🎉</h1>
            </div>
            
            <div style="background-color: #ffffff; padding: 40px 30px; border: 1px solid #dee2e6; border-top: none;">
              <h2 style="color: #333; margin-top: 0;">You're Now Part of the Millanium Werksatt Family!</h2>
              
              <p style="color: #666; line-height: 1.8;">
                Thank you for subscribing to our newsletter! We're excited to have you on board.
              </p>
              
              <div style="background-color: #f8f9fa; padding: 20px; border-radius: 8px; margin: 30px 0;">
                <h3 style="color: #ff6b35; margin-top: 0;">What to Expect:</h3>
                <ul style="color: #666; line-height: 2;">
                  <li>🔧 <strong>New Services & Features</strong> - Be the first to know</li>
                  <li>💰 <strong>Exclusive Offers</strong> - Special deals for subscribers</li>
                  <li>📚 <strong>Car Care Tips</strong> - Expert advice and maintenance guides</li>
                  <li>📢 <strong>Important Updates</strong> - Stay informed about your vehicle services</li>
                </ul>
              </div>
              
              <p style="color: #666; line-height: 1.8;">
                We promise to only send you valuable content. No spam, just good stuff.
              </p>
              
              <div style="text-align: center; margin: 30px 0;">
                <a href="${process.env.FRONTEND_URL || 'http://localhost:3000'}" 
                   style="display: inline-block; background: linear-gradient(135deg, #ff6b35 0%, #ff8a65 100%); color: white; padding: 15px 40px; text-decoration: none; border-radius: 8px; font-weight: bold;">
                  Visit Our Website
                </a>
              </div>
              
              <div style="margin-top: 40px; padding-top: 20px; border-top: 1px solid #dee2e6; text-align: center;">
                <p style="color: #999; font-size: 12px; margin: 5px 0;">
                  You're receiving this because you subscribed to our newsletter at Millanium Werksatt.
                </p>
                <p style="color: #999; font-size: 12px; margin: 5px 0;">
                  Want to unsubscribe? <a href="${process.env.FRONTEND_URL || 'http://localhost:3000'}/unsubscribe?email=${encodeURIComponent(email)}" style="color: #ff6b35;">Click here</a>
                </p>
              </div>
            </div>
            
            <div style="background-color: #f8f9fa; padding: 20px; text-align: center; border-radius: 0 0 8px 8px;">
              <p style="margin: 5px 0;"><strong>Millanium Werksatt</strong></p>
              <p style="margin: 5px 0; color: #666;">Your trusted automotive service partner</p>
              <p style="margin: 5px 0; color: #666;">Email: ${process.env.SMTP_USER || 'yomalravinga.cr@gmail.com'}</p>
              <p style="margin: 5px 0; color: #666;">Phone: +94 123 456 789</p>
            </div>
          </div>
        `
      };

      const result = await this.transporter.sendMail(mailOptions);
      console.log('Newsletter welcome email sent successfully:', result.messageId);
      return { success: true, messageId: result.messageId };
    } catch (error) {
      console.error('Error sending newsletter welcome email:', error);
      return { success: false, error: error.message };
    }
  }

  // Send New Subscriber Notification to Admin
  async sendNewSubscriberNotification(subscriberEmail) {
    try {
      const adminEmail = process.env.ADMIN_EMAIL || process.env.SMTP_USER || 'yomalravinga.cr@gmail.com';

      const mailOptions = {
        from: {
          name: 'Millanium Werksatt',
          address: process.env.SMTP_USER || 'yomalravinga.cr@gmail.com'
        },
        to: adminEmail,
        subject: '🎉 New Newsletter Subscriber',
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <div style="background-color: #f8f9fa; padding: 20px; border-radius: 8px;">
              <h2 style="color: #ff6b35; margin-bottom: 20px;">📬 New Newsletter Subscriber</h2>
              
              <p>Great news! Someone just subscribed to the newsletter.</p>
              
              <div style="background-color: white; padding: 20px; border-radius: 8px; margin: 20px 0;">
                <p style="margin: 10px 0;">
                  <strong>Email:</strong> ${subscriberEmail}
                </p>
                <p style="margin: 10px 0;">
                  <strong>Subscribed At:</strong> ${new Date().toLocaleString()}
                </p>
              </div>
              
              <p style="color: #666;">
                You can manage all newsletter subscriptions from the admin dashboard.
              </p>
              
              <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #dee2e6;">
                <p style="margin: 5px 0; color: #999; font-size: 12px;">
                  This is an automated notification from Millanium Werksatt system.
                </p>
              </div>
            </div>
          </div>
        `
      };

      const result = await this.transporter.sendMail(mailOptions);
      console.log('New subscriber notification sent to admin successfully:', result.messageId);
      return { success: true, messageId: result.messageId };
    } catch (error) {
      console.error('Error sending new subscriber notification to admin:', error);

      return { success: false, error: error.message };
    }
  }

  // send low stock alert to admin
  async sendLowStockAlert(adminEmail, itemData) {
    try {
      const mailOptions = {
        from: {
          name: 'Millanium Werksatt System',
          address: process.env.SMTP_USER
        },
        to: adminEmail,
        subject: `[Low Stock Alert] - ${itemData.name}`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <div style="background-color: #f8f9fa; padding: 20px; border-radius: 8px;">
              <h2 style="color: #ffc107; margin-bottom: 20px;">⚠️ Low Stock Alert</h2>
              
              <p>This is an automated notification to inform you that an inventory item is running low on stock.</p>
              
              <div style="background-color: white; padding: 15px; border-radius: 5px; margin: 20px 0;">
                <h3 style="color: #333; margin-top: 0;">Item Details</h3>
                <p><strong>Item Name:</strong> ${itemData.name}</p>
                <p><strong>Part Number:</strong> ${itemData.partNumber}</p>
                <p><strong>Current Stock:</strong> <span style="color: #dc3545; font-weight: bold;">${itemData.currentQuantity} ${itemData.unit}</span></p>
              </div>

              <div style="background-color: #e3f2fd; padding: 15px; border-radius: 5px; border-left: 4px solid #2196f3;">
                  <p style="color: #1976d2; margin: 0;">Please take action to restock this item soon to avoid shortages.</p>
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
      console.log(`Low stock alert for '${itemData.name}' sent successfully:`, result.messageId);
      return { success: true, messageId: result.messageId };
    } catch (error) {
      console.error(`Error sending low stock alert for '${itemData.name}':`, error);
      return { success: false, error: error.message };
    }
  }
}

module.exports = new EmailService();
