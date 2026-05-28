const paypal = require('@paypal/checkout-server-sdk');
const emailService = require('./EmailService');

// PayPal environment setup
function environment() {
  const clientId = process.env.PAYPAL_CLIENT_ID;
  const clientSecret = process.env.PAYPAL_CLIENT_SECRET;
  const mode = process.env.PAYPAL_MODE || 'sandbox';

  if (mode === 'production') {
    return new paypal.core.LiveEnvironment(clientId, clientSecret);
  }
  return new paypal.core.SandboxEnvironment(clientId, clientSecret);
}

// PayPal client
function client() {
  return new paypal.core.PayPalHttpClient(environment());
}

class PayPalService {
  /**
   * Create PayPal order for invoice payment with error handling
   * @param {Object} invoiceData - Invoice details
   * @param {String} invoiceData.invoiceNumber - Invoice number
   * @param {Number} invoiceData.amount - Amount to charge
   * @param {String} invoiceData.currency - Currency code (default: USD)
   * @param {String} invoiceData.description - Payment description
   * @param {String} invoiceData.customerEmail - Customer email for notifications
   * @returns {Promise<Object>} PayPal order response with order ID
   */
  async createOrder(invoiceData) {
    const maxRetries = 3;
    let lastError;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        const { invoiceNumber, amount, currency = 'USD', description, customerEmail } = invoiceData;

        // Validate amount
        if (!amount || amount <= 0) {
          throw new Error('Invalid payment amount');
        }

        const request = new paypal.orders.OrdersCreateRequest();
        request.prefer('return=representation');
        request.requestBody({
          intent: 'CAPTURE',
          purchase_units: [{
            reference_id: invoiceNumber,
            description: description || `Payment for Invoice ${invoiceNumber}`,
            amount: {
              currency_code: currency,
              value: amount.toFixed(2)
            }
          }],
          application_context: {
            brand_name: 'Millanium Werksatt',
            landing_page: 'NO_PREFERENCE',
            user_action: 'PAY_NOW',
            return_url: `${process.env.FRONTEND_URL || 'http://localhost:3000'}/payment/success?invoice=${invoiceNumber}`,
            cancel_url: `${process.env.FRONTEND_URL || 'http://localhost:3000'}/payment/cancelled?invoice=${invoiceNumber}`
          }
        });

        const response = await client().execute(request);
        
        console.log(`✓ PayPal order created successfully: ${response.result.id}`);
        
        return {
          success: true,
          orderId: response.result.id,
          status: response.result.status,
          links: response.result.links,
          attempt
        };
      } catch (error) {
        lastError = error;
        console.error(`PayPal Create Order Error (Attempt ${attempt}/${maxRetries}):`, error.message);

        if (attempt < maxRetries) {
          // Wait before retrying (exponential backoff)
          const delay = Math.pow(2, attempt) * 1000;
          await new Promise(resolve => setTimeout(resolve, delay));
          console.log(`Retrying PayPal order creation in ${delay}ms...`);
        }
      }
    }

    // All retries failed
    const errorMessage = `Failed to create PayPal order after ${maxRetries} attempts: ${lastError.message}`;
    console.error(errorMessage);
    
    // Log to admin
    if (invoiceData.customerEmail) {
      this.notifyPaymentFailure('order_creation', invoiceData, lastError);
    }

    throw new Error(errorMessage);
  }

  /**
   * Capture payment for approved PayPal order with enhanced error handling
   * @param {String} orderId - PayPal order ID
   * @param {Object} invoiceData - Invoice context for error notifications
   * @returns {Promise<Object>} Payment capture details
   */
  async capturePayment(orderId, invoiceData = {}) {
    const maxRetries = 3;
    let lastError;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        // First, verify order status
        const orderDetails = await this.getOrderDetails(orderId);
        
        if (orderDetails.order.status === 'COMPLETED') {
          // Already captured
          const capture = orderDetails.order.purchase_units[0].payments.captures[0];
          return {
            success: true,
            orderId: orderDetails.order.id,
            status: 'COMPLETED',
            transactionId: capture.id,
            amount: parseFloat(capture.amount.value),
            currency: capture.amount.currency_code,
            captureTime: capture.create_time,
            alreadyCaptured: true
          };
        }

        if (orderDetails.order.status !== 'APPROVED') {
          throw new Error(`Order cannot be captured. Status: ${orderDetails.order.status}`);
        }

        const request = new paypal.orders.OrdersCaptureRequest(orderId);
        request.requestBody({});

        const response = await client().execute(request);
        const captureData = response.result;

        // Extract transaction details
        const capture = captureData.purchase_units[0].payments.captures[0];

        console.log(`✓ PayPal payment captured successfully: ${capture.id}`);

        return {
          success: true,
          orderId: captureData.id,
          status: captureData.status,
          transactionId: capture.id,
          amount: parseFloat(capture.amount.value),
          currency: capture.amount.currency_code,
          captureTime: capture.create_time,
          payerEmail: captureData.payer?.email_address,
          payerName: captureData.payer?.name
            ? `${captureData.payer.name.given_name} ${captureData.payer.name.surname}`
            : null,
          referenceId: captureData.purchase_units[0].reference_id,
          attempt
        };
      } catch (error) {
        lastError = error;
        console.error(`PayPal Capture Payment Error (Attempt ${attempt}/${maxRetries}):`, error.message);

        // Check if error is retryable
        const isRetryable = this.isRetryableError(error);
        
        if (!isRetryable) {
          console.error('Non-retryable error encountered, stopping attempts');
          break;
        }

        if (attempt < maxRetries) {
          const delay = Math.pow(2, attempt) * 1000;
          await new Promise(resolve => setTimeout(resolve, delay));
          console.log(`Retrying payment capture in ${delay}ms...`);
        }
      }
    }

    // All attempts failed
    const errorMessage = `Failed to capture PayPal payment after multiple attempts: ${lastError.message}`;
    console.error(errorMessage);

    // Notify about failure
    this.notifyPaymentFailure('payment_capture', { ...invoiceData, orderId }, lastError);

    throw new Error(errorMessage);
  }

  /**
   * Get order details from PayPal
   * @param {String} orderId - PayPal order ID
   * @returns {Promise<Object>} Order details
   */
  async getOrderDetails(orderId) {
    try {
      const request = new paypal.orders.OrdersGetRequest(orderId);
      const response = await client().execute(request);

      return {
        success: true,
        order: response.result
      };
    } catch (error) {
      console.error('PayPal Get Order Error:', error);
      throw new Error(`Failed to get PayPal order details: ${error.message}`);
    }
  }

  /**
   * Refund a captured payment
   * @param {String} captureId - PayPal capture/transaction ID
   * @param {Number} amount - Amount to refund (optional, full refund if not provided)
   * @param {String} currency - Currency code
   * @param {String} reason - Refund reason
   * @returns {Promise<Object>} Refund details
   */
  async refundPayment(captureId, amount = null, currency = 'USD', reason = '') {
    const maxRetries = 2;
    let lastError;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        const request = new paypal.payments.CapturesRefundRequest(captureId);
        
        const refundBody = {};
        if (amount) {
          refundBody.amount = {
            value: amount.toFixed(2),
            currency_code: currency
          };
        }
        if (reason) {
          refundBody.note_to_payer = reason;
        }
        
        request.requestBody(refundBody);

        const response = await client().execute(request);

        console.log(`✓ PayPal refund processed successfully: ${response.result.id}`);

        return {
          success: true,
          refundId: response.result.id,
          status: response.result.status,
          amount: parseFloat(response.result.amount.value),
          currency: response.result.amount.currency_code,
          refundTime: response.result.create_time
        };
      } catch (error) {
        lastError = error;
        console.error(`PayPal Refund Error (Attempt ${attempt}/${maxRetries}):`, error.message);

        if (attempt < maxRetries) {
          await new Promise(resolve => setTimeout(resolve, 2000));
        }
      }
    }

    const errorMessage = `Failed to process refund: ${lastError.message}`;
    console.error(errorMessage);
    throw new Error(errorMessage);
  }

  /**
   * Cancel an order that hasn't been captured yet
   * @param {String} orderId - PayPal order ID
   * @returns {Promise<Object>} Cancellation result
   */
  async cancelOrder(orderId) {
    try {
      // PayPal doesn't have a direct cancel endpoint for orders
      // Orders that aren't captured will automatically expire
      const orderDetails = await this.getOrderDetails(orderId);
      
      if (orderDetails.order.status === 'APPROVED') {
        console.log(`Order ${orderId} marked for expiration (not captured)`);
        return {
          success: true,
          message: 'Order will expire automatically if not captured',
          orderId,
          status: orderDetails.order.status
        };
      }

      return {
        success: true,
        message: `Order already in ${orderDetails.order.status} status`,
        orderId,
        status: orderDetails.order.status
      };
    } catch (error) {
      console.error('PayPal Cancel Order Error:', error);
      throw new Error(`Failed to cancel order: ${error.message}`);
    }
  }

  /**
   * Check if error is retryable
   * @param {Error} error
   * @returns {Boolean}
   */
  isRetryableError(error) {
    const retryableMessages = [
      'timeout',
      'network',
      'ECONNRESET',
      'ETIMEDOUT',
      'ENOTFOUND',
      'socket hang up',
      'rate limit'
    ];

    const errorMessage = error.message.toLowerCase();
    return retryableMessages.some(msg => errorMessage.includes(msg));
  }

  /**
   * Notify admin and customer about payment failure
   * @param {String} failureType - Type of failure (order_creation, payment_capture, etc.)
   * @param {Object} context - Contextual information
   * @param {Error} error - Original error
   */
  async notifyPaymentFailure(failureType, context, error) {
    try {
      const failureData = {
        'Failure Type': failureType,
        'Invoice Number': context.invoiceNumber || 'N/A',
        'Amount': context.amount ? `${context.currency || 'USD'} ${context.amount}` : 'N/A',
        'Order ID': context.orderId || 'N/A',
        'Customer Email': context.customerEmail || 'N/A',
        'Error Message': error.message,
        'Timestamp': new Date().toISOString()
      };

      // Notify admin
      await emailService.sendAdminNotification(
        `PayPal Payment Failure: ${failureType}`,
        `A PayPal payment operation failed. Manual intervention may be required.`,
        failureData
      );

      // Notify customer if email available
      if (context.customerEmail) {
        await emailService.sendAdminNotification(
          'Payment Processing Issue',
          `Dear Customer,\n\nWe encountered an issue processing your payment for invoice ${context.invoiceNumber}. Our team has been notified and will contact you shortly to resolve this.\n\nWe apologize for any inconvenience.`,
          {
            'Invoice': context.invoiceNumber,
            'Support Email': process.env.SMTP_USER || 'info@millaniumwerksatt.lk'
          }
        );
      }

      console.log('✓ Payment failure notifications sent');
    } catch (notifyError) {
      console.error('Failed to send payment failure notifications:', notifyError);
    }
  }
}

module.exports = new PayPalService();
