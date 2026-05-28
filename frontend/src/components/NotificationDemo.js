import React, { useState, useEffect } from 'react';
import {
  Card,
  CardContent,
  Typography,
  Box,
  Button,
  IconButton,
  Drawer,
  List,
  Paper,
  Divider,
  Badge,
  Chip,
  CircularProgress
} from '@mui/material';
import {
  Notifications,
  Close,
  CheckCircle,
  Info,
  Warning,
  Error,
  DirectionsCar,
  Schedule,
  Refresh
} from '@mui/icons-material';
import { useNotification } from '../contexts/NotificationContext';
import { dashboardAPI } from '../services/api';

const NotificationCenter = () => {
  const { showSuccess, showError, showWarning, showInfo } = useNotification();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [lastUpdate, setLastUpdate] = useState(new Date());

  // Fetch real notifications from backend
  const fetchNotifications = async () => {
    try {
      setLoading(true);
      // Get dashboard data which includes jobs with status updates
      const dashboardResponse = await dashboardAPI.getCustomerDashboard();
      const jobs = dashboardResponse.data.jobs || [];
      
      // Convert jobs to notifications format
      const jobNotifications = jobs.map(job => {
        const notification = {
          id: job._id,
          type: getNotificationTypeFromStatus(job.status),
          title: getNotificationTitle(job.status),
          message: `${job.vehicle?.make} ${job.vehicle?.model} - ${job.serviceType || 'Service'}`,
          timestamp: new Date(job.updatedAt || job.createdAt),
          jobNumber: job.jobNumber,
          vehicle: `${job.vehicle?.make} ${job.vehicle?.model}`,
          read: false // In real app, this would come from user preferences
        };
        return notification;
      });

      // Sort by most recent first
      jobNotifications.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
      
      setNotifications(jobNotifications);
      setLastUpdate(new Date());
    } catch (err) {
      console.error('Error fetching notifications:', err);
      showError('Failed to load notifications');
    } finally {
      setLoading(false);
    }
  };

  // Convert job status to notification type
  const getNotificationTypeFromStatus = (status) => {
    switch (status?.toLowerCase()) {
      case 'completed':
      case 'delivered':
        return 'success';
      case 'cancelled':
        return 'error';
      case 'waiting for parts':
        return 'warning';
      case 'in progress':
      case 'scheduled':
      case 'pending':
      default:
        return 'info';
    }
  };

  // Get notification title based on status
  const getNotificationTitle = (status) => {
    switch (status?.toLowerCase()) {
      case 'completed':
        return 'Service Completed';
      case 'delivered':
        return 'Ready for Pickup';
      case 'in progress':
        return 'Service In Progress';
      case 'waiting for parts':
        return 'Parts Required';
      case 'scheduled':
        return 'Service Scheduled';
      case 'pending':
        return 'Service Pending';
      case 'cancelled':
        return 'Service Cancelled';
      default:
        return 'Status Update';
    }
  };

  const markAsRead = (notificationId) => {
    setNotifications(prev => 
      prev.map(n => 
        n.id === notificationId ? { ...n, read: true } : n
      )
    );
  };

  const markAllAsRead = () => {
    setNotifications(prev => 
      prev.map(n => ({ ...n, read: true }))
    );
  };

  const getIcon = (type) => {
    switch (type) {
      case 'success': return <CheckCircle sx={{ color: '#4caf50' }} />;
      case 'info': return <Info sx={{ color: '#2196f3' }} />;
      case 'warning': return <Warning sx={{ color: '#ff9800' }} />;
      case 'error': return <Error sx={{ color: '#f44336' }} />;
      default: return <Info sx={{ color: '#2196f3' }} />;
    }
  };

  const getTimeAgo = (timestamp) => {
    const now = new Date();
    const diff = now - timestamp;
    const minutes = Math.floor(diff / (1000 * 60));
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));

    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes} min ago`;
    if (hours < 24) return `${hours} hour${hours > 1 ? 's' : ''} ago`;
    return `${days} day${days > 1 ? 's' : ''} ago`;
  };

  const formatDateTime = (timestamp) => {
    return timestamp.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
  };

  const handleDemoNotification = (type, message) => {
    const demoMessage = `🔔 DEMO: ${message}`;
    switch (type) {
      case 'success':
        showSuccess(demoMessage, 6000);
        break;
      case 'info':
        showInfo(demoMessage, 6000);
        break;
      case 'warning':
        showWarning(demoMessage, 6000);
        break;
      case 'error':
        showError(demoMessage, 6000);
        break;
    }
  };

  // Load notifications on component mount
  useEffect(() => {
    fetchNotifications();
  }, []);

  // Auto-refresh notifications every 30 seconds
  useEffect(() => {
    const interval = setInterval(fetchNotifications, 30000);
    return () => clearInterval(interval);
  }, []);

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <>
      {/* Notification Button */}
      <Card sx={{ borderRadius: 3, mb: 3 }}>
        <CardContent>
          <Box display="flex" justifyContent="space-between" alignItems="center">
            <Box>
              <Typography variant="h6" fontWeight={600} gutterBottom>
                🔔 Real-time Notifications
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Live service updates from your job status changes
              </Typography>
            </Box>
            
            <Box display="flex" gap={2} alignItems="center">
              {/* Demo Buttons */}
              <Button 
                size="small"
                variant="outlined"
                onClick={() => handleDemoNotification('success', 'Service completed!')}
              >
                Test Success
              </Button>
              <Button 
                size="small"
                variant="outlined"
                onClick={() => handleDemoNotification('info', 'Service in progress')}
              >
                Test Info
              </Button>
              
              {/* Refresh Button */}
              <IconButton
                onClick={fetchNotifications}
                disabled={loading}
                sx={{ color: 'text.secondary' }}
                title="Refresh notifications"
              >
                {loading ? <CircularProgress size={20} /> : <Refresh />}
              </IconButton>
              
              {/* Notification Center Button */}
              <IconButton
                onClick={() => setDrawerOpen(true)}
                sx={{
                  background: 'linear-gradient(135deg, #2196f3, #42a5f5)',
                  color: 'white',
                  '&:hover': {
                    background: 'linear-gradient(135deg, #1976d2, #2196f3)',
                  }
                }}
              >
                <Badge badgeContent={unreadCount} color="error">
                  <Notifications />
                </Badge>
              </IconButton>
            </Box>
          </Box>
          
          {/* Last Update Time */}
          <Box mt={2}>
            <Typography variant="caption" color="text.secondary">
              Last updated: {formatDateTime(lastUpdate)}
            </Typography>
          </Box>
        </CardContent>
      </Card>

      {/* Notification Drawer */}
      <Drawer
        anchor="right"
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        sx={{
          '& .MuiDrawer-paper': {
            width: 450,
            background: 'linear-gradient(145deg, #f8f9fa 0%, #e9ecef 100%)',
          },
        }}
      >
        <Box sx={{ p: 3 }}>
          <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
            <Typography variant="h5" fontWeight={700}>
              🔔 Notifications
            </Typography>
            <Box display="flex" gap={1}>
              <IconButton 
                onClick={fetchNotifications} 
                disabled={loading}
                size="small"
                title="Refresh notifications"
              >
                {loading ? <CircularProgress size={16} /> : <Refresh />}
              </IconButton>
              <IconButton onClick={() => setDrawerOpen(false)} size="small">
                <Close />
              </IconButton>
            </Box>
          </Box>

          <Box mb={3} display="flex" justifyContent="space-between" alignItems="center">
            <Box>
              <Chip 
                label={`${unreadCount} Unread`} 
                color="primary" 
                size="small"
                sx={{ mr: 1 }}
              />
              <Chip 
                label={`${notifications.length} Total`} 
                variant="outlined" 
                size="small"
              />
            </Box>
            
            {unreadCount > 0 && (
              <Button 
                size="small" 
                onClick={markAllAsRead}
                variant="text"
              >
                Mark all read
              </Button>
            )}
          </Box>

          <Divider sx={{ mb: 2 }} />

          {loading && notifications.length === 0 ? (
            <Box display="flex" justifyContent="center" py={4}>
              <CircularProgress />
            </Box>
          ) : notifications.length === 0 ? (
            <Box textAlign="center" py={6}>
              <Notifications sx={{ fontSize: 64, color: 'text.secondary', mb: 2 }} />
              <Typography variant="h6" color="text.secondary" gutterBottom>
                No notifications yet
              </Typography>
              <Typography variant="body2" color="text.secondary" mb={3}>
                Job status updates will appear here
              </Typography>
              <Button 
                variant="outlined" 
                startIcon={<Refresh />}
                onClick={fetchNotifications}
                disabled={loading}
              >
                Refresh
              </Button>
            </Box>
          ) : (
            <List sx={{ p: 0 }}>
              {notifications.map((notification) => (
                <Paper
                  key={notification.id}
                  elevation={notification.read ? 0 : 2}
                  sx={{
                    mb: 2,
                    p: 2,
                    borderRadius: 2,
                    background: notification.read 
                      ? 'rgba(255, 255, 255, 0.7)' 
                      : 'linear-gradient(135deg, rgba(33, 150, 243, 0.1), rgba(66, 165, 245, 0.05))',
                    border: notification.read 
                      ? '1px solid rgba(0, 0, 0, 0.08)' 
                      : '1px solid rgba(33, 150, 243, 0.2)',
                    transition: 'all 0.2s ease',
                    cursor: 'pointer',
                    '&:hover': {
                      transform: 'translateY(-1px)',
                      boxShadow: 2,
                    }
                  }}
                  onClick={() => markAsRead(notification.id)}
                >
                  <Box display="flex" alignItems="flex-start" gap={2}>
                    <Box sx={{ mt: 0.5 }}>
                      {getIcon(notification.type)}
                    </Box>
                    
                    <Box flex={1}>
                      <Box display="flex" justifyContent="space-between" alignItems="flex-start" mb={1}>
                        <Typography variant="subtitle2" fontWeight={600}>
                          {notification.title}
                        </Typography>
                        {!notification.read && (
                          <Box 
                            sx={{ 
                              width: 8, 
                              height: 8, 
                              borderRadius: '50%', 
                              background: '#2196f3',
                              mt: 0.5
                            }} 
                          />
                        )}
                      </Box>
                      
                      <Typography variant="body2" color="text.secondary" mb={2}>
                        {notification.message}
                      </Typography>
                      
                      <Box display="flex" justifyContent="space-between" alignItems="center">
                        <Box display="flex" alignItems="center" gap={1}>
                          <DirectionsCar sx={{ fontSize: 16, color: 'text.secondary' }} />
                          <Typography variant="caption" color="text.secondary">
                            {notification.jobNumber} • {notification.vehicle}
                          </Typography>
                        </Box>
                        
                        <Box textAlign="right">
                          <Typography variant="caption" color="text.secondary" display="block">
                            {getTimeAgo(notification.timestamp)}
                          </Typography>
                          <Typography variant="caption" color="text.secondary" display="block">
                            {formatDateTime(notification.timestamp)}
                          </Typography>
                        </Box>
                      </Box>
                    </Box>
                  </Box>
                </Paper>
              ))}
            </List>
          )}

          <Box mt={3}>
            <Button 
              fullWidth 
              variant="outlined" 
              startIcon={<Schedule />}
              onClick={() => {
                showInfo('📋 Showing all notifications from your service history');
                setDrawerOpen(false);
              }}
            >
              View All History
            </Button>
          </Box>
        </Box>
      </Drawer>
    </>
  );
};

export default NotificationCenter;
