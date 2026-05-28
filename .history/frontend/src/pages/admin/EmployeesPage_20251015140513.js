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
  Select,
  MenuItem,
  FormControl,
  InputLabel,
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
  Checkbox,
  FormControlLabel,
  Alert,
  Snackbar,
  CircularProgress,
  InputAdornment,
} from "@mui/material";
import {
  Add,
  Search,
  MoreVert,
  Edit,
  Delete,
  Visibility,
  Engineering,
  Person,
  Phone,
  Email,
  Star,
  Work,
  VpnKey,
  Password,
} from "@mui/icons-material";
import { motion } from "framer-motion";
import DashboardLayout from "../../components/layouts/DashboardLayout";
import { employeesAPI } from "../../services/api";

const EmployeesPage = () => {
  const [employees, setEmployees] = useState([]);
  const [filteredEmployees, setFilteredEmployees] = useState([]);
  const [openDialog, setOpenDialog] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("All");
  const [anchorEl, setAnchorEl] = useState(null);
  const [menuEmployee, setMenuEmployee] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [editMode, setEditMode] = useState(false);
  const [notification, setNotification] = useState({
    open: false,
    message: "",
    severity: "success",
  });

  // Form data state
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    position: "",
    specialization: [],
    hourlyRate: "",
    hireDate: "",
    address: {
      street: "",
      city: "",
      state: "",
      zipCode: "",
      country: "Sri Lanka",
    },
    emergencyContact: {
      name: "",
      phone: "",
      relationship: "",
    },
    notes: "",
    createLoginCredentials: false,
  });

  const positions = [
    "Technician",
    "Senior Technician",
    "Mechanic",
    "Electrician",
    "Service Advisor",
    "Manager",
  ];

  const specializationOptions = [
    "Engine Repair",
    "Transmission",
    "Brakes",
    "Electrical",
    "Body Work",
    "Diagnostics",
    "Oil Change",
    "Tire Service",
  ];

  useEffect(() => {
    fetchEmployees();
  }, []);

  useEffect(() => {
    filterEmployees();
  }, [employees, searchTerm, departmentFilter]);

  const fetchEmployees = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await employeesAPI.getAllEmployees();
      const employeesData = response.data.employees || [];
      setEmployees(employeesData);
      setFilteredEmployees(employeesData);
    } catch (err) {
      console.error("Error fetching employees:", err);
      setError("Failed to load employees. Please try again.");
      setEmployees([]);
      setFilteredEmployees([]);
    } finally {
      setLoading(false);
    }
  };

  const filterEmployees = () => {
    let filtered = employees;

    if (searchTerm) {
      filtered = filtered.filter(
        (employee) =>
          `${employee.firstName} ${employee.lastName}`
            .toLowerCase()
            .includes(searchTerm.toLowerCase()) ||
          employee.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
          employee.employeeId
            .toLowerCase()
            .includes(searchTerm.toLowerCase()) ||
          employee.position.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (departmentFilter !== "All") {
      filtered = filtered.filter(
        (employee) => employee.position === departmentFilter
      );
    }

    setFilteredEmployees(filtered);
  };

  const handleCreateEmployee = () => {
    setSelectedEmployee(null);
    setEditMode(false);
    setFormData({
      firstName: "",
      lastName: "",
      email: "",
      phone: "",
      position: "",
      specialization: [],
      hourlyRate: "",
      hireDate: "",
      address: {
        street: "",
        city: "",
        state: "",
        zipCode: "",
        country: "Sri Lanka",
      },
      emergencyContact: {
        name: "",
        phone: "",
        relationship: "",
      },
      notes: "",
      createLoginCredentials: false,
    });
    setOpenDialog(true);
  };

  const handleEditEmployee = (employee) => {
    setSelectedEmployee(employee);
    setEditMode(true);
    setFormData({
      firstName: employee.firstName,
      lastName: employee.lastName,
      email: employee.email,
      phone: employee.phone,
      position: employee.position,
      specialization: employee.specialization || [],
      hourlyRate: employee.hourlyRate.toString(),
      hireDate: new Date(employee.hireDate).toISOString().split("T")[0],
      address: {
        street: employee.address?.street || "",
        city: employee.address?.city || "",
        state: employee.address?.state || "",
        zipCode: employee.address?.zipCode || "",
        country: employee.address?.country || "Sri Lanka",
      },
      emergencyContact: {
        name: employee.emergencyContact?.name || "",
        phone: employee.emergencyContact?.phone || "",
        relationship: employee.emergencyContact?.relationship || "",
      },
      notes: employee.notes || "",
      createLoginCredentials: false,
    });
    setOpenDialog(true);
  };

  const handleSaveEmployee = async () => {
    try {
      const data = {
        ...formData,
        hourlyRate: parseFloat(formData.hourlyRate),
      };

      if (editMode) {
        await employeesAPI.updateEmployee(selectedEmployee._id, data);
        setNotification({
          open: true,
          message: "Employee updated successfully",
          severity: "success",
        });
      } else {
        const response = await employeesAPI.createEmployee(data);

        let message = "Employee created successfully";
        if (
          data.createLoginCredentials &&
          response.data.userAccount?.temporaryPassword
        ) {
          message += `. Login credentials created. Temporary password: ${response.data.userAccount.temporaryPassword}`;
        }

        setNotification({
          open: true,
          message,
          severity: "success",
        });
      }

      setOpenDialog(false);
      fetchEmployees();
    } catch (err) {
      console.error("Error saving employee:", err);
      setNotification({
        open: true,
        message: err.response?.data?.message || "Failed to save employee",
        severity: "error",
      });
    }
  };

  const handleDeleteEmployee = async (employee) => {
    if (
      window.confirm(
        `Are you sure you want to delete ${employee.firstName} ${employee.lastName}?`
      )
    ) {
      try {
        await employeesAPI.deleteEmployee(employee._id);
        setNotification({
          open: true,
          message: "Employee deleted successfully",
          severity: "success",
        });
        fetchEmployees();
      } catch (err) {
        console.error("Error deleting employee:", err);
        setNotification({
          open: true,
          message: err.response?.data?.message || "Failed to delete employee",
          severity: "error",
        });
      }
    }
  };

  const handleToggleStatus = async (employee) => {
    try {
      await employeesAPI.updateEmployee(employee._id, {
        isActive: !employee.isActive,
      });
      setNotification({
        open: true,
        message: `Employee ${
          employee.isActive ? "deactivated" : "activated"
        } successfully`,
        severity: "success",
      });
      fetchEmployees();
    } catch (err) {
      console.error("Error toggling employee status:", err);
      setNotification({
        open: true,
        message: "Failed to update employee status",
        severity: "error",
      });
    }
  };

  const handleFormChange = (field, value) => {
    if (field.includes(".")) {
      const parts = field.split(".");
      if (parts.length === 2) {
        const [parent, child] = parts;
        setFormData((prev) => ({
          ...prev,
          [parent]: {
            ...prev[parent],
            [child]: value,
          },
        }));
      }
    } else {
      setFormData((prev) => ({
        ...prev,
        [field]: value,
      }));
    }
  };

  const handleMenuClick = (event, employee) => {
    setAnchorEl(event.currentTarget);
    setMenuEmployee(employee);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
    setMenuEmployee(null);
  };

  const getStatusColor = (employee) => {
    return employee.isActive ? "success" : "error";
  };

  const getStatusText = (employee) => {
    return employee.isActive ? "Active" : "Inactive";
  };

  if (loading) {
    return (
      <DashboardLayout title="Employees">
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
    <DashboardLayout title="Employees">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        {/* Header */}
        <Box mb={4}>
          <Box
            display="flex"
            justifyContent="space-between"
            alignItems="flex-start"
            mb={2}
          >
            <Box>
              <Typography variant="h4" fontWeight={700} gutterBottom>
                Employee Management 👥
              </Typography>
              <Typography variant="body1" color="text.secondary">
                Manage your team members and their access credentials.
              </Typography>
            </Box>
            <Button
              variant="contained"
              startIcon={<Add />}
              onClick={handleCreateEmployee}
              sx={{ borderRadius: 2 }}
            >
              Add Employee
            </Button>
          </Box>
        </Box>

        {/* Stats Cards */}
        <Grid container spacing={3} mb={4}>
          <Grid item xs={12} sm={6} md={3}>
            <Card sx={{ borderRadius: 3, boxShadow: 2 }}>
              <CardContent>
                <Box display="flex" alignItems="center" gap={2}>
                  <Avatar
                    sx={{ bgcolor: "primary.main", width: 56, height: 56 }}
                  >
                    <Engineering />
                  </Avatar>
                  <Box>
                    <Typography variant="h4" fontWeight={700}>
                      {employees.length}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Total Employees
                    </Typography>
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} sm={6} md={3}>
            <Card sx={{ borderRadius: 3, boxShadow: 2 }}>
              <CardContent>
                <Box display="flex" alignItems="center" gap={2}>
                  <Avatar
                    sx={{ bgcolor: "success.main", width: 56, height: 56 }}
                  >
                    <Person />
                  </Avatar>
                  <Box>
                    <Typography variant="h4" fontWeight={700}>
                      {employees.filter((emp) => emp.isActive).length}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Active Employees
                    </Typography>
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} sm={6} md={3}>
            <Card sx={{ borderRadius: 3, boxShadow: 2 }}>
              <CardContent>
                <Box display="flex" alignItems="center" gap={2}>
                  <Avatar sx={{ bgcolor: "info.main", width: 56, height: 56 }}>
                    <Work />
                  </Avatar>
                  <Box>
                    <Typography variant="h4" fontWeight={700}>
                      {new Set(employees.map((emp) => emp.position)).size}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Positions
                    </Typography>
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} sm={6} md={3}>
            <Card sx={{ borderRadius: 3, boxShadow: 2 }}>
              <CardContent>
                <Box display="flex" alignItems="center" gap={2}>
                  <Avatar
                    sx={{ bgcolor: "warning.main", width: 56, height: 56 }}
                  >
                    <Star />
                  </Avatar>
                  <Box>
                    <Typography variant="h4" fontWeight={700}>
                      {employees.reduce(
                        (sum, emp) => sum + (emp.specialization?.length || 0),
                        0
                      )}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Total Skills
                    </Typography>
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        {/* Filters */}
        <Box mb={3}>
          <Grid container spacing={2}>
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                placeholder="Search employees..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <Search />
                    </InputAdornment>
                  ),
                }}
              />
            </Grid>
            <Grid item xs={12} md={4}>
              <FormControl fullWidth>
                <InputLabel>Filter by Position</InputLabel>
                <Select
                  value={departmentFilter}
                  label="Filter by Position"
                  onChange={(e) => setDepartmentFilter(e.target.value)}
                >
                  <MenuItem value="All">All Positions</MenuItem>
                  {positions.map((position) => (
                    <MenuItem key={position} value={position}>
                      {position}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
          </Grid>
        </Box>

        {/* Error State */}
        {error && (
          <Alert severity="error" sx={{ mb: 3 }}>
            {error}
          </Alert>
        )}

        {/* Employees Table */}
        <Card sx={{ borderRadius: 3 }}>
          <CardContent sx={{ p: 0 }}>
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Employee</TableCell>
                    <TableCell>Employee ID</TableCell>
                    <TableCell>Position</TableCell>
                    <TableCell>Specialization</TableCell>
                    <TableCell>Hire Date</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell>Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {filteredEmployees.map((employee) => (
                    <TableRow key={employee._id} hover>
                      <TableCell>
                        <Box display="flex" alignItems="center" gap={2}>
                          <Avatar sx={{ bgcolor: "primary.main" }}>
                            {employee.firstName.charAt(0)}
                            {employee.lastName.charAt(0)}
                          </Avatar>
                          <Box>
                            <Typography variant="subtitle2" fontWeight={600}>
                              {employee.firstName} {employee.lastName}
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                              {employee.email}
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                              {employee.phone}
                            </Typography>
                          </Box>
                        </Box>
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2" fontWeight={600}>
                          {employee.employeeId}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={employee.position}
                          variant="outlined"
                          color="primary"
                          size="small"
                        />
                      </TableCell>
                      <TableCell>
                        <Box>
                          {employee.specialization
                            ?.slice(0, 2)
                            .map((spec, index) => (
                              <Chip
                                key={index}
                                label={spec}
                                size="small"
                                variant="outlined"
                                sx={{ mr: 0.5, mb: 0.5 }}
                              />
                            ))}
                          {employee.specialization?.length > 2 && (
                            <Chip
                              label={`+${employee.specialization.length - 2}`}
                              size="small"
                              variant="outlined"
                              sx={{ mr: 0.5, mb: 0.5 }}
                            />
                          )}
                        </Box>
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2">
                          {new Date(employee.hireDate).toLocaleDateString()}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={getStatusText(employee)}
                          color={getStatusColor(employee)}
                          size="small"
                        />
                      </TableCell>
                      <TableCell>
                        <IconButton
                          size="small"
                          onClick={(e) => handleMenuClick(e, employee)}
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
          onClose={handleMenuClose}
        >
          <MenuItemComponent
            onClick={() => {
              handleEditEmployee(menuEmployee);
              handleMenuClose();
            }}
          >
            <Edit fontSize="small" sx={{ mr: 1 }} />
            Edit Employee
          </MenuItemComponent>
          <MenuItemComponent
            onClick={() => {
              handleToggleStatus(menuEmployee);
              handleMenuClose();
            }}
          >
            <VpnKey fontSize="small" sx={{ mr: 1 }} />
            {menuEmployee?.isActive ? "Deactivate" : "Activate"}
          </MenuItemComponent>
          <MenuItemComponent
            onClick={() => {
              handleDeleteEmployee(menuEmployee);
              handleMenuClose();
            }}
            sx={{ color: "error.main" }}
          >
            <Delete fontSize="small" sx={{ mr: 1 }} />
            Delete Employee
          </MenuItemComponent>
        </Menu>

        {/* Create/Edit Employee Dialog */}
        <Dialog
          open={openDialog}
          onClose={() => setOpenDialog(false)}
          maxWidth="md"
          fullWidth
        >
          <DialogTitle>
            {editMode ? "Edit Employee" : "Add New Employee"}
          </DialogTitle>
          <DialogContent>
            <Grid container spacing={2} sx={{ mt: 1 }}>
              {/* Personal Information */}
              <Grid item xs={12}>
                <Typography variant="h6" gutterBottom>
                  Personal Information
                </Typography>
              </Grid>
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="First Name"
                  value={formData.firstName}
                  onChange={(e) =>
                    handleFormChange("firstName", e.target.value)
                  }
                  required
                />
              </Grid>
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="Last Name"
                  value={formData.lastName}
                  onChange={(e) => handleFormChange("lastName", e.target.value)}
                  required
                />
              </Grid>
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="Email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => handleFormChange("email", e.target.value)}
                  required
                />
              </Grid>
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="Phone"
                  value={formData.phone}
                  onChange={(e) => handleFormChange("phone", e.target.value)}
                  required
                />
              </Grid>

              {/* Job Information */}
              <Grid item xs={12}>
                <Typography variant="h6" gutterBottom sx={{ mt: 2 }}>
                  Job Information
                </Typography>
              </Grid>
              <Grid item xs={12} md={6}>
                <FormControl fullWidth required>
                  <InputLabel>Position</InputLabel>
                  <Select
                    value={formData.position}
                    label="Position"
                    onChange={(e) =>
                      handleFormChange("position", e.target.value)
                    }
                  >
                    {positions.map((position) => (
                      <MenuItem key={position} value={position}>
                        {position}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} md={6}>
                <FormControl fullWidth>
                  <InputLabel>Specialization</InputLabel>
                  <Select
                    multiple
                    value={formData.specialization}
                    label="Specialization"
                    onChange={(e) =>
                      handleFormChange("specialization", e.target.value)
                    }
                  >
                    {specializationOptions.map((spec) => (
                      <MenuItem key={spec} value={spec}>
                        {spec}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="Hourly Rate"
                  type="number"
                  value={formData.hourlyRate}
                  onChange={(e) =>
                    handleFormChange("hourlyRate", e.target.value)
                  }
                  required
                />
              </Grid>
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="Hire Date"
                  type="date"
                  value={formData.hireDate}
                  onChange={(e) => handleFormChange("hireDate", e.target.value)}
                  InputLabelProps={{ shrink: true }}
                  required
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
                  fullWidth
                  label="Street Address"
                  value={formData.address.street}
                  onChange={(e) =>
                    handleFormChange("address.street", e.target.value)
                  }
                />
              </Grid>
              <Grid item xs={12} md={4}>
                <TextField
                  fullWidth
                  label="City"
                  value={formData.address.city}
                  onChange={(e) =>
                    handleFormChange("address.city", e.target.value)
                  }
                />
              </Grid>
              <Grid item xs={12} md={4}>
                <TextField
                  fullWidth
                  label="State"
                  value={formData.address.state}
                  onChange={(e) =>
                    handleFormChange("address.state", e.target.value)
                  }
                />
              </Grid>
              <Grid item xs={12} md={4}>
                <TextField
                  fullWidth
                  label="Zip Code"
                  value={formData.address.zipCode}
                  onChange={(e) =>
                    handleFormChange("address.zipCode", e.target.value)
                  }
                />
              </Grid>

              {/* Emergency Contact */}
              <Grid item xs={12}>
                <Typography variant="h6" gutterBottom sx={{ mt: 2 }}>
                  Emergency Contact
                </Typography>
              </Grid>
              <Grid item xs={12} md={4}>
                <TextField
                  fullWidth
                  label="Contact Name"
                  value={formData.emergencyContact.name}
                  onChange={(e) =>
                    handleFormChange("emergencyContact.name", e.target.value)
                  }
                />
              </Grid>
              <Grid item xs={12} md={4}>
                <TextField
                  fullWidth
                  label="Contact Phone"
                  value={formData.emergencyContact.phone}
                  onChange={(e) =>
                    handleFormChange("emergencyContact.phone", e.target.value)
                  }
                />
              </Grid>
              <Grid item xs={12} md={4}>
                <TextField
                  fullWidth
                  label="Relationship"
                  value={formData.emergencyContact.relationship}
                  onChange={(e) =>
                    handleFormChange(
                      "emergencyContact.relationship",
                      e.target.value
                    )
                  }
                />
              </Grid>

              {/* Notes */}
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Notes"
                  multiline
                  rows={3}
                  value={formData.notes}
                  onChange={(e) => handleFormChange("notes", e.target.value)}
                  sx={{ mt: 2 }}
                />
              </Grid>

              {/* Login Credentials Option */}
              {!editMode && (
                <Grid item xs={12}>
                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={formData.createLoginCredentials}
                        onChange={(e) =>
                          handleFormChange(
                            "createLoginCredentials",
                            e.target.checked
                          )
                        }
                      />
                    }
                    label={
                      <Box display="flex" alignItems="center" gap={1}>
                        <Password />
                        <Typography>
                          Create login credentials for employee dashboard access
                        </Typography>
                      </Box>
                    }
                    sx={{ mt: 2 }}
                  />
                </Grid>
              )}
            </Grid>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setOpenDialog(false)}>Cancel</Button>
            <Button onClick={handleSaveEmployee} variant="contained">
              {editMode ? "Update Employee" : "Create Employee"}
            </Button>
          </DialogActions>
        </Dialog>

        {/* Notification Snackbar */}
        <Snackbar
          open={notification.open}
          autoHideDuration={6000}
          onClose={() =>
            setNotification({ open: false, message: "", severity: "success" })
          }
          anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        >
          <Alert
            onClose={() =>
              setNotification({ open: false, message: "", severity: "success" })
            }
            severity={notification.severity}
            sx={{ width: "100%" }}
          >
            {notification.message}
          </Alert>
        </Snackbar>
      </motion.div>
    </DashboardLayout>
  );
};

export default EmployeesPage;
