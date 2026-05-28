
import React, { useEffect, useState } from 'react';
import {
  Box,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Button,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  CircularProgress,
  Tooltip,
  Avatar
} from '@mui/material';
import { Add, Edit, Delete } from '@mui/icons-material';
import { vehicleAPI } from '../services/api';

const initialForm = {
  make: '',
  model: '',
  year: '',
  registration: '',
  owner: '',
};

const VehicleList = ({ isAdmin }) => {
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [openDialog, setOpenDialog] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [form, setForm] = useState(initialForm);
  const [selectedId, setSelectedId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const fetchVehicles = async () => {
    setLoading(true);
    try {
      const res = await vehicleAPI.getAll();
      setVehicles(res.data);
    } catch (err) {
      setError('Failed to load vehicles');
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchVehicles();
    // eslint-disable-next-line
  }, []);

  const handleOpenDialog = (vehicle = null) => {
    if (vehicle) {
      setForm({
        make: vehicle.make,
        model: vehicle.model,
        year: vehicle.year,
        registration: vehicle.registration,
        owner: vehicle.owner?._id || '',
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
    setError('');
  };

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      if (editMode) {
        await vehicleAPI.update(selectedId, form);
      } else {
        await vehicleAPI.create(form);
      }
      await fetchVehicles();
      handleCloseDialog();
    } catch (err) {
      setError('Failed to save vehicle');
    }
    setSaving(false);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this vehicle?')) return;
    setSaving(true);
    try {
      await vehicleAPI.remove(id);
      await fetchVehicles();
    } catch (err) {
      setError('Failed to delete vehicle');
    }
    setSaving(false);
  };

  if (loading) return <Box display="flex" justifyContent="center" alignItems="center" minHeight={200}><CircularProgress /></Box>;

  return (
    <Box>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
        <Typography variant="h5">{isAdmin ? 'All Vehicles' : 'My Vehicles'}</Typography>
        <Button variant="contained" startIcon={<Add />} onClick={() => handleOpenDialog()}>
          Add Vehicle
        </Button>
      </Box>
      {error && <Typography color="error" mb={2}>{error}</Typography>}
      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Make</TableCell>
              <TableCell>Model</TableCell>
              <TableCell>Year</TableCell>
              <TableCell>Registration</TableCell>
              {isAdmin && <TableCell>Owner</TableCell>}
              <TableCell align="right">Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {vehicles.map((v) => (
              <TableRow key={v._id}>
                <TableCell>{v.make}</TableCell>
                <TableCell>{v.model}</TableCell>
                <TableCell>{v.year}</TableCell>
                <TableCell>{v.registration}</TableCell>
                {isAdmin && (
                  <TableCell>
                    {v.owner ? (
                      <Tooltip title={v.owner.email || ''}>
                        <Box display="flex" alignItems="center" gap={1}>
                          <Avatar sx={{ width: 24, height: 24, fontSize: 14 }}>
                            {v.owner.firstName?.[0]?.toUpperCase() || 'U'}
                          </Avatar>
                          <span>{v.owner.firstName} {v.owner.lastName}</span>
                        </Box>
                      </Tooltip>
                    ) : 'N/A'}
                  </TableCell>
                )}
                <TableCell align="right">
                  <IconButton color="primary" onClick={() => handleOpenDialog(v)}><Edit /></IconButton>
                  <IconButton color="error" onClick={() => handleDelete(v._id)}><Delete /></IconButton>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Add/Edit Dialog */}
      <Dialog open={openDialog} onClose={handleCloseDialog} maxWidth="xs" fullWidth>
        <DialogTitle>{editMode ? 'Edit Vehicle' : 'Add Vehicle'}</DialogTitle>
        <DialogContent>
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
            label="Registration"
            name="registration"
            value={form.registration}
            onChange={handleChange}
            fullWidth
            required
          />
          {isAdmin && (
            <TextField
              margin="dense"
              label="Owner User ID"
              name="owner"
              value={form.owner}
              onChange={handleChange}
              fullWidth
              required
              helperText="Enter the User ID of the owner."
            />
          )}
          {error && <Typography color="error" mt={1}>{error}</Typography>}
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseDialog} disabled={saving}>Cancel</Button>
          <Button onClick={handleSave} variant="contained" disabled={saving}>{saving ? <CircularProgress size={20} /> : 'Save'}</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default VehicleList;