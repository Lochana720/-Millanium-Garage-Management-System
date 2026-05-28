import React, { useEffect, useRef, useState } from 'react';
import {
  Box,
  Container,
  Typography,
  Button,
  Grid,
  Card,
  CardContent,
  Stack,
  useTheme,
  useMediaQuery,
  Paper,
  Chip,
  Avatar,
} from '@mui/material';
import {
  Build,
  Speed,
  Verified,
  Support,
  DirectionsCar,
  Engineering,
  Schedule,
  Star,
  ArrowForward,
  AutoAwesome,
  Security,
  EnergySavingsLeaf,
  Handyman,
  KeyboardArrowDown,
} from '@mui/icons-material';
import { motion, useScroll, useTransform } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { feedbackAPI } from '../services/api';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import Newsletter from '../components/Newsletter';

const HomePage = () => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuth();
  const heroRef = useRef(null);
  const { scrollYProgress } = useScroll();
  const y = useTransform(scrollYProgress, [0, 1], ['0%', '50%']);
  
  // State for real reviews from API
  const [reviews, setReviews] = useState([]);
  const [loadingReviews, setLoadingReviews] = useState(true);

  useEffect(() => {
    // Add smooth scrolling animations
    const observerOptions = {
      threshold: 0.1,
      rootMargin: '0px 0px -100px 0px'
    };

    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('animate-in');
        }
      });
    }, observerOptions);

    document.querySelectorAll('.observe').forEach(el => observer.observe(el));

    return () => observer.disconnect();
  }, []);

  // Fetch homepage reviews
  useEffect(() => {
    const fetchReviews = async () => {
      try {
        setLoadingReviews(true);
        const response = await feedbackAPI.getHomepageReviews();
        setReviews(response.data.reviews || []);
      } catch (error) {
        console.error('Error fetching reviews:', error);
        // Keep empty array if fetch fails
        setReviews([]);
      } finally {
        setLoadingReviews(false);
      }
    };

    fetchReviews();
  }, []);

  const handleGetStarted = () => {
    if (isAuthenticated) {
      if (user?.role === 'admin') {
        navigate('/admin');
      } else {
        // Navigate to customer appointments page
        navigate('/customer/appointments');
      }
    } else {
      // Navigate to login page with redirect to appointments
      navigate('/login', { state: { from: '/customer/appointments' } });
    }
  };

  const services = [
    {
      icon: <Engineering sx={{ fontSize: 48, color: '#ff6b35' }} />,
      title: 'Engine Repair',
      description: 'Complete engine diagnostics and repair services using state-of-the-art equipment and genuine parts.',
      gradient: 'linear-gradient(135deg, #ff6b35 0%, #ff8a65 100%)',
    },
    {
      icon: <Build sx={{ fontSize: 48, color: '#2196f3' }} />,
      title: 'Maintenance',
      description: 'Regular maintenance services to keep your vehicle running smoothly and extend its lifespan.',
      gradient: 'linear-gradient(135deg, #2196f3 0%, #42a5f5 100%)',
    },
    {
      icon: <Speed sx={{ fontSize: 48, color: '#4caf50' }} />,
      title: 'Performance Tuning',
      description: 'Optimize your vehicle\'s performance with our expert tuning and modification services.',
      gradient: 'linear-gradient(135deg, #4caf50 0%, #66bb6a 100%)',
    },
    {
      icon: <Verified sx={{ fontSize: 48, color: '#9c27b0' }} />,
      title: 'Quality Assurance',
      description: 'All our work is backed by comprehensive warranty and quality guarantee for your peace of mind.',
      gradient: 'linear-gradient(135deg, #9c27b0 0%, #ba68c8 100%)',
    },
    {
      icon: <Schedule sx={{ fontSize: 48, color: '#f44336' }} />,
      title: '24/7 Support',
      description: 'Round-the-clock emergency support and roadside assistance whenever you need it.',
      gradient: 'linear-gradient(135deg, #f44336 0%, #ef5350 100%)',
    },
    {
      icon: <DirectionsCar sx={{ fontSize: 48, color: '#ff9800' }} />,
      title: 'All Vehicle Types',
      description: 'We service all makes and models, from economy cars to luxury vehicles and commercial trucks.',
      gradient: 'linear-gradient(135deg, #ff9800 0%, #ffb74d 100%)',
    },
  ];

  const stats = [
    { number: '5000+', label: 'Happy Customers', icon: <Star />, gradient: 'linear-gradient(45deg, #ff6b35, #ff8a65)' },
    { number: '15+', label: 'Years Experience', icon: <Verified />, gradient: 'linear-gradient(45deg, #2196f3, #42a5f5)' },
    { number: '50+', label: 'Expert Technicians', icon: <Engineering />, gradient: 'linear-gradient(45deg, #4caf50, #66bb6a)' },
    { number: '24/7', label: 'Support Available', icon: <Support />, gradient: 'linear-gradient(45deg, #9c27b0, #ba68c8)' },
  ];

  const features = [
    { icon: <AutoAwesome />, text: 'Certified Technicians' },
    { icon: <Security />, text: 'Latest Technology' },
    { icon: <Verified />, text: 'Quality Parts' },
    { icon: <Speed />, text: 'Fast Service' },
    { icon: <EnergySavingsLeaf />, text: 'Eco-Friendly Solutions' },
    { icon: <Handyman />, text: 'Expert Craftmanship' }
  ];

  const compactReviews = reviews.length > 0 
    ? reviews.map(review => ({
        name: `${review.customer?.firstName || ''} ${review.customer?.lastName?.[0] || ''}.`,
        review: review.comment,
        rating: review.rating
      }))
    : [
        { name: "Sarah J.", review: "Amazing service! My car runs like new.", rating: 5 },
        { name: "Mike C.", review: "Professional team, fair pricing.", rating: 5 },
        { name: "Emma D.", review: "3 years customer, always reliable!", rating: 5 },
        { name: "James W.", review: "Best in town for luxury vehicles.", rating: 5 },
        { name: "Lisa R.", review: "Same day service, excellent work.", rating: 5 },
        { name: "David T.", review: "Saved me thousands vs dealership.", rating: 5 },
        { name: "Maria G.", review: "Kept me updated throughout repair.", rating: 5 },
        { name: "Robert K.", review: "Car feels brand new after service.", rating: 5 }
      ];

  const miniTestimonials = [
    { text: "Always on time with quality service!", author: "Alex M." },
    { text: "24/7 support saved my weekend trip", author: "Jennifer K." },
    { text: "15 years of excellent service history", author: "Mike R." },
    { text: "100% satisfied with brake repair", author: "Sofia L." },
    { text: "Trust them with my luxury BMW", author: "David C." },
    { text: "Professional team, great results", author: "Emma W." },
    { text: "Quick diagnosis, fair pricing", author: "Carlos S." },
    { text: "Best automotive service in town", author: "Lisa H." },
    { text: "Reliable service for 3+ years", author: "James P." }
  ];

  return (
    <>
      <style jsx>{`
        @keyframes float {
          0%, 100% { transform: translateY(0px) rotate(0deg); }
          50% { transform: translateY(-20px) rotate(5deg); }
        }
        
        @keyframes bounce {
          0%, 20%, 50%, 80%, 100% { transform: translateY(0); }
          40% { transform: translateY(-10px); }
          60% { transform: translateY(-5px); }
        }
        
        @keyframes fadeInUp {
          from {
            opacity: 0;
            transform: translateY(30px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        
        @keyframes pulse {
          0%, 100% { opacity: 0.6; transform: scale(1); }
          50% { opacity: 1; transform: scale(1.05); }
        }
        
        .observe {
          opacity: 0;
          transform: translateY(30px);
          transition: all 0.6s ease;
        }
        
        .observe.animate-in {
          opacity: 1;
          transform: translateY(0);
        }
        
        @keyframes ctaReviewScroll {
          0% { transform: translateX(0); }
          100% { transform: translateX(-100%); }
        }
        
        .cta-review-container {
          overflow: hidden;
          white-space: nowrap;
          position: relative;
          margin: 2rem 0;
          width: 100vw;
          position: relative;
          left: 50%;
          right: 50%;
          margin-left: -50vw;
          margin-right: -50vw;
        }
        
        .cta-review-track {
          display: inline-flex;
          animation: ctaReviewScroll 45s linear infinite;
          gap: 1.5rem;
          padding: 0 2rem;
        }
        
        .cta-review-track:hover {
          animation-play-state: paused;
        }
        
        .cta-review-item {
          flex-shrink: 0;
          background: rgba(255, 255, 255, 0.1);
          backdrop-filter: blur(10px);
          border: 1px solid rgba(255, 255, 255, 0.2);
          border-radius: 16px;
          padding: 1rem 1.5rem;
          white-space: normal;
          min-width: 280px;
          max-width: 320px;
          transition: all 0.3s ease;
        }
        
        .cta-review-item:hover {
          background: rgba(255, 255, 255, 0.15);
          transform: translateY(-2px);
          box-shadow: 0 8px 25px rgba(0, 0, 0, 0.15);
        }
        
        @keyframes statsReviewScroll {
          0% { transform: translateX(0); }
          100% { transform: translateX(-100%); }
        }
        
        .stats-review-container {
          overflow: hidden;
          white-space: nowrap;
          position: relative;
          margin: 1.5rem 0 0 0;
          width: 100vw;
          position: relative;
          left: 50%;
          right: 50%;
          margin-left: -50vw;
          margin-right: -50vw;
        }
        
        .stats-review-track {
          display: inline-flex;
          animation: statsReviewScroll 35s linear infinite;
          gap: 1rem;
          padding: 0 1rem;
        }
        
        .stats-review-track:hover {
          animation-play-state: paused;
        }
        
        .stats-review-item {
          flex-shrink: 0;
          background: rgba(255, 255, 255, 0.08);
          backdrop-filter: blur(5px);
          border: 1px solid rgba(255, 255, 255, 0.15);
          border-radius: 12px;
          padding: 0.75rem 1rem;
          white-space: normal;
          min-width: 200px;
          max-width: 240px;
          transition: all 0.3s ease;
        }
        
        .stats-review-item:hover {
          background: rgba(255, 255, 255, 0.12);
          transform: translateY(-1px);
        }
      `}</style>
      
      <Box>
        <Navbar />
        
        {/* Hero Section */}
        <Box
          ref={heroRef}
          sx={{
            background: 'linear-gradient(135deg, #0f0f23 0%, #1a1a3e 50%, #2d1b69 100%)',
            color: 'white',
            minHeight: '100vh',
            display: 'flex',
            alignItems: 'center',
            position: 'relative',
            overflow: 'hidden',
            '&::before': {
              content: '""',
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: 'radial-gradient(circle at 30% 80%, rgba(255, 107, 53, 0.1) 0%, transparent 50%), radial-gradient(circle at 80% 20%, rgba(33, 150, 243, 0.1) 0%, transparent 50%)',
              zIndex: 1,
            },
            '&::after': {
              content: '""',
              position: 'absolute',
              top: '20%',
              right: '-10%',
              width: '600px',
              height: '600px',
              background: 'linear-gradient(45deg, rgba(255, 107, 53, 0.05) 0%, rgba(255, 138, 101, 0.05) 100%)',
              borderRadius: '50%',
              zIndex: 1,
            }
          }}
        >
          {/* Floating Elements */}
          <motion.div style={{ y }} className="floating-shapes">
            <Box
              sx={{
                position: 'absolute',
                top: '10%',
                left: '10%',
                width: '120px',
                height: '120px',
                background: 'linear-gradient(45deg, rgba(255, 107, 53, 0.1), rgba(255, 138, 101, 0.2))',
                borderRadius: '30% 70% 70% 30% / 30% 30% 70% 70%',
                zIndex: 1,
                animation: 'float 6s ease-in-out infinite',
              }}
            />
            <Box
              sx={{
                position: 'absolute',
                bottom: '20%',
                right: '15%',
                width: '80px',
                height: '80px',
                background: 'linear-gradient(45deg, rgba(33, 150, 243, 0.1), rgba(66, 165, 245, 0.2))',
                borderRadius: '40% 60% 60% 40% / 60% 30% 70% 40%',
                zIndex: 1,
                animation: 'float 8s ease-in-out infinite reverse',
              }}
            />
          </motion.div>

          <Container maxWidth="lg" sx={{ position: 'relative', zIndex: 2 }}>
            <Grid container spacing={4} alignItems="center">
              <Grid item xs={12} md={6}>
                <motion.div
                  initial={{ opacity: 0, x: -50 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.8 }}
                >
                  <Chip
                    label="🚗 Premium Automotive Care"
                    sx={{
                      mb: 3,
                      background: 'linear-gradient(45deg, rgba(255, 107, 53, 0.2), rgba(255, 138, 101, 0.3))',
                      color: '#ff6b35',
                      border: '1px solid rgba(255, 107, 53, 0.3)',
                      fontWeight: 600,
                    }}
                  />
                  
                  <Typography
                    variant="h1"
                    sx={{
                      fontWeight: 800,
                      mb: 3,
                      fontSize: { xs: '2.5rem', md: '4rem' },
                      lineHeight: 1.1,
                      background: 'linear-gradient(135deg, #ffffff 0%, #e3f2fd 100%)',
                      backgroundClip: 'text',
                      WebkitBackgroundClip: 'text',
                      WebkitTextFillColor: 'transparent',
                      textShadow: '0 0 40px rgba(255, 255, 255, 0.1)',
                    }}
                  >
                    Revolutionary
                    <Box component="span" sx={{ 
                      background: 'linear-gradient(135deg, #ff6b35 0%, #ff8a65 100%)',
                      backgroundClip: 'text',
                      WebkitBackgroundClip: 'text',
                      WebkitTextFillColor: 'transparent',
                      display: 'block'
                    }}>
                      Automotive
                    </Box>
                    Excellence
                  </Typography>
                  
                  <Typography
                    variant="h5"
                    sx={{
                      mb: 4,
                      opacity: 0.9,
                      fontWeight: 300,
                      lineHeight: 1.6,
                      color: '#e0e0e0',
                    }}
                  >
                    Experience the future of automotive service at <Box component="span" sx={{ color: '#ff6b35', fontWeight: 600 }}>Millanium Werkstatt</Box>. 
                    Where cutting-edge technology meets unparalleled expertise.
                  </Typography>

                  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={3} mb={6}>
                    <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                      <Button
                        variant="contained"
                        size="large"
                        onClick={handleGetStarted}
                        sx={{
                          background: 'linear-gradient(135deg, #ff6b35 0%, #ff8a65 100%)',
                          px: 4,
                          py: 2,
                          fontSize: '1.1rem',
                          borderRadius: '50px',
                          boxShadow: '0 8px 32px rgba(255, 107, 53, 0.3)',
                          textTransform: 'none',
                          fontWeight: 600,
                          '&:hover': {
                            background: 'linear-gradient(135deg, #ff8a65 0%, #ffab91 100%)',
                            boxShadow: '0 12px 48px rgba(255, 107, 53, 0.4)',
                          }
                        }}
                        endIcon={<ArrowForward />}
                      >
                        {isAuthenticated ? 'My Appointments' : 'Book Service Now'}
                      </Button>
                    </motion.div>
                    
                    <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                      <Button
                        variant="outlined"
                        size="large"
                        onClick={() => navigate('/services')}
                        sx={{
                          color: 'white',
                          borderColor: 'rgba(255, 255, 255, 0.3)',
                          px: 4,
                          py: 2,
                          fontSize: '1.1rem',
                          borderRadius: '50px',
                          textTransform: 'none',
                          fontWeight: 600,
                          backdropFilter: 'blur(10px)',
                          background: 'rgba(255, 255, 255, 0.05)',
                          '&:hover': {
                            borderColor: '#ff6b35',
                            backgroundColor: 'rgba(255, 107, 53, 0.1)',
                            color: '#ff6b35',
                          }
                        }}
                      >
                        Explore Services
                      </Button>
                    </motion.div>
                  </Stack>
                </motion.div>
              </Grid>

              <Grid item xs={12} md={6}>
                <motion.div
                  initial={{ opacity: 0, x: 50 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.8, delay: 0.2 }}
                >
                  <Box
                    sx={{
                      position: 'relative',
                      '&::before': {
                        content: '""',
                        position: 'absolute',
                        top: '-10%',
                        left: '-10%',
                        right: '-10%',
                        bottom: '-10%',
                        background: 'linear-gradient(135deg, rgba(255, 107, 53, 0.1) 0%, rgba(33, 150, 243, 0.1) 100%)',
                        borderRadius: '30px',
                        filter: 'blur(20px)',
                        zIndex: 1
                      }
                    }}
                  >
                    <Box
                      component="img"
                      src="https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?ixlib=rb-1.2.1&auto=format&fit=crop&w=1000&q=80"
                      alt="Professional Car Service"
                      sx={{
                        width: '100%',
                        height: 'auto',
                        borderRadius: '30px',
                        boxShadow: '0 25px 60px rgba(0, 0, 0, 0.3)',
                        position: 'relative',
                        zIndex: 2,
                        border: '1px solid rgba(255, 255, 255, 0.1)',
                      }}
                    />
                    
                    {/* Floating brand badge */}
                    <motion.div
                      animate={{ 
                        y: [0, -10, 0],
                        rotate: [0, 5, 0]
                      }}
                      transition={{ 
                        duration: 4,
                        repeat: Infinity,
                        ease: "easeInOut"
                      }}
                      style={{
                        position: 'absolute',
                        top: '20px',
                        right: '20px',
                        zIndex: 3,
                      }}
                    >
                      <Box
                        sx={{
                          background: 'linear-gradient(135deg, rgba(255, 107, 53, 0.9), rgba(255, 138, 101, 0.9))',
                          backdropFilter: 'blur(20px)',
                          borderRadius: '20px',
                          p: 2,
                          border: '1px solid rgba(255, 255, 255, 0.2)',
                          boxShadow: '0 8px 32px rgba(255, 107, 53, 0.3)',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 1,
                        }}
                      >
                        <Star sx={{ color: 'white', fontSize: 20 }} />
                        <Typography variant="caption" sx={{ color: 'white', fontWeight: 600 }}>
                          Premium Service
                        </Typography>
                      </Box>
                    </motion.div>
                  </Box>
                </motion.div>
              </Grid>
            </Grid>
          </Container>

          {/* Scroll Indicator */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 1, delay: 1.5 }}
            style={{
              position: 'absolute',
              bottom: '30px',
              left: '50%',
              transform: 'translateX(-50%)',
              zIndex: 2,
            }}
          >
            <Box sx={{ 
              display: 'flex', 
              flexDirection: 'column', 
              alignItems: 'center',
              animation: 'bounce 2s infinite',
              cursor: 'pointer',
            }}>
              <Typography variant="caption" sx={{ color: 'rgba(255, 255, 255, 0.7)', mb: 1 }}>
                Scroll to explore
              </Typography>
              <KeyboardArrowDown sx={{ color: 'rgba(255, 255, 255, 0.7)' }} />
            </Box>
          </motion.div>
        </Box>

        {/* Stats Section */}
        <Box sx={{ 
          py: 12, 
          backgroundImage: `linear-gradient(rgba(248, 249, 250, 0.95), rgba(227, 242, 253, 0.95)), url('/images/car-accessories-bg.jpg')`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat',
          position: 'relative',
          overflow: 'hidden',
          '&::before': {
            content: '""',
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'linear-gradient(135deg, rgba(248, 249, 250, 0.9) 0%, rgba(227, 242, 253, 0.9) 100%)',
            zIndex: 1,
          },
          '&::after': {
            content: '""',
            position: 'absolute',
            top: '10%',
            left: '-5%',
            width: '300px',
            height: '300px',
            background: 'radial-gradient(circle, rgba(255, 107, 53, 0.1) 0%, transparent 70%)',
            borderRadius: '50%',
            zIndex: 1,
          }
        }}>
          <Container maxWidth="lg" sx={{ position: 'relative', zIndex: 2 }}>
            {/* Stats Section Header */}
            <Box textAlign="center" mb={8}>
              <motion.div
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6 }}
                viewport={{ once: true }}
              >
                <Chip
                  label="📊 Our Achievements"
                  sx={{
                    mb: 3,
                    background: 'linear-gradient(45deg, rgba(255, 107, 53, 0.1), rgba(255, 138, 101, 0.2))',
                    color: '#ff6b35',
                    border: '1px solid rgba(255, 107, 53, 0.3)',
                    fontWeight: 600,
                  }}
                />
                <Typography
                  variant="h2"
                  component="h2"
                  sx={{
                    fontWeight: 800,
                    mb: 3,
                    background: 'linear-gradient(135deg, #1a1a1a 0%, #424242 100%)',
                    backgroundClip: 'text',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                  }}
                >
                  Trusted by Thousands
                </Typography>
                <Typography
                  variant="h6"
                  color="text.secondary"
                  sx={{ maxWidth: '600px', mx: 'auto', lineHeight: 1.6 }}
                >
                  Our numbers speak for themselves - years of dedication to automotive excellence 
                  and customer satisfaction.
                </Typography>
              </motion.div>
            </Box>

            <Grid container spacing={4} justifyContent="center">
              {stats.map((stat, index) => (
                <Grid item xs={6} md={3} key={index}>
                  <motion.div
                    className="observe"
                    initial={{ opacity: 0, y: 30 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6, delay: index * 0.1 }}
                    viewport={{ once: true }}
                    whileHover={{ scale: 1.05 }}
                  >
                    <Paper
                      elevation={0}
                      sx={{
                        p: 4,
                        textAlign: 'center',
                        background: 'rgba(255, 255, 255, 0.9)',
                        backdropFilter: 'blur(20px)',
                        borderRadius: '24px',
                        border: '1px solid rgba(255, 255, 255, 0.3)',
                        boxShadow: '0 12px 40px rgba(0, 0, 0, 0.1)',
                        transition: 'all 0.3s ease',
                        position: 'relative',
                        overflow: 'hidden',
                        '&:hover': {
                          transform: 'translateY(-12px)',
                          boxShadow: '0 25px 80px rgba(0, 0, 0, 0.15)',
                          '& .stat-number': {
                            transform: 'scale(1.1)',
                          }
                        },
                        '&::before': {
                          content: '""',
                          position: 'absolute',
                          top: 0,
                          left: 0,
                          right: 0,
                          height: '4px',
                          background: stat.gradient,
                          zIndex: 1,
                        }
                      }}
                    >
                      <Avatar sx={{ 
                        width: 80, 
                        height: 80, 
                        background: stat.gradient,
                        mb: 3,
                        mx: 'auto',
                        boxShadow: '0 8px 32px rgba(0, 0, 0, 0.2)',
                        transition: 'all 0.3s ease',
                        '& .MuiAvatar-root': {
                          fontSize: '2rem',
                        }
                      }}>
                        {stat.icon}
                      </Avatar>
                      <Typography
                        className="stat-number"
                        variant="h2"
                        component="div"
                        sx={{
                          fontWeight: 900,
                          mb: 1,
                          fontSize: '3rem',
                          background: stat.gradient,
                          backgroundClip: 'text',
                          WebkitBackgroundClip: 'text',
                          WebkitTextFillColor: 'transparent',
                          transition: 'all 0.3s ease',
                          textShadow: '0 2px 4px rgba(0, 0, 0, 0.1)',
                        }}
                      >
                        {stat.number}
                      </Typography>
                      <Typography variant="h6" color="text.primary" sx={{ fontWeight: 600, fontSize: '1.1rem' }}>
                        {stat.label}
                      </Typography>
                    </Paper>
                  </motion.div>
                </Grid>
              ))}
            </Grid>
          </Container>
        </Box>

        {/* Services Section */}
        <Box className="observe" sx={{ 
          py: 12, 
          backgroundImage: `linear-gradient(rgba(255, 255, 255, 0.95), rgba(248, 249, 250, 0.95)), url('/images/car-accessories-bg.jpg')`,
          backgroundSize: 'cover',
          backgroundPosition: 'center bottom',
          backgroundRepeat: 'no-repeat',
          position: 'relative',
          overflow: 'hidden',
          '&::before': {
            content: '""',
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.9) 0%, rgba(248, 249, 250, 0.9) 100%)',
            zIndex: 1,
          },
          '&::after': {
            content: '""',
            position: 'absolute',
            bottom: '10%',
            right: '-5%',
            width: '400px',
            height: '400px',
            background: 'radial-gradient(circle, rgba(33, 150, 243, 0.08) 0%, transparent 70%)',
            borderRadius: '50%',
            zIndex: 1,
          }
        }}>
          <Container maxWidth="lg" sx={{ position: 'relative', zIndex: 2 }}>
            <Box textAlign="center" mb={10}>
              <motion.div
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6 }}
                viewport={{ once: true }}
              >
                <Chip
                  label="🔧 Our Services"
                  sx={{
                    mb: 3,
                    background: 'linear-gradient(45deg, rgba(33, 150, 243, 0.1), rgba(66, 165, 245, 0.2))',
                    color: '#1976d2',
                    border: '1px solid rgba(33, 150, 243, 0.2)',
                    fontWeight: 600,
                    fontSize: '1rem',
                    px: 3,
                    py: 1,
                  }}
                />
                <Typography
                  variant="h2"
                  component="h2"
                  sx={{
                    fontWeight: 800,
                    mb: 4,
                    fontSize: { xs: '2.5rem', md: '3.5rem' },
                    background: 'linear-gradient(135deg, #1a1a1a 0%, #424242 100%)',
                    backgroundClip: 'text',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    textShadow: '0 2px 4px rgba(0, 0, 0, 0.1)',
                  }}
                >
                  Premium Automotive Solutions
                </Typography>
                <Typography
                  variant="h6"
                  color="text.secondary"
                  sx={{ 
                    maxWidth: '700px', 
                    mx: 'auto', 
                    lineHeight: 1.7,
                    fontSize: '1.2rem',
                    fontWeight: 400,
                  }}
                >
                  Discover our comprehensive range of automotive services designed to keep your vehicle 
                  running at peak performance with cutting-edge technology and expert craftsmanship.
                </Typography>
              </motion.div>
            </Box>

            <Grid container spacing={4}>
              {services.map((service, index) => (
                <Grid item xs={12} md={6} lg={4} key={index}>
                  <motion.div
                    className="observe"
                    initial={{ opacity: 0, y: 50 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6, delay: index * 0.1 }}
                    viewport={{ once: true }}
                    whileHover={{ y: -10 }}
                  >
                    <Card
                      sx={{
                        height: '100%',
                        borderRadius: '28px',
                        border: '1px solid rgba(0, 0, 0, 0.08)',
                        background: 'rgba(255, 255, 255, 0.95)',
                        backdropFilter: 'blur(20px)',
                        boxShadow: '0 12px 40px rgba(0, 0, 0, 0.1)',
                        transition: 'all 0.4s ease',
                        position: 'relative',
                        overflow: 'hidden',
                        '&:hover': {
                          transform: 'translateY(-16px)',
                          boxShadow: '0 25px 80px rgba(0, 0, 0, 0.2)',
                          '& .service-icon': {
                            transform: 'scale(1.15) rotate(8deg)',
                          },
                          '& .service-gradient': {
                            opacity: 1,
                          },
                          '& .learn-more-btn': {
                            transform: 'translateX(8px)',
                            color: service.icon.props.color || '#ff6b35',
                          }
                        },
                        '&::before': {
                          content: '""',
                          position: 'absolute',
                          top: 0,
                          left: 0,
                          right: 0,
                          height: '5px',
                          background: service.gradient,
                          zIndex: 1,
                        }
                      }}
                    >
                      <CardContent sx={{ p: 5, position: 'relative', zIndex: 2 }}>
                        {/* Background Gradient Overlay */}
                        <Box
                          className="service-gradient"
                          sx={{
                            position: 'absolute',
                            top: 0,
                            left: 0,
                            right: 0,
                            bottom: 0,
                            background: `linear-gradient(135deg, ${service.icon.props.color}08 0%, ${service.icon.props.color}03 100%)`,
                            opacity: 0,
                            transition: 'all 0.4s ease',
                            zIndex: -1,
                          }}
                        />
                        
                        <Box 
                          className="service-icon"
                          sx={{ 
                            mb: 4,
                            transition: 'all 0.4s ease',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'flex-start',
                          }}
                        >
                          <Box sx={{ 
                            p: 2,
                            borderRadius: '16px',
                            background: `linear-gradient(135deg, ${service.icon.props.color}15, ${service.icon.props.color}25)`,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}>
                            {React.cloneElement(service.icon, { sx: { fontSize: 56 } })}
                          </Box>
                        </Box>
                        
                        <Typography
                          variant="h4"
                          component="h3"
                          sx={{ 
                            fontWeight: 700, 
                            mb: 3, 
                            color: '#1a1a1a',
                            fontSize: '1.5rem',
                            lineHeight: 1.3,
                          }}
                        >
                          {service.title}
                        </Typography>
                        <Typography
                          variant="body1"
                          color="text.secondary"
                          sx={{ 
                            lineHeight: 1.8, 
                            mb: 4,
                            fontSize: '1rem',
                            fontWeight: 400,
                          }}
                        >
                          {service.description}
                        </Typography>
                        <Button
                          className="learn-more-btn"
                          variant="text"
                          sx={{
                            color: service.icon.props.color || '#ff6b35',
                            fontWeight: 700,
                            textTransform: 'none',
                            p: 0,
                            fontSize: '1rem',
                            transition: 'all 0.3s ease',
                            '&:hover': {
                              backgroundColor: 'transparent',
                            }
                          }}
                          endIcon={<ArrowForward fontSize="small" />}
                        >
                          Learn More
                        </Button>
                      </CardContent>
                    </Card>
                  </motion.div>
                </Grid>
              ))}
            </Grid>
          </Container>
        </Box>

        {/* Features Section */}
        <Box sx={{ 
          py: 12, 
          background: 'linear-gradient(135deg, #0f0f23 0%, #1a1a3e 100%)', 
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
            background: 'radial-gradient(circle at 20% 80%, rgba(255, 107, 53, 0.1) 0%, transparent 50%), radial-gradient(circle at 80% 20%, rgba(33, 150, 243, 0.1) 0%, transparent 50%)',
            zIndex: 1,
          }
        }}>
          <Container maxWidth="lg" sx={{ position: 'relative', zIndex: 2 }}>
            <Grid container spacing={6} alignItems="center">
              <Grid item xs={12} md={6}>
                <motion.div
                  className="observe"
                  initial={{ opacity: 0, x: -50 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.8 }}
                  viewport={{ once: true }}
                >
                  <Chip
                    label="✨ Why Choose Us"
                    sx={{
                      mb: 3,
                      background: 'linear-gradient(45deg, rgba(255, 107, 53, 0.2), rgba(255, 138, 101, 0.3))',
                      color: '#ff6b35',
                      border: '1px solid rgba(255, 107, 53, 0.3)',
                      fontWeight: 600,
                    }}
                  />
                  <Typography variant="h2" sx={{ 
                    fontWeight: 800, 
                    mb: 3,
                    background: 'linear-gradient(135deg, #ffffff 0%, #e3f2fd 100%)',
                    backgroundClip: 'text',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                  }}>
                    Excellence in Every Detail
                  </Typography>
                  <Typography variant="h6" sx={{ mb: 6, opacity: 0.9, lineHeight: 1.7 }}>
                    We combine decades of automotive expertise with cutting-edge technology to deliver 
                    unparalleled service that exceeds expectations.
                  </Typography>
                  
                  <Grid container spacing={3}>
                    {features.map((feature, index) => (
                      <Grid item xs={12} sm={6} key={index}>
                        <motion.div
                          initial={{ opacity: 0, y: 20 }}
                          whileInView={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.5, delay: index * 0.1 }}
                          viewport={{ once: true }}
                        >
                          <Box sx={{ 
                            display: 'flex', 
                            alignItems: 'center', 
                            gap: 2,
                            p: 2,
                            borderRadius: '16px',
                            background: 'rgba(255, 255, 255, 0.05)',
                            backdropFilter: 'blur(10px)',
                            border: '1px solid rgba(255, 255, 255, 0.1)',
                            transition: 'all 0.3s ease',
                            '&:hover': {
                              background: 'rgba(255, 255, 255, 0.1)',
                              transform: 'translateX(8px)',
                            }
                          }}>
                            <Avatar sx={{ 
                              background: 'linear-gradient(45deg, #ff6b35, #ff8a65)',
                              width: 40,
                              height: 40,
                            }}>
                              {feature.icon}
                            </Avatar>
                            <Typography variant="body1" sx={{ fontWeight: 500 }}>
                              {feature.text}
                            </Typography>
                          </Box>
                        </motion.div>
                      </Grid>
                    ))}
                  </Grid>
                </motion.div>
              </Grid>
              
              <Grid item xs={12} md={6}>
                <motion.div
                  className="observe"
                  initial={{ opacity: 0, x: 50 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.8, delay: 0.2 }}
                  viewport={{ once: true }}
                >
                  <Box sx={{ position: 'relative' }}>
                    <Box
                      sx={{
                        position: 'absolute',
                        top: '-10%',
                        left: '-10%',
                        right: '-10%',
                        bottom: '-10%',
                        background: 'linear-gradient(135deg, rgba(255, 107, 53, 0.1) 0%, rgba(33, 150, 243, 0.1) 100%)',
                        borderRadius: '30px',
                        filter: 'blur(20px)',
                        zIndex: 1
                      }}
                    />
                    <Box
                      component="img"
                      src="https://images.unsplash.com/photo-1632823471565-1ecdf8c0c101?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80"
                      alt="Modern Workshop"
                      sx={{
                        width: '100%',
                        height: 'auto',
                        borderRadius: '30px',
                        boxShadow: '0 25px 60px rgba(0, 0, 0, 0.4)',
                        position: 'relative',
                        zIndex: 2,
                        border: '1px solid rgba(255, 255, 255, 0.1)',
                      }}
                    />
                  </Box>
                </motion.div>
              </Grid>
            </Grid>
          </Container>
        </Box>

        {/* CTA Section */}
        <Box sx={{ 
          py: 12, 
          background: 'linear-gradient(135deg, #ff6b35 0%, #ff8a65 50%, #ffab91 100%)',
          color: 'white',
          textAlign: 'center',
          position: 'relative',
          overflow: 'hidden',
          '&::before': {
            content: '""',
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'radial-gradient(circle at 50% 50%, rgba(255, 255, 255, 0.1) 0%, transparent 70%)',
            zIndex: 1,
          }
        }}>
          <Container maxWidth="md" sx={{ position: 'relative', zIndex: 2 }}>
            <motion.div
              className="observe"
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8 }}
              viewport={{ once: true }}
            >
              <Typography variant="h2" sx={{ 
                fontWeight: 800, 
                mb: 3,
                textShadow: '0 2px 4px rgba(0, 0, 0, 0.1)',
              }}>
                Ready for Excellence?
              </Typography>
              <Typography variant="h6" sx={{ 
                mb: 6, 
                opacity: 0.95,
                lineHeight: 1.6,
                maxWidth: '500px',
                mx: 'auto',
              }}>
                Join thousands of satisfied customers who trust us with their vehicles. 
                Experience the difference today.
              </Typography>
              
              <Stack 
                direction={{ xs: 'column', sm: 'row' }} 
                spacing={3} 
                justifyContent="center"
                sx={{ mb: 4 }}
              >
                <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                  <Button
                    variant="contained"
                    size="large"
                    onClick={handleGetStarted}
                    sx={{
                      py: 2,
                      px: 6,
                      fontSize: '1.2rem',
                      backgroundColor: 'white',
                      color: '#ff6b35',
                      borderRadius: '50px',
                      fontWeight: 700,
                      textTransform: 'none',
                      boxShadow: '0 8px 32px rgba(255, 255, 255, 0.3)',
                      '&:hover': {
                        backgroundColor: '#f5f5f5',
                        transform: 'translateY(-2px)',
                        boxShadow: '0 12px 48px rgba(255, 255, 255, 0.4)',
                      }
                    }}
                    endIcon={<ArrowForward />}
                  >
                    {isAuthenticated ? 'My Appointments' : 'Book Service Now'}
                  </Button>
                </motion.div>
                
                <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                  <Button
                    variant="outlined"
                    size="large"
                    onClick={() => navigate('/contact')}
                    sx={{
                      py: 2,
                      px: 6,
                      fontSize: '1.2rem',
                      borderColor: 'white',
                      color: 'white',
                      borderRadius: '50px',
                      fontWeight: 700,
                      textTransform: 'none',
                      borderWidth: 2,
                      backdropFilter: 'blur(10px)',
                      background: 'rgba(255, 255, 255, 0.1)',
                      '&:hover': {
                        backgroundColor: 'rgba(255, 255, 255, 0.2)',
                        borderColor: 'white',
                        transform: 'translateY(-2px)',
                      }
                    }}
                  >
                    Get In Touch
                  </Button>
                </motion.div>
              </Stack>
              
              <Box sx={{ display: 'flex', justifyContent: 'center', gap: 4, opacity: 0.8 }}>
                <Box sx={{ textAlign: 'center' }}>
                  <Typography variant="h4" sx={{ fontWeight: 700 }}>24/7</Typography>
                  <Typography variant="caption">Support</Typography>
                </Box>
                <Box sx={{ textAlign: 'center' }}>
                  <Typography variant="h4" sx={{ fontWeight: 700 }}>100%</Typography>
                  <Typography variant="caption">Satisfaction</Typography>
                </Box>
                <Box sx={{ textAlign: 'center' }}>
                  <Typography variant="h4" sx={{ fontWeight: 700 }}>15+</Typography>
                  <Typography variant="caption">Years Experience</Typography>
                </Box>
              </Box>

              {/* Compact Customer Reviews Scroller */}
              <Box className="cta-review-container" sx={{ mb: 0 }}>
                <Box className="cta-review-track">
                  {[...compactReviews, ...compactReviews, ...compactReviews].map((review, index) => (
                    <Box key={index} className="cta-review-item">
                      <Box sx={{ display: 'flex', alignItems: 'center', mb: 1.5 }}>
                        <Box sx={{ display: 'flex', mr: 1 }}>
                          {[...Array(review.rating)].map((_, i) => (
                            <Star key={i} sx={{ color: '#ffc107', fontSize: 16 }} />
                          ))}
                        </Box>
                        <Typography variant="caption" sx={{ color: 'rgba(255, 255, 255, 0.9)', fontWeight: 600 }}>
                          {review.name}
                        </Typography>
                      </Box>
                      <Typography 
                        variant="body2" 
                        sx={{ 
                          color: 'rgba(255, 255, 255, 0.8)', 
                          lineHeight: 1.4,
                          fontSize: '0.875rem'
                        }}
                      >
                        "{review.review}"
                      </Typography>
                    </Box>
                  ))}
                </Box>
              </Box>
            </motion.div>
          </Container>
        </Box>
        <Newsletter />
        <Footer />
      </Box>
    </>
  );
};

export default HomePage;
