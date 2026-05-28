import React, { useState, useEffect } from 'react';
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
  LinearProgress,
  IconButton,
  InputAdornment,
  Paper,
  Stepper,
  Step,
  StepLabel
} from '@mui/material';
import {
  Lock,
  Visibility,
  VisibilityOff,
  ArrowBack,
  CheckCircle,
  Security,
  Email
} from '@mui/icons-material';
import { useForm } from 'react-hook-form';
import { Link as RouterLink, useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import axios from 'axios';
import { authAPI } from '../services/api';

const ResetPasswordPage = () => {
  const { token } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [passwordStrength, setPasswordStrength] = useState(null);
  const [validatingToken, setValidatingToken] = useState(true);
  const [tokenValid, setTokenValid] = useState(false);

  // Stepper steps for the journey
  const steps = [
    'Request Reset',
    'Check Email',
    'Set New Password',
    'Done'
  ];

  // Determine active step based on state
  let activeStep = 0;
  if (success) {
    activeStep = 3;
  } else if (tokenValid) {
    activeStep = 2;
  } else if (token) {
    activeStep = 1;
  }
  const { register, handleSubmit, formState: { errors }, watch: watchForm } = useForm();
  const watchPassword = watchForm('password');

  // Validate token on component mount
  useEffect(() => {
    const validateToken = async () => {
      try {
        // For now, we'll just set it as valid since we don't have a token validation endpoint
        // In a real implementation, you would call an endpoint to validate the token
        setTokenValid(true);
      } catch (err) {
        setTokenValid(false);
        setError('Invalid or expired reset token');
      } finally {
        setValidatingToken(false);
      }
    };

    if (token) {
      validateToken();
    } else {
      setTokenValid(false);
      setValidatingToken(false);
    }
  }, [token]);

  // Check password strength
  useEffect(() => {
    const checkPasswordStrength = async () => {
      if (watchPassword && watchPassword.length > 0) {
        try {
          const response = await axios.post('/api/auth/validate-password', {
            password: watchPassword
          });
          setPasswordStrength(response.data);
        } catch (err) {
          // Handle validation error
        }
      } else {
        setPasswordStrength(null);
      }
    };

    const timeoutId = setTimeout(checkPasswordStrength, 300);
    return () => clearTimeout(timeoutId);
  }, [watchPassword]);

  const onSubmit = async (data) => {
    if (data.password !== data.confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setLoading(true);
    setError('');
    
    try {
      const response = await authAPI.resetPassword(token, data.password);

      if (response.data.success) {
        setSuccess(true);
        setTimeout(() => {
          navigate('/login');
        }, 3000);
      } else {
        setError(response.data.message || 'Failed to reset password');
      }
    } catch (err) {
      const message = err.response?.data?.message || 'Failed to reset password';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  const getPasswordStrengthColor = (strength) => {
    switch (strength) {
      case 'weak': return 'error';
      case 'medium': return 'warning';
      case 'strong': return 'success';
      default: return 'primary';
    }
  };

  const getPasswordStrengthValue = (strength) => {
    switch (strength) {
      case 'weak': return 25;
      case 'medium': return 50;
      case 'strong': return 100;
      default: return 0;
    }
  };

  if (validatingToken) {
    return (
      <Box
        sx={{
          minHeight: '100vh',
          background: 'linear-gradient(135deg, #1a1a1a 0%, #333333 100%)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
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
              <Stepper activeStep={activeStep} alternativeLabel sx={{ mb: 4 }}>
                {steps.map((label, idx) => (
                  <Step key={label} completed={activeStep > idx}>
                    <StepLabel>{label}</StepLabel>
                  </Step>
                ))}
              </Stepper>
              <CircularProgress size={60} sx={{ color: 'primary.main', my: 4 }} />
              <Typography variant="h6" color="text.secondary" mt={2}>
                Validating reset link...
              </Typography>
            </CardContent>
          </Card>
        </Container>
      </Box>
    );
  }

  if (!tokenValid) {
    return (
      <Box
        sx={{
          minHeight: '100vh',
          background: 'linear-gradient(135deg, #1a1a1a 0%, #333333 100%)',
          display: 'flex',
          alignItems: 'center',
          position: 'relative',
          overflow: 'hidden',
          py: 3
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
          <Card sx={{ borderRadius: 3, boxShadow: '0 10px 40px rgba(0,0,0,0.3)', border: '1px solid rgba(255,255,255,0.1)', backgroundColor: 'rgba(255,255,255,0.95)', backdropFilter: 'blur(10px)' }}>
            <CardContent sx={{ p: 4, textAlign: 'center' }}>
              <Stepper activeStep={activeStep} alternativeLabel sx={{ mb: 4 }}>
                {steps.map((label, idx) => (
                  <Step key={label} completed={activeStep > idx}>
                    <StepLabel>{label}</StepLabel>
                  </Step>
                ))}
              </Stepper>
              <Security sx={{ fontSize: 80, color: 'error.main', mb: 2 }} />
              <Typography variant="h4" fontWeight={700} gutterBottom>
                Invalid Reset Link
              </Typography>
              <Typography variant="body1" color="text.secondary" mb={3}>
                This password reset link is invalid or has expired. Please request a new one.
              </Typography>
              <Button
                component={RouterLink}
                to="/forgot-password"
                variant="contained"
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
                Request New Reset Link
              </Button>
            </CardContent>
          </Card>
        </Container>
      </Box>
    );
  }

  if (success) {
    return (
      <Box
        sx={{
          minHeight: '100vh',
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          py: 3
        }}
