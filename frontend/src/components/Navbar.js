import React, { useState, useEffect } from 'react';
import {
  AppBar,
  Toolbar,
  Typography,
  Button,
  Box,
  IconButton,
  Menu,
  MenuItem,
  Avatar,
  Divider,
  useTheme,
  useMediaQuery,
  Drawer,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  ListItemButton,
  Chip,
  Stack,
  Paper,
  Fade,
  Slide
} from '@mui/material';
import {
  AccountCircle,
  DirectionsCar,
  Logout,
  Settings,
  Dashboard,
  Menu as MenuIcon,
  Close,
  Home,
  Build,
  Info,
  Phone,
  StarBorder,
  Notifications,
  BookOnline,
  ArrowDropDown,
  LightMode,
  DarkMode,
  Schedule
} from '@mui/icons-material';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

const Navbar = () => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout, isAuthenticated } = useAuth();
  const [anchorEl, setAnchorEl] = useState(null);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [hoveredItem, setHoveredItem] = useState(null);
  const [notificationCount] = useState(3); // Mock notification count

  // Handle scroll effect
  useEffect(() => {
    const handleScroll = () => {
      const isScrolled = window.scrollY > 10;
      setScrolled(isScrolled);
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Navigation items
  const navigationItems = [
    { label: 'Home', path: '/', icon: <Home /> },
    { label: 'Services', path: '/services', icon: <Build /> },
    { label: 'About', path: '/about', icon: <Info /> },
    { label: 'Contact', path: '/contact', icon: <Phone /> },
  ];

  const handleProfileMenuOpen = (event) => {
    setAnchorEl(event.currentTarget);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
  };

  const handleMobileDrawerToggle = () => {
    setMobileDrawerOpen(!mobileDrawerOpen);
  };

  const handleLogout = () => {
    logout();
    navigate('/');
    handleMenuClose();
  };

  const handleDashboard = () => {
    const dashboardPath = user?.role === 'admin' ? '/admin/dashboard' : '/customer/dashboard';
    navigate(dashboardPath);
    handleMenuClose();
  };

  const handleProfile = () => {
    navigate('/profile');
    handleMenuClose();
  };

  const handleNavigation = (path) => {
    navigate(path);
    setMobileDrawerOpen(false);
  };

  const isActivePath = (path) => {
    return location.pathname === path;
  };

  // Mobile Drawer Component
  const MobileDrawer = () => (
    <Drawer
      anchor="right"
      open={mobileDrawerOpen}
      onClose={handleMobileDrawerToggle}
      PaperProps={{
        sx: {
          width: 300,
          background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.95) 0%, rgba(248, 249, 250, 0.95) 100%)',
          backdropFilter: 'blur(20px)',
        }
      }}
    >
      <Box sx={{ p: 2 }}>
        <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
          <Box display="flex" alignItems="center">
            <Box
              component="img"
              src="/assets/logo1.png"
              alt="Millanium Werkstatt Logo"
              sx={{
                height: 35,
                width: 'auto',
                mr: 1,
              }}
            />
          </Box>
          <IconButton onClick={handleMobileDrawerToggle}>
            <Close />
          </IconButton>
        </Box>

        <List>
          {navigationItems.map((item) => (
            <ListItem key={item.label} disablePadding>
              <ListItemButton
                onClick={() => handleNavigation(item.path)}
                selected={isActivePath(item.path)}
                sx={{
                  borderRadius: 2,
                  mb: 1,
                  '&.Mui-selected': {
                    backgroundColor: 'rgba(255, 107, 53, 0.1)',
                    color: '#ff6b35',
                    '& .MuiListItemIcon-root': {
                      color: '#ff6b35',
                    }
                  },
                  '&:hover': {
                    backgroundColor: 'rgba(255, 107, 53, 0.05)',
                  }
                }}
              >
                <ListItemIcon>{item.icon}</ListItemIcon>
                <ListItemText primary={item.label} />
              </ListItemButton>
            </ListItem>
          ))}
        </List>

        <Divider sx={{ my: 2 }} />

        {isAuthenticated ? (
          <Box>
            <Box sx={{ p: 2, backgroundColor: 'rgba(255, 107, 53, 0.05)', borderRadius: 2, mb: 2 }}>
              <Box display="flex" alignItems="center" mb={1}>
                <Avatar sx={{ width: 40, height: 40, mr: 2, bgcolor: 'primary.main' }}>
                  {user?.firstName?.[0]?.toUpperCase() || 'U'}
                </Avatar>
                <Box>
                  <Typography variant="subtitle2" fontWeight={600}>
                    {user?.firstName} {user?.lastName}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {user?.email}
                  </Typography>
                </Box>
              </Box>
            </Box>
            
            <List>
              <ListItemButton onClick={handleDashboard} sx={{ borderRadius: 2, mb: 1 }}>
                <ListItemIcon><Dashboard /></ListItemIcon>
                <ListItemText primary="Dashboard" />
              </ListItemButton>
              <ListItemButton onClick={handleProfile} sx={{ borderRadius: 2, mb: 1 }}>
                <ListItemIcon><Settings /></ListItemIcon>
                <ListItemText primary="Profile" />
              </ListItemButton>
              <ListItemButton onClick={handleLogout} sx={{ borderRadius: 2, color: 'error.main' }}>
                <ListItemIcon><Logout sx={{ color: 'error.main' }} /></ListItemIcon>
                <ListItemText primary="Logout" />
              </ListItemButton>
            </List>
          </Box>
        ) : (
          <Stack spacing={2}>
            <Button
              variant="outlined"
              onClick={() => handleNavigation('/login')}
              sx={{ borderRadius: 2 }}
            >
              Login
            </Button>
            <Button
              variant="contained"
              onClick={() => handleNavigation('/register')}
              sx={{ 
                borderRadius: 2,
                background: 'linear-gradient(135deg, #ff6b35 0%, #ff8a65 100%)',
              }}
            >
              Get Started
            </Button>
          </Stack>
        )}
      </Box>
    </Drawer>
  );

  // Don't show navbar on login/register pages
  if (['/login', '/register'].includes(location.pathname)) {
    return null;
  }

  return (
    <>
      <AppBar 
        position="sticky" 
        elevation={scrolled ? 4 : 0}
        sx={{
          background: scrolled 
            ? 'rgba(255, 255, 255, 0.95)' 
            : 'rgba(255, 255, 255, 0.85)',
          backdropFilter: 'blur(20px)',
          borderBottom: scrolled ? '1px solid rgba(0,0,0,0.1)' : 'none',
          color: 'text.primary',
          transition: 'all 0.3s ease',
          boxShadow: scrolled ? '0 4px 20px rgba(0,0,0,0.1)' : 'none',
        }}
      >
        <Toolbar sx={{ justifyContent: 'space-between', py: 1 }}>
          {/* Logo */}
          <motion.div
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            <Box 
              display="flex" 
              alignItems="center" 
              sx={{ cursor: 'pointer' }}
              onClick={() => navigate('/')}
            >
              <Box
                component="img"
                src="/assets/logo1.png"
                alt="Millanium Werkstatt Logo"
                sx={{
                  height: { xs: 40, md: 48 },
                  width: 'auto',
                  mr: 1,
                  filter: scrolled ? 'brightness(1)' : 'brightness(1.1)',
                  transition: 'all 0.3s ease',
                }}
              />
            </Box>
          </motion.div>

          {/* Desktop Navigation */}
          {!isMobile && (
            <Box display="flex" alignItems="center" gap={1}>
              {navigationItems.map((item) => (
                <motion.div
                  key={item.label}
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.95 }}
                >
                  <Button
                    onClick={() => navigate(item.path)}
                    onMouseEnter={() => setHoveredItem(item.label)}
                    onMouseLeave={() => setHoveredItem(null)}
                    sx={{
                      color: isActivePath(item.path) ? '#ff6b35' : 'text.primary',
                      fontWeight: isActivePath(item.path) ? 700 : 500,
                      px: 2,
                      py: 1,
                      borderRadius: '12px',
                      textTransform: 'none',
                      fontSize: '0.95rem',
                      position: 'relative',
                      background: isActivePath(item.path) 
                        ? 'rgba(255, 107, 53, 0.1)' 
                        : hoveredItem === item.label 
                          ? 'rgba(255, 107, 53, 0.05)' 
                          : 'transparent',
                      transition: 'all 0.2s ease',
                      '&::after': {
                        content: '""',
                        position: 'absolute',
                        bottom: 0,
                        left: '50%',
                        transform: 'translateX(-50%)',
                        width: isActivePath(item.path) ? '80%' : '0%',
                        height: '2px',
                        background: 'linear-gradient(135deg, #ff6b35 0%, #ff8a65 100%)',
                        borderRadius: '1px',
                        transition: 'width 0.3s ease',
                      },
                      '&:hover::after': {
                        width: '80%',
                      }
                    }}
                  >
                    {item.label}
                  </Button>
                </motion.div>
              ))}
            </Box>
          )}

          {/* Right Side Controls */}
          <Box display="flex" alignItems="center" gap={2}>
            {!isAuthenticated ? (
              <Box display="flex" alignItems="center" gap={2}>
                {!isMobile && (
                  <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                    <Button
                      color="primary"
                      onClick={() => navigate('/login')}
                      sx={{
                        textTransform: 'none',
                        fontWeight: 600,
                        borderRadius: '12px',
                        px: 3,
                      }}
                    >
                      Login
                    </Button>
                  </motion.div>
                )}
                <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                  <Button
                    variant="contained"
                    onClick={() => navigate('/register')}
                    sx={{ 
                      borderRadius: '12px',
                      px: 3,
                      py: 1,
                      background: 'linear-gradient(135deg, #ff6b35 0%, #ff8a65 100%)',
                      boxShadow: '0 4px 12px rgba(255, 107, 53, 0.3)',
                      textTransform: 'none',
                      fontWeight: 600,
                      '&:hover': {
                        background: 'linear-gradient(135deg, #ff8a65 0%, #ffab91 100%)',
                        boxShadow: '0 6px 20px rgba(255, 107, 53, 0.4)',
                      }
                    }}
                  >
                    {isMobile ? 'Join' : 'Get Started'}
                  </Button>
                </motion.div>
              </Box>
            ) : (
              <Box display="flex" alignItems="center" gap={2}>
                {!isMobile && (
                  <>
                    {/* Quick Book Button */}
                    <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                      <Button
                        startIcon={<BookOnline />}
                        onClick={() => navigate('/book-service')}
                        sx={{
                          background: 'linear-gradient(135deg, rgba(255, 107, 53, 0.1) 0%, rgba(255, 138, 101, 0.1) 100%)',
                          color: '#ff6b35',
                          border: '1px solid rgba(255, 107, 53, 0.2)',
                          borderRadius: '12px',
                          textTransform: 'none',
                          fontWeight: 600,
                          px: 2,
                          '&:hover': {
                            background: 'rgba(255, 107, 53, 0.15)',
                          }
                        }}
                      >
                        Book Service
                      </Button>
                    </motion.div>

                    {/* Notifications */}
                    <IconButton
                      sx={{
                        position: 'relative',
                        background: 'rgba(255, 255, 255, 0.8)',
                        backdropFilter: 'blur(10px)',
                        border: '1px solid rgba(0,0,0,0.1)',
                        '&:hover': {
                          background: 'rgba(255, 255, 255, 0.9)',
                        }
                      }}
                    >
                      <Notifications />
                      {notificationCount > 0 && (
                        <Chip
                          label={notificationCount}
                          size="small"
                          sx={{
                            position: 'absolute',
                            top: -4,
                            right: -4,
                            height: 18,
                            fontSize: '0.75rem',
                            background: 'linear-gradient(135deg, #ff6b35 0%, #ff8a65 100%)',
                            color: 'white',
                            border: '2px solid white',
                          }}
                        />
                      )}
                    </IconButton>

                    {/* Dashboard Link */}
                    <Button
                      startIcon={<Dashboard />}
                      onClick={handleDashboard}
                      sx={{ 
                        color: 'text.primary',
                        textTransform: 'none',
                        fontWeight: 500,
                        borderRadius: '12px',
                        px: 2,
                        '&:hover': {
                          background: 'rgba(255, 107, 53, 0.05)',
                        }
                      }}
                    >
                      Dashboard
                    </Button>
                  </>
                )}

                {/* Profile Menu */}
                <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                  <IconButton
                    onClick={handleProfileMenuOpen}
                    sx={{ 
                      p: 0,
                      background: 'linear-gradient(135deg, rgba(255, 107, 53, 0.1) 0%, rgba(255, 138, 101, 0.1) 100%)',
                      border: '2px solid rgba(255, 107, 53, 0.2)',
                      '&:hover': {
                        background: 'rgba(255, 107, 53, 0.15)',
                      }
                    }}
                  >
                    <Avatar
                      sx={{ 
                        width: 40, 
                        height: 40,
                        background: 'linear-gradient(135deg, #ff6b35 0%, #ff8a65 100%)',
                        fontSize: '1rem',
                        fontWeight: 600,
                      }}
                    >
                      {user?.firstName?.[0]?.toUpperCase() || 'U'}
                    </Avatar>
                  </IconButton>
                </motion.div>

                {/* Enhanced Profile Menu */}
                <Menu
                  anchorEl={anchorEl}
                  open={Boolean(anchorEl)}
                  onClose={handleMenuClose}
                  onClick={handleMenuClose}
                  PaperProps={{
                    elevation: 0,
                    sx: {
                      overflow: 'visible',
                      background: 'rgba(255, 255, 255, 0.95)',
                      backdropFilter: 'blur(20px)',
                      border: '1px solid rgba(0,0,0,0.1)',
                      filter: 'drop-shadow(0px 8px 32px rgba(0,0,0,0.1))',
                      mt: 1.5,
                      borderRadius: 3,
                      minWidth: 280,
                      '&:before': {
                        content: '""',
                        display: 'block',
                        position: 'absolute',
                        top: 0,
                        right: 14,
                        width: 12,
                        height: 12,
                        bgcolor: 'rgba(255, 255, 255, 0.95)',
                        transform: 'translateY(-50%) rotate(45deg)',
                        zIndex: 0,
                        border: '1px solid rgba(0,0,0,0.1)',
                        borderBottom: 'none',
                        borderRight: 'none',
                      },
                    },
                  }}
                  transformOrigin={{ horizontal: 'right', vertical: 'top' }}
                  anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
                >
                  <Box p={3}>
                    <Box display="flex" alignItems="center" mb={2}>
                      <Avatar
                        sx={{ 
                          width: 50, 
                          height: 50,
                          background: 'linear-gradient(135deg, #ff6b35 0%, #ff8a65 100%)',
                          mr: 2,
                        }}
                      >
                        {user?.firstName?.[0]?.toUpperCase() || 'U'}
                      </Avatar>
                      <Box>
                        <Typography variant="h6" fontWeight={700} color="text.primary">
                          {user?.firstName} {user?.lastName}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          {user?.email}
                        </Typography>
                        <Chip 
                          label={user?.role === 'admin' ? 'Administrator' : 'Customer'} 
                          size="small"
                          sx={{
                            mt: 0.5,
                            background: user?.role === 'admin' 
                              ? 'linear-gradient(135deg, #ff6b35 0%, #ff8a65 100%)'
                              : 'linear-gradient(135deg, #2196f3 0%, #42a5f5 100%)',
                            color: 'white',
                            fontWeight: 600,
                          }}
                        />
                      </Box>
                    </Box>
                  </Box>
                  <Divider />
                  <MenuItem 
                    onClick={handleDashboard}
                    sx={{
                      py: 2,
                      borderRadius: 2,
                      mx: 1,
                      '&:hover': {
                        background: 'rgba(255, 107, 53, 0.05)',
                      }
                    }}
                  >
                    <Dashboard sx={{ mr: 2, color: '#ff6b35' }} />
                    <Box>
                      <Typography variant="body1" fontWeight={600}>Dashboard</Typography>
                      <Typography variant="caption" color="text.secondary">
                        Manage your account
                      </Typography>
                    </Box>
                  </MenuItem>
                  <MenuItem 
                    onClick={handleProfile}
                    sx={{
                      py: 2,
                      borderRadius: 2,
                      mx: 1,
                      '&:hover': {
                        background: 'rgba(255, 107, 53, 0.05)',
                      }
                    }}
                  >
                    <Settings sx={{ mr: 2, color: '#2196f3' }} />
                    <Box>
                      <Typography variant="body1" fontWeight={600}>Profile & Settings</Typography>
                      <Typography variant="caption" color="text.secondary">
                        Update your information
                      </Typography>
                    </Box>
                  </MenuItem>
                  {!isMobile && (
                    <MenuItem 
                      onClick={() => navigate('/appointments')}
                      sx={{
                        py: 2,
                        borderRadius: 2,
                        mx: 1,
                        '&:hover': {
                          background: 'rgba(255, 107, 53, 0.05)',
                        }
                      }}
                    >
                      <Schedule sx={{ mr: 2, color: '#4caf50' }} />
                      <Box>
                        <Typography variant="body1" fontWeight={600}>My Appointments</Typography>
                        <Typography variant="caption" color="text.secondary">
                          View scheduled services
                        </Typography>
                      </Box>
                    </MenuItem>
                  )}
                  <Divider sx={{ my: 1 }} />
                  <MenuItem 
                    onClick={handleLogout} 
                    sx={{ 
                      py: 2,
                      borderRadius: 2,
                      mx: 1,
                      color: 'error.main',
                      '&:hover': {
                        background: 'rgba(244, 67, 54, 0.05)',
                      }
                    }}
                  >
                    <Logout sx={{ mr: 2 }} />
                    <Box>
                      <Typography variant="body1" fontWeight={600}>Logout</Typography>
                      <Typography variant="caption" color="text.secondary">
                        Sign out of your account
                      </Typography>
                    </Box>
                  </MenuItem>
                </Menu>
              </Box>
            )}

            {/* Mobile Menu Button */}
            {isMobile && (
              <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                <IconButton
                  onClick={handleMobileDrawerToggle}
                  sx={{
                    background: 'rgba(255, 255, 255, 0.8)',
                    backdropFilter: 'blur(10px)',
                    border: '1px solid rgba(0,0,0,0.1)',
                    '&:hover': {
                      background: 'rgba(255, 255, 255, 0.9)',
                    }
                  }}
                >
                  <MenuIcon />
                </IconButton>
              </motion.div>
            )}
          </Box>
        </Toolbar>
      </AppBar>

      {/* Mobile Drawer */}
      <MobileDrawer />
    </>
  );
};

export default Navbar;
