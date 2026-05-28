import React, { useState, useEffect } from 'react';
import {
  Grid,
  Card,
  CardContent,
  Typography,
  Box,
  Button,
  Avatar,
  Chip,
  LinearProgress,
  CircularProgress,
  IconButton,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  useTheme,
  alpha,
  Alert,
  Snackbar
} from '@mui/material';
import {
  TrendingUp,
  People,
  Build,
  Schedule,
  AttachMoney,
  Warning,
  CheckCircle,
  Pending,
  Assignment,
  ArrowUpward,
  ArrowDownward,
  MoreVert,
  DirectionsCar,
  Engineering,
  GetApp,
  PictureAsPdf
} from '@mui/icons-material';
import { motion } from 'framer-motion';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, BarChart, Bar } from 'recharts';
import CountUp from 'react-countup';
import DashboardLayout from '../../components/layouts/DashboardLayout';
import Calendar from 'react-calendar';
import 'react-calendar/dist/Calendar.css';
import { dashboardAPI } from '../../services/api';
import { exportDashboardToPDF, exportDetailedRevenueReport } from '../../utils/pdfExport';

const AdminDashboard = () => {
  const theme = useTheme();
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [error, setError] = useState(null);
  const [exportingPDF, setExportingPDF] = useState(false);
  const [notification, setNotification] = useState({ open: false, message: '', severity: 'success' });

  // Fetch real dashboard data
  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setLoading(true);
        setError(null);
        
        const response = await dashboardAPI.getAdminDashboard();
        setDashboardData(response.data);
      } catch (err) {
        console.error('Error fetching admin dashboard data:', err);
        setError('Failed to load dashboard data. Please try again.');
        
        // Fallback to basic structure if API fails
        setDashboardData({
          overview: {
            totalJobs: 0,
            totalCustomers: 0,
            totalEmployees: 0,
            totalAppointments: 0,
            todayJobs: 0,
            todayAppointments: 0
          },
          revenue: {
            monthly: 0,
            yearly: 0,
            trend: []
          },
          jobStatusCounts: [],
          recentJobs: [],
          recentAppointments: [],
          topEmployees: [],
          serviceTypeStats: []
        });
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  // Handle PDF export with error handling
  const handleExportDashboard = async () => {
    try {
      setExportingPDF(true);
      setNotification({ open: false, message: '', severity: 'success' });
      
      // If no real data, use dummy data for testing
      const dataToExport = dashboardData || getDummyData();
      const fileName = await exportDashboardToPDF(dataToExport);
      
      setNotification({
        open: true,
        message: `Dashboard report exported successfully as ${fileName}`,
        severity: 'success'
      });
      
      console.log('Dashboard PDF exported successfully:', fileName);
    } catch (error) {
      console.error('Error exporting dashboard PDF:', error);
      setNotification({
        open: true,
        message: `Error exporting dashboard PDF: ${error.message}`,
        severity: 'error'
      });
    } finally {
      setExportingPDF(false);
    }
  };

  const handleExportRevenueReport = async () => {
    try {
      setExportingPDF(true);
      setNotification({ open: false, message: '', severity: 'success' });
      
      // If no real data, use dummy data for testing
      const dataToExport = dashboardData || getDummyData();
      const fileName = await exportDetailedRevenueReport(dataToExport);
      
      setNotification({
        open: true,
        message: `Revenue report exported successfully as ${fileName}`,
        severity: 'success'
      });
      
      console.log('Revenue report PDF exported successfully:', fileName);
    } catch (error) {
      console.error('Error exporting revenue report PDF:', error);
      setNotification({
        open: true,
        message: `Error exporting revenue report: ${error.message}`,
        severity: 'error'
      });
    } finally {
      setExportingPDF(false);
    }
  };

  // Close notification
  const handleCloseNotification = (event, reason) => {
    if (reason === 'clickaway') {
      return;
    }
    setNotification({ ...notification, open: false });
  };

  // Dummy data for testing when backend is not available
  const getDummyData = () => ({
    overview: {
      totalJobs: 150,
      totalCustomers: 85,
      totalEmployees: 12,
      totalAppointments: 45,
      todayJobs: 8,
      todayAppointments: 5
    },
    revenue: {
      monthly: 250000,
      yearly: 3000000,
      trend: [
        { _id: { month: 8, year: 2025 }, revenue: 250000, jobCount: 28 },
        { _id: { month: 7, year: 2025 }, revenue: 220000, jobCount: 25 },
        { _id: { month: 6, year: 2025 }, revenue: 280000, jobCount: 32 },
        { _id: { month: 5, year: 2025 }, revenue: 195000, jobCount: 22 },
        { _id: { month: 4, year: 2025 }, revenue: 310000, jobCount: 35 },
        { _id: { month: 3, year: 2025 }, revenue: 290000, jobCount: 30 }
      ]
    },
    jobStatusCounts: [
      { _id: 'Pending', count: 25 },
      { _id: 'In Progress', count: 35 },
      { _id: 'Completed', count: 80 },
      { _id: 'Delivered', count: 10 }
    ],
    recentJobs: [
      {
        jobNumber: 'JOB-2025-001',
        customer: { firstName: 'John', lastName: 'Doe' },
        vehicle: { make: 'Toyota', model: 'Camry' },
        status: 'In Progress',
        priority: 'High',
        createdAt: new Date('2025-08-10')
      },
      {
        jobNumber: 'JOB-2025-002',
        customer: { firstName: 'Jane', lastName: 'Smith' },
        vehicle: { make: 'Honda', model: 'Civic' },
        status: 'Pending',
        priority: 'Medium',
        createdAt: new Date('2025-08-09')
      }
    ],
    recentAppointments: [
      {
        customer: { firstName: 'Bob', lastName: 'Johnson' },
        vehicle: { make: 'BMW', model: 'X3' },
        appointmentDate: new Date('2025-08-12'),
        timeSlot: '10:00 AM',
        status: 'Confirmed'
      }
    ],
    topEmployees: [
      {
        employee: { firstName: 'Mike', lastName: 'Wilson', position: 'Senior Mechanic' },
        completedJobs: 15,
        totalRevenue: 85000
      },
      {
        employee: { firstName: 'Sarah', lastName: 'Brown', position: 'Lead Technician' },
        completedJobs: 12,
        totalRevenue: 72000
      }
    ],
    serviceTypeStats: [
      { _id: 'Engine Repair', count: 45, averageRevenue: 15000 },
      { _id: 'Oil Change', count: 80, averageRevenue: 3500 },
      { _id: 'Brake Service', count: 35, averageRevenue: 8500 },
      { _id: 'Transmission', count: 20, averageRevenue: 25000 }
    ]
  });

  const getStatusColor = (status) => {
    switch (status) {
      case 'Pending': return theme.palette.warning.main;
      case 'In Progress': return theme.palette.info.main;
      case 'Completed': return theme.palette.success.main;
      case 'Delivered': return theme.palette.primary.main;
      default: return theme.palette.grey[500];
    }
  };

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'High': return theme.palette.error.main;
      case 'Medium': return theme.palette.warning.main;
      case 'Low': return theme.palette.success.main;
      default: return theme.palette.grey[500];
    }
  };

  const statCards = [
    {
      title: 'Total Jobs',
      value: dashboardData?.overview.totalJobs || 0,
      icon: <Build />,
      color: theme.palette.primary.main,
      change: '+12%',
      trend: 'up'
    },
    {
      title: 'Active Customers',
      value: dashboardData?.overview.totalCustomers || 0,
      icon: <People />,
      color: theme.palette.success.main,
      change: '+8%',
      trend: 'up'
    },
    {
      title: 'Monthly Revenue',
      value: dashboardData?.revenue.monthly || 0,
      icon: <AttachMoney />,
      color: theme.palette.warning.main,
      prefix: 'LKR ',
      change: '+15%',
      trend: 'up'
    },
    {
      title: 'Appointments',
      value: dashboardData?.overview.totalAppointments || 0,
      icon: <Schedule />,
      color: theme.palette.info.main,
      change: '+5%',
      trend: 'up'
    }
  ];

  const pieData = dashboardData?.jobStatusCounts.map((item, index) => ({
    name: item._id,
    value: item.count,
    color: ['#ff6b35', '#4caf50', '#2196f3', '#ff9800'][index]
  })) || [];

  if (loading) {
    return (
      <DashboardLayout title="Admin Dashboard">
        <Box display="flex" justifyContent="center" alignItems="center" height="400px">
          <LinearProgress sx={{ width: '50%' }} />
        </Box>
      </DashboardLayout>
    );
  }

  // Error state
  if (error) {
    return (
      <DashboardLayout title="Admin Dashboard">
        <Box textAlign="center" py={4}>
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
          <Button variant="contained" onClick={() => window.location.reload()}>
            Retry
          </Button>
        </Box>
      </DashboardLayout>
    );
  }

  // Data not available
  if (!dashboardData) {
    return (
      <DashboardLayout title="Admin Dashboard">
        <Box textAlign="center" py={4}>
          <Typography variant="h6" color="text.secondary">
            No data available
          </Typography>
        </Box>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="Admin Dashboard">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        {/* Welcome Section */}
        <Box mb={4}>
          <Box display="flex" justifyContent="space-between" alignItems="flex-start" mb={2}>
            <Box>
              <Typography variant="h4" fontWeight={700} gutterBottom>
                Welcome back! 👋
              </Typography>
              <Typography variant="body1" color="text.secondary">
                Here's what's happening at Millanium Werksatt today.
              </Typography>
            </Box>
            <Box display="flex" gap={2}>
              <Button
                variant="outlined"
                startIcon={exportingPDF ? <CircularProgress size={20} /> : <GetApp />}
                onClick={handleExportDashboard}
                disabled={exportingPDF}
                sx={{
                  borderRadius: 2,
                  textTransform: 'none',
                  fontWeight: 600,
                  px: 3,
                  py: 1.5,
                  borderColor: theme.palette.primary.main,
                  color: theme.palette.primary.main,
                  '&:hover': {
                    backgroundColor: alpha(theme.palette.primary.main, 0.1),
                    borderColor: theme.palette.primary.dark,
                  }
                }}
              >
                {exportingPDF ? 'Exporting...' : 'Export Dashboard'}
              </Button>
              <Button
                variant="contained"
                startIcon={exportingPDF ? <CircularProgress size={20} /> : <PictureAsPdf />}
                onClick={handleExportRevenueReport}
                disabled={exportingPDF}
                sx={{
                  borderRadius: 2,
                  textTransform: 'none',
                  fontWeight: 600,
                  px: 3,
                  py: 1.5,
                  background: `linear-gradient(135deg, ${theme.palette.success.main} 0%, ${theme.palette.success.dark} 100%)`,
                  boxShadow: `0 4px 15px ${alpha(theme.palette.success.main, 0.3)}`,
                  '&:hover': {
                    boxShadow: `0 6px 20px ${alpha(theme.palette.success.main, 0.4)}`,
                  }
                }}
              >
                {exportingPDF ? 'Exporting...' : 'Revenue Report'}
              </Button>
            </Box>
          </Box>
        </Box>

        {/* Stats Cards */}
        <Grid container spacing={3} mb={4}>
          {statCards.map((card, index) => (
            <Grid item xs={12} sm={6} md={3} key={index}>
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
              >
                <Card
                  sx={{
                    height: '100%',
                    background: `linear-gradient(135deg, ${card.color}15 0%, ${card.color}05 100%)`,
                    border: `1px solid ${card.color}20`,
                    borderRadius: 3,
                    position: 'relative',
                    overflow: 'hidden'
                  }}
                >
                  <CardContent sx={{ p: 3 }}>
                    <Box display="flex" alignItems="center" justifyContent="space-between" mb={2}>
                      <Box
                        sx={{
                          p: 1.5,
                          borderRadius: 2,
                          backgroundColor: `${card.color}20`,
                          color: card.color
                        }}
                      >
                        {card.icon}
                      </Box>
                      <Box display="flex" alignItems="center" gap={0.5}>
                        {card.trend === 'up' ? (
                          <ArrowUpward sx={{ fontSize: 16, color: 'success.main' }} />
                        ) : (
                          <ArrowDownward sx={{ fontSize: 16, color: 'error.main' }} />
                        )}
                        <Typography
                          variant="caption"
                          color={card.trend === 'up' ? 'success.main' : 'error.main'}
                          fontWeight={600}
                        >
                          {card.change}
                        </Typography>
                      </Box>
                    </Box>
                    <Typography variant="h4" fontWeight={700} gutterBottom>
                      {card.prefix && card.prefix}
                      <CountUp
                        end={card.value}
                        duration={2}
                        separator=","
                      />
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {card.title}
                    </Typography>
                  </CardContent>
                </Card>
              </motion.div>
            </Grid>
          ))}
        </Grid>

        <Grid container spacing={3}>
          {/* Revenue Chart */}
          <Grid item xs={12} lg={8}>
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
            >
              <Card sx={{ borderRadius: 3, height: '400px' }}>
                <CardContent sx={{ p: 3, height: '100%' }}>
                  <Box display="flex" alignItems="center" justifyContent="between" mb={3}>
                    <Typography variant="h6" fontWeight={600}>
                      Revenue Trend
                    </Typography>
                  </Box>
                  <ResponsiveContainer width="100%" height="85%">
                    <LineChart data={dashboardData?.revenue.trend}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                      <XAxis dataKey="month" stroke="#666" />
                      <YAxis stroke="#666" />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: 'white',
                          border: '1px solid #e0e0e0',
                          borderRadius: '8px',
                          boxShadow: '0 4px 20px rgba(0,0,0,0.1)'
                        }}
                      />
                      <Line
                        type="monotone"
                        dataKey="revenue"
                        stroke="#ff6b35"
                        strokeWidth={3}
                        dot={{ fill: '#ff6b35', strokeWidth: 2, r: 6 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </motion.div>
          </Grid>

          {/* Job Status Distribution */}
          <Grid item xs={12} lg={4}>
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5, delay: 0.3 }}
            >
              <Card sx={{ borderRadius: 3, height: '400px' }}>
                <CardContent sx={{ p: 3, height: '100%' }}>
                  <Typography variant="h6" fontWeight={600} mb={3}>
                    Job Status Distribution
                  </Typography>
                  <ResponsiveContainer width="100%" height="70%">
                    <PieChart>
                      <Pie
                        data={pieData}
                        cx="50%"
                        cy="50%"
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="value"
                        label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                      >
                        {pieData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </motion.div>
          </Grid>

          {/* Calendar */}
          <Grid item xs={12} md={6}>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.4 }}
            >
              <Card sx={{ borderRadius: 3 }}>
                <CardContent sx={{ p: 3 }}>
                  <Typography variant="h6" fontWeight={600} mb={3}>
                    Calendar
                  </Typography>
                  <Box
                    sx={{
                      '& .react-calendar': {
                        width: '100%',
                        border: 'none',
                        fontFamily: theme.typography.fontFamily
                      },
                      '& .react-calendar__tile': {
                        borderRadius: '8px',
                        border: 'none',
                        '&:hover': {
                          backgroundColor: theme.palette.primary.light + '20'
                        }
                      },
                      '& .react-calendar__tile--active': {
                        backgroundColor: theme.palette.primary.main + ' !important',
                        color: 'white'
                      }
                    }}
                  >
                    <Calendar
                      onChange={setSelectedDate}
                      value={selectedDate}
                    />
                  </Box>
                </CardContent>
              </Card>
            </motion.div>
          </Grid>

          {/* Recent Jobs */}
          <Grid item xs={12} md={6}>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.5 }}
            >
              <Card sx={{ borderRadius: 3 }}>
                <CardContent sx={{ p: 3 }}>
                  <Box display="flex" alignItems="center" justifyContent="space-between" mb={3}>
                    <Typography variant="h6" fontWeight={600}>
                      Recent Jobs
                    </Typography>
                    <Button variant="text" size="small">
                      View All
                    </Button>
                  </Box>
                  
                  {dashboardData?.recentJobs.map((job, index) => (
                    <Box
                      key={job._id}
                      display="flex"
                      alignItems="center"
                      gap={2}
                      py={2}
                      borderBottom={index < dashboardData.recentJobs.length - 1 ? '1px solid #f0f0f0' : 'none'}
                    >
                      <Avatar
                        sx={{
                          backgroundColor: getStatusColor(job.status) + '20',
                          color: getStatusColor(job.status),
                          width: 40,
                          height: 40
                        }}
                      >
                        <DirectionsCar fontSize="small" />
                      </Avatar>
                      <Box flex={1}>
                        <Typography variant="subtitle2" fontWeight={600}>
                          {job.jobNumber}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          {job.customer?.firstName} {job.customer?.lastName} - {job.vehicle.make} {job.vehicle.model}
                        </Typography>
                      </Box>
                      <Box display="flex" flexDirection="column" alignItems="end" gap={1}>
                        <Chip
                          label={job.status}
                          size="small"
                          sx={{
                            backgroundColor: getStatusColor(job.status) + '20',
                            color: getStatusColor(job.status),
                            fontWeight: 600
                          }}
                        />
                        <Chip
                          label={job.priority}
                          size="small"
                          variant="outlined"
                          sx={{
                            borderColor: getPriorityColor(job.priority),
                            color: getPriorityColor(job.priority)
                          }}
                        />
                      </Box>
                    </Box>
                  ))}
                </CardContent>
              </Card>
            </motion.div>
          </Grid>

          {/* Top Services */}
          <Grid item xs={12}>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.6 }}
            >
              <Card sx={{ borderRadius: 3 }}>
                <CardContent sx={{ p: 3 }}>
                  <Typography variant="h6" fontWeight={600} mb={3}>
                    Service Performance
                  </Typography>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={dashboardData?.serviceTypeStats}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                      <XAxis dataKey="_id" stroke="#666" />
                      <YAxis stroke="#666" />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: 'white',
                          border: '1px solid #e0e0e0',
                          borderRadius: '8px',
                          boxShadow: '0 4px 20px rgba(0,0,0,0.1)'
                        }}
                      />
                      <Bar dataKey="count" fill="#ff6b35" radius={[8, 8, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </motion.div>
          </Grid>
        </Grid>
      </motion.div>
      
      {/* Notification Snackbar */}
      <Snackbar
        open={notification.open}
        autoHideDuration={6000}
        onClose={handleCloseNotification}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        <Alert 
          onClose={handleCloseNotification} 
          severity={notification.severity}
          sx={{ width: '100%' }}
        >
          {notification.message}
        </Alert>
      </Snackbar>
    </DashboardLayout>
  );
};

export default AdminDashboard;
