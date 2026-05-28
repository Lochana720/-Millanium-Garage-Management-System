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
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Alert,
  IconButton,
  Tooltip,
  CircularProgress
} from '@mui/material';
import {
  Add,
  Schedule,
  DirectionsCar,
  CalendarToday,
  Clear,
  AccessTime,
  Refresh,
  Visibility,
  Person,
  Engineering
} from '@mui/icons-material';
import { motion } from 'framer-motion';
import DashboardLayout from '../../components/layouts/DashboardLayout';
import Calendar from 'react-calendar';
import { appointmentsAPI, usersAPI } from '../../services/api';

const CustomerAppointmentsPage = () => {
  const [appointments, setAppointments] = useState([]);
  const [userVehicles, setUserVehicles] = useState([]);
  const [openDialog, setOpenDialog] = useState(false);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [selectedTime, setSelectedTime] = useState('');
  const [selectedVehicle, setSelectedVehicle] = useState('');
  const [serviceType, setServiceType] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [availableSlots, setAvailableSlots] = useState([]);
  const [showVehicleAlert, setShowVehicleAlert] = useState(false);
  const [refreshMessage, setRefreshMessage] = useState('');
  const [cancelDialog, setCancelDialog] = useState({ open: false, appointment: null });
  const [cancelling, setCancelling] = useState(false);
  const [activeView, setActiveView] = useState('upcoming'); // 'all', 'upcoming', 'confirmed', 'cancelled'
  const [viewDetailsDialog, setViewDetailsDialog] = useState({ open: false, appointment: null });

  // Fetch appointments and user profile data
  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        setError(null);
        
        const [appointmentsResponse, profileResponse] = await Promise.all([
          appointmentsAPI.getCustomerAppointments(),
          usersAPI.getProfile()
        ]);
        
        setAppointments(appointmentsResponse.data.map(appointment => ({
          ...appointment,
          appointmentDate: new Date(appointment.appointmentDate)
        })));
        
        console.log('=== INITIAL LOAD DEBUG ===');
        console.log('Raw profile response:', profileResponse);
        console.log('Profile response data:', profileResponse.data);
        console.log('Profile user object:', profileResponse.data.user);
        console.log('Initial vehicles loaded:', profileResponse.data.user?.vehicles);
        console.log('Vehicle array length:', profileResponse.data.user?.vehicles?.length);
        console.log('Vehicle array is array?', Array.isArray(profileResponse.data.user?.vehicles));
        
        // Log each vehicle individually
        if (profileResponse.data.user?.vehicles) {
          profileResponse.data.user.vehicles.forEach((vehicle, index) => {
            console.log(`Vehicle ${index}:`, vehicle);
            console.log(`Vehicle ${index} ID:`, vehicle._id || vehicle.id);
            console.log(`Vehicle ${index} details:`, {
              make: vehicle.make,
              model: vehicle.model,
              licensePlate: vehicle.licensePlate,
              year: vehicle.year
            });
          });
        } else {
          console.log('No vehicles found in user object');
        }
        
        setUserVehicles(profileResponse.data.user?.vehicles || []);
        
        // Auto-select first vehicle if user has only one vehicle
        if (profileResponse.data.user?.vehicles && profileResponse.data.user.vehicles.length === 1) {
          const vehicleId = profileResponse.data.user.vehicles[0]._id || profileResponse.data.user.vehicles[0].id;
          console.log('Auto-selecting vehicle:', vehicleId);
          setSelectedVehicle(vehicleId);
        }
      } catch (err) {
        console.error('Error fetching data:', err);
        setError('Failed to load appointments. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  // Fetch available time slots when date changes
  useEffect(() => {
    const fetchAvailableSlots = async () => {
      if (selectedDate) {
        try {
          const response = await appointmentsAPI.getAvailableSlots(selectedDate.toISOString().split('T')[0]);
          setAvailableSlots(response.data || []);
        } catch (err) {
          console.error('Error fetching available slots:', err);
          setAvailableSlots([]);
        }
      }
    };

    if (openDialog) {
      fetchAvailableSlots();
    }
  }, [selectedDate, openDialog]);

  // Reference availableSlots so eslint doesn't flag it as unused and for optional debug
  useEffect(() => {
    if (availableSlots && availableSlots.length > 0) {
      // Keep this lightweight and non-intrusive; useful for debugging during development
      console.debug('Available slots for selected date:', availableSlots.length);
    }
  }, [availableSlots]);

  // Refresh user vehicles when dialog opens
  useEffect(() => {
    const refreshVehicles = async () => {
      if (openDialog) {
        try {
          console.log('Dialog opened - refreshing vehicles...');
          const profileResponse = await usersAPI.getProfile();
          console.log('Dialog refresh - Profile response:', profileResponse.data);
          console.log('Dialog refresh - Profile user object:', profileResponse.data.user);
          console.log('Dialog refresh - Vehicles:', profileResponse.data.user?.vehicles);
          console.log('Dialog refresh - Vehicle array length:', profileResponse.data.user?.vehicles?.length);
          
          // Log each vehicle individually
          if (profileResponse.data.user?.vehicles) {
            profileResponse.data.user.vehicles.forEach((vehicle, index) => {
              console.log(`Dialog refresh - Vehicle ${index}:`, vehicle);
              console.log(`Dialog refresh - Vehicle ${index} ID:`, vehicle._id || vehicle.id);
            });
          }
          
          setUserVehicles(profileResponse.data.user?.vehicles || []);
          
          // Auto-select first vehicle if user has only one vehicle and none is selected
          if (profileResponse.data.user?.vehicles && profileResponse.data.user.vehicles.length === 1 && !selectedVehicle) {
            const vehicleId = profileResponse.data.user.vehicles[0]._id || profileResponse.data.user.vehicles[0].id;
            console.log('Dialog refresh - Auto-selecting vehicle:', vehicleId);
            setSelectedVehicle(vehicleId);
          }
        } catch (err) {
          console.error('Dialog refresh - Error refreshing vehicles:', err);
        }
      }
    };

    refreshVehicles();
  }, [openDialog, selectedVehicle]);


  // Manual vehicle refresh function
  const refreshVehicles = async () => {
    try {
      console.log('Manually refreshing vehicles...');
      setRefreshMessage('Refreshing vehicles...');
      const profileResponse = await usersAPI.getProfile();
      console.log('Manual refresh - Profile response:', profileResponse.data);
      console.log('Manual refresh - Profile user object:', profileResponse.data.user);
      console.log('Manual refresh - Vehicles:', profileResponse.data.user?.vehicles);
      console.log('Manual refresh - Vehicle array length:', profileResponse.data.user?.vehicles?.length);
      
      // Log each vehicle individually
      if (profileResponse.data.user?.vehicles) {
        profileResponse.data.user.vehicles.forEach((vehicle, index) => {
          console.log(`Manual refresh - Vehicle ${index}:`, vehicle);
          console.log(`Manual refresh - Vehicle ${index} ID:`, vehicle._id || vehicle.id);
        });
      }
      
      setUserVehicles(profileResponse.data.user?.vehicles || []);
      
      const vehicleCount = profileResponse.data.user?.vehicles?.length || 0;
      setRefreshMessage(`Found ${vehicleCount} vehicle(s) in your profile`);
      
      // Auto-select first vehicle if user has only one vehicle and none is selected
      if (profileResponse.data.user?.vehicles && profileResponse.data.user.vehicles.length === 1 && !selectedVehicle) {
        const vehicleId = profileResponse.data.user.vehicles[0]._id || profileResponse.data.user.vehicles[0].id;
        console.log('Auto-selecting vehicle on manual refresh:', vehicleId);
        setSelectedVehicle(vehicleId);
      }
      
      // Clear message after 3 seconds
      setTimeout(() => setRefreshMessage(''), 3000);
    } catch (err) {
      console.error('Error refreshing vehicles:', err);
      setError('Failed to refresh vehicles. Please try again.');
      setRefreshMessage('');
    }
  };

  // Available time slots - matching backend validation
  const timeSlots = [
    '09:00', '10:00', '11:00', '12:00',
    '13:00', '14:00', '15:00', '16:00', '17:00'
  ];

  const serviceTypes = [
    'Oil Change',
    'Brake Service',
    'Engine Repair',
    'Engine Diagnostic',
    'Tire Service',
    'Maintenance',
    'General Maintenance',
    'Inspection',
    'Transmission',
    'Electrical',
    'Body Work',
    'Diagnostics',
    'Consultation',
    'Repair',
    'Other'
  ];

  // Filter appointments based on active view
  const getFilteredAppointments = () => {
    const now = new Date();
    switch (activeView) {
      case 'all':
        return appointments;
      case 'upcoming':
        return appointments.filter(apt => 
          apt.status === 'Scheduled' && 
          new Date(apt.appointmentDate) >= now
        );
      case 'confirmed':
        return appointments.filter(apt => apt.status === 'Confirmed');
      case 'cancelled':
        return appointments.filter(apt => apt.status === 'Cancelled');
      default:
        return appointments.filter(apt => 
          apt.status === 'Scheduled' && 
          new Date(apt.appointmentDate) >= now
        );
    }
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

  const handleBookAppointment = async () => {
    try {
      // Validate required fields
      if (!selectedTime || !selectedVehicle || !serviceType) {
        setError('Please fill in all required fields.');
        return;
      }

      // Find the selected vehicle from userVehicles
      const selectedVehicleData = userVehicles.find(vehicle => {
        const vehicleId = vehicle._id || vehicle.id;
        return vehicleId === selectedVehicle;
      });
      
      if (!selectedVehicleData) {
        console.log('Available vehicles:', userVehicles);
        console.log('Selected vehicle ID:', selectedVehicle);
        setError('Selected vehicle not found. Please refresh the vehicle list and try again.');
        return;
      }

      console.log('Selected vehicle data:', selectedVehicleData);

      const appointmentData = {
        appointmentDate: selectedDate.toISOString(),
        timeSlot: selectedTime,
        vehicle: {
          make: selectedVehicleData.make,
          model: selectedVehicleData.model,
          year: selectedVehicleData.year,
          licensePlate: selectedVehicleData.licensePlate,
          vin: selectedVehicleData.vin || '',
          color: selectedVehicleData.color || '',
          mileage: selectedVehicleData.mileage || 0
        },
        serviceType,
        description: description || 'No additional description provided.',
        priority: 'Medium',
        estimatedDuration: 60
      };

      console.log('Booking appointment with data:', appointmentData);

      const response = await appointmentsAPI.createAppointment(appointmentData);
      
      // Refresh appointments list
      const appointmentsResponse = await appointmentsAPI.getCustomerAppointments();
      setAppointments(appointmentsResponse.data.map(appointment => ({
        ...appointment,
        appointmentDate: new Date(appointment.appointmentDate)
      })));
      
      setOpenDialog(false);
      // Reset form
      setSelectedTime('');
      setSelectedVehicle('');
      setServiceType('');
      setDescription('');
      setError(null);
      
      console.log('Appointment booked successfully:', response.data);
    } catch (err) {
      console.error('Error booking appointment:', err);
      const errorMessage = err.response?.data?.message || 'Failed to book appointment. Please try again.';
      setError(errorMessage);
    }
  };

  // Cancel appointment function
  const handleCancelAppointment = async () => {
    try {
      setCancelling(true);
      
      await appointmentsAPI.deleteAppointment(cancelDialog.appointment._id);
      
      // Refresh appointments list
      const appointmentsResponse = await appointmentsAPI.getCustomerAppointments();
      setAppointments(appointmentsResponse.data.map(appointment => ({
        ...appointment,
        appointmentDate: new Date(appointment.appointmentDate)
      })));
      
      setCancelDialog({ open: false, appointment: null });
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

  // Check if appointment can be cancelled (not completed or already cancelled)
  const canCancelAppointment = (appointment) => {
    return !['Completed', 'Cancelled'].includes(appointment.status);
  };

  const isDateAvailable = (date) => {
    // Simple logic: disable past dates and weekends
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const isWeekend = date.getDay() === 0 || date.getDay() === 6;
    return date >= today && !isWeekend;
  };

  if (loading) {
    return (
      <DashboardLayout title="My Appointments">
        <Box display="flex" justifyContent="center" alignItems="center" height="400px">
          <LinearProgress sx={{ width: '50%' }} />
        </Box>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="My Appointments">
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
            My Appointments
          </Typography>
          <Button
            variant="contained"
            startIcon={<Add />}
            onClick={() => {
              if (userVehicles.length === 0) {
                setShowVehicleAlert(true);
              } else {
                setOpenDialog(true);
              }
            }}
            sx={{ borderRadius: 2 }}
          >
            Book Appointment
          </Button>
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
                border: activeView === 'upcoming' ? 2 : 0,
                borderColor: activeView === 'upcoming' ? 'info.main' : 'transparent'
              }}
              onClick={() => setActiveView('upcoming')}
            >
              <CardContent>
                <Box display="flex" alignItems="center" gap={2}>
                  <Avatar sx={{ bgcolor: 'info.main' }}>
                    <Schedule />
                  </Avatar>
                  <Box>
                    <Typography variant="h4" fontWeight={700}>
                      {appointments.filter(apt => 
                        apt.status === 'Scheduled' && 
                        new Date(apt.appointmentDate) >= new Date()
                      ).length}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Upcoming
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
                    <Clear />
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
            {activeView === 'upcoming' && 'Upcoming Appointments'}
            {activeView === 'confirmed' && 'Confirmed Appointments'}
            {activeView === 'cancelled' && 'Cancelled Appointments'}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {getFilteredAppointments().length} appointment(s) found
          </Typography>
        </Box>

        <Grid container spacing={3}>
          {/* Calendar View */}
          <Grid item xs={12} md={5}>
            <Card sx={{ borderRadius: 3 }}>
              <CardContent>
                <Typography variant="h6" fontWeight={600} mb={2}>
                  Available Dates
                </Typography>
                <Calendar
                  onChange={setSelectedDate}
                  value={selectedDate}
                  minDate={new Date()}
                  tileDisabled={({ date }) => !isDateAvailable(date)}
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
                <Alert severity="info" sx={{ mt: 2 }}>
                  Weekends are not available. Maximum 3 appointments per hour.
                </Alert>
              </CardContent>
            </Card>
          </Grid>

          {/* Appointments List */}
          <Grid item xs={12} md={7}>
            <Card sx={{ borderRadius: 3 }}>
              <CardContent>
                <Typography variant="h6" fontWeight={600} mb={3}>
                  {activeView === 'all' && 'All Appointments'}
                  {activeView === 'upcoming' && 'Upcoming Appointments'}
                  {activeView === 'confirmed' && 'Confirmed Appointments'}
                  {activeView === 'cancelled' && 'Cancelled Appointments'}
                </Typography>

                {getFilteredAppointments().length === 0 ? (
                  <Box textAlign="center" py={4}>
                    <Schedule sx={{ fontSize: 64, color: 'text.secondary', mb: 2 }} />
                    <Typography variant="h6" color="text.secondary" gutterBottom>
                      {activeView === 'all' && 'No appointments found'}
                      {activeView === 'upcoming' && 'No upcoming appointments'}
                      {activeView === 'confirmed' && 'No confirmed appointments'}
                      {activeView === 'cancelled' && 'No cancelled appointments'}
                    </Typography>
                    <Typography variant="body2" color="text.secondary" mb={3}>
                      {activeView === 'cancelled' 
                        ? 'You have no cancelled appointments' 
                        : 'Book an appointment to get started'
                      }
                    </Typography>
                    {activeView !== 'cancelled' && (
                      <Button
                        variant="contained"
                        startIcon={<Add />}
                        onClick={() => setOpenDialog(true)}
                      >
                        Book Appointment
                      </Button>
                    )}
                  </Box>
                ) : (
                  getFilteredAppointments().map((appointment) => (
                    <Card
                      key={appointment._id}
                      sx={{
                        mb: 2,
                        border: '1px solid #f0f0f0',
                        borderRadius: 2,
                        background: appointment.status === 'Cancelled' 
                          ? 'linear-gradient(135deg, #ffebee 0%, #ffffff 100%)'
                          : 'linear-gradient(135deg, #f8f9fa 0%, #ffffff 100%)',
                        opacity: appointment.status === 'Cancelled' ? 0.7 : 1
                      }}
                    >
                      <CardContent>
                        <Box display="flex" justifyContent="between" alignItems="start" mb={2}>
                          <Box flex={1}>
                            <Box display="flex" alignItems="center" gap={1} mb={1}>
                              <CalendarToday fontSize="small" color="primary" />
                              <Typography variant="h6" fontWeight={600}>
                                {appointment.appointmentDate.toLocaleDateString()}
                              </Typography>
                              <Chip
                                label={appointment.status}
                                color={getStatusColor(appointment.status)}
                                size="small"
                              />
                            </Box>
                            <Box display="flex" alignItems="center" gap={1} mb={1}>
                              <AccessTime fontSize="small" color="action" />
                              <Typography variant="body2" color="text.secondary">
                                {appointment.timeSlot}
                              </Typography>
                            </Box>
                            <Box display="flex" alignItems="center" gap={1} mb={2}>
                              <DirectionsCar fontSize="small" color="action" />
                              <Typography variant="body2">
                                {appointment.vehicle.make} {appointment.vehicle.model} ({appointment.vehicle.licensePlate})
                              </Typography>
                            </Box>
                          </Box>
                        </Box>

                        <Typography variant="body1" mb={2}>
                          <strong>Service:</strong> {appointment.serviceType}
                        </Typography>
                        <Typography variant="body2" color="text.secondary" mb={2}>
                          {appointment.description}
                        </Typography>

                        {appointment.status === 'Cancelled' && (
                          <Alert severity="info" sx={{ mb: 2 }}>
                            This appointment has been cancelled.
                          </Alert>
                        )}

                        <Box display="flex" alignItems="center" gap={1} pt={2} borderTop="1px solid #f0f0f0">
                          <Avatar sx={{ width: 24, height: 24, fontSize: 12 }}>
                            {appointment.assignedEmployee ? appointment.assignedEmployee.firstName[0] : 'U'}
                          </Avatar>
                          <Typography variant="body2" color="text.secondary" sx={{ flex: 1 }}>
                            Assigned to: {appointment.assignedEmployee 
                              ? `${appointment.assignedEmployee.firstName} ${appointment.assignedEmployee.lastName}`
                              : 'Unassigned'
                            }
                          </Typography>
                          <Button
                            variant="outlined"
                            color="primary"
                            size="small"
                            startIcon={<Visibility />}
                            onClick={() => setViewDetailsDialog({ open: true, appointment })}
                          >
                            View Details
                          </Button>
                          {canCancelAppointment(appointment) && (
                            <Button
                              variant="outlined"
                              color="error"
                              size="small"
                              startIcon={<Clear />}
                              onClick={() => setCancelDialog({ open: true, appointment })}
                            >
                              Cancel
                            </Button>
                          )}
                        </Box>
                      </CardContent>
                    </Card>
                  ))
                )}
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        {/* Book Appointment Dialog */}
        <Dialog open={openDialog} onClose={() => setOpenDialog(false)} maxWidth="sm" fullWidth>
          <DialogTitle>Book New Appointment</DialogTitle>
          <DialogContent>
            <Box sx={{ pt: 2 }}>
              <Grid container spacing={3}>
                <Grid item xs={12}>
                  <Typography variant="h6" gutterBottom>
                    Selected Date: {selectedDate.toLocaleDateString()}
                  </Typography>
                </Grid>
                
                <Grid item xs={12} sm={6}>
                  <FormControl fullWidth>
                    <InputLabel>Time Slot</InputLabel>
                    <Select
                      value={selectedTime}
                      label="Time Slot"
                      onChange={(e) => setSelectedTime(e.target.value)}
                    >
                      {timeSlots.map((time) => (
                        <MenuItem key={time} value={time}>
                          {time}
                        </MenuItem>
                      ))}
                    </Select>

                    {/* Validation: maximum 3 appointments per hour */}
                    {selectedTime && (() => {
                      // Count appointments for the same day and same time slot (exclude cancelled)
                      const count = appointments.filter(apt => {
                        try {
                          return apt.appointmentDate.toDateString() === selectedDate.toDateString() &&
                            apt.timeSlot === selectedTime &&
                            apt.status !== 'Cancelled';
                        } catch (e) {
                          return false;
                        }
                      }).length;

                      if (count >= 3) {
                        return (
                          <Typography variant="caption" color="error" sx={{ mt: 1, display: 'block' }}>
                            This time slot already has {count} appointment(s). Maximum 3 appointments allowed per hour — choose a different time.
                          </Typography>
                        );
                      }

                      // Otherwise do not show additional info (quiet UI)
                      return null;
                    })()}
                  </FormControl>
                </Grid>

                <Grid item xs={12} sm={6}>
                  <Box display="flex" alignItems="center" gap={1}>
                    <FormControl fullWidth>
                      <InputLabel>Vehicle</InputLabel>
                      <Select
                        value={selectedVehicle}
                        label="Vehicle"
                        onChange={(e) => setSelectedVehicle(e.target.value)}
                      >
                        {userVehicles.length === 0 ? (
                          <MenuItem disabled>
                            No vehicles in profile. Please add a vehicle to your profile first.
                          </MenuItem>
                        ) : (
                          userVehicles.map((vehicle) => {
                            const vehicleId = vehicle._id || vehicle.id;
                            const vehicleKey = vehicleId || `${vehicle.make}-${vehicle.model}-${vehicle.licensePlate}`;
                            return (
                              <MenuItem key={vehicleKey} value={vehicleId}>
                                {vehicle.make} {vehicle.model} ({vehicle.licensePlate})
                                {!vehicleId && (
                                  <Typography variant="caption" color="error" sx={{ ml: 1 }}>
                                    - No ID
                                  </Typography>
                                )}
                              </MenuItem>
                            );
                          })
                        )}
                      </Select>
                    </FormControl>
                    <Tooltip title="Refresh vehicles list">
                      <IconButton onClick={refreshVehicles} size="small">
                        <Refresh />
                      </IconButton>
                    </Tooltip>
                  </Box>
                  {userVehicles.length === 0 && (
                    <Typography variant="caption" color="error" sx={{ mt: 1, display: 'block' }}>
                      Please add a vehicle to your profile before booking an appointment.
                    </Typography>
                  )}
                  {userVehicles.length > 0 && (
                    <Typography variant="caption" color="success.main" sx={{ mt: 1, display: 'block' }}>
                      {userVehicles.length} vehicle(s) found in your profile
                    </Typography>
                  )}
                  {refreshMessage && (
                    <Typography variant="caption" color="info.main" sx={{ mt: 1, display: 'block' }}>
                      {refreshMessage}
                    </Typography>
                  )}
                </Grid>

                <Grid item xs={12}>
                  <FormControl fullWidth>
                    <InputLabel>Service Type</InputLabel>
                    <Select
                      value={serviceType}
                      label="Service Type"
                      onChange={(e) => setServiceType(e.target.value)}
                    >
                      {serviceTypes.map((type) => (
                        <MenuItem key={type} value={type}>
                          {type}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Grid>

                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    multiline
                    rows={3}
                    label="Description"
                    placeholder="Describe the service needed or any specific issues..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                  />
                </Grid>
              </Grid>
            </Box>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setOpenDialog(false)}>Cancel</Button>
            <Button
              variant="contained"
              onClick={async () => {
                // Re-check slot capacity right before booking to avoid race conditions
                if (!selectedTime || !selectedVehicle || !serviceType || userVehicles.length === 0) return;
                const currentCount = appointments.filter(apt => {
                  try {
                    return apt.appointmentDate.toDateString() === selectedDate.toDateString() &&
                      apt.timeSlot === selectedTime &&
                      apt.status !== 'Cancelled';
                  } catch (e) {
                    return false;
                  }
                }).length;
                if (currentCount >= 3) {
                  setError('Selected time slot is full (maximum 3 appointments per hour). Please pick another time.');
                  return;
                }

                await handleBookAppointment();
              }}
              disabled={!selectedTime || !selectedVehicle || !serviceType || userVehicles.length === 0 || (
                // disable if slot already full
                appointments.filter(apt => {
                  try {
                    return apt.appointmentDate.toDateString() === selectedDate.toDateString() &&
                      apt.timeSlot === selectedTime &&
                      apt.status !== 'Cancelled';
                  } catch (e) {
                    return false;
                  }
                }).length >= 3
              )}
            >
              Book Appointment
            </Button>
          </DialogActions>
        </Dialog>

        {/* No Vehicle Alert Dialog */}
        <Dialog open={showVehicleAlert} onClose={() => setShowVehicleAlert(false)} maxWidth="sm" fullWidth>
          <DialogTitle>No Vehicles Found</DialogTitle>
          <DialogContent>
            <Typography>
              You need to add a vehicle to your profile before you can book an appointment. 
              Please go to your profile page and add your vehicle information first.
            </Typography>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setShowVehicleAlert(false)}>
              Close
            </Button>
            <Button variant="contained" onClick={() => {
              setShowVehicleAlert(false);
              // You could navigate to profile page here
              // navigate('/profile');
            }}>
              Go to Profile
            </Button>
          </DialogActions>
        </Dialog>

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
              This action cannot be undone. Your appointment will be cancelled and the time slot will become available for other customers.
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
              startIcon={cancelling ? <CircularProgress size={16} /> : <Clear />}
            >
              {cancelling ? 'Cancelling...' : 'Cancel Appointment'}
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

                {/* Assigned Employee */}
                <Grid item xs={12}>
                  <Card variant="outlined">
                    <CardContent>
                      <Box display="flex" alignItems="center" gap={1} mb={2}>
                        <Engineering color="primary" />
                        <Typography variant="h6" fontWeight={600}>
                          Assigned Employee
                        </Typography>
                      </Box>
                      <Box display="flex" alignItems="center" gap={2}>
                        <Avatar sx={{ width: 56, height: 56, fontSize: 24 }}>
                          {viewDetailsDialog.appointment.assignedEmployee?.firstName?.[0] || 'U'}
                        </Avatar>
                        <Box>
                          <Typography variant="body1" fontWeight={500}>
                            {viewDetailsDialog.appointment.assignedEmployee?.firstName || 'Unassigned'} {viewDetailsDialog.appointment.assignedEmployee?.lastName || ''}
                          </Typography>
                          <Typography variant="body2" color="text.secondary">
                            {viewDetailsDialog.appointment.assignedEmployee?.email || 'Not assigned yet'}
                          </Typography>
                        </Box>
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
                            color="primary"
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
            {viewDetailsDialog.appointment && canCancelAppointment(viewDetailsDialog.appointment) && (
              <Button 
                variant="outlined" 
                color="error"
                startIcon={<Clear />}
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

export default CustomerAppointmentsPage;
