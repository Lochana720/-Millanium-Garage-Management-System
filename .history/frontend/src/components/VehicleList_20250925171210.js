
// import React, { useEffect, useState } from 'react';
// import {
//   Box,
//   Grid,
//   Card,
//   CardContent,
//   Typography,
//   Avatar,
//   Button,
//   Dialog,
//   DialogTitle,
//   DialogContent,
//   DialogActions,
//   TextField,
//   CircularProgress,
//   useTheme
// } from '@mui/material';
// import { DirectionsCar, Add, Edit, Delete } from '@mui/icons-material';
// import { motion } from 'framer-motion';
// import { vehicleAPI } from '../services/api';
// import DashboardLayout from '../components/layouts/DashboardLayout';
// import { useAuth } from '../contexts/AuthContext';

// const initialForm = {
//   make: '',
//   model: '',
//   year: '',
//   registration: '',
// };

// const VehicleList = () => {
//   const theme = useTheme();
//   const { user } = useAuth();
//   const [vehicles, setVehicles] = useState([]);
//   const [loading, setLoading] = useState(true);
//   const [openDialog, setOpenDialog] = useState(false);
//   const [editMode, setEditMode] = useState(false);
//   const [form, setForm] = useState(initialForm);
//   const [selectedId, setSelectedId] = useState(null);
//   const [saving, setSaving] = useState(false);
//   const [error, setError] = useState('');

//   const fetchVehicles = async () => {
//     setLoading(true);
//     try {
//       const res = await vehicleAPI.getAll();
//       setVehicles(res.data);
//     } catch (err) {
//       setError('Failed to load vehicles');
//     }
//     setLoading(false);
//   };

//   useEffect(() => {
//     fetchVehicles();
//     // eslint-disable-next-line
//   }, []);

//   const handleOpenDialog = (vehicle = null) => {
//     if (vehicle) {
//       setForm({
//         make: vehicle.make,
//         model: vehicle.model,
//         year: vehicle.year,
//         registration: vehicle.registration,
//       });
//       setEditMode(true);
//       setSelectedId(vehicle._id);
//     } else {
//       setForm(initialForm);
//       setEditMode(false);
//       setSelectedId(null);
//     }
//     setOpenDialog(true);
//   };

//   const handleCloseDialog = () => {
//     setOpenDialog(false);
//     setForm(initialForm);
//     setEditMode(false);
//     setSelectedId(null);
//     setError('');
//   };

//   const handleChange = (e) => {
//     setForm({ ...form, [e.target.name]: e.target.value });
//   };

//   const handleSave = async () => {
//     setSaving(true);
//     try {
//       if (editMode) {
//         await vehicleAPI.update(selectedId, form);
//       } else {
//         // Add owner field for new vehicle
//         await vehicleAPI.create({ ...form, owner: user?._id });
//       }
//       await fetchVehicles();
//       handleCloseDialog();
//     } catch (err) {
//       setError('Failed to save vehicle');
//     }
//     setSaving(false);
//   };

//   const handleDelete = async (id) => {
//     if (!window.confirm('Are you sure you want to delete this vehicle?')) return;
//     setSaving(true);
//     try {
//       await vehicleAPI.remove(id);
//       await fetchVehicles();
//     } catch (err) {
//       setError('Failed to delete vehicle');
//     }
//     setSaving(false);
//   };

//   if (loading) return <Box display="flex" justifyContent="center" alignItems="center" minHeight={200}><CircularProgress /></Box>;

//   return (
//     <DashboardLayout title="My Vehicles">
//       <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
//         <Typography variant="h5" fontWeight={700}>All Vehicles</Typography>
//         <Button variant="contained" startIcon={<Add />} onClick={() => handleOpenDialog()}>
//           Add Vehicle
//         </Button>
//       </Box>
//       {error && <Typography color="error" mb={2}>{error}</Typography>}
//       <Grid container spacing={3}>
//         {vehicles.length === 0 ? (
//           <Grid item xs={12}>
//             <Box textAlign="center" py={4}>
//               <DirectionsCar sx={{ fontSize: 64, color: 'text.secondary', mb: 2 }} />
//               <Typography variant="h6" color="text.secondary" gutterBottom>
//                 No vehicles yet
//               </Typography>
//               <Typography variant="body2" color="text.secondary">
//                 Add your first vehicle to get started
//               </Typography>
//             </Box>
//           </Grid>
//         ) : (
//           vehicles.map((v) => (
//             <Grid item xs={12} sm={6} md={4} key={v._id}>
//               <motion.div whileHover={{ scale: 1.02 }} transition={{ type: "spring", stiffness: 300 }}>
//                 <Card sx={{ borderRadius: 3, boxShadow: 3, height: '100%' }}>
//                   <CardContent>
//                     <Box display="flex" alignItems="center" gap={2} mb={2}>
//                       <Avatar sx={{ bgcolor: theme.palette.primary.main, width: 48, height: 48 }}>
//                         <DirectionsCar fontSize="large" />
//                       </Avatar>
//                       <Box>
//                         <Typography variant="h6" fontWeight={600}>{v.make} {v.model}</Typography>
//                         <Typography variant="body2" color="text.secondary">{v.registration}</Typography>
//                       </Box>
//                     </Box>
//                     <Typography variant="body2" color="text.secondary" mb={1}>
//                       Year: <b>{v.year}</b>
//                     </Typography>
//                     <Box display="flex" gap={1} mt={2}>
//                       <Button size="small" variant="outlined" startIcon={<Edit />} onClick={() => handleOpenDialog(v)}>
//                         Edit
//                       </Button>
//                       <Button size="small" variant="outlined" color="error" startIcon={<Delete />} onClick={() => handleDelete(v._id)}>
//                         Delete
//                       </Button>
//                     </Box>
//                   </CardContent>
//                 </Card>
//               </motion.div>
//             </Grid>
//           ))
//         )}
//       </Grid>

//       {/* Add/Edit Dialog */}
//       <Dialog open={openDialog} onClose={handleCloseDialog} maxWidth="xs" fullWidth>
//         <DialogTitle>{editMode ? 'Edit Vehicle' : 'Add Vehicle'}</DialogTitle>
//         <DialogContent>
//           <TextField
//             margin="dense"
//             label="Make"
//             name="make"
//             value={form.make}
//             onChange={handleChange}
//             fullWidth
//             required
//           />
//           <TextField
//             margin="dense"
//             label="Model"
//             name="model"
//             value={form.model}
//             onChange={handleChange}
//             fullWidth
//             required
//           />
//           <TextField
//             margin="dense"
//             label="Year"
//             name="year"
//             value={form.year}
//             onChange={handleChange}
//             fullWidth
//             required
//             type="number"
//           />
//           <TextField
//             margin="dense"
//             label="Registration"
//             name="registration"
//             value={form.registration}
//             onChange={handleChange}
//             fullWidth
//             required
//           />
//           {error && <Typography color="error" mt={1}>{error}</Typography>}
//         </DialogContent>
//         <DialogActions>
//           <Button onClick={handleCloseDialog} disabled={saving}>Cancel</Button>
//           <Button onClick={handleSave} variant="contained" disabled={saving}>{saving ? <CircularProgress size={20} /> : 'Save'}</Button>
//         </DialogActions>
//       </Dialog>
//     </DashboardLayout>
//   );
// };

// export default VehicleList;


import React, { useEffect, useState } from 'react';
import {
  Box, Grid, Card, CardContent, Typography, Avatar, Button,
  Dialog, DialogTitle, DialogContent, DialogActions, TextField, CircularProgress, useTheme
} from '@mui/material';
import { DirectionsCar, Add, Edit, Delete } from '@mui/icons-material';
import { motion } from 'framer-motion';
import { vehicleAPI } from '../services/api';
import DashboardLayout from '../components/layouts/DashboardLayout';
import { useAuth } from '../contexts/AuthContext';

const initialForm = { make: '', model: '', year: '', licensePlate: '', vin: '', color: '', mileage: '', notes: '' };

const VehicleList = ({ isAdmin = false }) => {
  const theme = useTheme();
  const { user } = useAuth();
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

  useEffect(() => { fetchVehicles(); }, []);

  const handleOpenDialog = (vehicle = null) => {
    if (vehicle) {
      setForm({
        make: vehicle.make,
        model: vehicle.model,
        year: vehicle.year,
        licensePlate: vehicle.licensePlate || vehicle.registration || '',
        vin: vehicle.vin || '',
        color: vehicle.color || '',
        mileage: vehicle.mileage || '',
        notes: vehicle.notes || ''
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

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSave = async () => {
    setSaving(true);
    try {
      const payload = {
        make: form.make,
        model: form.model,
        year: Number(form.year),
        licensePlate: form.licensePlate,
        vin: form.vin,
        color: form.color,
        mileage: form.mileage ? Number(form.mileage) : 0,
        notes: form.notes
      };

      if (editMode) {
        await vehicleAPI.update(selectedId, payload);
      } else {
        await vehicleAPI.create({ ...payload, owner: user?._id });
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
    <DashboardLayout title="My Vehicles">
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h5" fontWeight={700}>All Vehicles</Typography>
        <Button variant="contained" startIcon={<Add />} onClick={() => handleOpenDialog()}>
          Add Vehicle
        </Button>
      </Box>
      {error && <Typography color="error" mb={2}>{error}</Typography>}
      <Grid container spacing={3}>
        {vehicles.length === 0 ? (
          <Grid item xs={12}>
            <Box textAlign="center" py={4}>
              <DirectionsCar sx={{ fontSize: 64, color: 'text.secondary', mb: 2 }} />
              <Typography variant="h6" color="text.secondary" gutterBottom>
                No vehicles yet
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Add your first vehicle to get started
              </Typography>
            </Box>
          </Grid>
        ) : (
          vehicles.map((v) => (
            <Grid item xs={12} sm={6} md={4} key={v._id}>
              <motion.div whileHover={{ scale: 1.02 }} transition={{ type: "spring", stiffness: 300 }}>
                <Card sx={{ borderRadius: 3, boxShadow: 3, height: '100%' }}>
                  <CardContent>
                    <Box display="flex" alignItems="center" gap={2} mb={2}>
                      <Avatar sx={{ bgcolor: theme.palette.primary.main, width: 48, height: 48 }}>
                        <DirectionsCar fontSize="large" />
                      </Avatar>
                        <Box>
                          <Typography variant="h6" fontWeight={600}>{v.make} {v.model}</Typography>
                          <Typography variant="body2" color="text.secondary">{v.licensePlate || v.registration}</Typography>
                          {isAdmin && v.owner && (
                            <Typography variant="caption" color="text.secondary" display="block">
                              Owner: {v.owner.firstName} {v.owner.lastName} &nbsp; (<a href={`mailto:${v.owner.email}`}>{v.owner.email}</a>)
                            </Typography>
                          )}
                        </Box>
                    </Box>
                    <Typography variant="body2" color="text.secondary" mb={1}>
                      Year: <b>{v.year}</b>
                    </Typography>
                    <Box display="flex" gap={1} mt={2}>
                      <Button size="small" variant="outlined" startIcon={<Edit />} onClick={() => handleOpenDialog(v)}>
                        Edit
                      </Button>
                      <Button size="small" variant="outlined" color="error" startIcon={<Delete />} onClick={() => handleDelete(v._id)}>
                        Delete
                      </Button>
                    </Box>
                  </CardContent>
                </Card>
              </motion.div>
            </Grid>
          ))
        )}
      </Grid>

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
          {error && <Typography color="error" mt={1}>{error}</Typography>}
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseDialog} disabled={saving}>Cancel</Button>
          <Button onClick={handleSave} variant="contained" disabled={saving}>{saving ? <CircularProgress size={20} /> : 'Save'}</Button>
        </DialogActions>
      </Dialog>
    </DashboardLayout>
  );
};

export default VehicleList;