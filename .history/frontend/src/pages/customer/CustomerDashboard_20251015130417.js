import React, { useState, useEffect } from "react";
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
} from "@mui/material";
import {
  DirectionsCar,
  Schedule,
  Assignment,
  AttachMoney,
  CheckCircle,
  Phone,
  Email,
  LocationOn,
  Add,
  Person,
  Info,
  Warning,
  Error,
} from "@mui/icons-material";
import { motion } from "framer-motion";
import CountUp from "react-countup";
import DashboardLayout from "../../components/layouts/DashboardLayout";
import { dashboardAPI, usersAPI } from "../../services/api";
import { useAuth } from "../../contexts/AuthContext";

const CustomerDashboard = () => {
  const theme = useTheme();
  const { user } = useAuth();
  const [dashboardData, setDashboardData] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState(0);
  const [error, setError] = useState(null);

  // Fetch dashboard data
  useEffect(() => {
    const fetchDashboardData = async () => {
      setLoading(true);
      setError(null);

      try {
        console.log("Fetching dashboard data for user:", user);

        // Fetch dashboard data and user profile separately with individual error handling
        let dashboardData = null;
        let profileData = null;

        // Fetch dashboard data (critical - must succeed)
        try {
          const dashboardResponse = await dashboardAPI.getCustomerDashboard();
          console.log("Dashboard response:", dashboardResponse.data);
          dashboardData = dashboardResponse.data;
          setDashboardData(dashboardData);
        } catch (dashErr) {
          console.error("Error fetching dashboard data:", dashErr);
          console.error("Dashboard error details:", dashErr.response?.data);
          // Only set error if dashboard data fails - this is critical
          setError("Failed to load dashboard data. Please try again.");
          setLoading(false);
          return; // Stop execution if dashboard fails
        }

        // Fetch user profile (non-critical, has fallback)
        try {
          const profileResponse = await usersAPI.getProfile();
          console.log("Profile response:", profileResponse.data);
          profileData = profileResponse.data;
          setUserProfile(profileData);
        } catch (profErr) {
          console.error("Error fetching profile data:", profErr);
          console.error("Profile error details:", profErr.response?.data);

          // Use user from AuthContext as fallback for profile
          if (user) {
            console.log("Using fallback user from AuthContext:", user);
            setUserProfile(user);
          } else {
            console.warn("No fallback user available from AuthContext");
          }
        }
      } catch (err) {
        console.error("Unexpected error in fetchDashboardData:", err);
        setError("Failed to load dashboard. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    if (user) {
      fetchDashboardData();
    }
  }, [user]);

  // Helper functions
  const getStatusColor = (status) => {
    const colors = {
      Pending: "warning",
      "In Progress": "info",
      Completed: "success",
      Delivered: "success",
      Scheduled: "primary",
      Confirmed: "success",
      Cancelled: "error",
    };
    return colors[status] || "default";
  };

  const getStatusIcon = (status) => {
    const icons = {
      Pending: <Warning />,
      "In Progress": <Info />,
      Completed: <CheckCircle />,
      Delivered: <CheckCircle />,
      Scheduled: <Schedule />,
      Confirmed: <CheckCircle />,
      Cancelled: <Error />,
    };
    return icons[status] || <Info />;
  };

  // Loading state
  if (loading) {
    return (
      <DashboardLayout title="Dashboard">
        <Box
          display="flex"
          justifyContent="center"
          alignItems="center"
          height="400px"
        >
          <LinearProgress sx={{ width: "50%" }} />
        </Box>
      </DashboardLayout>
    );
  }

  // Error state
  if (error) {
    return (
      <DashboardLayout title="Dashboard">
        <Box textAlign="center" py={4}>
          <Typography variant="h6" color="error" gutterBottom>
            {error}
          </Typography>
          <Button variant="contained" onClick={() => window.location.reload()}>
            Retry
          </Button>
        </Box>
      </DashboardLayout>
    );
  }

  // Data not available - Use fallback for profile
  const displayProfile = userProfile || user;

  if (!dashboardData) {
    return (
      <DashboardLayout title="Dashboard">
        <Box textAlign="center" py={4}>
          <Typography variant="h6" color="text.secondary">
            No dashboard data available
          </Typography>
        </Box>
      </DashboardLayout>
    );
  }

  const { overview, jobs, appointments, jobStatusCounts } = dashboardData;

  return (
    <DashboardLayout title="Dashboard">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        {/* Welcome Header */}
        <Box mb={4}>
          <Typography variant="h4" fontWeight={700} gutterBottom>
            Welcome back, {displayProfile?.firstName || "Customer"}!
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Here's what's happening with your vehicles and services
          </Typography>
        </Box>

        {/* Overview Cards */}
        <Grid container spacing={3} mb={4}>
          <Grid item xs={12} sm={6} md={3}>
            <motion.div
              whileHover={{ scale: 1.02 }}
              transition={{ type: "spring", stiffness: 300 }}
            >
              <Card
                sx={{
                  borderRadius: 3,
                  background: `linear-gradient(135deg, ${theme.palette.primary.main}, ${theme.palette.primary.dark})`,
                  color: "white",
                }}
              >
                <CardContent>
                  <Box display="flex" alignItems="center" gap={2}>
                    <Avatar sx={{ bgcolor: "rgba(255,255,255,0.2)" }}>
                      <Assignment />
                    </Avatar>
                    <Box>
                      <Typography variant="h4" fontWeight={700}>
                        <CountUp end={overview.totalJobs} duration={2} />
                      </Typography>
                      <Typography variant="body2" sx={{ opacity: 0.9 }}>
                        Total Jobs
                      </Typography>
                    </Box>
                  </Box>
                </CardContent>
              </Card>
            </motion.div>
          </Grid>

          <Grid item xs={12} sm={6} md={3}>
            <motion.div
              whileHover={{ scale: 1.02 }}
              transition={{ type: "spring", stiffness: 300 }}
            >
              <Card
                sx={{
                  borderRadius: 3,
                  background: `linear-gradient(135deg, ${theme.palette.info.main}, ${theme.palette.info.dark})`,
                  color: "white",
                }}
              >
                <CardContent>
                  <Box display="flex" alignItems="center" gap={2}>
                    <Avatar sx={{ bgcolor: "rgba(255,255,255,0.2)" }}>
                      <Schedule />
                    </Avatar>
                    <Box>
                      <Typography variant="h4" fontWeight={700}>
                        <CountUp
                          end={overview.totalAppointments}
                          duration={2}
                        />
                      </Typography>
                      <Typography variant="body2" sx={{ opacity: 0.9 }}>
                        Appointments
                      </Typography>
                    </Box>
                  </Box>
                </CardContent>
              </Card>
            </motion.div>
          </Grid>

          <Grid item xs={12} sm={6} md={3}>
            <motion.div
              whileHover={{ scale: 1.02 }}
              transition={{ type: "spring", stiffness: 300 }}
            >
              <Card
                sx={{
                  borderRadius: 3,
                  background: `linear-gradient(135deg, ${theme.palette.success.main}, ${theme.palette.success.dark})`,
                  color: "white",
                }}
              >
                <CardContent>
                  <Box display="flex" alignItems="center" gap={2}>
                    <Avatar sx={{ bgcolor: "rgba(255,255,255,0.2)" }}>
                      <DirectionsCar />
                    </Avatar>
                    <Box>
                      <Typography variant="h4" fontWeight={700}>
                        <CountUp end={overview.vehicleCount} duration={2} />
                      </Typography>
                      <Typography variant="body2" sx={{ opacity: 0.9 }}>
                        Vehicles
                      </Typography>
                    </Box>
                  </Box>
                </CardContent>
              </Card>
            </motion.div>
          </Grid>

          <Grid item xs={12} sm={6} md={3}>
            <motion.div
              whileHover={{ scale: 1.02 }}
              transition={{ type: "spring", stiffness: 300 }}
            >
              <Card
                sx={{
                  borderRadius: 3,
                  background: `linear-gradient(135deg, ${theme.palette.warning.main}, ${theme.palette.warning.dark})`,
                  color: "white",
                }}
              >
                <CardContent>
                  <Box display="flex" alignItems="center" gap={2}>
                    <Avatar sx={{ bgcolor: "rgba(255,255,255,0.2)" }}>
                      <AttachMoney />
                    </Avatar>
                    <Box>
                      <Typography variant="h4" fontWeight={700}>
                        LKR{" "}
                        <CountUp end={overview.totalSpending} duration={2} />
                      </Typography>
                      <Typography variant="body2" sx={{ opacity: 0.9 }}>
                        Total Spent
                      </Typography>
                    </Box>
                  </Box>
                </CardContent>
              </Card>
            </motion.div>
          </Grid>
        </Grid>

        {/* Main Content */}
        <Grid container spacing={3}>
          {/* Recent Jobs */}
          <Grid item xs={12} md={8}>
            <Card sx={{ borderRadius: 3, height: "fit-content" }}>
              <CardContent>
                <Box
                  display="flex"
                  justifyContent="space-between"
                  alignItems="center"
                  mb={3}
                >
                  <Typography variant="h6" fontWeight={600}>
                    Recent Jobs
                  </Typography>
                  <Button variant="outlined" size="small">
                    View All
                  </Button>
                </Box>

                {jobs && jobs.length > 0 ? (
                  <TableContainer>
                    <Table>
                      <TableHead>
                        <TableRow>
                          <TableCell>Job Number</TableCell>
                          <TableCell>Vehicle</TableCell>
                          <TableCell>Status</TableCell>
                          <TableCell>Employee</TableCell>
                          <TableCell>Date</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {jobs.slice(0, 5).map((job) => (
                          <TableRow key={job._id} hover>
                            <TableCell>
                              <Typography variant="subtitle2" fontWeight={600}>
                                {job.jobNumber}
                              </Typography>
                            </TableCell>
                            <TableCell>
                              <Box display="flex" alignItems="center" gap={1}>
                                <DirectionsCar
                                  fontSize="small"
                                  color="action"
                                />
                                <Typography variant="body2">
                                  {job.vehicle?.make} {job.vehicle?.model}
                                </Typography>
                              </Box>
                            </TableCell>
                            <TableCell>
                              <Chip
                                label={job.status}
                                color={getStatusColor(job.status)}
                                size="small"
                                icon={getStatusIcon(job.status)}
                              />
                            </TableCell>
                            <TableCell>
                              <Typography variant="body2">
                                {job.assignedEmployee?.firstName}{" "}
                                {job.assignedEmployee?.lastName}
                              </Typography>
                            </TableCell>
                            <TableCell>
                              <Typography
                                variant="body2"
                                color="text.secondary"
                              >
                                {new Date(job.createdAt).toLocaleDateString()}
                              </Typography>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </TableContainer>
                ) : (
                  <Box textAlign="center" py={4}>
                    <Assignment
                      sx={{ fontSize: 64, color: "text.secondary", mb: 2 }}
                    />
                    <Typography
                      variant="h6"
                      color="text.secondary"
                      gutterBottom
                    >
                      No jobs yet
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Your service history will appear here
                    </Typography>
                  </Box>
                )}
              </CardContent>
            </Card>
          </Grid>

          {/* Upcoming Appointments */}
          <Grid item xs={12} md={4}>
            <Card sx={{ borderRadius: 3, height: "fit-content" }}>
              <CardContent>
                <Box
                  display="flex"
                  justifyContent="space-between"
                  alignItems="center"
                  mb={3}
                >
                  <Typography variant="h6" fontWeight={600}>
                    Upcoming Appointments
                  </Typography>
                  <IconButton size="small">
                    <Add />
                  </IconButton>
                </Box>

                {appointments && appointments.length > 0 ? (
                  <Box>
                    {appointments.map((appointment) => (
                      <Box
                        key={appointment._id}
                        sx={{
                          p: 2,
                          mb: 2,
                          borderRadius: 2,
                          bgcolor: alpha(theme.palette.primary.main, 0.1),
                          border: `1px solid ${alpha(
                            theme.palette.primary.main,
                            0.2
                          )}`,
                        }}
                      >
                        <Box display="flex" alignItems="center" gap={2} mb={1}>
                          <Avatar
                            sx={{
                              bgcolor: "primary.main",
                              width: 32,
                              height: 32,
                            }}
                          >
                            <Schedule fontSize="small" />
                          </Avatar>
                          <Box flex={1}>
                            <Typography variant="subtitle2" fontWeight={600}>
                              {new Date(
                                appointment.appointmentDate
                              ).toLocaleDateString()}
                            </Typography>
                            <Typography
                              variant="caption"
                              color="text.secondary"
                            >
                              {appointment.timeSlot}
                            </Typography>
                          </Box>
                        </Box>
                        <Typography
                          variant="body2"
                          color="text.secondary"
                          mb={1}
                        >
                          {appointment.serviceType || appointment.description}
                        </Typography>
                        <Box display="flex" alignItems="center" gap={1}>
                          <DirectionsCar fontSize="small" color="action" />
                          <Typography variant="caption">
                            {appointment.vehicle?.make}{" "}
                            {appointment.vehicle?.model}
                          </Typography>
                        </Box>
                      </Box>
                    ))}
                  </Box>
                ) : (
                  <Box textAlign="center" py={4}>
                    <Schedule
                      sx={{ fontSize: 64, color: "text.secondary", mb: 2 }}
                    />
                    <Typography
                      variant="h6"
                      color="text.secondary"
                      gutterBottom
                    >
                      No upcoming appointments
                    </Typography>
                    <Typography variant="body2" color="text.secondary" mb={3}>
                      Schedule your next service
                    </Typography>
                    <Button variant="contained" startIcon={<Add />}>
                      Book Appointment
                    </Button>
                  </Box>
                )}
              </CardContent>
            </Card>
          </Grid>

          {/* Profile Information */}
          <Grid item xs={12} md={4}>
            <Card sx={{ borderRadius: 3 }}>
              <CardContent>
                <Box display="flex" alignItems="center" gap={2} mb={3}>
                  <Avatar
                    sx={{
                      width: 56,
                      height: 56,
                      bgcolor: "primary.main",
                      fontSize: 24,
                    }}
                  >
                    {displayProfile?.firstName?.[0] || "U"}
                    {displayProfile?.lastName?.[0] || "N"}
                  </Avatar>
                  <Box>
                    <Typography variant="h6" fontWeight={600}>
                      {displayProfile?.firstName || "Unknown"}{" "}
                      {displayProfile?.lastName || "User"}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {displayProfile?.role === "customer"
                        ? "Customer"
                        : displayProfile?.role || "User"}
                    </Typography>
                  </Box>
                </Box>

                <Box display="flex" alignItems="center" gap={2} mb={2}>
                  <Email fontSize="small" color="action" />
                  <Typography variant="body2">
                    {displayProfile?.email || "No email available"}
                  </Typography>
                </Box>

                {displayProfile?.phone && (
                  <Box display="flex" alignItems="center" gap={2} mb={2}>
                    <Phone fontSize="small" color="action" />
                    <Typography variant="body2">
                      {displayProfile.phone}
                    </Typography>
                  </Box>
                )}

                {displayProfile?.address &&
                  (displayProfile.address.city ||
                    displayProfile.address.country) && (
                    <Box display="flex" alignItems="center" gap={2} mb={2}>
                      <LocationOn fontSize="small" color="action" />
                      <Typography variant="body2">
                        {displayProfile.address.city &&
                        displayProfile.address.country
                          ? `${displayProfile.address.city}, ${displayProfile.address.country}`
                          : displayProfile.address.city ||
                            displayProfile.address.country ||
                            "No address"}
                      </Typography>
                    </Box>
                  )}

                {displayProfile?.address?.street && (
                  <Box display="flex" alignItems="start" gap={2}>
                    <LocationOn
                      fontSize="small"
                      color="action"
                      sx={{ mt: 0.5 }}
                    />
                    <Typography variant="body2">
                      {displayProfile.address.street}
                      {displayProfile.address.zipCode &&
                        `, ${displayProfile.address.zipCode}`}
                    </Typography>
                  </Box>
                )}

                <Box mt={3}>
                  <Button
                    variant="outlined"
                    fullWidth
                    startIcon={<Person />}
                    href="/profile"
                  >
                    Edit Profile
                  </Button>
                </Box>
              </CardContent>
            </Card>
          </Grid>

          {/* Job Status Distribution */}
          <Grid item xs={12} md={8}>
            <Card sx={{ borderRadius: 3 }}>
              <CardContent>
                <Typography variant="h6" fontWeight={600} mb={3}>
                  Job Status Overview
                </Typography>

                {jobStatusCounts && jobStatusCounts.length > 0 ? (
                  <Grid container spacing={2}>
                    {jobStatusCounts.map((statusData) => (
                      <Grid item xs={6} sm={3} key={statusData._id}>
                        <Box
                          sx={{
                            p: 2,
                            borderRadius: 2,
                            bgcolor: alpha(
                              theme.palette[getStatusColor(statusData._id)]
                                ?.main || theme.palette.grey[500],
                              0.1
                            ),
                            textAlign: "center",
                          }}
                        >
                          <Typography
                            variant="h5"
                            fontWeight={700}
                            color={getStatusColor(statusData._id) + ".main"}
                          >
                            {statusData.count}
                          </Typography>
                          <Typography variant="body2" color="text.secondary">
                            {statusData._id}
                          </Typography>
                        </Box>
                      </Grid>
                    ))}
                  </Grid>
                ) : (
                  <Typography
                    variant="body2"
                    color="text.secondary"
                    textAlign="center"
                  >
                    No job status data available
                  </Typography>
                )}
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      </motion.div>
    </DashboardLayout>
  );
};

export default CustomerDashboard;
