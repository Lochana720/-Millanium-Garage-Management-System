import React, { useState } from 'react';
import {
  Box,
  Container,
  Card,
  CardContent,
  Typography,
  TextField,
  Button,
  Link,
  Alert,
  CircularProgress,
  Paper
} from '@mui/material';
import {
  Email,
  ArrowBack,
  Send,
  CheckCircle
} from '@mui/icons-material';
import { useForm } from 'react-hook-form';
import { Link as RouterLink } from 'react-router-dom';
import { motion } from 'framer-motion';
import { authAPI } from '../services/api';

const ForgotPasswordPage = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [emailSent, setEmailSent] = useState('');

  const { register, handleSubmit, formState: { errors } } = useForm();

  const onSubmit = async (data) => {
    setLoading(true);
    setError('');
    
    try {
      const response = await authAPI.forgotPassword(data.email);

      if (response.data.success) {
        setSuccess(true);
        setEmailSent(data.email);
      } else {
        setError(response.data.message || 'Failed to send reset email');
      }
    } catch (err) {
      const message = err.response?.data?.message || 'Failed to send reset email';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <Box
        sx={{
          minHeight: '100vh',
          background: 'linear-gradient(135deg, #1a1a1a 0%, #333333 100%)',
          display: 'flex',
          alignItems: 'center',
          position: 'relative',
          overflow: 'hidden'
        }}
      >
        {/* Background decoration */}
        <Box
          sx={{
            position: 'absolute',
            top: -100,
            right: -100,
            width: 300,
            height: 300,
            borderRadius: '50%',
            background: 'linear-gradient(135deg, #ff6b35 0%, #ff8a65 100%)',
            opacity: 0.1
          }}
        />
        <Box
          sx={{
            position: 'absolute',
            bottom: -150,
            left: -150,
            width: 400,
            height: 400,
            borderRadius: '50%',
            background: 'linear-gradient(135deg, #ff6b35 0%, #ff8a65 100%)',
            opacity: 0.05
          }}
        />
        <Container maxWidth="sm">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <Card
              sx={{
                borderRadius: 3,
                boxShadow: '0 10px 40px rgba(0,0,0,0.3)',
                border: '1px solid rgba(255,255,255,0.1)',
                backgroundColor: 'rgba(255,255,255,0.95)',
                backdropFilter: 'blur(10px)'
              }}
            >
              <CardContent sx={{ p: 4, textAlign: 'center' }}>
                <Box mb={3}>
                  <CheckCircle 
                    sx={{ 
                      fontSize: 80, 
                      color: 'success.main',
                      mb: 2
                    }} 
                  />
                  <Typography variant="h4" fontWeight={700} gutterBottom>
                    Check Your Email
                  </Typography>
                  <Typography variant="body1" color="text.secondary" mb={3}>
                    We've sent password reset instructions to
                  </Typography>
                  <Paper 
                    sx={{ 
                      p: 2, 
                      bgcolor: 'primary.50',
                      border: '1px solid',
                      borderColor: 'primary.200'
                    }}
                  >
                    <Typography variant="h6" color="primary.main" fontWeight={600}>
                      {emailSent}
                    </Typography>
                  </Paper>
                </Box>
                <Alert severity="info" sx={{ mb: 3, textAlign: 'left' }}>
                  <Typography variant="body2">
                    <strong>Didn't receive the email?</strong>
                    <br />
                    • Check your spam/junk folder
                    <br />
                    • The link expires in 10 minutes
                    <br />
                    • You can request a new reset link if needed
                  </Typography>
                </Alert>
                <Box display="flex" gap={2} justifyContent="center">
                  <Button
                    component={RouterLink}
                    to="/login"
                    variant="outlined"
                    startIcon={<ArrowBack />}
                    sx={{
                      borderRadius: 2,
                      textTransform: 'none',
                      fontWeight: 600,
                      px: 4
                    }}
                  >
                    Back to Login
                  </Button>
                  <Button
                    onClick={() => {
                      setSuccess(false);
                      setEmailSent('');
                    }}
                    variant="contained"
                    startIcon={<Send />}
                    sx={{
                      borderRadius: 2,
                      textTransform: 'none',
                      fontWeight: 600,
                      px: 4,
                      background: 'linear-gradient(135deg, #1a1a1a 0%, #333333 100%)',
                      color: 'white',
                      '&:hover': {
                        background: 'linear-gradient(135deg, #333333 0%, #1a1a1a 100%)'
                      }
                    }}
                  >
                    Send Another Email
                  </Button>
                </Box>
              </CardContent>
            </Card>
          </motion.div>
        </Container>
      </Box>
    );
  }

  return (
    <Box
      sx={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #1a1a1a 0%, #333333 100%)',
        display: 'flex',
        alignItems: 'center',
        position: 'relative',
        overflow: 'hidden'
      }}
    >
      {/* Background decoration */}
      <Box
        sx={{
          position: 'absolute',
          top: -100,
          right: -100,
          width: 300,
          height: 300,
          borderRadius: '50%',
          background: 'linear-gradient(135deg, #ff6b35 0%, #ff8a65 100%)',
          opacity: 0.1
        }}
      />
      <Box
        sx={{
          position: 'absolute',
          bottom: -150,
          left: -150,
          width: 400,
          height: 400,
          borderRadius: '50%',
          background: 'linear-gradient(135deg, #ff6b35 0%, #ff8a65 100%)',
          opacity: 0.05
        }}
      />
      <Container maxWidth="sm">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <Card
            sx={{
              borderRadius: 3,
              boxShadow: '0 10px 40px rgba(0,0,0,0.3)',
              border: '1px solid rgba(255,255,255,0.1)',
              backgroundColor: 'rgba(255,255,255,0.95)',
              backdropFilter: 'blur(10px)'
            }}
          >
            <CardContent sx={{ p: 4 }}>
              {/* Logo and Title */}
              <Box textAlign="center" mb={4}>
                <Box display="flex" justifyContent="center" alignItems="center" mb={2}>
                  <Box
                    component="img"
                    src="/assets/logo1.png"
                    alt="Millanium Werkstatt"
                    sx={{
                      height: 50,
                      width: 'auto',
                      mb: 1,
                    }}
                  />
                </Box>
                <Typography variant="h4" fontWeight={700} gutterBottom>
                  Forgot Password?
                </Typography>
                <Typography variant="body1" color="text.secondary">
                  Enter your email address and we'll send you a link to reset your password.
                </Typography>
              </Box>
              {/* Error Alert */}
              {error && (
                <Alert severity="error" sx={{ mb: 3 }}>
                  {error}
                </Alert>
              )}
              {/* Form */}
              <Box component="form" onSubmit={handleSubmit(onSubmit)}>
                <TextField
                  fullWidth
                  label="Email Address"
                  type="email"
                  variant="outlined"
                  margin="normal"
                  {...register('email', {
                    required: 'Email is required',
                    pattern: {
                      value: /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/,
                      message: 'Please enter a valid email address'
                    }
                  })}
                  error={!!errors.email}
                  helperText={errors.email?.message}
                  InputProps={{
                    startAdornment: (
                      <Email sx={{ color: 'text.secondary', mr: 1 }} />
                    )
                  }}
                  sx={{
                    mb: 3,
                    '& .MuiOutlinedInput-root': {
                      borderRadius: 2
                    }
                  }}
                />
                <Button
                  type="submit"
                  fullWidth
                  variant="contained"
                  disabled={loading}
                  startIcon={loading ? <CircularProgress size={20} /> : <Send />}
                  sx={{
                    py: 2,
                    borderRadius: 2,
                    textTransform: 'none',
                    fontWeight: 600,
                    fontSize: '1rem',
                    background: 'linear-gradient(135deg, #1a1a1a 0%, #333333 100%)',
                    color: 'white',
                    mb: 3,
                    '&:hover': {
                      background: 'linear-gradient(135deg, #333333 0%, #1a1a1a 100%)'
                    }
                  }}
                >
                  {loading ? 'Sending Reset Link...' : 'Send Reset Link'}
                </Button>
                {/* Back to Login */}
                <Box textAlign="center">
                  <Link
                    component={RouterLink}
                    to="/login"
                    variant="body2"
                    sx={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      textDecoration: 'none',
                      color: 'primary.main',
                      fontWeight: 600,
                      '&:hover': {
                        textDecoration: 'underline'
                      }
                    }}
                  >
                    <ArrowBack sx={{ mr: 1, fontSize: 18 }} />
                    Back to Login
                  </Link>
                </Box>
              </Box>
              {/* Security Notice */}
              <Alert severity="info" sx={{ mt: 3 }}>
                <Typography variant="body2">
                  <strong>Security Notice:</strong> For your protection, we'll only send reset instructions 
                  to registered email addresses. The reset link will expire in 10 minutes.
                </Typography>
              </Alert>
            </CardContent>
          </Card>
        </motion.div>
      </Container>
    </Box>
  );
};

export default ForgotPasswordPage;