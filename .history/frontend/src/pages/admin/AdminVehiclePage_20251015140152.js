import React, { useEffect, useState, useMemo } from "react";
import {
  Box,
  Typography,
  CircularProgress,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  IconButton,
  Tooltip,
  Dialog,
  DialogTitle,
  DialogContent,
  TextField,
  DialogActions,
  Button,
  Paper,
  TableContainer,
  TablePagination,
  InputBase,
  Avatar,
  Stack,
  MenuItem,
  Grid,
  Card,
  CardContent,
} from "@mui/material";
import {
  Edit,
  Delete,
  Search,
  DirectionsCar,
  Person,
  Speed,
  CalendarToday,
} from "@mui/icons-material";
import DashboardLayout from "../../components/layouts/DashboardLayout";
import { vehicleAPI, usersAPI } from "../../services/api";

const initialForm = {
  make: "",
  model: "",
  year: "",
  licensePlate: "",
  vin: "",
  color: "",
  mileage: "",
  notes: "",
};

const AdminVehiclesPage = () => {
  const [vehicles, setVehicles] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [openDialog, setOpenDialog] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [form, setForm] = useState(initialForm);
  const [selectedId, setSelectedId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  const fetchVehicles = async () => {
    setLoading(true);
    setError("");
    try {
      // Fetch vehicles from Vehicle collection (if any)
      const [vRes, cRes] = await Promise.all([
        vehicleAPI.getAll(),
        usersAPI.getAllCustomers(),
      ]);

      const fromVehicles = Array.isArray(vRes.data) ? vRes.data : [];

      // customers may have embedded vehicles array
      const customers = Array.isArray(cRes.data) ? cRes.data : [];
      setCustomers(customers);

      const embeddedVehicles = [];
      customers.forEach((cust) => {
        if (Array.isArray(cust.vehicles)) {
          cust.vehicles.forEach((veh) => {
            // normalize embedded vehicle to look like vehicles collection result
            embeddedVehicles.push({
              _id: veh._id,
              make: veh.make,
              model: veh.model,
              year: veh.year,
              licensePlate: veh.licensePlate || veh.registration,
              registration: veh.registration || veh.licensePlate,
              vin: veh.vin || "",
              color: veh.color || "",
              mileage: veh.mileage || 0,
              notes: veh.notes || "",
              owner: {
                _id: cust._id,
                firstName: cust.firstName,
                lastName: cust.lastName,
                email: cust.email,
              },
            });
          });
        }
      });

      // merge, prefer vehicle collection items when ids collide
      const map = new Map();
      fromVehicles.forEach((v) => map.set(String(v._id), v));
      embeddedVehicles.forEach((v) => {
        if (!map.has(String(v._id))) map.set(String(v._id), v);
      });

      setVehicles(Array.from(map.values()));
      console.log("Loaded vehicles:", Array.from(map.values()).length);
    } catch (err) {
      console.error("Failed to fetch vehicles", err);
      setError("Failed to load vehicles");
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchVehicles();
  }, []);

  const handleDelete = async (id) => {
    console.log("handleDelete called with ID:", id, "Type:", typeof id);
    if (!id) {
      alert("Error: Vehicle ID is missing");
      return;
    }
    if (!window.confirm("Are you sure you want to delete this vehicle?"))
      return;
    try {
      console.log("Calling vehicleAPI.remove with ID:", id);
      await vehicleAPI.remove(id);
      await fetchVehicles();
      setError(""); // Clear any previous errors
    } catch (err) {
      console.error("Failed to delete vehicle", err);
      console.error("Error response:", err.response?.data);
      const errorMsg =
        err.response?.data?.message ||
        err.message ||
        "Failed to delete vehicle";
      setError(errorMsg);
      alert(`Error: ${errorMsg}`);
    }
  };

  const handleOpenDialog = (vehicle) => {
    if (vehicle) {
      setForm({
        make: vehicle.make || "",
        model: vehicle.model || "",
        year: vehicle.year || "",
        licensePlate: vehicle.licensePlate || vehicle.registration || "",
        vin: vehicle.vin || "",
        color: vehicle.color || "",
        mileage: vehicle.mileage || "",
        notes: vehicle.notes || "",
      });
      setEditMode(true);
      setSelectedId(vehicle._id);
    } else {
      setForm(initialForm);
      setEditMode(false);
      setSelectedId(null);
    }
    setOpenDialog(true);
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
    setForm(initialForm);
    setEditMode(false);
    setSelectedId(null);
  };

  const handleChange = (e) =>
    setForm({ ...form, [e.target.name]: e.target.value });

  const handleSave = async () => {
    setSaving(true);
    setError(""); // Clear any previous errors
    try {
      const payload = {
        make: form.make,
        model: form.model,
        year: Number(form.year),
        licensePlate: form.licensePlate,
        vin: form.vin,
        color: form.color,
        mileage: form.mileage ? Number(form.mileage) : 0,
        notes: form.notes,
      };

      if (editMode && selectedId) {
        console.log(
          "Updating vehicle with ID:",
          selectedId,
          "Payload:",
          payload
        );
        const response = await vehicleAPI.update(selectedId, payload);
        console.log("Vehicle updated:", response.data);
      } else {
        // creating new vehicle requires an owner
        if (!form.owner) {
          setError("Please select an owner for the vehicle");
          setSaving(false);
          return;
        }
        const response = await vehicleAPI.create({
          ...payload,
          owner: form.owner,
        });
        console.log("Vehicle created:", response.data);
      }
      await fetchVehicles();
      handleCloseDialog();
    } catch (err) {
      console.error("Failed to save vehicle", err);
      const errorMsg =
        err.response?.data?.message || err.message || "Failed to save vehicle";
      setError(errorMsg);
      alert(`Error: ${errorMsg}`);
    }
    setSaving(false);
  };

  const handleChangePage = (event, newPage) => {
    setPage(newPage);
  };

  const handleChangeRowsPerPage = (event) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  const getOwnerInitials = (owner) => {
    if (!owner) return "";
    const a = owner.firstName ? owner.firstName[0] : "";
    const b = owner.lastName ? owner.lastName[0] : "";
    return (a + b).toUpperCase();
  };

  const filteredVehicles = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return vehicles;
    return vehicles.filter((v) => {
      const ownerName = v.owner
        ? `${v.owner.firstName} ${v.owner.lastName}`
        : "";
      return (
        (v.make || "").toString().toLowerCase().includes(q) ||
        (v.model || "").toString().toLowerCase().includes(q) ||
        (v.licensePlate || v.registration || "")
          .toString()
          .toLowerCase()
          .includes(q) ||
        ownerName.toLowerCase().includes(q) ||
        (v.vin || "").toString().toLowerCase().includes(q)
      );
    });
  }, [vehicles, query]);

  const displayRows = useMemo(() => {
    const start = page * rowsPerPage;
    return filteredVehicles.slice(start, start + rowsPerPage);
  }, [filteredVehicles, page, rowsPerPage]);

  // Calculate statistics
  const totalVehicles = vehicles.length;
  const totalCustomersWithVehicles = new Set(
    vehicles.filter((v) => v.owner).map((v) => v.owner._id)
  ).size;
  const avgMileage =
    vehicles.length > 0
      ? Math.round(
          vehicles.reduce((sum, v) => sum + (Number(v.mileage) || 0), 0) /
            vehicles.length
        )
      : 0;
  const currentYear = new Date().getFullYear();
  const recentVehicles = vehicles.filter(
    (v) => v.year && v.year >= currentYear - 5
  ).length;

  return (
    <DashboardLayout title="Vehicles (Admin)">
      <Box
        display="flex"
        justifyContent="space-between"
        alignItems="center"
        mb={3}
      >
        <Typography variant="h5" fontWeight={700}>
          All Vehicles
        </Typography>
        <Button variant="contained" onClick={() => handleOpenDialog(null)}>
          New Vehicle
        </Button>
      </Box>

      {/* Stats Cards */}
      <Grid container spacing={3} mb={4}>
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ borderRadius: 3, boxShadow: 2 }}>
            <CardContent>
              <Box display="flex" alignItems="center" gap={2}>
                <Avatar sx={{ bgcolor: "primary.main", width: 56, height: 56 }}>
                  <DirectionsCar />
                </Avatar>
                <Box>
                  <Typography variant="h4" fontWeight={700}>
                    {totalVehicles}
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
          <Card sx={{ borderRadius: 3, boxShadow: 2 }}>
            <CardContent>
              <Box display="flex" alignItems="center" gap={2}>
                <Avatar sx={{ bgcolor: "success.main", width: 56, height: 56 }}>
                  <Person />
                </Avatar>
                <Box>
                  <Typography variant="h4" fontWeight={700}>
                    {totalCustomersWithVehicles}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Vehicle Owners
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
                  <Speed />
                </Avatar>
                <Box>
                  <Typography variant="h4" fontWeight={700}>
                    {avgMileage.toLocaleString()}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Avg. Mileage (km)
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
                <Avatar sx={{ bgcolor: "warning.main", width: 56, height: 56 }}>
                  <CalendarToday />
                </Avatar>
                <Box>
                  <Typography variant="h4" fontWeight={700}>
                    {recentVehicles}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Recent Models (5yr)
                  </Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Paper
        sx={{ mb: 2, p: 1, display: "flex", alignItems: "center", gap: 2 }}
      >
        <Search />
        <InputBase
          placeholder="Search by owner, make, model, plate or VIN"
          sx={{ flex: 1 }}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setPage(0);
          }}
        />
      </Paper>

      {loading ? (
        <Box
          display="flex"
          justifyContent="center"
          alignItems="center"
          minHeight={200}
        >
          <CircularProgress />
        </Box>
      ) : error ? (
        <Typography color="error">{error}</Typography>
      ) : (
        <TableContainer component={Paper} sx={{ mb: 2 }}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Owner</TableCell>
                <TableCell>Make</TableCell>
                <TableCell>Model</TableCell>
                <TableCell>Year</TableCell>
                <TableCell>License Plate</TableCell>
                <TableCell>VIN</TableCell>
                <TableCell>Color</TableCell>
                <TableCell>Mileage</TableCell>
                <TableCell>Notes</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {displayRows.map((v) => (
                <TableRow key={v._id} hover>
                  <TableCell>
                    <Stack direction="row" spacing={1} alignItems="center">
                      <Avatar sx={{ width: 32, height: 32, fontSize: 13 }}>
                        {getOwnerInitials(v.owner)}
                      </Avatar>
                      <Box>
                        <Typography variant="body2">
                          {v.owner
                            ? `${v.owner.firstName} ${v.owner.lastName}`
                            : "—"}
                        </Typography>
                        {v.owner && v.owner.email ? (
                          <Typography variant="caption" color="text.secondary">
                            {v.owner.email}
                          </Typography>
                        ) : null}
                      </Box>
                    </Stack>
                  </TableCell>
                  <TableCell>{v.make}</TableCell>
                  <TableCell>{v.model}</TableCell>
                  <TableCell>{v.year}</TableCell>
                  <TableCell>{v.licensePlate || v.registration}</TableCell>
                  <TableCell>{v.vin}</TableCell>
                  <TableCell>{v.color}</TableCell>
                  <TableCell>{v.mileage}</TableCell>
                  <TableCell>{v.notes}</TableCell>
                  <TableCell align="right">
                    <Tooltip title="Edit">
                      <IconButton
                        size="small"
                        onClick={() => handleOpenDialog(v)}
                      >
                        <Edit fontSize="small" />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Delete">
                      <IconButton
                        size="small"
                        color="error"
                        onClick={() => handleDelete(v._id)}
                      >
                        <Delete fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <TablePagination
            component="div"
            count={filteredVehicles.length}
            page={page}
            onPageChange={handleChangePage}
            rowsPerPage={rowsPerPage}
            onRowsPerPageChange={handleChangeRowsPerPage}
            rowsPerPageOptions={[5, 10, 25]}
          />
        </TableContainer>
      )}

      <Dialog
        open={openDialog}
        onClose={handleCloseDialog}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle>{editMode ? "Edit Vehicle" : "New Vehicle"}</DialogTitle>
        <DialogContent>
          {!editMode && (
            <TextField
              margin="dense"
              select
              label="Owner"
              name="owner"
              value={form.owner || ""}
              onChange={(e) => setForm({ ...form, owner: e.target.value })}
              fullWidth
              required
            >
              {customers.map((c) => (
                <MenuItem key={c._id} value={c._id}>
                  {c.firstName} {c.lastName} — {c.email}
                </MenuItem>
              ))}
            </TextField>
          )}
          <TextField
            margin="dense"
            label="Make"
            name="make"
            value={form.make}
            onChange={handleChange}
            fullWidth
            required
          />
          <TextField
            margin="dense"
            label="Model"
            name="model"
            value={form.model}
            onChange={handleChange}
            fullWidth
            required
          />
          <TextField
            margin="dense"
            label="Year"
            name="year"
            value={form.year}
            onChange={handleChange}
            fullWidth
            required
            type="number"
          />
          <TextField
            margin="dense"
            label="License Plate"
            name="licensePlate"
            value={form.licensePlate}
            onChange={handleChange}
            fullWidth
            required
          />
          <TextField
            margin="dense"
            label="VIN"
            name="vin"
            value={form.vin}
            onChange={handleChange}
            fullWidth
          />
          <TextField
            margin="dense"
            label="Color"
            name="color"
            value={form.color}
            onChange={handleChange}
            fullWidth
          />
          <TextField
            margin="dense"
            label="Mileage"
            name="mileage"
            value={form.mileage}
            onChange={handleChange}
            fullWidth
            type="number"
          />
          <TextField
            margin="dense"
            label="Notes"
            name="notes"
            value={form.notes}
            onChange={handleChange}
            fullWidth
            multiline
            rows={3}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseDialog} disabled={saving}>
            Cancel
          </Button>
          <Button onClick={handleSave} variant="contained" disabled={saving}>
            {saving ? (
              <CircularProgress size={20} />
            ) : editMode ? (
              "Save"
            ) : (
              "Create"
            )}
          </Button>
        </DialogActions>
      </Dialog>
    </DashboardLayout>
  );
};

export default AdminVehiclesPage;
