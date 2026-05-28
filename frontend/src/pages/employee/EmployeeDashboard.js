import React, { useState, useEffect } from 'react';
import {
  Grid,
  Card,
  CardContent,
  Typography,
  Box,
  Button,
  Chip,
  LinearProgress,
  CircularProgress,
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
  Snackbar,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  List,
  ListItem,
  ListItemText
} from '@mui/material';
import {
  Assignment,
  Schedule,
  CheckCircle,
  Pending,
  Build,
  DirectionsCar,
  Person,
  Update,
  Timeline,
  Visibility,
  Add,
  Save,
  Cancel
} from '@mui/icons-material';
import { motion } from 'framer-motion';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import CountUp from 'react-countup';
import DashboardLayout from '../../components/layouts/DashboardLayout';
import { jobsAPI } from '../../services/api';

const EmployeeDashboard = () => {
  const theme = useTheme();
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedJob, setSelectedJob] = useState(null);
  const [viewJobDialog, setViewJobDialog] = useState(false);
  const [updateJobDialog, setUpdateJobDialog] = useState(false);
  const [notification, setNotification] = useState({ open: false, message: '', severity: 'success' });
  const [jobUpdate, setJobUpdate] = useState({
    status: '',
    notes: '',
    actualHours: '',
    actualCost: ''
  });

  useEffect(() => {
    fetchEmployeeJobs();
  }, []);

  const fetchEmployeeJobs = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await jobsAPI.getEmployeeJobs();
      setJobs(response.data || []);
    } catch (err) {
      console.error('Error fetching employee jobs:', err);
      setError('Failed to load your assigned jobs. Please try again.');
      setJobs([]);
    } finally {
      setLoading(false);
    }
  };

  const handleJobClick = (job) => {
    setSelectedJob(job);
    setViewJobDialog(true);
  };

  const handleUpdateJob = (job) => {
    setSelectedJob(job);
    setJobUpdate({
      status: job.status,
      notes: '',
      actualHours: job.laborHours?.actual || '',
      actualCost: job.actualCost?.total || ''
    });
    setUpdateJobDialog(true);
  };

  const handleSaveUpdate = async () => {
    try {
      const updateData = {
        status: jobUpdate.status,
        'laborHours.actual': parseFloat(jobUpdate.actualHours) || 0,
        'actualCost.labor': parseFloat(jobUpdate.actualHours) * 50 || 0, // Assuming hourly rate
        'actualCost.total': parseFloat(jobUpdate.actualCost) || 0
      };

      if (jobUpdate.notes.trim()) {
        updateData.notes = [
          ...selectedJob.notes,
          {
            text: jobUpdate.notes,
            addedBy: 'Employee', // This should be the actual employee name
            addedAt: new Date(),
            isVisibleToCustomer: true
          }
        ];
      }

      await jobsAPI.updateJob(selectedJob._id, updateData);
      
      setNotification({
        open: true,
        message: 'Job updated successfully',
        severity: 'success'
      });
      
      setUpdateJobDialog(false);
      fetchEmployeeJobs(); // Refresh the job list
    } catch (err) {
      console.error('Error updating job:', err);
      setNotification({
        open: true,
        message: 'Failed to update job',
        severity: 'error'
      });
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'Pending': return theme.palette.warning.main;
      case 'In Progress': return theme.palette.info.main;
      case 'Waiting for Parts': return theme.palette.orange?.main || '#ff9800';
      case 'Quality Check': return theme.palette.purple?.main || '#9c27b0';
      case 'Completed': return theme.palette.success.main;
      case 'Delivered': return theme.palette.primary.main;
      default: return theme.palette.grey[500];
    }
  };

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'Emergency': return theme.palette.error.main;
      case 'High': return theme.palette.error.light;
      case 'Medium': return theme.palette.warning.main;
      case 'Low': return theme.palette.success.main;
      default: return theme.palette.grey[500];
    }
  };

  // Calculate statistics
  const totalJobs = jobs.length;
  const pendingJobs = jobs.filter(job => job.status === 'Pending').length;
  const inProgressJobs = jobs.filter(job => job.status === 'In Progress').length;
  const completedJobs = jobs.filter(job => job.status === 'Completed' || job.status === 'Delivered').length;

  // Status distribution for pie chart
  const statusData = [
    { name: 'Pending', value: pendingJobs, color: theme.palette.warning.main },
    { name: 'In Progress', value: inProgressJobs, color: theme.palette.info.main },
    { name: 'Completed', value: completedJobs, color: theme.palette.success.main }
  ].filter(item => item.value > 0);

  const statCards = [
    {
      title: 'Total Jobs',
      value: totalJobs,
      icon: <Assignment />,
      color: theme.palette.primary.main,
      change: '+3 this week',
      trend: 'up'
    },
    {
      title: 'In Progress',
      value: inProgressJobs,
      icon: <Build />,
      color: theme.palette.info.main,
      change: `${inProgressJobs} active`,
      trend: 'up'
    },
    {
      title: 'Completed',
      value: completedJobs,
      icon: <CheckCircle />,
      color: theme.palette.success.main,
      change: '+2 this week',
      trend: 'up'
    },
    {
      title: 'Pending',
      value: pendingJobs,
      icon: <Pending />,
      color: theme.palette.warning.main,
      change: `${pendingJobs} waiting`,
      trend: 'neutral'
    }
  ];

  const handleCloseNotification = () => {
    setNotification({ open: false, message: '', severity: 'success' });
  };

  if (loading) {
    return (
      <DashboardLayout title="Employee Dashboard">
        <Box display="flex" justifyContent="center" alignItems="center" height="400px">
          <CircularProgress />
        </Box>
      </DashboardLayout>
    );
  }

  if (error) {
    return (
      <DashboardLayout title="Employee Dashboard">
        <Box textAlign="center" py={4}>
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
          <Button variant="contained" onClick={fetchEmployeeJobs}>
            Retry
          </Button>
        </Box>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="Employee Dashboard">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        {/* Welcome Section */}
        <Box mb={4}>
          <Typography variant="h4" fontWeight={700} gutterBottom>
            My Jobs Dashboard 👷‍♂️
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Track and manage your assigned jobs and work progress.
          </Typography>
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
                    </Box>
                    <Typography variant="h4" fontWeight={700} gutterBottom>
                      <CountUp end={card.value} duration={2} />
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {card.title}
                    </Typography>
                    <Typography variant="caption" color={card.color} fontWeight={600}>
                      {card.change}
                    </Typography>
                  </CardContent>
                </Card>
              </motion.div>
            </Grid>
          ))}
        </Grid>

        <Grid container spacing={3}>
          {/* Job Status Distribution */}
          <Grid item xs={12} md={4}>
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
            >
              <Card sx={{ borderRadius: 3, height: '400px' }}>
                <CardContent sx={{ p: 3, height: '100%' }}>
                  <Typography variant="h6" fontWeight={600} mb={3}>
                    Job Status Distribution
                  </Typography>
                  {statusData.length > 0 ? (
                    <ResponsiveContainer width="100%" height="85%">
                      <PieChart>
                        <Pie
                          data={statusData}
                          cx="50%"
                          cy="50%"
                          outerRadius={80}
                          fill="#8884d8"
                          dataKey="value"
                          label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                        >
                          {statusData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  ) : (
                    <Box display="flex" alignItems="center" justifyContent="center" height="80%">
                      <Typography color="text.secondary">No jobs assigned yet</Typography>
                    </Box>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          </Grid>

          {/* Assigned Jobs List */}
          <Grid item xs={12} md={8}>
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5, delay: 0.3 }}
            >
              <Card sx={{ borderRadius: 3 }}>
                <CardContent sx={{ p: 3 }}>
                  <Box display="flex" alignItems="center" justifyContent="space-between" mb={3}>
                    <Typography variant="h6" fontWeight={600}>
                      My Assigned Jobs
                    </Typography>
                    <Button
                      variant="outlined"
                      size="small"
                      onClick={fetchEmployeeJobs}
                      startIcon={<Update />}
                    >
                      Refresh
                    </Button>
                  </Box>
                  
                  {jobs.length === 0 ? (
                    <Box textAlign="center" py={4}>
                      <Typography variant="body1" color="text.secondary">
                        No jobs assigned to you yet.
                      </Typography>
                    </Box>
                  ) : (
                    <TableContainer>
                      <Table>
                        <TableHead>
                          <TableRow>
                            <TableCell>Job Number</TableCell>
                            <TableCell>Customer</TableCell>
                            <TableCell>Vehicle</TableCell>
                            <TableCell>Service</TableCell>
                            <TableCell>Status</TableCell>
                            <TableCell>Priority</TableCell>
                            <TableCell>Actions</TableCell>
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {jobs.map((job) => (
                            <TableRow key={job._id} hover>
                              <TableCell>
                                <Typography variant="subtitle2" fontWeight={600}>
                                  {job.jobNumber}
                                </Typography>
                                <Typography variant="caption" color="text.secondary">
                                  {new Date(job.createdAt).toLocaleDateString()}
                                </Typography>
                              </TableCell>
                              <TableCell>
                                <Box display="flex" alignItems="center" gap={1}>
                                  <Person fontSize="small" color="action" />
                                  <Typography variant="body2">
                                    {job.customer ? 
                                      `${job.customer.firstName} ${job.customer.lastName}` :
                                      `${job.customerInfo?.firstName || ''} ${job.customerInfo?.lastName || 'Walk-in Customer'}`
                                    }
                                  </Typography>
                                </Box>
                              </TableCell>
                              <TableCell>
                                <Box display="flex" alignItems="center" gap={1}>
                                  <DirectionsCar fontSize="small" color="action" />
                                  <Box>
                                    <Typography variant="body2">
                                      {job.vehicle.make} {job.vehicle.model}
                                    </Typography>
                                    <Typography variant="caption" color="text.secondary">
                                      {job.vehicle.year} • {job.vehicle.licensePlate}
                                    </Typography>
                                  </Box>
                                </Box>
                              </TableCell>
                              <TableCell>
                                <Typography variant="body2">
                                  {job.serviceType}
                                </Typography>
                              </TableCell>
                              <TableCell>
                                <Chip
                                  label={job.status}
                                  size="small"
                                  sx={{
                                    backgroundColor: getStatusColor(job.status) + '20',
                                    color: getStatusColor(job.status),
                                    fontWeight: 600
                                  }}
                                />
                              </TableCell>
                              <TableCell>
                                <Chip
                                  label={job.priority}
                                  size="small"
                                  variant="outlined"
                                  sx={{
                                    borderColor: getPriorityColor(job.priority),
                                    color: getPriorityColor(job.priority)
                                  }}
                                />
                              </TableCell>
                              <TableCell>
                                <Box display="flex" gap={1}>
                                  <Button
                                    size="small"
                                    variant="outlined"
                                    startIcon={<Visibility />}
                                    onClick={() => handleJobClick(job)}
                                  >
                                    View
                                  </Button>
                                  <Button
                                    size="small"
                                    variant="contained"
                                    startIcon={<Update />}
                                    onClick={() => handleUpdateJob(job)}
                                    disabled={job.status === 'Completed' || job.status === 'Delivered'}
                                  >
                                    Update
                                  </Button>
                                </Box>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </TableContainer>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          </Grid>
        </Grid>
      </motion.div>

      {/* View Job Dialog */}
      <Dialog open={viewJobDialog} onClose={() => setViewJobDialog(false)} maxWidth="md" fullWidth>
        <DialogTitle>
          Job Details - {selectedJob?.jobNumber}
        </DialogTitle>
        <DialogContent>
          {selectedJob && (
            <Grid container spacing={2}>
              <Grid item xs={12} md={6}>
                <Typography variant="subtitle2" color="text.secondary">Customer</Typography>
                <Typography variant="body1" mb={2}>
                  {selectedJob.customer ? 
                    `${selectedJob.customer.firstName} ${selectedJob.customer.lastName}` :
                    `${selectedJob.customerInfo?.firstName || ''} ${selectedJob.customerInfo?.lastName || 'Walk-in Customer'}`
                  }
                </Typography>

                <Typography variant="subtitle2" color="text.secondary">Vehicle</Typography>
                <Typography variant="body1" mb={2}>
                  {selectedJob.vehicle.make} {selectedJob.vehicle.model} ({selectedJob.vehicle.year})
                  <br />
                  License: {selectedJob.vehicle.licensePlate}
                </Typography>

                <Typography variant="subtitle2" color="text.secondary">Service Type</Typography>
                <Typography variant="body1" mb={2}>{selectedJob.serviceType}</Typography>

                {selectedJob.allocatedItems && selectedJob.allocatedItems.length > 0 && (
                  <>
                    <Typography variant="subtitle2" color="text.secondary">Allocated Items</Typography>
                    {selectedJob.allocatedItems.map((item, index) => (
                      <Box key={index} sx={{ mb: 1, p: 1, bgcolor: 'grey.50', borderRadius: 1 }}>
                        <ListItemText
                              primary={item.itemName}
                              secondary={`Quantity: ${item.quantity} • Category: ${item.category}`}
                            />
                      </Box>
                    ))}
                  </>
                )}
              </Grid>
              
              <Grid item xs={12} md={6}>
                <Typography variant="subtitle2" color="text.secondary">Status</Typography>
                <Chip
                  label={selectedJob.status}
                  sx={{
                    backgroundColor: getStatusColor(selectedJob.status) + '20',
                    color: getStatusColor(selectedJob.status),
                    mb: 2
                  }}
                />

                <Typography variant="subtitle2" color="text.secondary">Priority</Typography>
                <Chip
                  label={selectedJob.priority}
                  variant="outlined"
                  sx={{
                    borderColor: getPriorityColor(selectedJob.priority),
                    color: getPriorityColor(selectedJob.priority),
                    mb: 2
                  }}
                />

                <Typography variant="subtitle2" color="text.secondary">Estimated Hours</Typography>
                <Typography variant="body1" mb={2}>{selectedJob.laborHours?.estimated || 'N/A'}</Typography>

                <Typography variant="subtitle2" color="text.secondary">Actual Hours</Typography>
                <Typography variant="body1" mb={2}>{selectedJob.laborHours?.actual || 'N/A'}</Typography>
              </Grid>
              
              <Grid item xs={12}>
                <Typography variant="subtitle2" color="text.secondary">Description</Typography>
                <Typography variant="body1" mb={2}>{selectedJob.description}</Typography>
                
                {selectedJob.notes && selectedJob.notes.length > 0 && (
                  <>
                    <Typography variant="subtitle2" color="text.secondary">Notes</Typography>
                    {selectedJob.notes.map((note, index) => (
                      <Box key={index} sx={{ mb: 1, p: 1, bgcolor: 'grey.50', borderRadius: 1 }}>
                        <Typography variant="body2">{note.text}</Typography>
                        <Typography variant="caption" color="text.secondary">
                          By {note.addedBy} on {new Date(note.addedAt).toLocaleDateString()}
                        </Typography>
                      </Box>
                    ))}
                  </>
                )}
              </Grid>
            </Grid>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setViewJobDialog(false)}>Close</Button>
        </DialogActions>
      </Dialog>

      {/* Update Job Dialog */}
      <Dialog open={updateJobDialog} onClose={() => setUpdateJobDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>
          Update Job - {selectedJob?.jobNumber}
        </DialogTitle>
        <DialogContent>
          <Box sx={{ pt: 2 }}>
            <FormControl fullWidth sx={{ mb: 2 }}>
              <InputLabel>Status</InputLabel>
              <Select
                value={jobUpdate.status}
                label="Status"
                onChange={(e) => setJobUpdate(prev => ({ ...prev, status: e.target.value }))}
              >
                <MenuItem value="Pending">Pending</MenuItem>
                <MenuItem value="In Progress">In Progress</MenuItem>
                <MenuItem value="Quality Check">Quality Check</MenuItem>
                <MenuItem value="Completed">Completed</MenuItem>
              </Select>
            </FormControl>

            <TextField
              fullWidth
              label="Actual Hours Worked"
              type="number"
              value={jobUpdate.actualHours}
              onChange={(e) => setJobUpdate(prev => ({ ...prev, actualHours: e.target.value }))}
              sx={{ mb: 2 }}
            />

            <TextField
              fullWidth
              label="Total Actual Cost"
              type="number"
              value={jobUpdate.actualCost}
              onChange={(e) => setJobUpdate(prev => ({ ...prev, actualCost: e.target.value }))}
              sx={{ mb: 2 }}
            />

            <TextField
              fullWidth
              multiline
              rows={4}
              label="Add Note"
              placeholder="Add a note about the work progress..."
              value={jobUpdate.notes}
              onChange={(e) => setJobUpdate(prev => ({ ...prev, notes: e.target.value }))}
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button 
            onClick={() => setUpdateJobDialog(false)}
            startIcon={<Cancel />}
          >
            Cancel
          </Button>
          <Button 
            onClick={handleSaveUpdate}
            variant="contained"
            startIcon={<Save />}
          >
            Save Update
          </Button>
        </DialogActions>
      </Dialog>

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

export default EmployeeDashboard;