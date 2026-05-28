import React, { useState } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Box,
  Typography,
  Alert,
  Radio,
  RadioGroup,
  FormControlLabel,
  FormControl,
  FormLabel,
  TextField,
  Divider,
  CircularProgress,
  Paper,
  Stack
} from '@mui/material';
import {
  AccountBalance,
  CreditCard,
  PaymentOutlined,
  CheckCircle
} from '@mui/icons-material';
import { PayPalButtons, PayPalScriptProvider } from '@paypal/react-paypal-js';
import { paymentsAPI } from '../services/api';

const PaymentComponent = ({ 
  open, 
  onClose, 
  invoice, 
  onPaymentSuccess 
}) => {
  const [paymentMethod, setPaymentMethod] = useState('paypal');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);
  const [paymentReference, setPaymentReference] = useState('');

  // PayPal configuration
  const paypalOptions = {
    "client-id": process.env.REACT_APP_PAYPAL_CLIENT_ID || "AQh3UDE9GlAEnFYBLKM4x6YB6U77rMRGpizAviaYbDnMvmODkpRqHvgUbkcT-id88anKpQpaTvac2eT7",
    currency: "USD",
    intent: "capture"
  };

  const handlePayPalCreateOrder = async () => {
    try {
      const response = await paymentsAPI.createPayPalOrder(invoice._id);
      return response.data.orderId;
    } catch (err) {
      console.error('Error creating PayPal order:', err);
      setError('Failed to create PayPal order. Please try again.');
      throw err;
    }
  };

  const handlePayPalApprove = async (data) => {
    try {
      setLoading(true);
      setError(null);

      const response = await paymentsAPI.capturePayPalPayment({
        orderId: data.orderID,
        invoiceId: invoice._id
      });

      if (response.data.success) {
        setSuccess(true);
        setTimeout(() => {
          onPaymentSuccess(response.data);
          onClose();
        }, 2000);
      }
    } catch (err) {
      console.error('Error capturing PayPal payment:', err);
      setError(err.response?.data?.message || 'Payment processing failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handlePayPalError = (err) => {
    console.error('PayPal Error:', err);
    setError('PayPal payment failed. Please try again or choose another payment method.');
  };

  const handleManualPaymentSubmit = async () => {
    if (paymentMethod === 'bank_transfer' && !paymentReference.trim()) {
      setError('Please provide a payment reference number for bank transfer');
      return;
    }

    try {
      setLoading(true);
      setError(null);

      console.log('Submitting payment:', {
        invoiceId: invoice._id,
        paymentMethod,
        paymentReference: paymentReference.trim() || undefined
      });

      // Submit payment intent to backend
      const response = await paymentsAPI.submitCustomerPayment({
        invoiceId: invoice._id,
        paymentMethod,
        paymentReference: paymentReference.trim() || undefined
      });

      console.log('Payment submission response:', response.data);

      if (response.data.success) {
        setSuccess(true);
        setTimeout(() => {
          onPaymentSuccess(response.data);
          onClose();
        }, 2000);
      }
    } catch (err) {
      console.error('Error submitting payment info:', err);
      console.error('Error response:', err.response);
      
      let errorMessage = 'Failed to submit payment information. Please contact support.';
      
      if (err.response) {
        // Server responded with error
        errorMessage = err.response.data?.message || `Error: ${err.response.status} ${err.response.statusText}`;
      } else if (err.request) {
        // Request made but no response
        errorMessage = 'Unable to reach server. Please check your connection.';
      }
      
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    if (!loading) {
      setPaymentMethod('paypal');
      setPaymentReference('');
      setError(null);
      setSuccess(false);
      onClose();
    }
  };

  // Don't render if no invoice data
  if (!invoice) return null;

  return (
    <Dialog 
      open={open} 
      onClose={handleClose} 
      maxWidth="sm" 
      fullWidth
    >
      <DialogTitle>
        <Typography variant="h6" component="div" fontWeight="bold">
          Complete Payment
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Invoice: {invoice?.invoiceNumber || 'N/A'}
        </Typography>
      </DialogTitle>

      <DialogContent>
        {/* Amount Due */}
        <Paper 
          elevation={0} 
          sx={{ 
            p: 2, 
            mb: 3, 
            bgcolor: 'primary.50',
            border: '1px solid',
            borderColor: 'primary.200'
          }}
        >
          <Stack direction="row" justifyContent="space-between" alignItems="center">
            <Typography variant="body2" color="text.secondary">
              Amount Due:
            </Typography>
            <Typography variant="h5" fontWeight="bold" color="primary">
              LKR {invoice?.balanceAmount?.toFixed(2) || '0.00'}
            </Typography>
          </Stack>
        </Paper>

        {/* Success Message */}
        {success && (
          <Alert 
            severity="success" 
            icon={<CheckCircle />}
            sx={{ mb: 2 }}
          >
            Payment processed successfully! Redirecting...
          </Alert>
        )}

        {/* Error Message */}
        {error && (
          <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
            {error}
          </Alert>
        )}

        {!success && (
          <>
            {/* Payment Method Selection */}
            <FormControl component="fieldset" fullWidth sx={{ mb: 3 }}>
              <FormLabel component="legend" sx={{ mb: 2, fontWeight: 'bold' }}>
                Select Payment Method
              </FormLabel>
              <RadioGroup
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
              >
                <Paper 
                  variant="outlined" 
                  sx={{ 
                    p: 2, 
                    mb: 1,
                    cursor: 'pointer',
                    bgcolor: paymentMethod === 'paypal' ? 'action.selected' : 'transparent'
                  }}
                  onClick={() => setPaymentMethod('paypal')}
                >
                  <FormControlLabel
                    value="paypal"
                    control={<Radio />}
                    label={
                      <Box display="flex" alignItems="center" gap={1}>
                        <PaymentOutlined color="primary" />
                        <Box>
                          <Typography variant="body1" fontWeight="medium">
                            PayPal
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            Pay securely with PayPal
                          </Typography>
                        </Box>
                      </Box>
                    }
                  />
                </Paper>

                <Paper 
                  variant="outlined" 
                  sx={{ 
                    p: 2, 
                    mb: 1,
                    cursor: 'pointer',
                    bgcolor: paymentMethod === 'bank_transfer' ? 'action.selected' : 'transparent'
                  }}
                  onClick={() => setPaymentMethod('bank_transfer')}
                >
                  <FormControlLabel
                    value="bank_transfer"
                    control={<Radio />}
                    label={
                      <Box display="flex" alignItems="center" gap={1}>
                        <AccountBalance color="primary" />
                        <Box>
                          <Typography variant="body1" fontWeight="medium">
                            Bank Transfer
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            Transfer directly to our bank account
                          </Typography>
                        </Box>
                      </Box>
                    }
                  />
                </Paper>

                <Paper 
                  variant="outlined" 
                  sx={{ 
                    p: 2,
                    cursor: 'pointer',
                    bgcolor: paymentMethod === 'cash' ? 'action.selected' : 'transparent'
                  }}
                  onClick={() => setPaymentMethod('cash')}
                >
                  <FormControlLabel
                    value="cash"
                    control={<Radio />}
                    label={
                      <Box display="flex" alignItems="center" gap={1}>
                        <CreditCard color="primary" />
                        <Box>
                          <Typography variant="body1" fontWeight="medium">
                            Cash
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            Pay in person at our workshop
                          </Typography>
                        </Box>
                      </Box>
                    }
                  />
                </Paper>
              </RadioGroup>
            </FormControl>

            <Divider sx={{ my: 2 }} />

            {/* Payment Method Content */}
            {paymentMethod === 'paypal' && (
              <Box>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                  Click the PayPal button below to complete your payment securely.
                </Typography>
                <PayPalScriptProvider options={paypalOptions}>
                  <PayPalButtons
                    createOrder={handlePayPalCreateOrder}
                    onApprove={handlePayPalApprove}
                    onError={handlePayPalError}
                    style={{
                      layout: 'vertical',
                      color: 'blue',
                      shape: 'rect',
                      label: 'pay'
                    }}
                    disabled={loading}
                  />
                </PayPalScriptProvider>
              </Box>
            )}

            {paymentMethod === 'bank_transfer' && (
              <Box>
                <Alert severity="info" sx={{ mb: 2 }}>
                  <Typography variant="body2" fontWeight="bold" gutterBottom>
                    Bank Account Details:
                  </Typography>
                  <Typography variant="body2">
                    Account Name: Millennium Workshop<br />
                    Account Number: 1234567890<br />
                    Bank: Sample Bank<br />
                    Routing Number: 987654321
                  </Typography>
                </Alert>
                <TextField
                  fullWidth
                  label="Payment Reference Number"
                  placeholder="Enter transaction/reference number"
                  value={paymentReference}
                  onChange={(e) => setPaymentReference(e.target.value)}
                  helperText="After making the transfer, enter your transaction reference number here"
                  sx={{ mb: 2 }}
                />
                <Alert severity="warning">
                  <Typography variant="caption">
                    Your payment will be verified by our admin team. You'll receive a confirmation once verified.
                  </Typography>
                </Alert>
              </Box>
            )}

            {paymentMethod === 'cash' && (
              <Box>
                <Alert severity="info" sx={{ mb: 2 }}>
                  <Typography variant="body2" fontWeight="bold" gutterBottom>
                    Payment Instructions:
                  </Typography>
                  <Typography variant="body2">
                    Please visit our workshop to complete your payment in cash.
                  </Typography>
                  <Typography variant="body2" sx={{ mt: 1 }}>
                    Address: 123 Workshop Street, City, State, ZIP
                  </Typography>
                  <Typography variant="body2">
                    Hours: Mon-Fri: 9AM-6PM, Sat: 9AM-2PM
                  </Typography>
                </Alert>
                <Alert severity="warning">
                  <Typography variant="caption">
                    Please bring a copy of this invoice when visiting our workshop.
                  </Typography>
                </Alert>
              </Box>
            )}
          </>
        )}
      </DialogContent>

      <DialogActions sx={{ px: 3, pb: 2 }}>
        {!success && (
          <>
            <Button 
              onClick={handleClose} 
              disabled={loading}
            >
              Cancel
            </Button>
            {(paymentMethod === 'bank_transfer' || paymentMethod === 'cash') && (
              <Button
                variant="contained"
                onClick={handleManualPaymentSubmit}
                disabled={loading || (paymentMethod === 'bank_transfer' && !paymentReference.trim())}
                startIcon={loading ? <CircularProgress size={20} /> : null}
              >
                {loading ? 'Submitting...' : 'Submit Payment Info'}
              </Button>
            )}
          </>
        )}
      </DialogActions>
    </Dialog>
  );
};

export default PaymentComponent;
