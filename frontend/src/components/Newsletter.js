import React, { useState } from 'react';
import {
  Box,
  Container,
  Typography,
  TextField,
  Button,
  Grid,
  Paper,
  Alert,
  CircularProgress,
} from '@mui/material';
import { motion } from 'framer-motion';
import { Email, CheckCircle } from '@mui/icons-material';
import axios from 'axios';

const Newsletter = () => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess(false);

    // Validate email
    const emailRegex = /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/;
    if (!email || !emailRegex.test(email)) {
      setError('Please enter a valid email address');
      return;
    }

    setLoading(true);

    try {
      const response = await axios.post('http://localhost:5000/api/newsletter/subscribe', {
        email,
        source: 'homepage',
      });

      setSuccess(true);
      setEmail('');
      
      // Hide success message after 5 seconds
      setTimeout(() => {
        setSuccess(false);
      }, 5000);
    } catch (err) {
      console.error('Newsletter subscription error:', err);
      setError(
        err.response?.data?.message || 
        'Failed to subscribe. Please try again later.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box sx={{ 
      py: 10, 
      backgroundImage: `linear-gradient(rgba(248, 249, 250, 0.7), rgba(248, 249, 250, 0.7)), url('/images/car-accessories-bg.jpg')`,
      backgroundSize: 'cover',
      backgroundPosition: 'center',
      backgroundRepeat: 'no-repeat',
      position: 'relative',
      '&::before': {
        content: '""',
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: 'linear-gradient(135deg, rgba(248, 249, 250, 0.6) 0%, rgba(227, 242, 253, 0.6) 100%)',
        zIndex: 1,
      },
      '& > *': {
        position: 'relative',
        zIndex: 2,
      },
    }}>
      <Container maxWidth="lg">
        <motion.div
          initial={{ opacity: 0, y: 50 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          viewport={{ once: true }}
        >
          <Paper
            elevation={0}
            sx={{
              p: { xs: 4, md: 8 },
              borderRadius: '24px',
              backgroundImage: `linear-gradient(rgba(33, 33, 33, 0.85), rgba(66, 66, 66, 0.85)), url('/images/car-accessories-bg.jpg')`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
              backgroundRepeat: 'no-repeat',
              color: 'white',
              position: 'relative',
              overflow: 'hidden',
              '&::before': {
                content: '""',
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                background: 'linear-gradient(135deg, rgba(33, 33, 33, 0.7) 0%, rgba(66, 66, 66, 0.8) 100%)',
                zIndex: 1,
              },
              '& > *': {
                position: 'relative',
                zIndex: 2,
              },
            }}
          >
            <Grid container spacing={4} alignItems="center">
              <Grid item xs={12} md={6}>
                <Typography
                  variant="h2"
                  sx={{
                    fontWeight: 800,
                    mb: 2,
                    lineHeight: 1.2,
                  }}
                >
                  STAY IN THE LOOP.
                </Typography>
                <Typography variant="body1" sx={{ mb: 3, opacity: 0.8 }}>
                  There's a lot more coming. New features. Fresh drops. Big
                  updates. Leave your email and we'll keep you one step ahead.
                  No spam, just good stuff.
                </Typography>
              </Grid>
              <Grid item xs={12} md={6}>
                {success && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3 }}
                  >
                    <Alert 
                      severity="success" 
                      icon={<CheckCircle />}
                      sx={{ 
                        mb: 2,
                        backgroundColor: 'rgba(76, 175, 80, 0.1)',
                        color: 'white',
                        border: '1px solid rgba(76, 175, 80, 0.3)',
                        '& .MuiAlert-icon': {
                          color: '#4caf50',
                        },
                      }}
                    >
                      Thanks for subscribing! Check your email for confirmation.
                    </Alert>
                  </motion.div>
                )}
                
                {error && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3 }}
                  >
                    <Alert 
                      severity="error"
                      sx={{ 
                        mb: 2,
                        backgroundColor: 'rgba(244, 67, 54, 0.1)',
                        color: 'white',
                        border: '1px solid rgba(244, 67, 54, 0.3)',
                        '& .MuiAlert-icon': {
                          color: '#f44336',
                        },
                      }}
                      onClose={() => setError('')}
                    >
                      {error}
                    </Alert>
                  </motion.div>
                )}

                <Box
                  component="form"
                  onSubmit={handleSubmit}
                  sx={{
                    display: 'flex',
                    flexDirection: { xs: 'column', sm: 'row' },
                    gap: 2,
                  }}
                >
                  <TextField
                    fullWidth
                    variant="outlined"
                    label="Email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    disabled={loading}
                    required
                    InputLabelProps={{
                      style: { color: 'rgba(255, 255, 255, 0.7)' },
                    }}
                    sx={{
                      '& .MuiOutlinedInput-root': {
                        '& fieldset': {
                          borderColor: 'rgba(255, 255, 255, 0.3)',
                        },
                        '&:hover fieldset': {
                          borderColor: 'rgba(255, 255, 255, 0.5)',
                        },
                        '&.Mui-focused fieldset': {
                          borderColor: '#ff6b35',
                        },
                      },
                      '& .MuiInputBase-input': {
                        color: 'white',
                      },
                    }}
                  />
                  <Button
                    type="submit"
                    variant="contained"
                    size="large"
                    disabled={loading}
                    sx={{
                      background: loading 
                        ? 'rgba(255, 107, 53, 0.5)' 
                        : 'linear-gradient(135deg, #ff6b35 0%, #ff8a65 100%)',
                      px: 4,
                      py: '15.5px',
                      borderRadius: '12px',
                      boxShadow: '0 8px 32px rgba(255, 107, 53, 0.3)',
                      textTransform: 'none',
                      fontWeight: 600,
                      whiteSpace: 'nowrap',
                      minWidth: '150px',
                      '&:hover': {
                        background: loading 
                          ? 'rgba(255, 107, 53, 0.5)' 
                          : 'linear-gradient(135deg, #ff8a65 0%, #ffab91 100%)',
                        boxShadow: '0 12px 48px rgba(255, 107, 53, 0.4)',
                      },
                    }}
                  >
                    {loading ? (
                      <CircularProgress size={24} sx={{ color: 'white' }} />
                    ) : (
                      'SIGN UP NOW'
                    )}
                  </Button>
                </Box>
              </Grid>
            </Grid>
          </Paper>
        </motion.div>
      </Container>
    </Box>
  );
};

export default Newsletter;
