import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Box,
  Container,
  Typography,
  Button,
  CircularProgress,
  Paper,
  Alert
} from '@mui/material';
import {
  CheckCircle,
  Error as ErrorIcon
} from '@mui/icons-material';
import { motion } from 'framer-motion';
import { paymentsAPI } from '../../services/api';

const PaymentSuccess = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [paymentDetails, setPaymentDetails] = useState(null);

  const token = searchParams.get('token');
  const PayerID = searchParams.get('PayerID');
  const invoiceNumber = searchParams.get('invoice');

  useEffect(() => {
    const capturePayment = async () => {
      if (!token || !PayerID) {
        setError('Invalid payment parameters');
        setLoading(false);
        return;
      }

      try {
        console.log('Capturing PayPal payment...', { token, PayerID, invoiceNumber });

        // Capture the payment
        const response = await paymentsAPI.capturePayPalPayment({
          orderId: token,
          invoiceNumber: invoiceNumber
        });

        console.log('Payment captured successfully:', response.data);
        setPaymentDetails(response.data);
        setLoading(false);

        // Redirect to jobs page after 3 seconds
        setTimeout(() => {
          navigate('/customer/jobs', { 
            state: { 
              message: 'Payment completed successfully!',
              type: 'success'
            } 
          });
        }, 3000);

      } catch (err) {
        console.error('Payment capture error:', err);
        setError(err.response?.data?.message || 'Failed to process payment');
        setLoading(false);
      }
    };

    capturePayment();
  }, [token, PayerID, invoiceNumber, navigate]);

  if (loading) {
    return (
      <Container maxWidth="sm">
        <Box
          display="flex"
          flexDirection="column"
          alignItems="center"
          justifyContent="center"
          minHeight="100vh"
          textAlign="center"
        >
          <CircularProgress size={60} sx={{ mb: 3 }} />
          <Typography variant="h5" gutterBottom>
            Processing Your Payment...
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Please wait while we confirm your payment with PayPal
          </Typography>
        </Box>
      </Container>
    );
  }

  if (error) {
    return (
      <Container maxWidth="sm">
        <Box
          display="flex"
          flexDirection="column"
          alignItems="center"
          justifyContent="center"
          minHeight="100vh"
        >
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ duration: 0.5 }}
          >
            <Paper
              elevation={3}
              sx={{
                p: 4,
                textAlign: 'center',
                borderRadius: 3,
                background: 'linear-gradient(135deg, #ff6b6b 0%, #ee5a6f 100%)'
              }}
            >
              <ErrorIcon sx={{ fontSize: 80, color: 'white', mb: 2 }} />
              <Typography variant="h4" sx={{ color: 'white', mb: 2 }}>
                Payment Failed
              </Typography>
              <Typography variant="body1" sx={{ color: 'rgba(255,255,255,0.9)', mb: 3 }}>
                {error}
              </Typography>
              <Button
                variant="contained"
                onClick={() => navigate('/customer/jobs')}
                sx={{
                  bgcolor: 'white',
                  color: '#ff6b6b',
                  '&:hover': {
                    bgcolor: 'rgba(255,255,255,0.9)'
                  }
                }}
              >
                Back to Jobs
              </Button>
            </Paper>
          </motion.div>
        </Box>
      </Container>
    );
  }

  return (
    <Container maxWidth="sm">
      <Box
        display="flex"
        flexDirection="column"
        alignItems="center"
        justifyContent="center"
        minHeight="100vh"
      >
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ duration: 0.5 }}
        >
          <Paper
            elevation={3}
            sx={{
              p: 4,
              textAlign: 'center',
              borderRadius: 3,
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
            }}
          >
            <CheckCircle sx={{ fontSize: 80, color: '#4caf50', bgcolor: 'white', borderRadius: '50%', p: 1, mb: 2 }} />
            <Typography variant="h4" sx={{ color: 'white', mb: 2 }}>
              Payment Successful!
            </Typography>
            <Typography variant="body1" sx={{ color: 'rgba(255,255,255,0.9)', mb: 1 }}>
              Your payment has been processed successfully.
            </Typography>
            {paymentDetails && (
              <Box sx={{ mt: 3, p: 2, bgcolor: 'rgba(255,255,255,0.1)', borderRadius: 2 }}>
                <Typography variant="body2" sx={{ color: 'white', mb: 1 }}>
                  <strong>Transaction ID:</strong> {paymentDetails.payment?.paypalTransactionId || paymentDetails.transactionId || 'N/A'}
                </Typography>
                <Typography variant="body2" sx={{ color: 'white', mb: 1 }}>
                  <strong>Amount:</strong> LKR {paymentDetails.payment?.amount || paymentDetails.amount || '0.00'}
                </Typography>
                <Typography variant="body2" sx={{ color: 'white' }}>
                  <strong>Invoice:</strong> {invoiceNumber || 'N/A'}
                </Typography>
              </Box>
            )}
            <Alert severity="info" sx={{ mt: 3, mb: 2 }}>
              Redirecting you back to your jobs in 3 seconds...
            </Alert>
            <Button
              variant="contained"
              onClick={() => navigate('/customer/jobs')}
              sx={{
                bgcolor: 'white',
                color: '#667eea',
                '&:hover': {
                  bgcolor: 'rgba(255,255,255,0.9)'
                }
              }}
            >
              Go to Jobs Now
            </Button>
          </Paper>
        </motion.div>
      </Box>
    </Container>
  );
};

export default PaymentSuccess;
