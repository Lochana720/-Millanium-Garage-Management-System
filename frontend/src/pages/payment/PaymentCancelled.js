import React from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Box,
  Container,
  Typography,
  Button,
  Paper
} from '@mui/material';
import {
  Cancel
} from '@mui/icons-material';
import { motion } from 'framer-motion';

const PaymentCancelled = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const invoiceNumber = searchParams.get('invoice');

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
              background: 'linear-gradient(135deg, #ffeaa7 0%, #fdcb6e 100%)'
            }}
          >
            <Cancel sx={{ fontSize: 80, color: '#f39c12', mb: 2 }} />
            <Typography variant="h4" sx={{ color: '#2d3436', mb: 2 }}>
              Payment Cancelled
            </Typography>
            <Typography variant="body1" sx={{ color: '#636e72', mb: 1 }}>
              You have cancelled the payment process.
            </Typography>
            {invoiceNumber && (
              <Typography variant="body2" sx={{ color: '#636e72', mb: 3 }}>
                Invoice: <strong>{invoiceNumber}</strong>
              </Typography>
            )}
            <Typography variant="body2" sx={{ color: '#636e72', mb: 3 }}>
              Don't worry, you can try again anytime from your jobs page.
            </Typography>
            <Box sx={{ display: 'flex', gap: 2, justifyContent: 'center', mt: 3 }}>
              <Button
                variant="outlined"
                onClick={() => navigate('/customer/jobs')}
                sx={{
                  borderColor: '#2d3436',
                  color: '#2d3436',
                  '&:hover': {
                    borderColor: '#2d3436',
                    bgcolor: 'rgba(45,52,54,0.1)'
                  }
                }}
              >
                Back to Jobs
              </Button>
              <Button
                variant="contained"
                onClick={() => navigate('/customer/jobs')}
                sx={{
                  bgcolor: '#2d3436',
                  '&:hover': {
                    bgcolor: '#636e72'
                  }
                }}
              >
                Try Again
              </Button>
            </Box>
          </Paper>
        </motion.div>
      </Box>
    </Container>
  );
};

export default PaymentCancelled;
