const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');

class InvoicePDFService {
  /**
   * Generate invoice PDF and return buffer
   * @param {Object} invoiceData - Invoice data with job, customer, and payment details
   * @returns {Promise<Buffer>} PDF buffer
   */
  async generateInvoicePDF(invoiceData) {
    return new Promise((resolve, reject) => {
      try {
        const doc = new PDFDocument({ 
          size: 'A4', 
          margin: 50,
          bufferPages: true 
        });

        const buffers = [];
        doc.on('data', buffers.push.bind(buffers));
        doc.on('end', () => {
          const pdfBuffer = Buffer.concat(buffers);
          resolve(pdfBuffer);
        });
        doc.on('error', reject);

        // Track page count
        let pageCount = 0;
        const MAX_PAGES = 2;

        // Override addPage to enforce limit
        const originalAddPage = doc.addPage.bind(doc);
        doc.addPage = function(options) {
          pageCount++;
          if (pageCount >= MAX_PAGES) {
            console.warn('PDF page limit reached (2 pages max)');
            return doc; // Don't add more pages
          }
          return originalAddPage(options);
        };

        // Add content to PDF
        this.addHeader(doc, invoiceData);
        this.addInvoiceDetails(doc, invoiceData);
        this.addCustomerDetails(doc, invoiceData);
        this.addJobDetails(doc, invoiceData);
        this.addItemsTable(doc, invoiceData);
        this.addPaymentSummary(doc, invoiceData);
        this.addPaymentHistory(doc, invoiceData);
        this.addFooter(doc, invoiceData);

        doc.end();
      } catch (error) {
        reject(error);
      }
    });
  }

  /**
   * Add header with company branding
   */
  addHeader(doc, invoiceData) {
    const pageWidth = doc.page.width;
    
    // Company name and logo area
    doc.fontSize(24)
       .fillColor('#2c3e50')
       .font('Helvetica-Bold')
       .text('MILLANIUM WERKSATT', 50, 50);
    
    doc.fontSize(10)
       .fillColor('#7f8c8d')
       .font('Helvetica')
       .text('Premium Auto Care & Service Center', 50, 80);
    
    // Contact information (right side)
    const contactX = pageWidth - 250;
    doc.fontSize(9)
       .fillColor('#34495e')
       .text('123 Auto Service Lane', contactX, 50)
       .text('Colombo, Sri Lanka', contactX, 65)
       .text('Phone: +94 11 234 5678', contactX, 80)
       .text('Email: info@millaniumwerksatt.lk', contactX, 95);

    // Horizontal line
    doc.moveTo(50, 120)
       .lineTo(pageWidth - 50, 120)
       .strokeColor('#3498db')
       .lineWidth(2)
       .stroke();

    // Invoice title
    doc.fontSize(20)
       .fillColor('#2c3e50')
       .font('Helvetica-Bold')
       .text('INVOICE', 50, 140);

    doc.moveDown(2);
  }

  /**
   * Add invoice details (invoice number, date, status)
   */
  addInvoiceDetails(doc, invoiceData) {
    const { invoice } = invoiceData;
    const startY = 180;
    const pageWidth = doc.page.width;
    const rightX = pageWidth - 250;

    doc.fontSize(10).font('Helvetica-Bold').fillColor('#2c3e50');
    
    // Left side
    doc.text('Invoice Number:', 50, startY);
    doc.text('Invoice Date:', 50, startY + 20);
    doc.text('Due Date:', 50, startY + 40);
    
    doc.font('Helvetica').fillColor('#34495e');
    doc.text(invoice.invoiceNumber || 'N/A', 150, startY);
    doc.text(this.formatDate(invoice.invoiceDate), 150, startY + 20);
    doc.text(this.formatDate(invoice.dueDate), 150, startY + 40);

    // Right side - Status badge
    const statusColors = {
      'draft': '#95a5a6',
      'sent': '#3498db',
      'paid': '#27ae60',
      'partially_paid': '#f39c12',
      'overdue': '#e74c3c',
      'cancelled': '#e74c3c'
    };

    const status = invoice.status || 'draft';
    const statusColor = statusColors[status] || '#95a5a6';
    
    doc.fontSize(12).font('Helvetica-Bold');
    doc.rect(rightX, startY, 150, 30)
       .fillAndStroke(statusColor, statusColor);
    
    doc.fillColor('#ffffff')
       .text(status.toUpperCase().replace('_', ' '), rightX, startY + 8, {
         width: 150,
         align: 'center'
       });

    doc.moveDown(3);
  }

  /**
   * Add customer details
   */
  addCustomerDetails(doc, invoiceData) {
    const { customer, vehicle } = invoiceData;
    const startY = doc.y + 20;

    // Bill To section
    doc.fontSize(12)
       .font('Helvetica-Bold')
       .fillColor('#2c3e50')
       .text('BILL TO:', 50, startY);

    doc.fontSize(10)
       .font('Helvetica')
       .fillColor('#34495e')
       .text(`${customer.firstName} ${customer.lastName}`, 50, startY + 20)
       .text(customer.email, 50, startY + 35)
       .text(customer.phone || 'N/A', 50, startY + 50);

    // Vehicle Details (right side)
    if (vehicle) {
      const rightX = doc.page.width - 250;
      doc.fontSize(12)
         .font('Helvetica-Bold')
         .fillColor('#2c3e50')
         .text('VEHICLE DETAILS:', rightX, startY);

      doc.fontSize(10)
         .font('Helvetica')
         .fillColor('#34495e')
         .text(`${vehicle.make} ${vehicle.model} (${vehicle.year})`, rightX, startY + 20)
         .text(`Registration: ${vehicle.registrationNumber}`, rightX, startY + 35)
         .text(`VIN: ${vehicle.vin || 'N/A'}`, rightX, startY + 50);
    }

    doc.moveDown(4);
  }

  /**
   * Add job details
   */
  addJobDetails(doc, invoiceData) {
    const { job } = invoiceData;
    const startY = doc.y + 10;

    doc.fontSize(12)
       .font('Helvetica-Bold')
       .fillColor('#2c3e50')
       .text('JOB DETAILS:', 50, startY);

    doc.fontSize(10)
       .font('Helvetica')
       .fillColor('#34495e')
       .text(`Job Number: ${job.jobNumber}`, 50, startY + 20)
       .text(`Service Type: ${job.serviceType}`, 50, startY + 35)
       .text(`Status: ${job.status}`, 50, startY + 50);

    if (job.description) {
      doc.text(`Description: ${job.description}`, 50, startY + 65, {
        width: 500
      });
    }

    doc.moveDown(3);
  }

  /**
   * Add items/services table
   */
  addItemsTable(doc, invoiceData) {
    const { invoice } = invoiceData;
    const items = invoice.items || [];
    
    const startY = doc.y + 20;
    const tableTop = startY;
    const pageWidth = doc.page.width;
    const tableWidth = pageWidth - 100; // Total usable width
    
    // Table headers with adjusted widths to fit within page
    const headers = ['Description', 'Qty', 'Unit Price', 'Amount'];
    const colWidths = [230, 65, 95, 105]; // Adjusted widths to fit better
    const colX = [50, 280, 345, 440]; // Adjusted positions

    // Draw header background
    doc.rect(50, tableTop, tableWidth, 25)
       .fillAndStroke('#3498db', '#3498db');

    // Draw headers
    doc.fontSize(10)
       .font('Helvetica-Bold')
       .fillColor('#ffffff');

    // Description (left-aligned)
    doc.text(headers[0], colX[0] + 5, tableTop + 7, {
      width: colWidths[0] - 10,
      align: 'left'
    });
    
    // Qty (center-aligned)
    doc.text(headers[1], colX[1], tableTop + 7, {
      width: colWidths[1],
      align: 'center'
    });
    
    // Unit Price (right-aligned)
    doc.text(headers[2], colX[2], tableTop + 7, {
      width: colWidths[2],
      align: 'right'
    });
    
    // Amount (right-aligned with full width)
    doc.text(headers[3], colX[3] + 5, tableTop + 7, {
      width: colWidths[3] - 5,
      align: 'right'
    });

    // Draw items
    let currentY = tableTop + 35;
    doc.fillColor('#34495e').font('Helvetica');

    items.forEach((item, index) => {
      // Check if we need a new page
      if (currentY > doc.page.height - 200) {
        doc.addPage();
        currentY = 50;
      }

      const rowHeight = 25;
      
      // Alternate row colors
      if (index % 2 === 0) {
        doc.rect(50, currentY - 5, tableWidth, rowHeight)
           .fillAndStroke('#ecf0f1', '#ecf0f1');
      }

      doc.fillColor('#34495e').fontSize(9);
      
      // Description (left-aligned, with wrapping)
      doc.text(item.description || 'Service', colX[0] + 5, currentY, { 
        width: colWidths[0] - 10,
        align: 'left'
      });
      
      // Quantity (right-aligned)
      doc.text((item.quantity || 1).toString(), colX[1], currentY, { 
        width: colWidths[1] - 10, 
        align: 'right' 
      });
      
      // Unit Price (right-aligned)
      doc.text(this.formatCurrency(item.unitPrice || 0), colX[2], currentY, { 
        width: colWidths[2] - 10, 
        align: 'right' 
      });
      
      // Amount/Total (right-aligned)
      const amount = item.total || item.amount || ((item.quantity || 1) * (item.unitPrice || 0));
      doc.text(this.formatCurrency(amount), colX[3], currentY, { 
        width: colWidths[3] - 10, 
        align: 'right' 
      });

      currentY += rowHeight;
    });

    // If no items, show service charge
    if (items.length === 0) {
      doc.fontSize(9);
      doc.text('Service Charge', colX[0] + 5, currentY, { 
        width: colWidths[0] - 10 
      });
      doc.text('1', colX[1], currentY, { 
        width: colWidths[1] - 10, 
        align: 'right' 
      });
      doc.text(this.formatCurrency(invoice.totalAmount || 0), colX[2], currentY, { 
        width: colWidths[2] - 10, 
        align: 'right' 
      });
      doc.text(this.formatCurrency(invoice.totalAmount || 0), colX[3], currentY, { 
        width: colWidths[3] - 10, 
        align: 'right' 
      });
      currentY += 25;
    }

    // Bottom border
    doc.moveTo(50, currentY)
       .lineTo(pageWidth - 50, currentY)
       .strokeColor('#bdc3c7')
       .lineWidth(1)
       .stroke();

    doc.y = currentY + 10;
  }

  /**
   * Add payment summary
   */
  addPaymentSummary(doc, invoiceData) {
    const { invoice } = invoiceData;
    const startY = doc.y + 20;
    const rightX = doc.page.width - 200;
    const labelX = rightX - 100;

    doc.fontSize(10).font('Helvetica').fillColor('#34495e');

    // Subtotal
    doc.text('Subtotal:', labelX, startY, { width: 100, align: 'right' });
    doc.text(this.formatCurrency(invoice.subtotal || invoice.totalAmount || 0), 
             rightX, startY, { width: 150, align: 'right' });

    // Tax (if applicable)
    if (invoice.tax && invoice.tax > 0) {
      doc.text('Tax:', labelX, startY + 20, { width: 100, align: 'right' });
      doc.text(this.formatCurrency(invoice.tax), rightX, startY + 20, { 
        width: 150, 
        align: 'right' 
      });
    }

    // Discount (if applicable)
    if (invoice.discount && invoice.discount > 0) {
      doc.fillColor('#e74c3c');
      doc.text('Discount:', labelX, startY + 40, { width: 100, align: 'right' });
      doc.text(`-${this.formatCurrency(invoice.discount)}`, rightX, startY + 40, { 
        width: 150, 
        align: 'right' 
      });
    }

    // Total line
    doc.moveTo(labelX, startY + 60)
       .lineTo(rightX + 150, startY + 60)
       .strokeColor('#2c3e50')
       .lineWidth(2)
       .stroke();

    // Total amount
    doc.fontSize(12)
       .font('Helvetica-Bold')
       .fillColor('#2c3e50')
       .text('TOTAL:', labelX, startY + 70, { width: 100, align: 'right' })
       .text(this.formatCurrency(invoice.totalAmount || 0), rightX, startY + 70, { 
         width: 150, 
         align: 'right' 
       });

    // Amount paid
    doc.fontSize(10)
       .font('Helvetica')
       .fillColor('#27ae60')
       .text('Amount Paid:', labelX, startY + 95, { width: 100, align: 'right' })
       .text(this.formatCurrency(invoice.paidAmount || 0), rightX, startY + 95, { 
         width: 150, 
         align: 'right' 
       });

    // Balance due
    const balanceDue = (invoice.totalAmount || 0) - (invoice.paidAmount || 0);
    const balanceColor = balanceDue > 0 ? '#e74c3c' : '#27ae60';
    
    doc.fontSize(12)
       .font('Helvetica-Bold')
       .fillColor(balanceColor)
       .text('BALANCE DUE:', labelX, startY + 115, { width: 100, align: 'right' })
       .text(this.formatCurrency(balanceDue), rightX, startY + 115, { 
         width: 150, 
         align: 'right' 
       });

    doc.y = startY + 150;
  }

  /**
   * Add payment history
   */
  addPaymentHistory(doc, invoiceData) {
    const { payments } = invoiceData;
    
    if (!payments || payments.length === 0) {
      return;
    }

    const startY = doc.y + 20;

    // Check if we need a new page
    if (startY > doc.page.height - 250) {
      doc.addPage();
      doc.y = 50;
    }

    doc.fontSize(12)
       .font('Helvetica-Bold')
       .fillColor('#2c3e50')
       .text('PAYMENT HISTORY:', 50, doc.y);

    doc.moveDown(0.5);

    // Table headers
    const tableTop = doc.y;
    const headers = ['Date', 'Method', 'Amount', 'Status'];
    const colX = [50, 180, 320, 450];
    const colWidths = [120, 130, 120, 100];

    doc.fontSize(9)
       .font('Helvetica-Bold')
       .fillColor('#7f8c8d');

    headers.forEach((header, i) => {
      doc.text(header, colX[i], tableTop);
    });

    // Draw line under headers
    doc.moveTo(50, tableTop + 15)
       .lineTo(doc.page.width - 50, tableTop + 15)
       .strokeColor('#bdc3c7')
       .lineWidth(1)
       .stroke();

    // Payment rows
    let currentY = tableTop + 25;
    doc.font('Helvetica').fillColor('#34495e');

    payments.forEach((payment) => {
      doc.text(this.formatDate(payment.createdAt), colX[0], currentY);
      doc.text(this.formatPaymentMethod(payment.paymentMethod), colX[1], currentY);
      doc.text(this.formatCurrency(payment.amount), colX[2], currentY);
      
      const statusColor = payment.status === 'completed' ? '#27ae60' : '#f39c12';
      doc.fillColor(statusColor)
         .text(payment.status.toUpperCase(), colX[3], currentY);
      
      doc.fillColor('#34495e');
      currentY += 20;
    });

    doc.y = currentY + 10;
  }

  /**
   * Add footer with payment instructions and terms
   */
  addFooter(doc, invoiceData) {
    const pageHeight = doc.page.height;
    const footerY = pageHeight - 120;

    // Go to footer position
    doc.y = footerY;

    // Payment instructions
    doc.fontSize(10)
       .font('Helvetica-Bold')
       .fillColor('#2c3e50')
       .text('PAYMENT INSTRUCTIONS:', 50, footerY);

    doc.fontSize(9)
       .font('Helvetica')
       .fillColor('#7f8c8d')
       .text('• Payments can be made via Cash, Card, Bank Transfer, or Online Payment', 50, footerY + 20)
       .text('• Please include invoice number in payment reference', 50, footerY + 35)
       .text('• For online payments, visit: www.millaniumwerksatt.lk/payments', 50, footerY + 50);

    // Terms & conditions
    doc.fontSize(8)
       .fillColor('#95a5a6')
       .text('Terms & Conditions: Payment is due within 7 days. Late payment may incur additional charges.', 
             50, footerY + 75, { width: 500 });

    // Bottom line
    doc.moveTo(50, pageHeight - 30)
       .lineTo(doc.page.width - 50, pageHeight - 30)
       .strokeColor('#3498db')
       .lineWidth(1)
       .stroke();

    // Company footer
    doc.fontSize(8)
       .fillColor('#7f8c8d')
       .text('Millanium Werksatt © 2025 | Premium Auto Care & Service Center', 
             50, pageHeight - 20, { 
               width: doc.page.width - 100, 
               align: 'center' 
             });
  }

  /**
   * Helper: Format currency
   */
  formatCurrency(amount) {
    if (!amount && amount !== 0) return 'LKR 0.00';
    return `LKR ${Number(amount).toLocaleString('en-LK', { 
      minimumFractionDigits: 2, 
      maximumFractionDigits: 2 
    })}`;
  }

  /**
   * Helper: Format date
   */
  formatDate(date) {
    if (!date) return 'N/A';
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  }

  /**
   * Helper: Format payment method
   */
  formatPaymentMethod(method) {
    const methods = {
      'cash': 'Cash',
      'card': 'Credit/Debit Card',
      'bank_transfer': 'Bank Transfer',
      'online': 'Online Payment',
      'paypal': 'PayPal'
    };
    return methods[method] || method;
  }

  /**
   * Save PDF to file system
   */
  async savePDFToFile(invoiceData, outputPath) {
    try {
      const pdfBuffer = await this.generateInvoicePDF(invoiceData);
      
      // Ensure directory exists
      const dir = path.dirname(outputPath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }

      fs.writeFileSync(outputPath, pdfBuffer);
      return outputPath;
    } catch (error) {
      throw new Error(`Failed to save PDF: ${error.message}`);
    }
  }
}

module.exports = new InvoicePDFService();
