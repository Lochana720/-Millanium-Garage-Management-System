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
  Stack,
  Card,
  CardContent,
  useTheme
} from '@mui/material';
import {
  Email,
  Phone,
  LocationOn,
  Send,
  AccessTime,
  CheckCircle
} from '@mui/icons-material';
import { motion } from 'framer-motion';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { contactAPI } from '../services/api';

const ContactPage = () => {
  const theme = useTheme();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    subject: '',
    message: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess(false);

    // Validation
    if (!formData.name.trim() || formData.name.trim().length < 2) {
      setError('Name must be at least 2 characters');
      return;
    }

    if (!formData.email.trim() || !/^\S+@\S+\.\S+$/.test(formData.email)) {
      setError('Please provide a valid email address');
      return;
    }

    if (!formData.subject.trim() || formData.subject.trim().length < 5) {
      setError('Subject must be at least 5 characters');
      return;
    }

    if (!formData.message.trim() || formData.message.trim().length < 10) {
      setError('Message must be at least 10 characters');
      return;
    }

    try {
      setLoading(true);
      await contactAPI.submitContact(formData);
      
      setSuccess(true);
      setFormData({
        name: '',
        email: '',
        phone: '',
        subject: '',
        message: ''
      });

      // Scroll to top to show success message
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      console.error('Error submitting contact:', err);
      setError(err.response?.data?.message || 'Failed to send message. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const contactInfo = [
    {
      icon: <LocationOn />,
      title: 'Visit Us',
      content: ['123 Auto Street', 'Colombo, Sri Lanka', 'Postal Code: 10100']
    },
    {
      icon: <Phone />,
      title: 'Call Us',
      content: ['+94 11 234 5678', '+94 77 123 4567', 'Mon-Sat: 8AM - 6PM']
    },
    {
      icon: <Email />,
      title: 'Email Us',
      content: ['info@millaniumwerksatt.com', 'support@millaniumwerksatt.com', 'We reply within 24 hours']
    },
    {
      icon: <AccessTime />,
      title: 'Working Hours',
      content: ['Monday - Friday: 8AM - 6PM', 'Saturday: 9AM - 4PM', 'Sunday: Closed']
    }
  ];

  return (
    <>
      <Navbar />
      <Box sx={{ bgcolor: 'background.default', minHeight: '100vh', pt: 10, pb: 8 }}>
        {/* Hero Section */}
        <Box
          sx={{
            background: `linear-gradient(135deg, ${theme.palette.primary.main} 0%, ${theme.palette.primary.dark} 100%)`,
            color: 'white',
            py: 8,
            mb: 6
          }}
        >
          <Container maxWidth="lg">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
            >
              <Typography variant="h2" fontWeight={700} gutterBottom align="center">
                Get In Touch
              </Typography>
              <Typography variant="h6" align="center" sx={{ opacity: 0.9, maxWidth: 600, mx: 'auto' }}>
                Have a question or need assistance? We're here to help! Send us a message and we'll respond as soon as possible.
              </Typography>
            </motion.div>
          </Container>
        </Box>

        <Container maxWidth="lg">
          {success && (
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <Alert 
                severity="success" 
                sx={{ mb: 4 }}
                icon={<CheckCircle />}
                onClose={() => setSuccess(false)}
              >
                <Typography variant="h6" gutterBottom>
                  Message Sent Successfully!
                </Typography>
                <Typography variant="body2">
                  Thank you for contacting us. We have received your message and will get back to you within 24 hours.
                </Typography>
              </Alert>
            </motion.div>
          )}

          <Grid container spacing={4}>
            {/* Contact Form */}
            <Grid item xs={12} md={7}>
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.2 }}
              >
                <Paper sx={{ p: 4, borderRadius: 3 }}>
                  <Typography variant="h5" fontWeight={600} gutterBottom>
                    Send us a Message
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                    Fill out the form below and we'll get back to you shortly
                  </Typography>

                  {error && (
                    <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError('')}>
                      {error}
                    </Alert>
                  )}

                  <Box component="form" onSubmit={handleSubmit}>
                    <Grid container spacing={2}>
                      <Grid item xs={12} sm={6}>
                        <TextField
                          fullWidth
                          label="Your Name"
                          name="name"
                          value={formData.name}
                          onChange={handleChange}
                          required
                          disabled={loading}
                          placeholder="John Doe"
                        />
                      </Grid>
                      <Grid item xs={12} sm={6}>
                        <TextField
                          fullWidth
                          label="Email Address"
                          name="email"
                          type="email"
                          value={formData.email}
                          onChange={handleChange}
                          required
                          disabled={loading}
                          placeholder="john@example.com"
                        />
                      </Grid>
                      <Grid item xs={12}>
                        <TextField
                          fullWidth
                          label="Phone Number (Optional)"
                          name="phone"
                          value={formData.phone}
                          onChange={handleChange}
                          disabled={loading}
                          placeholder="+94 77 123 4567"
                        />
                      </Grid>
                      <Grid item xs={12}>
                        <TextField
                          fullWidth
                          label="Subject"
                          name="subject"
                          value={formData.subject}
                          onChange={handleChange}
                          required
                          disabled={loading}
                          placeholder="How can we help you?"
                        />
                      </Grid>
                      <Grid item xs={12}>
                        <TextField
                          fullWidth
                          label="Message"
                          name="message"
                          value={formData.message}
                          onChange={handleChange}
                          required
                          disabled={loading}
                          multiline
                          rows={6}
                          placeholder="Tell us more about your inquiry..."
                          helperText={`${formData.message.length}/2000 characters`}
                        />
                      </Grid>
                      <Grid item xs={12}>
                        <Button
                          type="submit"
                          variant="contained"
                          size="large"
                          fullWidth
                          disabled={loading}
                          startIcon={loading ? <CircularProgress size={20} /> : <Send />}
                          sx={{ py: 1.5, borderRadius: 2 }}
                        >
                          {loading ? 'Sending...' : 'Send Message'}
                        </Button>
                      </Grid>
                    </Grid>
                  </Box>
                </Paper>
              </motion.div>
            </Grid>

            {/* Contact Information */}
            <Grid item xs={12} md={5}>
              <Stack spacing={3}>
                {contactInfo.map((info, index) => (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.3 + index * 0.1 }}
                  >
                    <Card sx={{ borderRadius: 3 }}>
                      <CardContent>
                        <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 2 }}>
                          <Box
                            sx={{
                              p: 1.5,
                              borderRadius: 2,
                              bgcolor: 'primary.main',
                              color: 'white',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center'
                            }}
                          >
                            {info.icon}
                          </Box>
                          <Box flex={1}>
                            <Typography variant="h6" fontWeight={600} gutterBottom>
                              {info.title}
                            </Typography>
                            {info.content.map((line, idx) => (
                              <Typography key={idx} variant="body2" color="text.secondary">
                                {line}
                              </Typography>
                            ))}
                          </Box>
                        </Box>
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </Stack>
            </Grid>
          </Grid>

          {/* Map Section (Optional) */}
          <Box sx={{ mt: 6 }}>
            <Paper sx={{ p: 0, borderRadius: 3, overflow: 'hidden', height: 400 }}>
              <iframe
                title="Location Map"
                src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d126743.58709174794!2d79.77380029726563!3d6.921831699999998!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3ae253d10f7a7003%3A0x320b2e4d32d3838d!2sColombo%2C%20Sri%20Lanka!5e0!3m2!1sen!2s!4v1234567890123!5m2!1sen!2s"
                width="100%"
                height="400"
                style={{ border: 0 }}
                allowFullScreen=""
                loading="lazy"
              />
            </Paper>
          </Box>
        </Container>
      </Box>
      <Footer />
    </>
  );
};

export default ContactPage;
