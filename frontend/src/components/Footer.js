import React from 'react';
import {
  Box,
  Container,
  Grid,
  Typography,
  Link,
  IconButton,
  Divider,
  Stack,
} from '@mui/material';
import {
  Facebook,
  Instagram,
  LinkedIn,
  Twitter,
  YouTube,
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';

const Footer = () => {
  const navigate = useNavigate();

  const socialLinks = [
    { icon: <Instagram />, href: 'https://instagram.com' },
    { icon: <Twitter />, href: 'https://twitter.com' },
    { icon: <Facebook />, href: 'https://facebook.com' },
    { icon: <YouTube />, href: 'https://youtube.com' },
    { icon: <LinkedIn />, href: 'https://linkedin.com' },
  ];

  const footerLinks = {
    Company: [
      { label: 'About Us', path: '/about' },
      { label: 'Our Team', path: '/team' },
      { label: 'Careers', path: '/careers' },
      { label: 'Contact Us', path: '/contact' },
    ],
    Services: [
      { label: 'Engine Diagnostics', path: '/services/diagnostics' },
      { label: 'General Maintenance', path: '/services/maintenance' },
      { label: 'Performance Tuning', path: '/services/tuning' },
      { label: 'Tire Services', path: '/services/tires' },
    ],
    Resources: [
      { label: 'Blog', path: '/blog' },
      { label: 'FAQs', path: '/faq' },
      { label: 'Privacy Policy', path: '/privacy' },
      { label: 'Terms of Use', path: '/terms' },
    ],
  };

  return (
    <Box
      component="footer"
      sx={{
        backgroundColor: '#121212',
        color: 'rgba(255, 255, 255, 0.7)',
        py: 10,
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      <Typography
        variant="h1"
        sx={{
          position: 'absolute',
          bottom: { xs: '-2%', sm: '-4%', md: '-6%', lg: '-8%', xl: '-10%' },
          left: '50%',
          transform: 'translateX(-50%)',
          fontSize: { xs: '6rem', sm: '8rem', md: '12rem', lg: '16rem', xl: '20rem' },
          fontWeight: 700,
          background: 'linear-gradient(135deg, rgba(110, 110, 110, 0.12) 0%, rgba(130, 130, 130, 0.18) 30%, rgba(95, 95, 95, 0.15) 70%, rgba(120, 120, 120, 0.14) 100%)',
          backgroundClip: 'text',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          zIndex: 1,
          userSelect: 'none',
          whiteSpace: 'nowrap',
          letterSpacing: '0.05em',
          fontFamily: '"Inter", "Roboto", sans-serif',
          opacity: 0.6,
          textShadow: '0 1px 6px rgba(110, 110, 110, 0.08)',
          filter: 'contrast(0.9) brightness(0.85)',
        }}
      >
        MILLANIUM
      </Typography>
      <Container maxWidth="lg" sx={{ position: 'relative', zIndex: 2 }}>
        <Grid container spacing={{ xs: 3, md: 5 }}>
          <Grid item xs={12} md={6}>
            <Box display="flex" alignItems="center" mb={3}>
              <Box
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                }}
              >
                <Box
                  component="img"
                  src="/assets/logo2.png"
                  alt="Millanium Werkstatt"
                  sx={{
                    height: { xs: 35, sm: 40, md: 45 },
                    width: 'auto',
                    filter: 'brightness(1.1) drop-shadow(0 2px 8px rgba(255, 107, 53, 0.2))',
                  }}
                />
              </Box>
            </Box>
            <Typography variant="body2" sx={{ mb: 3, maxWidth: { xs: '100%', md: '300px' }, lineHeight: 1.6 }}>
              Your trusted partner for premium automotive care. We combine expertise with cutting-edge technology to deliver excellence.
            </Typography>
            <Stack direction="row" spacing={1.5} sx={{ flexWrap: 'wrap', gap: 1 }}>
              {socialLinks.map((social, index) => (
                <IconButton
                  key={index}
                  href={social.href}
                  target="_blank"
                  sx={{
                    color: 'rgba(255, 255, 255, 0.7)',
                    border: '1px solid rgba(255, 255, 255, 0.2)',
                    borderRadius: '12px',
                    transition: 'all 0.3s ease',
                    width: { xs: 40, sm: 44 },
                    height: { xs: 40, sm: 44 },
                    '&:hover': {
                      color: 'white',
                      borderColor: '#ff6b35',
                      background: 'rgba(255, 107, 53, 0.1)',
                      transform: 'translateY(-2px)',
                    },
                  }}
                >
                  {social.icon}
                </IconButton>
              ))}
            </Stack>
          </Grid>

          <Grid item xs={12} md={6}>
            <Grid container spacing={{ xs: 3, sm: 4 }}>
              {Object.entries(footerLinks).map(([title, links]) => (
                <Grid item xs={6} sm={4} key={title}>
                  <Typography variant="h6" sx={{ color: 'white', fontWeight: 500, mb: 2.5, fontSize: { xs: '1rem', sm: '1.125rem' } }}>
                    {title}
                  </Typography>
                  <Stack spacing={1.5}>
                    {links.map((link) => (
                      <Link
                        key={link.label}
                        onClick={() => navigate(link.path)}
                        sx={{
                          color: 'rgba(255, 255, 255, 0.7)',
                          textDecoration: 'none',
                          cursor: 'pointer',
                          transition: 'all 0.3s ease',
                          fontSize: { xs: '0.875rem', sm: '0.9375rem' },
                          '&:hover': {
                            color: '#ff6b35',
                            transform: 'translateX(4px)',
                          },
                        }}
                      >
                        {link.label}
                      </Link>
                    ))}
                  </Stack>
                </Grid>
              ))}
            </Grid>
          </Grid>
        </Grid>

        <Divider sx={{ my: 6, borderColor: 'rgba(255, 255, 255, 0.1)' }} />

        <Box
          sx={{
            display: 'flex',
            flexDirection: { xs: 'column', md: 'row' },
            justifyContent: 'space-between',
            alignItems: 'center',
            textAlign: { xs: 'center', md: 'left' },
          }}
        >
          <Typography variant="body2" sx={{ mb: { xs: 2, md: 0 }, fontWeight: 400, fontSize: { xs: '0.875rem', sm: '0.9375rem' } }}>
            &copy; {new Date().getFullYear()} <Box component="span" sx={{ 
              color: '#ff6b35', 
              fontWeight: 500,
            }}>
              Millanium Werkstatt
            </Box>. All Rights Reserved.
          </Typography>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={{ xs: 2, sm: 3 }} sx={{ mt: { xs: 2, md: 0 } }}>
            <Link href="/terms" color="inherit" sx={{ 
              textDecoration: 'none', 
              fontSize: { xs: '0.875rem', sm: '0.9375rem' },
              '&:hover': { color: '#ff6b35' } 
            }}>
              Terms of Service
            </Link>
            <Link href="/privacy" color="inherit" sx={{ 
              textDecoration: 'none', 
              fontSize: { xs: '0.875rem', sm: '0.9375rem' },
              '&:hover': { color: '#ff6b35' } 
            }}>
              Privacy Policy
            </Link>
            <Link href="/sitemap" color="inherit" sx={{ 
              textDecoration: 'none', 
              fontSize: { xs: '0.875rem', sm: '0.9375rem' },
              '&:hover': { color: '#ff6b35' } 
            }}>
              Sitemap
            </Link>
          </Stack>
        </Box>
      </Container>
    </Box>
  );
};

export default Footer;
