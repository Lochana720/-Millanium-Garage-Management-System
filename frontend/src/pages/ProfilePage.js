import React, { useState, useEffect } from "react";
import {
  Box,
  Typography,
  Card,
  CardContent,
  Grid,
  TextField,
  Button,
  Avatar,
  Divider,
  Chip,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Alert,
  CircularProgress,
} from "@mui/material";
import {
  Person,
  Email,
  Phone,
  LocationOn,
  DirectionsCar,
  Edit,
  Save,
  Cancel,
  Add,
  Delete,
  Security,
} from "@mui/icons-material";
import { motion } from "framer-motion";
import DashboardLayout from "../components/layouts/DashboardLayout";
import { useAuth } from "../contexts/AuthContext";
import { usersAPI } from "../services/api";

const ProfilePage = () => {
  const { user } = useAuth();
  const [editMode, setEditMode] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [profileData, setProfileData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    address: {
      street: "",
      city: "",
      zipCode: "",
      country: "",
    },
  });
  const [vehicles, setVehicles] = useState([]);
  const [openVehicleDialog, setOpenVehicleDialog] = useState(false);
  const [newVehicle, setNewVehicle] = useState({
    make: "",
    model: "",
    year: new Date().getFullYear(),
    licensePlate: "",
    mileage: 0,
  });
  const [openPasswordDialog, setOpenPasswordDialog] = useState(false);
  const [passwordData, setPasswordData] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  // Fetch user profile data
  useEffect(() => {
    const fetchProfile = async () => {
      try {
        setLoading(true);

        // Check if token exists
        const token =
          sessionStorage.getItem("token") || localStorage.getItem("token");
        console.log("Token exists:", !!token);
        console.log("Current user from context:", user);

        const response = await usersAPI.getProfile();
        console.log("Profile API response:", response);

        // Support both old format (direct) and new format (wrapped in user)
        const userData = response.data.user || response.data;

        console.log("Profile data received:", userData);
        console.log("Vehicles data:", userData.vehicles);

        setProfileData({
          firstName: userData.firstName || "",
          lastName: userData.lastName || "",
          email: userData.email || "",
          phone: userData.phone || "",
          address: {
            street: userData.address?.street || "",
            city: userData.address?.city || "",
            zipCode: userData.address?.zipCode || "",
            country: userData.address?.country || "",
          },
        });

        setVehicles(userData.vehicles || []);
        console.log("Vehicles set to state:", userData.vehicles || []);
      } catch (error) {
        console.error("Error fetching profile - Full error:", error);
        console.error("Error response:", error.response);
        console.error("Error status:", error.response?.status);
        console.error("Error data:", error.response?.data);

        const errorMessage =
          error.response?.data?.message ||
          error.message ||
          "Failed to load profile data";
        alert(`Failed to load profile data: ${errorMessage}`);
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [user]);

  const handleSaveProfile = async () => {
    try {
      setSaving(true);
      await usersAPI.updateProfile(profileData);
      setEditMode(false);
      alert("Profile updated successfully!");
    } catch (error) {
      console.error("Error updating profile:", error);
      alert("Failed to update profile. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const handleAddVehicle = async () => {
    try {
      // Ensure proper data types before sending
      const vehicleData = {
        make: newVehicle.make.trim(),
        model: newVehicle.model.trim(),
        year: parseInt(newVehicle.year),
        licensePlate: newVehicle.licensePlate.trim(),
        mileage: parseInt(newVehicle.mileage) || 0,
      };

      console.log("Adding vehicle:", vehicleData);
      const response = await usersAPI.addVehicle(vehicleData);
      console.log("Add vehicle response:", response);

      // Refresh profile data to get updated vehicles
      const profileResponse = await usersAPI.getProfile();
      console.log(
        "Updated profile after adding vehicle:",
        profileResponse.data.user
      );
      setVehicles(profileResponse.data.user.vehicles || []);

      setNewVehicle({
        make: "",
        model: "",
        year: new Date().getFullYear(),
        licensePlate: "",
        mileage: 0,
      });
      setOpenVehicleDialog(false);
      alert("Vehicle added successfully!");
    } catch (error) {
      console.error("Error adding vehicle:", error);
      const errorMessage =
        error.response?.data?.message ||
        error.message ||
        "Failed to add vehicle. Please try again.";
      alert(`Failed to add vehicle: ${errorMessage}`);
    }
  };

  const handleDeleteVehicle = async (vehicleId) => {
    if (window.confirm("Are you sure you want to delete this vehicle?")) {
      try {
        console.log("Deleting vehicle with ID:", vehicleId);
        const response = await usersAPI.deleteVehicle(vehicleId);
        console.log("Delete vehicle response:", response);

        // Refresh profile data to get updated vehicles
        const profileResponse = await usersAPI.getProfile();
        console.log(
          "Updated profile after deleting vehicle:",
          profileResponse.data.user
        );
        setVehicles(profileResponse.data.user.vehicles || []);

        alert("Vehicle deleted successfully!");
      } catch (error) {
        console.error("Error deleting vehicle:", error);
        alert("Failed to delete vehicle. Please try again.");
      }
    }
  };

  const handleChangePassword = async () => {
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      alert("Passwords do not match");
      return;
    }

    try {
      await usersAPI.changePassword({
        currentPassword: passwordData.currentPassword,
        newPassword: passwordData.newPassword,
      });

      setPasswordData({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });
      setOpenPasswordDialog(false);
      alert("Password changed successfully!");
    } catch (error) {
      console.error("Error changing password:", error);
      const errorMessage =
        error.response?.data?.message ||
        "Failed to change password. Please try again.";
      alert(errorMessage);
    }
  };

  if (loading) {
    return (
      <DashboardLayout title="Profile">
        <Box
          display="flex"
          justifyContent="center"
          alignItems="center"
          height="400px"
        >
          <CircularProgress />
        </Box>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="Profile">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        {/* Header */}
        <Box
          display="flex"
          justifyContent="space-between"
          alignItems="center"
          mb={4}
        >
          <Typography variant="h4" fontWeight={700}>
            My Profile
          </Typography>
          <Box display="flex" gap={2}>
            <Button
              variant="outlined"
              startIcon={<Security />}
              onClick={() => setOpenPasswordDialog(true)}
            >
              Change Password
            </Button>
            {!editMode ? (
              <Button
                variant="contained"
                startIcon={<Edit />}
                onClick={() => setEditMode(true)}
              >
                Edit Profile
              </Button>
            ) : (
              <Box display="flex" gap={1}>
                <Button
                  variant="outlined"
                  startIcon={<Cancel />}
                  onClick={() => setEditMode(false)}
                >
                  Cancel
                </Button>
                <Button
                  variant="contained"
                  startIcon={<Save />}
                  onClick={handleSaveProfile}
                  disabled={saving}
                >
                  {saving ? "Saving..." : "Save Changes"}
                </Button>
              </Box>
            )}
          </Box>
        </Box>

        <Grid container spacing={3}>
          {/* Personal Information */}
          <Grid item xs={12} md={8}>
            <Card sx={{ borderRadius: 3, mb: 3 }}>
              <CardContent sx={{ p: 4 }}>
                <Typography variant="h6" fontWeight={600} mb={3}>
                  Personal Information
                </Typography>

                <Grid container spacing={3}>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      fullWidth
                      label="First Name"
                      value={profileData.firstName}
                      onChange={(e) =>
                        setProfileData({
                          ...profileData,
                          firstName: e.target.value,
                        })
                      }
                      disabled={!editMode}
                    />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      fullWidth
                      label="Last Name"
                      value={profileData.lastName}
                      onChange={(e) =>
                        setProfileData({
                          ...profileData,
                          lastName: e.target.value,
                        })
                      }
                      disabled={!editMode}
                    />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      fullWidth
                      label="Email"
                      type="email"
                      value={profileData.email}
                      onChange={(e) =>
                        setProfileData({
                          ...profileData,
                          email: e.target.value,
                        })
                      }
                      disabled={!editMode}
                    />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      fullWidth
                      label="Phone"
                      value={profileData.phone}
                      onChange={(e) =>
                        setProfileData({
                          ...profileData,
                          phone: e.target.value,
                        })
                      }
                      disabled={!editMode}
                    />
                  </Grid>
                </Grid>

                <Divider sx={{ my: 3 }} />

                <Typography variant="h6" fontWeight={600} mb={3}>
                  Address Information
                </Typography>

                <Grid container spacing={3}>
                  <Grid item xs={12}>
                    <TextField
                      fullWidth
                      label="Street Address"
                      value={profileData.address.street}
                      onChange={(e) =>
                        setProfileData({
                          ...profileData,
                          address: {
                            ...profileData.address,
                            street: e.target.value,
                          },
                        })
                      }
                      disabled={!editMode}
                    />
                  </Grid>
                  <Grid item xs={12} sm={4}>
                    <TextField
                      fullWidth
                      label="City"
                      value={profileData.address.city}
                      onChange={(e) =>
                        setProfileData({
                          ...profileData,
                          address: {
                            ...profileData.address,
                            city: e.target.value,
                          },
                        })
                      }
                      disabled={!editMode}
                    />
                  </Grid>
                  <Grid item xs={12} sm={4}>
                    <TextField
                      fullWidth
                      label="ZIP Code"
                      value={profileData.address.zipCode}
                      onChange={(e) =>
                        setProfileData({
                          ...profileData,
                          address: {
                            ...profileData.address,
                            zipCode: e.target.value,
                          },
                        })
                      }
                      disabled={!editMode}
                    />
                  </Grid>
                  <Grid item xs={12} sm={4}>
                    <TextField
                      fullWidth
                      label="Country"
                      value={profileData.address.country}
                      onChange={(e) =>
                        setProfileData({
                          ...profileData,
                          address: {
                            ...profileData.address,
                            country: e.target.value,
                          },
                        })
                      }
                      disabled={!editMode}
                    />
                  </Grid>
                </Grid>
              </CardContent>
            </Card>
          </Grid>

          {/* Profile Summary */}
          <Grid item xs={12} md={4}>
            <Card sx={{ borderRadius: 3, mb: 3 }}>
              <CardContent sx={{ textAlign: "center", p: 4 }}>
                <Avatar
                  sx={{
                    width: 80,
                    height: 80,
                    mx: "auto",
                    mb: 2,
                    fontSize: 32,
                    bgcolor: "primary.main",
                  }}
                >
                  {profileData.firstName[0]}
                  {profileData.lastName[0]}
                </Avatar>
                <Typography variant="h5" fontWeight={700} gutterBottom>
                  {profileData.firstName} {profileData.lastName}
                </Typography>
                <Chip
                  label={user?.role === "admin" ? "Administrator" : "Customer"}
                  color="primary"
                  sx={{ mb: 2 }}
                />

                <List>
                  <ListItem>
                    <ListItemIcon>
                      <Email color="action" />
                    </ListItemIcon>
                    <ListItemText
                      primary="Email"
                      secondary={profileData.email}
                    />
                  </ListItem>
                  <ListItem>
                    <ListItemIcon>
                      <Phone color="action" />
                    </ListItemIcon>
                    <ListItemText
                      primary="Phone"
                      secondary={profileData.phone}
                    />
                  </ListItem>
                  <ListItem>
                    <ListItemIcon>
                      <LocationOn color="action" />
                    </ListItemIcon>
                    <ListItemText
                      primary="Location"
                      secondary={`${profileData.address.city}, ${profileData.address.country}`}
                    />
                  </ListItem>
                </List>
              </CardContent>
            </Card>
          </Grid>

          {/* Vehicles Section */}
          {user?.role === "customer" && (
            <Grid item xs={12}>
              <Card sx={{ borderRadius: 3 }}>
                <CardContent sx={{ p: 4 }}>
                  <Box
                    display="flex"
                    justifyContent="space-between"
                    alignItems="center"
                    mb={3}
                  >
                    <Typography variant="h6" fontWeight={600}>
                      My Vehicles ({vehicles.length})
                    </Typography>
                    <Button
                      variant="contained"
                      startIcon={<Add />}
                      onClick={() => setOpenVehicleDialog(true)}
                    >
                      Add Vehicle
                    </Button>
                  </Box>

                  {console.log("Rendering vehicles:", vehicles)}

                  <Grid container spacing={3}>
                    {vehicles.map((vehicle, index) => (
                      <Grid
                        item
                        xs={12}
                        sm={6}
                        md={4}
                        key={vehicle._id || index}
                      >
                        <Card
                          sx={{ border: "1px solid #f0f0f0", borderRadius: 2 }}
                        >
                          <CardContent>
                            <Box
                              display="flex"
                              alignItems="center"
                              gap={2}
                              mb={2}
                            >
                              <Avatar sx={{ bgcolor: "secondary.main" }}>
                                <DirectionsCar />
                              </Avatar>
                              <Box flex={1}>
                                <Typography variant="h6" fontWeight={600}>
                                  {vehicle.make} {vehicle.model}
                                </Typography>
                                <Typography
                                  variant="caption"
                                  color="text.secondary"
                                >
                                  {vehicle.licensePlate} • {vehicle.year}
                                </Typography>
                              </Box>
                              <Button
                                size="small"
                                color="error"
                                onClick={() => handleDeleteVehicle(vehicle._id)}
                              >
                                <Delete fontSize="small" />
                              </Button>
                            </Box>
                            <Typography
                              variant="caption"
                              color="text.secondary"
                            >
                              Mileage: {vehicle.mileage?.toLocaleString()} km
                            </Typography>
                            <Typography
                              variant="caption"
                              color="text.secondary"
                              display="block"
                            >
                              Added:{" "}
                              {vehicle.createdAt
                                ? new Date(
                                    vehicle.createdAt
                                  ).toLocaleDateString()
                                : "N/A"}
                            </Typography>
                          </CardContent>
                        </Card>
                      </Grid>
                    ))}
                  </Grid>

                  {vehicles.length === 0 && (
                    <Box textAlign="center" py={4}>
                      <DirectionsCar
                        sx={{ fontSize: 64, color: "text.secondary", mb: 2 }}
                      />
                      <Typography
                        variant="h6"
                        color="text.secondary"
                        gutterBottom
                      >
                        No vehicles added
                      </Typography>
                      <Typography variant="body2" color="text.secondary" mb={3}>
                        Add your vehicles to track services and appointments
                      </Typography>
                      <Button
                        variant="contained"
                        startIcon={<Add />}
                        onClick={() => setOpenVehicleDialog(true)}
                      >
                        Add Your First Vehicle
                      </Button>
                    </Box>
                  )}
                </CardContent>
              </Card>
            </Grid>
          )}
        </Grid>

        {/* Add Vehicle Dialog */}
        <Dialog
          open={openVehicleDialog}
          onClose={() => setOpenVehicleDialog(false)}
          maxWidth="sm"
          fullWidth
        >
          <DialogTitle>Add New Vehicle</DialogTitle>
          <DialogContent>
            <Box sx={{ pt: 2 }}>
              <Grid container spacing={3}>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Make"
                    value={newVehicle.make}
                    onChange={(e) =>
                      setNewVehicle({ ...newVehicle, make: e.target.value })
                    }
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Model"
                    value={newVehicle.model}
                    onChange={(e) =>
                      setNewVehicle({ ...newVehicle, model: e.target.value })
                    }
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Year"
                    type="number"
                    value={newVehicle.year}
                    onChange={(e) =>
                      setNewVehicle({
                        ...newVehicle,
                        year:
                          parseInt(e.target.value) || new Date().getFullYear(),
                      })
                    }
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="License Plate"
                    value={newVehicle.licensePlate}
                    onChange={(e) =>
                      setNewVehicle({
                        ...newVehicle,
                        licensePlate: e.target.value,
                      })
                    }
                  />
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="Mileage (km)"
                    type="number"
                    value={newVehicle.mileage}
                    onChange={(e) =>
                      setNewVehicle({
                        ...newVehicle,
                        mileage: parseInt(e.target.value) || 0,
                      })
                    }
                  />
                </Grid>
              </Grid>
            </Box>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setOpenVehicleDialog(false)}>Cancel</Button>
            <Button
              variant="contained"
              onClick={handleAddVehicle}
              disabled={
                !newVehicle.make.trim() ||
                !newVehicle.model.trim() ||
                !newVehicle.year ||
                !newVehicle.licensePlate.trim()
              }
            >
              Add Vehicle
            </Button>
          </DialogActions>
        </Dialog>

        {/* Change Password Dialog */}
        <Dialog
          open={openPasswordDialog}
          onClose={() => setOpenPasswordDialog(false)}
          maxWidth="sm"
          fullWidth
        >
          <DialogTitle>Change Password</DialogTitle>
          <DialogContent>
            <Box sx={{ pt: 2 }}>
              <Grid container spacing={3}>
                <Grid item xs={12}>
                  <Alert severity="info" sx={{ mb: 2 }}>
                    Choose a strong password with at least 8 characters.
                  </Alert>
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="Current Password"
                    type="password"
                    value={passwordData.currentPassword}
                    onChange={(e) =>
                      setPasswordData({
                        ...passwordData,
                        currentPassword: e.target.value,
                      })
                    }
                  />
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="New Password"
                    type="password"
                    value={passwordData.newPassword}
                    onChange={(e) =>
                      setPasswordData({
                        ...passwordData,
                        newPassword: e.target.value,
                      })
                    }
                  />
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="Confirm New Password"
                    type="password"
                    value={passwordData.confirmPassword}
                    onChange={(e) =>
                      setPasswordData({
                        ...passwordData,
                        confirmPassword: e.target.value,
                      })
                    }
                  />
                </Grid>
              </Grid>
            </Box>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setOpenPasswordDialog(false)}>Cancel</Button>
            <Button
              variant="contained"
              onClick={handleChangePassword}
              disabled={
                !passwordData.currentPassword ||
                !passwordData.newPassword ||
                !passwordData.confirmPassword
              }
            >
              Change Password
            </Button>
          </DialogActions>
        </Dialog>
      </motion.div>
    </DashboardLayout>
  );
};

export default ProfilePage;
