import React, { useState, useEffect } from "react";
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
  CircularProgress,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  IconButton,
  Menu,
  MenuItem as MenuItemComponent,
  Alert,
} from "@mui/material";
import {
  Add,
  Search,
  MoreVert,
  Edit,
  Delete,
  Visibility,
  DirectionsCar,
  Person,
  Phone,
  Email,
} from "@mui/icons-material";
import { motion } from "framer-motion";
import DashboardLayout from "../../components/layouts/DashboardLayout";
import { usersAPI } from "../../services/api";

const CustomersPage = () => {
  const [customers, setCustomers] = useState([]);
  const [filteredCustomers, setFilteredCustomers] = useState([]);
  const [openDialog, setOpenDialog] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [anchorEl, setAnchorEl] = useState(null);
  const [actionCustomerId, setActionCustomerId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Customer creation form state
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    password: "",
    address: {
      street: "",
      city: "",
      zipCode: "",
      country: "Sri Lanka",
    },
  });
  const [submitting, setSubmitting] = useState(false);
  const [createError, setCreateError] = useState(null);
  // Add Vehicle dialog state
  const [vehicleDialogOpen, setVehicleDialogOpen] = useState(false);
  const [vehicleForm, setVehicleForm] = useState({
    make: "",
    model: "",
    year: new Date().getFullYear(),
    licensePlate: "",
    vin: "",
    color: "",
    mileage: "",
    notes: "",
  });
  const [addingVehicle, setAddingVehicle] = useState(false);

  // Delete customer dialog state
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [customerToDelete, setCustomerToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Edit customer dialog state
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [customerToEdit, setCustomerToEdit] = useState(null);
  const [editFormData, setEditFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    address: {
      street: "",
      city: "",
      zipCode: "",
      country: "Sri Lanka",
    },
  });
  const [updating, setUpdating] = useState(false);
  const [editError, setEditError] = useState(null);

  // Fetch customers from API
  useEffect(() => {
    const fetchCustomers = async () => {
      try {
        setLoading(true);
        setError(null);

        const response = await usersAPI.getAllCustomers();
        const customersData = Array.isArray(response.data) ? response.data : [];
        setCustomers(customersData);
        setFilteredCustomers(customersData);
      } catch (err) {
        console.error("Error fetching customers:", err);
        setError("Failed to load customers. Please try again.");
        setCustomers([]);
        setFilteredCustomers([]);
      } finally {
        setLoading(false);
      }
    };

    fetchCustomers();
  }, []);

  // Handle form field changes
  const handleFormChange = (field, value) => {
    if (field.includes(".")) {
      const [parent, child] = field.split(".");
      setFormData((prev) => ({
        ...prev,
        [parent]: {
          ...prev[parent],
          [child]: value,
        },
      }));
    } else {
      setFormData((prev) => ({
        ...prev,
        [field]: value,
      }));
    }
  };

  // Handle form submission
  const handleSubmit = async () => {
    try {
      setSubmitting(true);
      setCreateError(null);

      await usersAPI.createCustomer(formData);

      // Refresh customers list
      const customersResponse = await usersAPI.getAllCustomers();
      const customersData = Array.isArray(customersResponse.data)
        ? customersResponse.data
        : [];
      setCustomers(customersData);
      setFilteredCustomers(customersData);

      // Close dialog and reset form
      setOpenDialog(false);
      resetForm();

      alert("Customer created successfully!");
    } catch (err) {
      console.error("Error creating customer:", err);
      const serverMsg =
        err.response?.data?.message ||
        "Failed to create customer. Please try again.";
      // Surface validation errors inside the dialog for better UX
      setCreateError(serverMsg);
      console.error("Create customer server message:", serverMsg);
    } finally {
      setSubmitting(false);
    }
  };

  // Reset form
  const resetForm = () => {
    setFormData({
      firstName: "",
      lastName: "",
      email: "",
      phone: "",
      password: "",
      address: {
        street: "",
        city: "",
        zipCode: "",
        country: "Sri Lanka",
      },
    });
  };

  // Handle dialog close
  const handleDialogClose = () => {
    setOpenDialog(false);
    resetForm();
  };

  const handleSearch = (term) => {
    setSearchTerm(term);
    const filtered = customers.filter(
      (customer) =>
        `${customer.firstName} ${customer.lastName}`
          .toLowerCase()
          .includes(term.toLowerCase()) ||
        customer.email.toLowerCase().includes(term.toLowerCase()) ||
        customer.phone.includes(term)
    );
    setFilteredCustomers(filtered);
  };

  // Open actions menu for specific customer
  const handleOpenMenuForCustomer = (e, customerId) => {
    setAnchorEl(e.currentTarget);
    setActionCustomerId(customerId);
  };

  // Helper function to calculate total vehicles
  const getTotalVehicles = () => {
    return customers.reduce(
      (acc, customer) => acc + (customer.vehicles?.length || 0),
      0
    );
  };

  // Helper function to get active customers
  const getActiveCustomers = () => {
    return customers.filter((customer) => customer.isActive !== false).length;
  };

  // Handle delete customer
  const handleDeleteCustomer = async () => {
    if (!customerToDelete) return;

    try {
      setDeleting(true);

      // Call API to delete customer
      await usersAPI.deleteCustomer(customerToDelete._id);

      // Remove customer from local state
      const updatedCustomers = customers.filter(
        (c) => c._id !== customerToDelete._id
      );
      setCustomers(updatedCustomers);
      setFilteredCustomers(
        updatedCustomers.filter(
          (customer) =>
            `${customer.firstName} ${customer.lastName}`
              .toLowerCase()
              .includes(searchTerm.toLowerCase()) ||
            customer.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
            customer.phone.includes(searchTerm)
        )
      );

      // Close dialog and reset
      setDeleteDialogOpen(false);
      setCustomerToDelete(null);

      alert("Customer deleted successfully!");
    } catch (err) {
      console.error("Error deleting customer:", err);
      const serverMsg =
        err.response?.data?.message ||
        "Failed to delete customer. Please try again.";
      alert(serverMsg);
    } finally {
      setDeleting(false);
    }
  };

  // Open delete confirmation dialog
  const openDeleteDialog = (customer) => {
    setCustomerToDelete(customer);
    setDeleteDialogOpen(true);
    setAnchorEl(null);
  };

  // Open edit customer dialog
  const openEditDialog = (customer) => {
    setCustomerToEdit(customer);
    setEditFormData({
      firstName: customer.firstName || "",
      lastName: customer.lastName || "",
      email: customer.email || "",
      phone: customer.phone || "",
      address: {
        street: customer.address?.street || "",
        city: customer.address?.city || "",
        zipCode: customer.address?.zipCode || "",
        country: customer.address?.country || "Sri Lanka",
      },
    });
    setEditDialogOpen(true);
    setEditError(null);
    setAnchorEl(null);
  };

  // Handle edit form field changes
  const handleEditFormChange = (field, value) => {
    if (field.includes(".")) {
      const [parent, child] = field.split(".");
      setEditFormData((prev) => ({
        ...prev,
        [parent]: {
          ...prev[parent],
          [child]: value,
        },
      }));
    } else {
      setEditFormData((prev) => ({
        ...prev,
        [field]: value,
      }));
    }
  };

  // Handle edit customer submission
  const handleEditSubmit = async () => {
    console.log("handleEditSubmit called");
    console.log("customerToEdit:", customerToEdit);
    console.log("editFormData:", editFormData);

    if (!customerToEdit) {
      console.error("No customer to edit");
      alert("Error: No customer selected for editing");
      return;
    }

    // Basic validation
    if (
      !editFormData.firstName ||
      !editFormData.lastName ||
      !editFormData.email ||
      !editFormData.phone
    ) {
      setEditError(
        "Please fill in all required fields (First Name, Last Name, Email, Phone)"
      );
      return;
    }

    try {
      setUpdating(true);
      setEditError(null);

      console.log(
        "Sending update request for customer ID:",
        customerToEdit._id
      );
      console.log("Update data:", editFormData);

      // Call API to update customer
      const response = await usersAPI.updateCustomer(
        customerToEdit._id,
        editFormData
      );
      console.log("Update response:", response.data);

      // Refresh customers list
      const customersResponse = await usersAPI.getAllCustomers();
      const customersData = Array.isArray(customersResponse.data)
        ? customersResponse.data
        : [];
      setCustomers(customersData);
      setFilteredCustomers(
        customersData.filter(
          (customer) =>
            `${customer.firstName} ${customer.lastName}`
              .toLowerCase()
              .includes(searchTerm.toLowerCase()) ||
            customer.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
            customer.phone.includes(searchTerm)
        )
      );

      // Close dialog and reset
      setEditDialogOpen(false);
      setCustomerToEdit(null);

      alert("Customer updated successfully!");
    } catch (err) {
      console.error("Error updating customer:", err);
      console.error("Error response:", err.response);
      console.error("Error status:", err.response?.status);
      console.error("Error data:", err.response?.data);

      const serverMsg =
        err.response?.data?.message ||
        "Failed to update customer. Please try again.";
      setEditError(serverMsg);
      alert(`Update failed: ${serverMsg}`);
    } finally {
      setUpdating(false);
    }
  };

  // Handle edit dialog close
  const handleEditDialogClose = () => {
    if (!updating) {
      setEditDialogOpen(false);
      setCustomerToEdit(null);
      setEditError(null);
    }
  };

  if (loading) {
    return (
      <DashboardLayout title="Customer Management">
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
      <DashboardLayout title="Customer Management">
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

  return (
    <DashboardLayout title="Customer Management">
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
          mb={3}
        >
          <Typography variant="h4" fontWeight={700}>
            Customer Management
          </Typography>
          <Button
            variant="contained"
            startIcon={<Add />}
            onClick={() => setOpenDialog(true)}
            sx={{ borderRadius: 2 }}
          >
            Add New Customer
          </Button>
        </Box>

        {/* Stats Cards */}
        <Grid container spacing={3} mb={4}>
          <Grid item xs={12} sm={6} md={3}>
            <Card sx={{ borderRadius: 3 }}>
              <CardContent>
                <Box display="flex" alignItems="center" gap={2}>
                  <Avatar sx={{ bgcolor: "primary.main" }}>
                    <Person />
                  </Avatar>
                  <Box>
                    <Typography variant="h4" fontWeight={700}>
                      {customers.length}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Total Customers
                    </Typography>
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Card sx={{ borderRadius: 3 }}>
              <CardContent>
                <Box display="flex" alignItems="center" gap={2}>
                  <Avatar sx={{ bgcolor: "success.main" }}>
                    <DirectionsCar />
                  </Avatar>
                  <Box>
                    <Typography variant="h4" fontWeight={700}>
                      {getTotalVehicles()}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Total Vehicles
                    </Typography>
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Card sx={{ borderRadius: 3 }}>
              <CardContent>
                <Box display="flex" alignItems="center" gap={2}>
                  <Avatar sx={{ bgcolor: "info.main" }}>
                    <Person />
                  </Avatar>
                  <Box>
                    <Typography variant="h4" fontWeight={700}>
                      {getActiveCustomers()}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Active Customers
                    </Typography>
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Card sx={{ borderRadius: 3 }}>
              <CardContent>
                <Box display="flex" alignItems="center" gap={2}>
                  <Avatar sx={{ bgcolor: "warning.main" }}>
                    <Person />
                  </Avatar>
                  <Box>
                    <Typography variant="h4" fontWeight={700}>
                      LKR 0
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Total Revenue
                    </Typography>
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        {/* Search */}
        <Card sx={{ borderRadius: 3, mb: 3 }}>
          <CardContent>
            <TextField
              fullWidth
              placeholder="Search customers by name, email, or phone..."
              value={searchTerm}
              onChange={(e) => handleSearch(e.target.value)}
              InputProps={{
                startAdornment: (
                  <Search sx={{ mr: 1, color: "text.secondary" }} />
                ),
              }}
            />
          </CardContent>
        </Card>

        {/* Customers Table */}
        <Card sx={{ borderRadius: 3 }}>
          <CardContent sx={{ p: 0 }}>
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Customer</TableCell>
                    <TableCell>Contact</TableCell>
                    <TableCell>Vehicles</TableCell>
                    <TableCell>Jobs</TableCell>
                    <TableCell>Total Spent</TableCell>
                    <TableCell>Last Visit</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell>Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {filteredCustomers.map((customer) => (
                    <TableRow key={customer._id} hover>
                      <TableCell>
                        <Box display="flex" alignItems="center" gap={2}>
                          <Avatar>
                            {customer.firstName?.[0]}
                            {customer.lastName?.[0]}
                          </Avatar>
                          <Box>
                            <Typography variant="subtitle2" fontWeight={600}>
                              {customer.firstName} {customer.lastName}
                            </Typography>
                            <Typography
                              variant="caption"
                              color="text.secondary"
                            >
                              Customer since{" "}
                              {customer.createdAt
                                ? new Date(
                                    customer.createdAt
                                  ).toLocaleDateString()
                                : "N/A"}
                            </Typography>
                          </Box>
                        </Box>
                      </TableCell>
                      <TableCell>
                        <Box>
                          <Box
                            display="flex"
                            alignItems="center"
                            gap={1}
                            mb={0.5}
                          >
                            <Email fontSize="small" color="action" />
                            <Typography variant="body2">
                              {customer.email}
                            </Typography>
                          </Box>
                          <Box display="flex" alignItems="center" gap={1}>
                            <Phone fontSize="small" color="action" />
                            <Typography variant="body2">
                              {customer.phone}
                            </Typography>
                          </Box>
                        </Box>
                      </TableCell>
                      <TableCell>
                        <Box>
                          <Typography variant="body2" fontWeight={500}>
                            {(customer.vehicles || []).length} vehicle
                            {(customer.vehicles || []).length !== 1 ? "s" : ""}
                          </Typography>
                          {(customer.vehicles || [])
                            .slice(0, 2)
                            .map((vehicle, index) => (
                              <Typography
                                key={index}
                                variant="caption"
                                color="text.secondary"
                                display="block"
                              >
                                {vehicle.make} {vehicle.model} (
                                {vehicle.licensePlate})
                              </Typography>
                            ))}
                          {(customer.vehicles || []).length > 2 && (
                            <Typography
                              variant="caption"
                              color="text.secondary"
                            >
                              +{(customer.vehicles || []).length - 2} more
                            </Typography>
                          )}
                        </Box>
                      </TableCell>
                      <TableCell>
                        <Box>
                          <Typography variant="body2" fontWeight={500}>
                            {customer.totalJobs || 0} total
                          </Typography>
                          {(customer.activeJobs || 0) > 0 && (
                            <Chip
                              label={`${customer.activeJobs} active`}
                              color="info"
                              size="small"
                              variant="outlined"
                            />
                          )}
                        </Box>
                      </TableCell>
                      <TableCell>
                        <Typography
                          variant="body2"
                          fontWeight={600}
                          color="success.main"
                        >
                          LKR {(customer.totalSpent || 0).toLocaleString()}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2">
                          {customer.lastVisit
                            ? new Date(customer.lastVisit).toLocaleDateString()
                            : "Never"}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={
                            (customer.activeJobs || 0) > 0
                              ? "Active"
                              : "Inactive"
                          }
                          color={
                            (customer.activeJobs || 0) > 0
                              ? "success"
                              : "default"
                          }
                          size="small"
                        />
                      </TableCell>
                      <TableCell>
                        <IconButton
                          size="small"
                          onClick={(e) =>
                            handleOpenMenuForCustomer(e, customer._id)
                          }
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

        {/* Action Menu */}
        <Menu
          anchorEl={anchorEl}
          open={Boolean(anchorEl)}
          onClose={() => setAnchorEl(null)}
        >
          <MenuItemComponent onClick={() => setAnchorEl(null)}>
            <Visibility fontSize="small" sx={{ mr: 1 }} />
            View Profile
          </MenuItemComponent>
          <MenuItemComponent
            onClick={() => {
              const customer = customers.find(
                (c) => c._id === actionCustomerId
              );
              if (customer) openEditDialog(customer);
            }}
          >
            <Edit fontSize="small" sx={{ mr: 1 }} />
            Edit Customer
          </MenuItemComponent>
          <MenuItemComponent
            onClick={() => {
              setVehicleDialogOpen(true);
              setAnchorEl(null); /* keep actionCustomerId from menu open */
            }}
          >
            <DirectionsCar fontSize="small" sx={{ mr: 1 }} />
            Add Vehicle
          </MenuItemComponent>
          <MenuItemComponent
            onClick={() => {
              const customer = customers.find(
                (c) => c._id === actionCustomerId
              );
              if (customer) openDeleteDialog(customer);
            }}
            sx={{ color: "error.main" }}
          >
            <Delete fontSize="small" sx={{ mr: 1 }} />
            Delete Customer
          </MenuItemComponent>
        </Menu>

        {/* Add Vehicle Dialog (Admin) */}
        <Dialog
          open={vehicleDialogOpen}
          onClose={() => {
            setVehicleDialogOpen(false);
            setVehicleForm({
              make: "",
              model: "",
              year: new Date().getFullYear(),
              licensePlate: "",
              vin: "",
              color: "",
              mileage: "",
              notes: "",
            });
            setActionCustomerId(null);
          }}
          maxWidth="sm"
          fullWidth
        >
          <DialogTitle>Add Vehicle</DialogTitle>
          <DialogContent>
            <Grid container spacing={2} sx={{ mt: 1 }}>
              <Grid item xs={6}>
                <TextField
                  label="Make"
                  value={vehicleForm.make}
                  onChange={(e) =>
                    setVehicleForm((prev) => ({
                      ...prev,
                      make: e.target.value,
                    }))
                  }
                  fullWidth
                  required
                />
              </Grid>
              <Grid item xs={6}>
                <TextField
                  label="Model"
                  value={vehicleForm.model}
                  onChange={(e) =>
                    setVehicleForm((prev) => ({
                      ...prev,
                      model: e.target.value,
                    }))
                  }
                  fullWidth
                  required
                />
              </Grid>
              <Grid item xs={6}>
                <TextField
                  label="Year"
                  type="number"
                  value={vehicleForm.year}
                  onChange={(e) =>
                    setVehicleForm((prev) => ({
                      ...prev,
                      year: Number(e.target.value),
                    }))
                  }
                  fullWidth
                  required
                />
              </Grid>
              <Grid item xs={6}>
                <TextField
                  label="License Plate"
                  value={vehicleForm.licensePlate}
                  onChange={(e) =>
                    setVehicleForm((prev) => ({
                      ...prev,
                      licensePlate: e.target.value,
                    }))
                  }
                  fullWidth
                  required
                />
              </Grid>
              <Grid item xs={6}>
                <TextField
                  label="VIN"
                  value={vehicleForm.vin}
                  onChange={(e) =>
                    setVehicleForm((prev) => ({ ...prev, vin: e.target.value }))
                  }
                  fullWidth
                />
              </Grid>
              <Grid item xs={6}>
                <TextField
                  label="Color"
                  value={vehicleForm.color}
                  onChange={(e) =>
                    setVehicleForm((prev) => ({
                      ...prev,
                      color: e.target.value,
                    }))
                  }
                  fullWidth
                />
              </Grid>
              <Grid item xs={6}>
                <TextField
                  label="Mileage"
                  type="number"
                  value={vehicleForm.mileage}
                  onChange={(e) =>
                    setVehicleForm((prev) => ({
                      ...prev,
                      mileage: Number(e.target.value),
                    }))
                  }
                  fullWidth
                />
              </Grid>
              <Grid item xs={12}>
                <TextField
                  label="Notes"
                  value={vehicleForm.notes}
                  onChange={(e) =>
                    setVehicleForm((prev) => ({
                      ...prev,
                      notes: e.target.value,
                    }))
                  }
                  fullWidth
                  multiline
                  rows={3}
                />
              </Grid>
            </Grid>
          </DialogContent>
          <DialogActions>
            <Button
              onClick={() => {
                setVehicleDialogOpen(false);
                setActionCustomerId(null);
              }}
            >
              Cancel
            </Button>
            <Button
              variant="contained"
              onClick={async () => {
                if (!actionCustomerId) return alert("No customer selected");
                if (
                  !vehicleForm.make ||
                  !vehicleForm.model ||
                  !vehicleForm.licensePlate
                )
                  return alert("Please fill required fields");
                try {
                  setAddingVehicle(true);
                  // Debug: log the exact URL and payload being sent using the axios instance baseURL
                  try {
                    const axiosInstance = (await import("../../services/api"))
                      .default;
                    const base =
                      axiosInstance.defaults.baseURL ||
                      process.env.REACT_APP_API_URL ||
                      "http://localhost:5000";
                    const fullUrl = `${base.replace(
                      /\/$/,
                      ""
                    )}/users/customers/${actionCustomerId}/vehicles`;
                    console.log(
                      "Adding vehicle - Full URL (computed):",
                      fullUrl
                    );
                    console.log(
                      "Axios baseURL:",
                      axiosInstance.defaults.baseURL
                    );
                  } catch (e) {
                    console.warn(
                      "Could not compute axios baseURL for debug:",
                      e.message
                    );
                  }
                  console.log("Payload:", vehicleForm);
                  // Log presence of token
                  console.log(
                    "Auth token present:",
                    !!sessionStorage.getItem("token")
                  );
                  await usersAPI.addVehicleForCustomer(
                    actionCustomerId,
                    vehicleForm
                  );
                  const customersResponse = await usersAPI.getAllCustomers();
                  const customersData = Array.isArray(customersResponse.data)
                    ? customersResponse.data
                    : [];
                  setCustomers(customersData);
                  setFilteredCustomers(customersData);
                  setVehicleDialogOpen(false);
                  setActionCustomerId(null);
                  setVehicleForm({
                    make: "",
                    model: "",
                    year: new Date().getFullYear(),
                    licensePlate: "",
                    vin: "",
                    color: "",
                    mileage: "",
                    notes: "",
                  });
                  alert("Vehicle added successfully");
                } catch (err) {
                  console.error("Error adding vehicle:", err);
                  const status = err.response?.status;
                  const serverMsg =
                    err.response?.data?.message ||
                    JSON.stringify(err.response?.data) ||
                    err.message;
                  alert(
                    `Failed to add vehicle. Status: ${
                      status || "unknown"
                    }. Message: ${serverMsg}`
                  );
                } finally {
                  setAddingVehicle(false);
                }
              }}
              disabled={addingVehicle}
            >
              {addingVehicle ? "Adding..." : "Add Vehicle"}
            </Button>
          </DialogActions>
        </Dialog>

        {/* Edit Customer Dialog */}
        <Dialog
          open={editDialogOpen}
          onClose={handleEditDialogClose}
          maxWidth="sm"
          fullWidth
        >
          <DialogTitle>
            <Box display="flex" alignItems="center" gap={1}>
              <Edit color="primary" />
              Edit Customer
            </Box>
          </DialogTitle>
          <DialogContent>
            {editError && (
              <Alert severity="error" sx={{ mb: 2 }}>
                {editError}
              </Alert>
            )}
            <Grid container spacing={3} sx={{ mt: 1 }}>
              {/* Personal Information */}
              <Grid item xs={12}>
                <Typography variant="h6" gutterBottom>
                  Personal Information
                </Typography>
              </Grid>
              <Grid item xs={6}>
                <TextField
                  label="First Name"
                  value={editFormData.firstName}
                  onChange={(e) =>
                    handleEditFormChange("firstName", e.target.value)
                  }
                  fullWidth
                  required
                  disabled={updating}
                />
              </Grid>
              <Grid item xs={6}>
                <TextField
                  label="Last Name"
                  value={editFormData.lastName}
                  onChange={(e) =>
                    handleEditFormChange("lastName", e.target.value)
                  }
                  fullWidth
                  required
                  disabled={updating}
                />
              </Grid>
              <Grid item xs={12}>
                <TextField
                  label="Email"
                  type="email"
                  value={editFormData.email}
                  onChange={(e) =>
                    handleEditFormChange("email", e.target.value)
                  }
                  fullWidth
                  required
                  disabled={updating}
                />
              </Grid>
              <Grid item xs={12}>
                <TextField
                  label="Phone"
                  value={editFormData.phone}
                  onChange={(e) =>
                    handleEditFormChange("phone", e.target.value)
                  }
                  fullWidth
                  required
                  disabled={updating}
                />
              </Grid>

              {/* Address Information */}
              <Grid item xs={12}>
                <Typography variant="h6" gutterBottom sx={{ mt: 2 }}>
                  Address Information
                </Typography>
              </Grid>
              <Grid item xs={12}>
                <TextField
                  label="Street Address"
                  value={editFormData.address.street}
                  onChange={(e) =>
                    handleEditFormChange("address.street", e.target.value)
                  }
                  fullWidth
                  disabled={updating}
                />
              </Grid>
              <Grid item xs={6}>
                <TextField
                  label="City"
                  value={editFormData.address.city}
                  onChange={(e) =>
                    handleEditFormChange("address.city", e.target.value)
                  }
                  fullWidth
                  disabled={updating}
                />
              </Grid>
              <Grid item xs={6}>
                <TextField
                  label="ZIP Code"
                  value={editFormData.address.zipCode}
                  onChange={(e) =>
                    handleEditFormChange("address.zipCode", e.target.value)
                  }
                  fullWidth
                  disabled={updating}
                />
              </Grid>
              <Grid item xs={12}>
                <TextField
                  label="Country"
                  value={editFormData.address.country}
                  onChange={(e) =>
                    handleEditFormChange("address.country", e.target.value)
                  }
                  fullWidth
                  disabled={updating}
                />
              </Grid>
            </Grid>
          </DialogContent>
          <DialogActions sx={{ p: 2 }}>
            <Button onClick={handleEditDialogClose} disabled={updating}>
              Cancel
            </Button>
            <Button
              onClick={handleEditSubmit}
              variant="contained"
              disabled={updating}
              startIcon={updating ? <CircularProgress size={20} /> : <Edit />}
            >
              {updating ? "Updating..." : "Update Customer"}
            </Button>
          </DialogActions>
        </Dialog>

        {/* Delete Confirmation Dialog */}
        <Dialog
          open={deleteDialogOpen}
          onClose={() => {
            if (!deleting) {
              setDeleteDialogOpen(false);
              setCustomerToDelete(null);
            }
          }}
          maxWidth="xs"
          fullWidth
        >
          <DialogTitle sx={{ color: "error.main" }}>
            <Box display="flex" alignItems="center" gap={1}>
              <Delete />
              Delete Customer
            </Box>
          </DialogTitle>
          <DialogContent>
            {customerToDelete && (
              <Box>
                <Alert severity="warning" sx={{ mb: 2 }}>
                  This action cannot be undone!
                </Alert>
                <Typography variant="body1" gutterBottom>
                  Are you sure you want to delete this customer?
                </Typography>
                <Box sx={{ mt: 2, p: 2, bgcolor: "grey.100", borderRadius: 2 }}>
                  <Typography variant="subtitle2" fontWeight={600}>
                    {customerToDelete.firstName} {customerToDelete.lastName}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {customerToDelete.email}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {customerToDelete.phone}
                  </Typography>
                  {(customerToDelete.vehicles || []).length > 0 && (
                    <Typography
                      variant="caption"
                      color="warning.main"
                      display="block"
                      sx={{ mt: 1 }}
                    >
                      ⚠️ This customer has {customerToDelete.vehicles.length}{" "}
                      vehicle(s) that will also be deleted.
                    </Typography>
                  )}
                  {(customerToDelete.totalJobs || 0) > 0 && (
                    <Typography
                      variant="caption"
                      color="warning.main"
                      display="block"
                    >
                      ⚠️ This customer has {customerToDelete.totalJobs} job(s)
                      in history.
                    </Typography>
                  )}
                </Box>
              </Box>
            )}
          </DialogContent>
          <DialogActions sx={{ p: 2 }}>
            <Button
              onClick={() => {
                setDeleteDialogOpen(false);
                setCustomerToDelete(null);
              }}
              disabled={deleting}
            >
              Cancel
            </Button>
            <Button
              onClick={handleDeleteCustomer}
              variant="contained"
              color="error"
              disabled={deleting}
              startIcon={deleting ? <CircularProgress size={20} /> : <Delete />}
            >
              {deleting ? "Deleting..." : "Delete Customer"}
            </Button>
          </DialogActions>
        </Dialog>

        {/* Create Customer Dialog */}
        <Dialog
          open={openDialog}
          onClose={handleDialogClose}
          maxWidth="sm"
          fullWidth
        >
          <DialogTitle>Add New Customer</DialogTitle>
          <DialogContent>
            <Grid container spacing={3} sx={{ mt: 1 }}>
              {/* Personal Information */}
              <Grid item xs={12}>
                <Typography variant="h6" gutterBottom>
                  Personal Information
                </Typography>
              </Grid>
              <Grid item xs={6}>
                <TextField
                  label="First Name"
                  value={formData.firstName}
                  onChange={(e) =>
                    handleFormChange("firstName", e.target.value)
                  }
                  fullWidth
                  required
                />
              </Grid>
              <Grid item xs={6}>
                <TextField
                  label="Last Name"
                  value={formData.lastName}
                  onChange={(e) => handleFormChange("lastName", e.target.value)}
                  fullWidth
                  required
                />
              </Grid>
              <Grid item xs={12}>
                <TextField
                  label="Email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => handleFormChange("email", e.target.value)}
                  fullWidth
                  required
                />
              </Grid>
              <Grid item xs={6}>
                <TextField
                  label="Phone"
                  value={formData.phone}
                  onChange={(e) => handleFormChange("phone", e.target.value)}
                  fullWidth
                  required
                />
              </Grid>
              <Grid item xs={6}>
                <TextField
                  label="Password"
                  type="password"
                  value={formData.password}
                  onChange={(e) => handleFormChange("password", e.target.value)}
                  fullWidth
                  required
                  helperText="Password must be strong: include a special character, avoid personal info, and consider a longer passphrase."
                />
              </Grid>

              {/* Address Information */}
              <Grid item xs={12}>
                <Typography variant="h6" gutterBottom sx={{ mt: 2 }}>
                  Address Information
                </Typography>
              </Grid>
              {createError && (
                <Box sx={{ mt: 2 }}>
                  <Alert severity="error">{createError}</Alert>
                </Box>
              )}
              <Grid item xs={12}>
                <TextField
                  label="Street Address"
                  value={formData.address.street}
                  onChange={(e) =>
                    handleFormChange("address.street", e.target.value)
                  }
                  fullWidth
                />
              </Grid>
              <Grid item xs={6}>
                <TextField
                  label="City"
                  value={formData.address.city}
                  onChange={(e) =>
                    handleFormChange("address.city", e.target.value)
                  }
                  fullWidth
                />
              </Grid>
              <Grid item xs={6}>
                <TextField
                  label="ZIP Code"
                  value={formData.address.zipCode}
                  onChange={(e) =>
                    handleFormChange("address.zipCode", e.target.value)
                  }
                  fullWidth
                />
              </Grid>
              <Grid item xs={12}>
                <TextField
                  label="Country"
                  value={formData.address.country}
                  onChange={(e) =>
                    handleFormChange("address.country", e.target.value)
                  }
                  fullWidth
                />
              </Grid>
            </Grid>
          </DialogContent>
          <DialogActions>
            <Button onClick={handleDialogClose}>Cancel</Button>
            <Button
              onClick={handleSubmit}
              variant="contained"
              disabled={submitting}
            >
              {submitting ? "Creating..." : "Create Customer"}
            </Button>
          </DialogActions>
        </Dialog>
      </motion.div>
    </DashboardLayout>
  );
};

export default CustomersPage;
