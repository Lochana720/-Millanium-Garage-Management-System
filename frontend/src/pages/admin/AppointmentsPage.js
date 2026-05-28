import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Button,
  Card,
  CardContent,
  Grid,
  Dialog,
  DialogTitle,
  DialogContent,
  TextField,
  DialogActions,
  Chip,
  Avatar,
  LinearProgress,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  IconButton,
  Menu,
  MenuItem as MenuItemComponent,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Alert,
  CircularProgress
} from '@mui/material';
import {
  Add,
  Search,
  MoreVert,
  Edit,
  Delete,
  Visibility,
  Schedule,
  Person,
  DirectionsCar,
  CalendarToday,
  Engineering,
  Cancel,
  CheckCircle,
  PictureAsPdf
} from '@mui/icons-material';
import { motion } from 'framer-motion';
import DashboardLayout from '../../components/layouts/DashboardLayout';
import Calendar from 'react-calendar';
import 'react-calendar/dist/Calendar.css';
import { appointmentsAPI } from '../../services/api';
import { exportMonthlyAppointmentsToPDF } from '../../utils/pdfExport';

const AppointmentsPage = () => {
  const [appointments, setAppointments] = useState([]);
  const [filteredAppointments, setFilteredAppointments] = useState([]);
  const [selectedAppointment, setSelectedAppointment] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [anchorEl, setAnchorEl] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [error, setError] = useState(null);
  const [cancelDialog, setCancelDialog] = useState({ open: false, appointment: null });
  const [cancelling, setCancelling] = useState(false);
  const [rescheduleDialog, setRescheduleDialog] = useState({ open: false, appointment: null });
  const [rescheduling, setRescheduling] = useState(false);
  const [newDate, setNewDate] = useState(new Date());
  const [newTimeSlot, setNewTimeSlot] = useState('');
  const [availableSlots, setAvailableSlots] = useState([]);
  const [activeView, setActiveView] = useState('all'); // 'all', 'scheduled', 'confirmed', 'cancelled'
  const [viewDetailsDialog, setViewDetailsDialog] = useState({ open: false, appointment: null });
  const [exportingPDF, setExportingPDF] = useState(false);

  const timeSlots = ['09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00'];
  const serviceTypes = ['Oil Change', 'Brake Service', 'Engine Repair', 'Transmission', 'Electrical', 'Body Work', 'Diagnostics', 'Tire Service', 'General Maintenance', 'Inspection', 'Other'];

  // Fetch appointments from the API
  const fetchAppointments = async () => {
    try {
      setLoading(true);
      setError(null);
      
      console.log('🔄 Fetching all appointments for admin dashboard...');
      const response = await appointmentsAPI.getAllAppointments();
      console.log('📋 Appointments response:', response.data);
      
      // Convert appointment dates to Date objects and handle data structure
      const appointmentsData = response.data.appointments.map(appointment => ({
        ...appointment,
        appointmentDate: new Date(appointment.appointmentDate),
        employee: appointment.assignedEmployee || { firstName: 'Unassigned', lastName: '' }
      }));
      
      console.log(`✅ Loaded ${appointmentsData.length} appointments`);
      setAppointments(appointmentsData);
      setFilteredAppointments(appointmentsData);
    } catch (err) {
      console.error('❌ Error fetching appointments:', err);
      setError('Failed to load appointments. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAppointments();
    
    // Auto-refresh every 30 seconds to show new appointments
    const refreshInterval = setInterval(() => {
      console.log('🔄 Auto-refreshing appointments...');
      fetchAppointments();
    }, 30000); // 30 seconds
    
    return () => clearInterval(refreshInterval);
  }, []);

  // Re-filter appointments when activeView changes
  useEffect(() => {
    filterAppointments(searchTerm, statusFilter);
  }, [activeView, appointments]);

  const handleSearch = (term) => {
    setSearchTerm(term);
    filterAppointments(term, statusFilter);
  };

  const handleStatusFilter = (status) => {
    setStatusFilter(status);
    filterAppointments(searchTerm, status);
  };

  const filterAppointments = (search, status) => {
    let filtered = appointments;

    // First filter by active view
    switch (activeView) {
      case 'all':
        filtered = appointments;
        break;
      case 'scheduled':
        filtered = appointments.filter(apt => apt.status === 'Scheduled');
        break;
      case 'confirmed':
        filtered = appointments.filter(apt => apt.status === 'Confirmed');
        break;
      case 'cancelled':
        filtered = appointments.filter(apt => apt.status === 'Cancelled');
        break;
      default:
        filtered = appointments;
    }

    // Then apply search filter
    if (search) {
      filtered = filtered.filter(appointment => {
        // Check if customer and vehicle exist before accessing properties
        const customerName = appointment.guestCustomer?.name?.toLowerCase() || 
          (appointment.customer 
            ? `${appointment.customer.firstName} ${appointment.customer.lastName || ''}`.toLowerCase()
            : '');
        const vehicleInfo = appointment.vehicle 
          ? `${appointment.vehicle.make} ${appointment.vehicle.model}`.toLowerCase()
          : '';
        const licensePlate = appointment.vehicle?.licensePlate?.toLowerCase() || '';
        
        return customerName.includes(search.toLowerCase()) ||
               vehicleInfo.includes(search.toLowerCase()) ||
               licensePlate.includes(search.toLowerCase());
      });
    }

    // Finally apply status filter (if different from activeView)
    if (status !== 'All' && activeView === 'all') {
      filtered = filtered.filter(appointment => appointment.status === status);
    }

    setFilteredAppointments(filtered);
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'Scheduled': return 'info';
      case 'Confirmed': return 'success';
      case 'In Progress': return 'warning';
      case 'Completed': return 'primary';
      case 'Cancelled': return 'error';
      default: return 'default';
    }
  };

  const getServiceTypeColor = (type) => {
    switch (type) {
      case 'Maintenance': return 'primary';
      case 'Repair': return 'warning';
      case 'Inspection': return 'info';
      default: return 'default';
    }
  };

  // Cancel appointment function
  const handleCancelAppointment = async () => {
    try {
      setCancelling(true);
      
      await appointmentsAPI.deleteAppointment(cancelDialog.appointment._id);
      
      // Refresh appointments list
      const response = await appointmentsAPI.getAllAppointments();
      const appointmentsData = response.data.appointments
        .filter(appointment => appointment.vehicle && (appointment.customer || appointment.guestCustomer))
        .map(appointment => ({
          ...appointment,
          appointmentDate: new Date(appointment.appointmentDate)
        }));
      
      setAppointments(appointmentsData);
      setFilteredAppointments(appointmentsData);
      setCancelDialog({ open: false, appointment: null });
      setAnchorEl(null);
      setError(null);
      
      console.log('Appointment cancelled successfully');
    } catch (err) {
      console.error('Error cancelling appointment:', err);
      const errorMessage = err.response?.data?.message || 'Failed to cancel appointment. Please try again.';
      setError(errorMessage);
    } finally {
      setCancelling(false);
    }
  };

  // Fetch available slots for reschedule
  const fetchAvailableSlots = async (date) => {
    try {
      const dateStr = date.toISOString().split('T')[0];
      const response = await appointmentsAPI.getAvailableSlots(dateStr);
      setAvailableSlots(response.data || []);
    } catch (err) {
      console.error('Error fetching available slots:', err);
      setAvailableSlots([]);
    }
  };

  // Open reschedule dialog
  const handleOpenReschedule = (appointment) => {
    setRescheduleDialog({ open: true, appointment });
    setNewDate(new Date());
    setNewTimeSlot('');
    fetchAvailableSlots(new Date());
  };

  // Handle reschedule
  const handleRescheduleAppointment = async () => {
    try {
      if (!newTimeSlot) {
        setError('Please select a new time slot');
        return;
      }

      setRescheduling(true);
      
      const updateData = {
        appointmentDate: newDate.toISOString(),
        timeSlot: newTimeSlot,
        status: 'Confirmed' // Set status to Confirmed when rescheduled
      };

      await appointmentsAPI.updateAppointment(rescheduleDialog.appointment._id, updateData);
      
      // Refresh appointments list
      const response = await appointmentsAPI.getAllAppointments();
      const appointmentsData = response.data.appointments
        .filter(appointment => appointment.vehicle && (appointment.customer || appointment.guestCustomer))
        .map(appointment => ({
          ...appointment,
          appointmentDate: new Date(appointment.appointmentDate)
        }));
      
      setAppointments(appointmentsData);
      setFilteredAppointments(appointmentsData);
      setRescheduleDialog({ open: false, appointment: null });
      setError(null);
      
      console.log('Appointment rescheduled successfully');
    } catch (err) {
      console.error('Error rescheduling appointment:', err);
      const errorMessage = err.response?.data?.message || 'Failed to reschedule appointment. Please try again.';
      setError(errorMessage);
    } finally {
      setRescheduling(false);
    }
  };

  // Handle date change in reschedule dialog
  const handleDateChange = (date) => {
    setNewDate(date);
    setNewTimeSlot(''); // Reset time slot when date changes
    fetchAvailableSlots(date);
  };

  // Confirm appointment function
  const handleConfirmAppointment = async (appointment) => {
    try {
      const updateData = {
        status: 'Confirmed'
      };

      await appointmentsAPI.updateAppointment(appointment._id, updateData);
      
      // Refresh appointments list
      const response = await appointmentsAPI.getAllAppointments();
      const appointmentsData = response.data.appointments
        .filter(appointment => appointment.vehicle && (appointment.customer || appointment.guestCustomer))
        .map(appointment => ({
          ...appointment,
          appointmentDate: new Date(appointment.appointmentDate)
        }));
      
      setAppointments(appointmentsData);
      setFilteredAppointments(appointmentsData);
      setAnchorEl(null);
      setError(null);
      
      console.log('Appointment confirmed successfully');
    } catch (err) {
      console.error('Error confirming appointment:', err);
      const errorMessage = err.response?.data?.message || 'Failed to confirm appointment. Please try again.';
      setError(errorMessage);
    }
  };

  // Check if appointment can be cancelled (not completed or already cancelled)
  const canCancelAppointment = (appointment) => {
    return !['Completed', 'Cancelled'].includes(appointment.status);
  };

  // Export monthly appointments to PDF
  const handleExportMonthlyPDF = async () => {
    try {
      setExportingPDF(true);
      await exportMonthlyAppointmentsToPDF(appointments);
    } catch (err) {
      console.error('Error exporting monthly appointments to PDF:', err);
      setError('Failed to export monthly appointments to PDF');
    } finally {
      setExportingPDF(false);
    }
  };

  if (loading) {
    return (
      <DashboardLayout title="Appointment Management">
        <Box display="flex" justifyContent="center" alignItems="center" height="400px">
          <LinearProgress sx={{ width: '50%' }} />
        </Box>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="Appointment Management">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        {/* Error Alert */}
        {error && (
          <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError(null)}>
            {error}
          </Alert>
        )}

        {/* Header */}
        <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
          <Typography variant="h4" fontWeight={700}>
            Appointment Management
          </Typography>
          <Box display="flex" gap={2}>
            <Button
              variant="contained"
              startIcon={exportingPDF ? <CircularProgress size={16} color="inherit" /> : <PictureAsPdf />}
              onClick={handleExportMonthlyPDF}
              disabled={exportingPDF || appointments.length === 0}
              sx={{ 
                borderRadius: 2,
                backgroundColor: '#2ecc71',
                '&:hover': {
                  backgroundColor: '#27ae60'
                }
              }}
            >
              {exportingPDF ? 'Generating...' : 'Monthly PDF Report'}
            </Button>
          </Box>
        </Box>

        {/* Stats Cards */}
        <Grid container spacing={3} mb={4}>
          <Grid item xs={12} sm={6} md={3}>
            <Card 
              sx={{ 
                borderRadius: 3,
                cursor: 'pointer',
                transition: 'all 0.2s',
                '&:hover': { transform: 'translateY(-2px)', boxShadow: 4 },
                border: activeView === 'all' ? 2 : 0,
                borderColor: activeView === 'all' ? 'primary.main' : 'transparent'
              }}
              onClick={() => setActiveView('all')}
            >
              <CardContent>
                <Box display="flex" alignItems="center" gap={2}>
                  <Avatar sx={{ bgcolor: 'primary.main' }}>
                    <Schedule />
                  </Avatar>
                  <Box>
                    <Typography variant="h4" fontWeight={700}>
                      {appointments.length}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Total Appointments
                    </Typography>
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Card 
              sx={{ 
                borderRadius: 3,
                cursor: 'pointer',
                transition: 'all 0.2s',
                '&:hover': { transform: 'translateY(-2px)', boxShadow: 4 },
                border: activeView === 'confirmed' ? 2 : 0,
                borderColor: activeView === 'confirmed' ? 'success.main' : 'transparent'
              }}
              onClick={() => setActiveView('confirmed')}
            >
              <CardContent>
                <Box display="flex" alignItems="center" gap={2}>
                  <Avatar sx={{ bgcolor: 'success.main' }}>
                    <CalendarToday />
                  </Avatar>
                  <Box>
                    <Typography variant="h4" fontWeight={700}>
                      {appointments.filter(apt => apt.status === 'Confirmed').length}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Confirmed
                    </Typography>
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Card 
              sx={{ 
                borderRadius: 3,
                cursor: 'pointer',
                transition: 'all 0.2s',
                '&:hover': { transform: 'translateY(-2px)', boxShadow: 4 },
                border: activeView === 'scheduled' ? 2 : 0,
                borderColor: activeView === 'scheduled' ? 'info.main' : 'transparent'
              }}
              onClick={() => setActiveView('scheduled')}
            >
              <CardContent>
                <Box display="flex" alignItems="center" gap={2}>
                  <Avatar sx={{ bgcolor: 'info.main' }}>
                    <Schedule />
                  </Avatar>
                  <Box>
                    <Typography variant="h4" fontWeight={700}>
                      {appointments.filter(apt => apt.status === 'Scheduled').length}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Scheduled
                    </Typography>
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Card 
              sx={{ 
                borderRadius: 3,
                cursor: 'pointer',
                transition: 'all 0.2s',
                '&:hover': { transform: 'translateY(-2px)', boxShadow: 4 },
                border: activeView === 'cancelled' ? 2 : 0,
                borderColor: activeView === 'cancelled' ? 'error.main' : 'transparent'
              }}
              onClick={() => setActiveView('cancelled')}
            >
              <CardContent>
                <Box display="flex" alignItems="center" gap={2}>
                  <Avatar sx={{ bgcolor: 'error.main' }}>
                    <Cancel />
                  </Avatar>
                  <Box>
                    <Typography variant="h4" fontWeight={700}>
                      {appointments.filter(apt => apt.status === 'Cancelled').length}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Cancelled
                    </Typography>
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        {/* Active View Header */}
        <Box mb={3} mt={4}>
          <Typography variant="h5" fontWeight={600}>
            {activeView === 'all' && 'All Appointments'}
            {activeView === 'scheduled' && 'Scheduled Appointments'}
            {activeView === 'confirmed' && 'Confirmed Appointments'}
            {activeView === 'cancelled' && 'Cancelled Appointments'}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {filteredAppointments.length} appointment(s) found
          </Typography>
        </Box>

        <Grid container spacing={3}>
          {/* Calendar View */}
          <Grid item xs={12} md={4}>
            <Card sx={{ borderRadius: 3 }}>
              <CardContent>
                <Typography variant="h6" fontWeight={600} mb={2}>
                  Calendar View
                </Typography>
                <Calendar
                  onChange={setSelectedDate}
                  value={selectedDate}
                  tileContent={({ date, view }) => {
                    if (view === 'month') {
                      const dayAppointments = appointments.filter(apt =>
                        apt.appointmentDate.toDateString() === date.toDateString()
                      );
                      if (dayAppointments.length > 0) {
                        return (
                          <Box
                            sx={{
                              backgroundColor: 'primary.main',
                              color: 'white',
                              borderRadius: '50%',
                              width: 20,
                              height: 20,
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontSize: 12,
                              fontWeight: 600,
                              position: 'absolute',
                              top: 2,
                              right: 2
                            }}
                          >
                            {dayAppointments.length}
                          </Box>
                        );
                      }
                    }
                    return null;
                  }}
                />
              </CardContent>
            </Card>
          </Grid>

          {/* Appointments List */}
          <Grid item xs={12} md={8}>
            {/* Filters */}
            <Card sx={{ borderRadius: 3, mb: 3 }}>
              <CardContent>
                <Grid container spacing={3} alignItems="center">
                  <Grid item xs={12} md={6}>
                    <TextField
                      fullWidth
                      placeholder="Search appointments..."
                      value={searchTerm}
                      onChange={(e) => handleSearch(e.target.value)}
                      InputProps={{
                        startAdornment: <Search sx={{ mr: 1, color: 'text.secondary' }} />
                      }}
                    />
                  </Grid>
                  <Grid item xs={12} md={3}>
                    <FormControl fullWidth>
                      <InputLabel>Status Filter</InputLabel>
                      <Select
                        value={statusFilter}
                        label="Status Filter"
                        onChange={(e) => handleStatusFilter(e.target.value)}
                      >
                        <MenuItem value="All">All Status</MenuItem>
                        <MenuItem value="Scheduled">Scheduled</MenuItem>
                        <MenuItem value="Confirmed">Confirmed</MenuItem>
                        <MenuItem value="Cancelled">Cancelled</MenuItem>
                      </Select>
                    </FormControl>
                  </Grid>
                </Grid>
              </CardContent>
            </Card>

            {/* Appointments Table */}
            <Card sx={{ borderRadius: 3 }}>
              <CardContent sx={{ p: 0 }}>
                <TableContainer>
                  <Table>
                    <TableHead>
                      <TableRow>
                        <TableCell>Customer & Vehicle</TableCell>
                        <TableCell>Date & Time</TableCell>
                        <TableCell>Service</TableCell>
                        <TableCell>Status</TableCell>
                        <TableCell>Actions</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {filteredAppointments.map((appointment) => (
                        <TableRow key={appointment._id} hover>
                          <TableCell>
                            <Box>
                              <Box display="flex" alignItems="center" gap={1} mb={1}>
                                <Person fontSize="small" color="action" />
                                <Box>
                                  <Typography variant="body2" fontWeight={500}>
                                    {appointment.guestCustomer?.name || 
                                     (appointment.customer?.firstName 
                                       ? `${appointment.customer.firstName} ${appointment.customer.lastName || ''}` 
                                       : 'N/A')}
                                  </Typography>
                                  {(appointment.guestCustomer?.phone || appointment.customer?.phone) && (
                                    <Typography variant="caption" color="text.secondary" display="block">
                                      {appointment.guestCustomer?.phone || appointment.customer?.phone}
                                    </Typography>
                                  )}
                                  {appointment.guestCustomer && (
                                    <Chip label="Walk-in" size="small" color="info" sx={{ mt: 0.5, height: 18, fontSize: '0.65rem' }} />
                                  )}
                                </Box>
                              </Box>
                              <Box display="flex" alignItems="center" gap={1}>
                                <DirectionsCar fontSize="small" color="action" />
                                <Typography variant="caption" color="text.secondary">
                                  {appointment.vehicle?.make || 'N/A'} {appointment.vehicle?.model || ''} ({appointment.vehicle?.licensePlate || 'N/A'})
                                </Typography>
                              </Box>
                            </Box>
                          </TableCell>
                          <TableCell>
                            <Box>
                              <Typography variant="body2" fontWeight={500}>
                                {appointment.appointmentDate.toLocaleDateString()}
                              </Typography>
                              <Typography variant="caption" color="text.secondary">
                                {appointment.timeSlot} ({appointment.estimatedDuration || 60}min)
                              </Typography>
                            </Box>
                          </TableCell>
                          <TableCell>
                            <Box>
                              <Chip
                                label={appointment.serviceType}
                                color={getServiceTypeColor(appointment.serviceType)}
                                size="small"
                                sx={{ mb: 1 }}
                              />
                              <Typography variant="caption" color="text.secondary" display="block">
                                {appointment.description}
                              </Typography>
                            </Box>
                          </TableCell>
                          <TableCell>
                            <Chip
                              label={appointment.status}
                              color={getStatusColor(appointment.status)}
                              size="small"
                            />
                          </TableCell>
                          <TableCell>
                            <IconButton
                              size="small"
                              onClick={(e) => {
                                setSelectedAppointment(appointment);
                                setAnchorEl(e.currentTarget);
                              }}
                            >
                              <MoreVert />
                            </IconButton>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        {/* Action Menu */}
        <Menu
          anchorEl={anchorEl}
          open={Boolean(anchorEl)}
          onClose={() => {
            setAnchorEl(null);
            setSelectedAppointment(null);
          }}
        >
          <MenuItemComponent onClick={() => {
            setViewDetailsDialog({ open: true, appointment: selectedAppointment });
            setAnchorEl(null);
          }}>
            <Visibility fontSize="small" sx={{ mr: 1 }} />
            View Details
          </MenuItemComponent>
          <MenuItemComponent onClick={() => {
            handleOpenReschedule(selectedAppointment);
            setAnchorEl(null);
          }}>
            <Edit fontSize="small" sx={{ mr: 1 }} />
            Edit Appointment
          </MenuItemComponent>
          {selectedAppointment && selectedAppointment.status !== 'Confirmed' && selectedAppointment.status !== 'Completed' && selectedAppointment.status !== 'Cancelled' && (
            <MenuItemComponent onClick={() => {
              handleConfirmAppointment(selectedAppointment);
            }} sx={{ color: 'success.main' }}>
              <CheckCircle fontSize="small" sx={{ mr: 1 }} />
              Confirm Appointment
            </MenuItemComponent>
          )}
          {selectedAppointment && canCancelAppointment(selectedAppointment) && (
            <MenuItemComponent 
              onClick={() => {
                setCancelDialog({ open: true, appointment: selectedAppointment });
                setAnchorEl(null);
              }}
              sx={{ color: 'error.main' }}
            >
              <Cancel fontSize="small" sx={{ mr: 1 }} />
              Cancel Appointment
            </MenuItemComponent>
          )}
        </Menu>

        {/* Cancel Appointment Confirmation Dialog */}
        <Dialog open={cancelDialog.open} onClose={() => setCancelDialog({ open: false, appointment: null })}>
          <DialogTitle>Cancel Appointment</DialogTitle>
          <DialogContent>
            <Typography variant="body1" gutterBottom>
              Are you sure you want to cancel this appointment?
            </Typography>
            {cancelDialog.appointment && (
              <Box sx={{ mt: 2, p: 2, backgroundColor: '#f5f5f5', borderRadius: 1 }}>
                <Typography variant="body2" gutterBottom>
                  <strong>Customer:</strong> {cancelDialog.appointment.customer?.firstName} {cancelDialog.appointment.customer?.lastName}
                </Typography>
                <Typography variant="body2" gutterBottom>
                  <strong>Date:</strong> {cancelDialog.appointment.appointmentDate?.toLocaleDateString()}
                </Typography>
                <Typography variant="body2" gutterBottom>
                  <strong>Time:</strong> {cancelDialog.appointment.timeSlot}
                </Typography>
                <Typography variant="body2" gutterBottom>
                  <strong>Service:</strong> {cancelDialog.appointment.serviceType}
                </Typography>
                <Typography variant="body2">
                  <strong>Vehicle:</strong> {cancelDialog.appointment.vehicle?.make} {cancelDialog.appointment.vehicle?.model}
                </Typography>
              </Box>
            )}
            <Alert severity="warning" sx={{ mt: 2 }}>
              This action will cancel the appointment and notify the customer. The appointment status will be changed to "Cancelled".
            </Alert>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setCancelDialog({ open: false, appointment: null })}>
              Keep Appointment
            </Button>
            <Button 
              variant="contained" 
              color="error" 
              onClick={handleCancelAppointment}
              disabled={cancelling}
              startIcon={cancelling ? <CircularProgress size={16} /> : <Cancel />}
            >
              {cancelling ? 'Cancelling...' : 'Cancel Appointment'}
            </Button>
          </DialogActions>
        </Dialog>

        {/* Reschedule Appointment Dialog */}
        <Dialog 
          open={rescheduleDialog.open} 
          onClose={() => setRescheduleDialog({ open: false, appointment: null })}
          maxWidth="sm" 
          fullWidth
        >
          <DialogTitle>Reschedule Appointment</DialogTitle>
          <DialogContent>
            <Typography variant="body1" gutterBottom>
              Select a new date and time for this appointment:
            </Typography>
            
            {rescheduleDialog.appointment && (
              <Box sx={{ mt: 2, p: 2, backgroundColor: '#f5f5f5', borderRadius: 1 }}>
                <Typography variant="body2" gutterBottom>
                  <strong>Customer:</strong> {rescheduleDialog.appointment.customer?.firstName} {rescheduleDialog.appointment.customer?.lastName}
                </Typography>
                <Typography variant="body2" gutterBottom>
                  <strong>Current Date:</strong> {rescheduleDialog.appointment.appointmentDate?.toLocaleDateString()}
                </Typography>
                <Typography variant="body2" gutterBottom>
                  <strong>Current Time:</strong> {rescheduleDialog.appointment.timeSlot}
                </Typography>
                <Typography variant="body2" gutterBottom>
                  <strong>Service:</strong> {rescheduleDialog.appointment.serviceType}
                </Typography>
                <Typography variant="body2">
                  <strong>Vehicle:</strong> {rescheduleDialog.appointment.vehicle?.make} {rescheduleDialog.appointment.vehicle?.model}
                </Typography>
              </Box>
            )}

            <Box sx={{ mt: 3 }}>
              <Typography variant="h6" gutterBottom>
                New Date & Time
              </Typography>
              
              <Grid container spacing={2}>
                <Grid item xs={12}>
                  <Typography variant="body2" color="text.secondary" gutterBottom>
                    Select New Date:
                  </Typography>
                  <Calendar
                    value={newDate}
                    onChange={handleDateChange}
                    minDate={new Date()}
                    locale="en-US"
                    className="react-calendar"
                  />
                </Grid>
                
                <Grid item xs={12}>
                  <FormControl fullWidth sx={{ mt: 2 }}>
                    <InputLabel>New Time Slot</InputLabel>
                    <Select
                      value={newTimeSlot}
                      label="New Time Slot"
                      onChange={(e) => setNewTimeSlot(e.target.value)}
                    >
                      {availableSlots.length === 0 ? (
                        timeSlots.map((time) => (
                          <MenuItem key={time} value={time}>
                            {time}
                          </MenuItem>
                        ))
                      ) : (
                        availableSlots.map((time) => (
                          <MenuItem key={time} value={time}>
                            {time}
                          </MenuItem>
                        ))
                      )}
                    </Select>
                  </FormControl>
                  
                  {newDate && (
                    <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
                      Selected date: {newDate.toLocaleDateString()}
                    </Typography>
                  )}
                </Grid>
              </Grid>
            </Box>

            <Alert severity="info" sx={{ mt: 2 }}>
              The appointment will be rescheduled and the customer will be notified. The status will be updated to "Confirmed".
            </Alert>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setRescheduleDialog({ open: false, appointment: null })}>
              Cancel
            </Button>
            <Button 
              variant="contained" 
              color="primary" 
              onClick={handleRescheduleAppointment}
              disabled={rescheduling || !newTimeSlot}
              startIcon={rescheduling ? <CircularProgress size={16} /> : <Schedule />}
            >
              {rescheduling ? 'Rescheduling...' : 'Reschedule Appointment'}
            </Button>
          </DialogActions>
        </Dialog>

        {/* View Details Dialog */}
        <Dialog 
          open={viewDetailsDialog.open} 
          onClose={() => setViewDetailsDialog({ open: false, appointment: null })}
          maxWidth="md" 
          fullWidth
        >
          <DialogTitle>
            <Box display="flex" alignItems="center" justifyContent="space-between">
              <Typography variant="h5" fontWeight={600}>
                Appointment Details
              </Typography>
              <Chip
                label={viewDetailsDialog.appointment?.status}
                color={getStatusColor(viewDetailsDialog.appointment?.status)}
                size="small"
              />
            </Box>
          </DialogTitle>
          <DialogContent dividers>
            {viewDetailsDialog.appointment && (
              <Grid container spacing={3}>
                {/* Customer Information */}
                <Grid item xs={12} md={6}>
                  <Card variant="outlined" sx={{ height: '100%' }}>
                    <CardContent>
                      <Box display="flex" alignItems="center" gap={1} mb={2}>
                        <Person color="primary" />
                        <Typography variant="h6" fontWeight={600}>
                          Customer Information
                        </Typography>
                      </Box>
                      <Box>
                        {viewDetailsDialog.appointment.guestCustomer && (
                          <Chip label="Walk-in Customer" size="small" color="info" sx={{ mb: 2 }} />
                        )}
                        
                        <Typography variant="body2" color="text.secondary" gutterBottom>
                          Name
                        </Typography>
                        <Typography variant="body1" fontWeight={500} mb={2}>
                          {viewDetailsDialog.appointment.guestCustomer?.name || 
                           (viewDetailsDialog.appointment.customer?.firstName 
                             ? `${viewDetailsDialog.appointment.customer.firstName} ${viewDetailsDialog.appointment.customer.lastName || ''}` 
                             : 'N/A')}
                        </Typography>
                        
                        <Typography variant="body2" color="text.secondary" gutterBottom>
                          Email
                        </Typography>
                        <Typography variant="body1" fontWeight={500} mb={2}>
                          {viewDetailsDialog.appointment.guestCustomer?.email || 
                           viewDetailsDialog.appointment.customer?.email || 
                           'Not provided'}
                        </Typography>
                        
                        <Typography variant="body2" color="text.secondary" gutterBottom>
                          Phone
                        </Typography>
                        <Typography variant="body1" fontWeight={500}>
                          {viewDetailsDialog.appointment.guestCustomer?.phone || 
                           viewDetailsDialog.appointment.customer?.phone || 
                           'Not provided'}
                        </Typography>
                      </Box>
                    </CardContent>
                  </Card>
                </Grid>

                {/* Vehicle Information */}
                <Grid item xs={12} md={6}>
                  <Card variant="outlined" sx={{ height: '100%' }}>
                    <CardContent>
                      <Box display="flex" alignItems="center" gap={1} mb={2}>
                        <DirectionsCar color="primary" />
                        <Typography variant="h6" fontWeight={600}>
                          Vehicle Information
                        </Typography>
                      </Box>
                      <Box>
                        <Typography variant="body2" color="text.secondary" gutterBottom>
                          Make & Model
                        </Typography>
                        <Typography variant="body1" fontWeight={500} mb={2}>
                          {viewDetailsDialog.appointment.vehicle?.make || 'N/A'} {viewDetailsDialog.appointment.vehicle?.model || ''}
                        </Typography>
                        
                        <Typography variant="body2" color="text.secondary" gutterBottom>
                          Year
                        </Typography>
                        <Typography variant="body1" fontWeight={500} mb={2}>
                          {viewDetailsDialog.appointment.vehicle?.year || 'N/A'}
                        </Typography>
                        
                        <Typography variant="body2" color="text.secondary" gutterBottom>
                          License Plate
                        </Typography>
                        <Typography variant="body1" fontWeight={500}>
                          {viewDetailsDialog.appointment.vehicle?.licensePlate || 'N/A'}
                        </Typography>
                      </Box>
                    </CardContent>
                  </Card>
                </Grid>

                {/* Appointment Schedule */}
                <Grid item xs={12} md={6}>
                  <Card variant="outlined" sx={{ height: '100%' }}>
                    <CardContent>
                      <Box display="flex" alignItems="center" gap={1} mb={2}>
                        <CalendarToday color="primary" />
                        <Typography variant="h6" fontWeight={600}>
                          Schedule Details
                        </Typography>
                      </Box>
                      <Box>
                        <Typography variant="body2" color="text.secondary" gutterBottom>
                          Date
                        </Typography>
                        <Typography variant="body1" fontWeight={500} mb={2}>
                          {viewDetailsDialog.appointment.appointmentDate?.toLocaleDateString('en-US', {
                            weekday: 'long',
                            year: 'numeric',
                            month: 'long',
                            day: 'numeric'
                          })}
                        </Typography>
                        
                        <Typography variant="body2" color="text.secondary" gutterBottom>
                          Time Slot
                        </Typography>
                        <Typography variant="body1" fontWeight={500} mb={2}>
                          {viewDetailsDialog.appointment.timeSlot || 'N/A'}
                        </Typography>
                        
                        <Typography variant="body2" color="text.secondary" gutterBottom>
                          Estimated Duration
                        </Typography>
                        <Typography variant="body1" fontWeight={500}>
                          {viewDetailsDialog.appointment.estimatedDuration || 60} minutes
                        </Typography>
                      </Box>
                    </CardContent>
                  </Card>
                </Grid>

                {/* Service Information */}
                <Grid item xs={12}>
                  <Card variant="outlined">
                    <CardContent>
                      <Box display="flex" alignItems="center" gap={1} mb={2}>
                        <Schedule color="primary" />
                        <Typography variant="h6" fontWeight={600}>
                          Service Information
                        </Typography>
                      </Box>
                      <Box>
                        <Typography variant="body2" color="text.secondary" gutterBottom>
                          Service Type
                        </Typography>
                        <Box mb={2}>
                          <Chip
                            label={viewDetailsDialog.appointment.serviceType}
                            color={getServiceTypeColor(viewDetailsDialog.appointment.serviceType)}
                            size="medium"
                          />
                        </Box>
                        
                        <Typography variant="body2" color="text.secondary" gutterBottom>
                          Description
                        </Typography>
                        <Typography variant="body1" fontWeight={500} paragraph>
                          {viewDetailsDialog.appointment.description || 'No description provided'}
                        </Typography>

                        {viewDetailsDialog.appointment.notes && (
                          <>
                            <Typography variant="body2" color="text.secondary" gutterBottom>
                              Additional Notes
                            </Typography>
                            <Typography variant="body1" fontWeight={500}>
                              {viewDetailsDialog.appointment.notes}
                            </Typography>
                          </>
                        )}
                      </Box>
                    </CardContent>
                  </Card>
                </Grid>

                {/* Appointment ID & Timestamps */}
                <Grid item xs={12}>
                  <Card variant="outlined" sx={{ backgroundColor: '#f9f9f9' }}>
                    <CardContent>
                      <Typography variant="body2" color="text.secondary" gutterBottom>
                        Appointment ID
                      </Typography>
                      <Typography variant="body2" fontFamily="monospace" mb={2}>
                        {viewDetailsDialog.appointment._id}
                      </Typography>
                      
                      <Grid container spacing={2}>
                        <Grid item xs={12} sm={6}>
                          <Typography variant="body2" color="text.secondary" gutterBottom>
                            Created At
                          </Typography>
                          <Typography variant="body2">
                            {viewDetailsDialog.appointment.createdAt 
                              ? new Date(viewDetailsDialog.appointment.createdAt).toLocaleString()
                              : 'N/A'}
                          </Typography>
                        </Grid>
                        <Grid item xs={12} sm={6}>
                          <Typography variant="body2" color="text.secondary" gutterBottom>
                            Last Updated
                          </Typography>
                          <Typography variant="body2">
                            {viewDetailsDialog.appointment.updatedAt 
                              ? new Date(viewDetailsDialog.appointment.updatedAt).toLocaleString()
                              : 'N/A'}
                          </Typography>
                        </Grid>
                      </Grid>
                    </CardContent>
                  </Card>
                </Grid>
              </Grid>
            )}
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setViewDetailsDialog({ open: false, appointment: null })}>
              Close
            </Button>
            {viewDetailsDialog.appointment && viewDetailsDialog.appointment.status !== 'Confirmed' && viewDetailsDialog.appointment.status !== 'Completed' && viewDetailsDialog.appointment.status !== 'Cancelled' && (
              <Button 
                variant="contained" 
                color="success"
                startIcon={<CheckCircle />}
                onClick={() => {
                  handleConfirmAppointment(viewDetailsDialog.appointment);
                  setViewDetailsDialog({ open: false, appointment: null });
                }}
              >
                Confirm Appointment
              </Button>
            )}
            {viewDetailsDialog.appointment && canCancelAppointment(viewDetailsDialog.appointment) && (
              <Button 
                variant="outlined" 
                color="error"
                startIcon={<Cancel />}
                onClick={() => {
                  setViewDetailsDialog({ open: false, appointment: null });
                  setCancelDialog({ open: true, appointment: viewDetailsDialog.appointment });
                }}
              >
                Cancel Appointment
              </Button>
            )}
          </DialogActions>
        </Dialog>
      </motion.div>
    </DashboardLayout>
  );
};

export default AppointmentsPage;
