import React, { useState, useEffect, useCallback } from 'react';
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
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Alert,
  Snackbar,
  Avatar,
  Divider,
  List,
  ListItem,
  ListItemText,
  IconButton
} from '@mui/material';
import {
  Work,
  Schedule,
  CheckCircle,
  Warning,
  AccessTime,
  Person,
  Phone,
  Email,
  DirectionsCar,
  Build,
  Edit,
  Save,
  Cancel,
  AddCircleOutline,
  Delete
} from '@mui/icons-material';
import { motion } from 'framer-motion';
import DashboardLayout from '../../components/layouts/DashboardLayout';
import { jobsAPI, inventoryAPI } from '../../services/api';

const EmployeeJobsPage = () => {
  const theme = useTheme();
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedJob, setSelectedJob] = useState(null);
  const [openDialog, setOpenDialog] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [jobUpdate, setJobUpdate] = useState({
    status: '',
    notes: '',
    progressPercentage: 0
  });
  const [notification, setNotification] = useState({ open: false, message: '', severity: 'success' });
  // --- NEW STATE: For managing inventory allocation ---
  const [categories, setCategories] = useState([]);
  const [inventoryItems, setInventoryItems] = useState([]);
  const [filteredItems, setFilteredItems] = useState([]);
  const [newAllocation, setNewAllocation] = useState({ category: '', itemName: '', quantity: 1 });
  const [stagedAllocations, setStagedAllocations] = useState([]); // Items to be added in the current edit session

  const fetchData = useCallback(async () => {
      try {
        setLoading(true);
        setError(null);
        
        // Fetch all data in parallel
        const [jobsResponse, categoriesResponse, itemsResponse] = await Promise.all([
          jobsAPI.getEmployeeJobs(),
          inventoryAPI.getCategories(), // You need to create this API endpoint
          inventoryAPI.getAllItems()    // You need to create this API endpoint
        ]);
        /*const jobsData = Array.isArray(jobsResponse) ? jobsResponse : jobsResponse.data;
        setJobs(jobsData || []);
        setCategories(categoriesResponse.data || []);
        setInventoryItems(itemsResponse.data || []);*/

        // 1. Jobs Data (Already handled correctly, handles both array and {data: array})
        const jobsData = Array.isArray(jobsResponse) ? jobsResponse : jobsResponse.data;
        setJobs(jobsData || []);
        
        // 2. Categories Fix: Extract the actual array from categoriesResponse.data (Axios data)
        // The backend returns { data: [...] }
        const categoriesData = categoriesResponse.data?.data || [];
        setCategories(categoriesData); // Set state to the extracted array

        // 3. Inventory Items Fix: Extract the actual array from itemsResponse.data (Axios data)
        // The backend returns { data: [...] }
        const inventoryItemsData = itemsResponse.data?.data || [];
        setInventoryItems(inventoryItemsData);


      } catch (err) {
        console.error('Error fetching data:', err);
        setError('Failed to load page data. Please try again.');
        setJobs([]);
      } finally {
        setLoading(false);
      }
    }, []);
  
  useEffect(() => {
    fetchData();
  }, [fetchData]);
  
  //Reset states when opening a job
  const handleViewJob = (job) => {
    setSelectedJob(job);
    setJobUpdate({
      status: job.status,
      notes: job.employeeNotes || '',
      progressPercentage: job.progressPercentage || 0
    });
    setEditMode(false);
    setStagedAllocations([]); // Clear any previously staged items
    setNewAllocation({ category: '', itemName: '', quantity: 1 }); // Reset allocation form
    setOpenDialog(true);
  };
  //Enter edit mode
  const handleEditJob = () => {
    setEditMode(true);
  };
  //Send data to backend
  const handleSaveJob = async () => {
    try {
      await jobsAPI.updateEmployeeJob(selectedJob._id, {
        status: jobUpdate.status,
        progressPercentage: jobUpdate.progressPercentage,
        employeeNotes: jobUpdate.notes,
        newAllocations: stagedAllocations,
      });
      
      setNotification({
        open: true,
        message: 'Job updated successfully!',
        severity: 'success'
      });
      
      setEditMode(false);
      setOpenDialog(false);
      fetchData();
    } catch (err) {
      console.error('Error updating job:', err);
      const errorMessage = err.response?.data?.message || 'Failed to update job. Please try again.';
      setNotification({
        open: true,
        message: errorMessage,
        severity: 'error'
      });
    }
  };

  // --- NEW FUNCTION: Delete a saved allocation and return to inventory ---
  const handleDeleteAllocation = async (allocationId) => {
    if (!window.confirm('Are you sure you want to remove this item and return it to stock?')) {
      return;
    }
    try {
      // Call the new API endpoint
      await jobsAPI.deleteAllocatedItem(selectedJob._id, allocationId);

      // Optimistic UI update: remove the item from the local state
      setSelectedJob(prevJob => ({
        ...prevJob,
        allocatedItems: prevJob.allocatedItems.filter(item => item._id !== allocationId)
      }));
      
      setNotification({
        open: true,
        message: 'Item returned to inventory successfully!',
        severity: 'success'
      });
      // Refresh the main jobs list to reflect any changes
      fetchData();

    } catch (err) {
      console.error('Error removing allocated item:', err);
      const errorMessage = err.response?.data?.message || 'Failed to return item. Please try again.';
      setNotification({
        open: true,
        message: errorMessage,
        severity: 'error'
      });
    }
  };

  //Cancel edits and reset states
  const handleCancelEdit = () => {
    setJobUpdate({
      status: selectedJob.status,
      notes: selectedJob.employeeNotes || '',
      progressPercentage: selectedJob.progressPercentage || 0
    });
    setStagedAllocations([]);
    setEditMode(false);
  };

  //Handle category selection to filter items
  const handleCategoryChange = (e) => {
    const category = e.target.value;
    setNewAllocation({ ...newAllocation, category, itemName: '' });
    setFilteredItems(inventoryItems.filter(item => item.category === category));
  };

  //Stage an item for allocation
  const handleAddAllocation = () => {
    if (!newAllocation.category || !newAllocation.itemName || newAllocation.quantity < 1) {
      setNotification({ open: true, message: 'Please select a category, item, and a valid quantity.', severity: 'warning' });
      return;
    }
    
    const selectedItem = inventoryItems.find(item => item.name === newAllocation.itemName);
    if (selectedItem.stock.currentQuantity < newAllocation.quantity) {
        setNotification({ open: true, message: `Insufficient stock for ${selectedItem.name}. Only ${selectedItem.stock.currentQuantity} available.`, severity: 'warning' });
        return;
    }

    setStagedAllocations([...stagedAllocations, { ...newAllocation }]);
    // Reset form for next item
    setNewAllocation({ category: '', itemName: '', quantity: 1 });
    setFilteredItems([]);
  };

  //Remove a staged item
  const handleRemoveStaged = (index) => {
    setStagedAllocations(stagedAllocations.filter((_, i) => i !== index));
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'Pending': return 'warning';
      case 'In Progress': return 'info';
      case 'Quality Check': return 'primary';
      case 'Completed': return 'success';
      default: return 'default';
    }
  };

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'High': return 'error';
      case 'Medium': return 'warning';
      case 'Low': return 'success';
      default: return 'default';
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  if (loading) {
    return (
      <DashboardLayout title="My Jobs">
        <Box display="flex" justifyContent="center" alignItems="center" height="400px">
          <CircularProgress />
        </Box>
      </DashboardLayout>
    );
  }

  if (error) {
    return (
      <DashboardLayout title="My Jobs">
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="My Jobs">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        {/* Header */}
        <Box mb={4}>
          <Typography variant="h4" fontWeight={700} gutterBottom>
            My Assigned Jobs 🔧
          </Typography>
          <Typography variant="body1" color="text.secondary">
            View and manage your assigned repair jobs and track progress.
          </Typography>
        </Box>

        {/* Jobs Summary Cards */}
        <Grid container spacing={3} mb={4}>
          <Grid item xs={12} sm={6} md={3}>
            <Card sx={{ borderRadius: 3, background: `linear-gradient(135deg, ${alpha(theme.palette.warning.main, 0.1)} 0%, ${alpha(theme.palette.warning.main, 0.05)} 100%)` }}>
              <CardContent>
                <Box display="flex" alignItems="center" gap={2}>
                  <Avatar sx={{ bgcolor: 'warning.main' }}>
                    <Schedule />
                  </Avatar>
                  <Box>
                    <Typography variant="h4" fontWeight={700}>
                      {jobs.filter(job => job.status === 'Pending').length}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Pending Jobs
                    </Typography>
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Card sx={{ borderRadius: 3, background: `linear-gradient(135deg, ${alpha(theme.palette.info.main, 0.1)} 0%, ${alpha(theme.palette.info.main, 0.05)} 100%)` }}>
              <CardContent>
                <Box display="flex" alignItems="center" gap={2}>
                  <Avatar sx={{ bgcolor: 'info.main' }}>
                    <Work />
                  </Avatar>
                  <Box>
                    <Typography variant="h4" fontWeight={700}>
                      {jobs.filter(job => job.status === 'In Progress').length}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      In Progress
                    </Typography>
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Card sx={{ borderRadius: 3, background: `linear-gradient(135deg, ${alpha(theme.palette.secondary.main, 0.1)} 0%, ${alpha(theme.palette.secondary.main, 0.05)} 100%)` }}>
              <CardContent>
                <Box display="flex" alignItems="center" gap={2}>
                  <Avatar sx={{ bgcolor: 'secondary.main' }}>
                    <Warning />
                  </Avatar>
                  <Box>
                    <Typography variant="h4" fontWeight={700}>
                      {jobs.filter(job => job.status === 'Waiting for Parts').length}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Waiting for Parts
                    </Typography>
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Card sx={{ borderRadius: 3, background: `linear-gradient(135deg, ${alpha(theme.palette.success.main, 0.1)} 0%, ${alpha(theme.palette.success.main, 0.05)} 100%)` }}>
              <CardContent>
                <Box display="flex" alignItems="center" gap={2}>
                  <Avatar sx={{ bgcolor: 'success.main' }}>
                    <CheckCircle />
                  </Avatar>
                  <Box>
                    <Typography variant="h4" fontWeight={700}>
                      {jobs.filter(job => job.status === 'Completed').length}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Completed
                    </Typography>
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        {/* Jobs Table */}
        <Card sx={{ borderRadius: 3 }}>
          <CardContent sx={{ p: 0 }}>
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Job Details</TableCell>
                    <TableCell>Customer</TableCell>
                    <TableCell>Vehicle</TableCell>
                    <TableCell>Priority</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell>Progress</TableCell>
                    <TableCell>Estimated Completion</TableCell>
                    <TableCell>Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {jobs.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={8} align="center" sx={{ py: 4 }}>
                        <Typography variant="h6" color="text.secondary">
                          No jobs assigned yet
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          Check back later for new assignments
                        </Typography>
                      </TableCell>
                    </TableRow>
                  ) : (
                    jobs.map((job) => (
                      <TableRow key={job._id} hover>
                        <TableCell>
                          <Box>
                            <Typography variant="subtitle2" fontWeight={600}>
                              {job.serviceType}
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                              Job #{job.jobNumber}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              Created: {formatDate(job.createdAt)}
                            </Typography>
                          </Box>
                        </TableCell>
                        <TableCell>
                          <Box display="flex" alignItems="center" gap={1}>
                            <Avatar sx={{ width: 32, height: 32 }}>
                              <Person />
                            </Avatar>
                            <Box>
                              <Typography variant="body2" fontWeight={500}>
                                {job.customer?.firstName} {job.customer?.lastName}
                              </Typography>
                              <Typography variant="caption" color="text.secondary">
                                {job.customer?.phone}
                              </Typography>
                            </Box>
                          </Box>
                        </TableCell>
                        <TableCell>
                          <Box>
                            <Typography variant="body2" fontWeight={500}>
                              {job.vehicle?.make} {job.vehicle?.model}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              {job.vehicle?.year} • {job.vehicle?.licensePlate}
                            </Typography>
                          </Box>
                        </TableCell>
                        <TableCell>
                          <Chip
                            label={job.priority}
                            color={getPriorityColor(job.priority)}
                            size="small"
                          />
                        </TableCell>
                        <TableCell>
                          <Chip
                            label={job.status}
                            color={getStatusColor(job.status)}
                            size="small"
                          />
                        </TableCell>
                        <TableCell>
                          <Box sx={{ minWidth: 120 }}>
                            <Box display="flex" justifyContent="space-between" mb={0.5}>
                              <Typography variant="caption">
                                {job.progressPercentage || 0}%
                              </Typography>
                            </Box>
                            <LinearProgress
                              variant="determinate"
                              value={job.progressPercentage || 0}
                              sx={{ height: 6, borderRadius: 3 }}
                            />
                          </Box>
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2">
                            {job.estimatedCompletionDate ? formatDate(job.estimatedCompletionDate) : 'TBD'}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Button
                            size="small"
                            variant="outlined"
                            onClick={() => handleViewJob(job)}
                            startIcon={<Edit />}
                          >
                            Manage
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </CardContent>
        </Card>

        {/* Job Details Dialog */}
        <Dialog 
          open={openDialog} 
          onClose={() => setOpenDialog(false)} 
          maxWidth="md" 
          fullWidth
        >
          <DialogTitle>
            <Box display="flex" justifyContent="space-between" alignItems="center">
              <Typography variant="h6">
                Job Details - {selectedJob?.serviceType}
              </Typography>
              <Chip
                label={selectedJob?.status}
                color={getStatusColor(selectedJob?.status)}
                size="small"
              />
            </Box>
          </DialogTitle>
          <DialogContent>
            {selectedJob && (
              <Grid container spacing={3} sx={{ mt: 1 }}>
                {/* Job Information */}
                <Grid item xs={12} md={6}>
                  <Typography variant="h6" gutterBottom>Job Information</Typography>
                  <Box sx={{ mb: 2 }}>
                    <Typography variant="body2" color="text.secondary">Job Number</Typography>
                    <Typography variant="body1">{selectedJob.jobNumber}</Typography>
                  </Box>
                  <Box sx={{ mb: 2 }}>
                    <Typography variant="body2" color="text.secondary">Service Type</Typography>
                    <Typography variant="body1">{selectedJob.serviceType}</Typography>
                  </Box>
                  <Box sx={{ mb: 2 }}>
                    <Typography variant="body2" color="text.secondary">Description</Typography>
                    <Typography variant="body1">{selectedJob.description}</Typography>
                  </Box>
                  <Box sx={{ mb: 2 }}>
                    <Typography variant="body2" color="text.secondary">Priority</Typography>
                    <Chip
                      label={selectedJob.priority}
                      color={getPriorityColor(selectedJob.priority)}
                      size="small"
                    />
                  </Box>
                </Grid>

                {/* Customer & Vehicle Info */}
                <Grid item xs={12} md={6}>
                  <Typography variant="h6" gutterBottom>Customer & Vehicle</Typography>
                  <Box sx={{ mb: 2 }}>
                    <Typography variant="body2" color="text.secondary">Customer</Typography>
                    <Typography variant="body1">
                      {selectedJob.customer?.firstName} {selectedJob.customer?.lastName}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      📞 {selectedJob.customer?.phone}
                    </Typography>
                  </Box>
                  <Box sx={{ mb: 2 }}>
                    <Typography variant="body2" color="text.secondary">Vehicle</Typography>
                    <Typography variant="body1">
                      {selectedJob.vehicle?.make} {selectedJob.vehicle?.model} ({selectedJob.vehicle?.year})
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      🚗 {selectedJob.vehicle?.licensePlate}
                    </Typography>
                  </Box>
                </Grid>

                <Grid item xs={12}>
                  <Divider sx={{ my: 2 }} />
                </Grid>

                {/* Item Allocation Update */}
                <Grid item xs={12}>
                  <Typography variant="h6" gutterBottom>
                  Allocated Items
                </Typography>
                
                {/* Display items already saved to the job */}
                <List dense>
                  {selectedJob.allocatedItems?.length > 0 ? (
                    selectedJob.allocatedItems.map((item, index) => (
                      <ListItem 
                        key={item._id || index}
                        secondaryAction={
                          editMode ? (
                            <IconButton edge="end" aria-label="delete" onClick={() => handleDeleteAllocation(item._id)}>
                              <Delete color="error" />
                            </IconButton>
                          ) : null
                        }
                      >
                        <ListItemText 
                          primary={item.itemName} 
                          secondary={`Quantity: ${item.quantity} | Category: ${item.category}`} 
                        />
                      </ListItem>
                    ))
                  ) : (
                    !editMode && <Typography variant="body2" color="text.secondary">No items allocated yet.</Typography>
                  )}
                </List>

                {/* Display items staged for allocation in edit mode */}
                {editMode && stagedAllocations.length > 0 && (
                  <List dense>
                    {stagedAllocations.map((item, index) => (
                      <ListItem
                        key={index}
                        secondaryAction={
                          <IconButton edge="end" aria-label="delete" onClick={() => handleRemoveStaged(index)}>
                            <Delete />
                          </IconButton>
                        }
                      >
                        <ListItemText 
                          primary={`${item.itemName} (Staged)`}
                          secondary={`Quantity: ${item.quantity} | Category: ${item.category}`}
                        />
                      </ListItem>
                    ))}
                  </List>
                )}
                  
                  {editMode && (
                  <Grid container spacing={2} alignItems="center" sx={{ mt: 2 }}>
                    <Grid item xs={12} md={4}>
                      <FormControl fullWidth>
                        <InputLabel>Category</InputLabel>
                        <Select
                          value={newAllocation.category}
                          label="Category"
                          onChange={handleCategoryChange}
                        >
                          {categories.map((cat, index) => (
                            <MenuItem key={index} value={cat}>{cat}</MenuItem>
                          ))}
                        </Select>
                      </FormControl>
                    </Grid>
                    <Grid item xs={12} md={4}>
                      <FormControl fullWidth disabled={!newAllocation.category}>
                        <InputLabel>Item Name</InputLabel>
                        <Select
                           value={newAllocation.itemName}
                           label="Item Name"
                           onChange={(e) => setNewAllocation({ ...newAllocation, itemName: e.target.value })}
                        >
                           {filteredItems.map((item) => (
                            <MenuItem key={item._id} value={item.name}>
                              {`${item.name} (In Stock: ${item.stock.currentQuantity})`}
                            </MenuItem>
                          ))}
                        </Select>
                      </FormControl>
                    </Grid>
                    <Grid item xs={12} sm={6} md={2}>
                      <TextField
                        fullWidth
                        label="Quantity"
                        type="number"
                        value={newAllocation.quantity}
                        inputProps={{ min: 1 }}
                        onChange={(e) => setNewAllocation({ ...newAllocation, quantity: parseInt(e.target.value) || 1 })}
                      />
                    </Grid>
                    <Grid item xs={12} sm={6} md={2}>
                       <Button 
                         fullWidth 
                         variant="outlined" 
                         onClick={handleAddAllocation}
                         startIcon={<AddCircleOutline />}
                         sx={{ height: '56px' }}
                       >
                         Add
                       </Button>
                    </Grid>
                  </Grid>
                )}
                </Grid>

                {/* Job Progress Update */}
                <Grid item xs={12}>
                  <Typography variant="h6" gutterBottom>
                    {editMode ? 'Update Job Progress' : 'Current Progress'}
                  </Typography>
                  
                  <Grid container spacing={2}>
                    <Grid item xs={12} md={4}>
                      <FormControl fullWidth>
                        <InputLabel>Status</InputLabel>
                        <Select
                          value={jobUpdate.status}
                          label="Status"
                          disabled={!editMode}
                          onChange={(e) => setJobUpdate({ ...jobUpdate, status: e.target.value })}
                        >
                          <MenuItem value="Pending">Pending</MenuItem>
                          <MenuItem value="In Progress">In Progress</MenuItem>
                          <MenuItem value="Quality Check">Quality Check</MenuItem>
                          <MenuItem value="Completed">Completed</MenuItem>
                        </Select>
                      </FormControl>
                    </Grid>
                    <Grid item xs={12} md={4}>
                      <TextField
                        fullWidth
                        label="Progress Percentage"
                        type="number"
                        value={jobUpdate.progressPercentage}
                        disabled={!editMode}
                        inputProps={{ min: 0, max: 100 }}
                        onChange={(e) => setJobUpdate({ ...jobUpdate, progressPercentage: parseInt(e.target.value) || 0 })}
                      />
                    </Grid>
                    <Grid item xs={12}>
                      <TextField
                        fullWidth
                        label="Progress Notes"
                        multiline
                        rows={4}
                        value={jobUpdate.notes}
                        disabled={!editMode}
                        onChange={(e) => setJobUpdate({ ...jobUpdate, notes: e.target.value })}
                        placeholder="Add notes about the job progress, parts needed, or any issues..."
                      />
                    </Grid>
                  </Grid>
                </Grid>
              </Grid>
            )}
          </DialogContent>
          <DialogActions>
            {editMode ? (
              <>
                <Button onClick={handleCancelEdit} startIcon={<Cancel />}>
                  Cancel
                </Button>
                <Button onClick={handleSaveJob} variant="contained" startIcon={<Save />}>
                  Save Changes
                </Button>
              </>
            ) : (
              <>
                <Button onClick={() => setOpenDialog(false)}>
                  Close
                </Button>
                <Button onClick={handleEditJob} variant="contained" startIcon={<Edit />}>
                  Update Progress
                </Button>
              </>
            )}
          </DialogActions>
        </Dialog>

        {/* Notification Snackbar */}
        <Snackbar
          open={notification.open}
          autoHideDuration={6000}
          onClose={() => setNotification({ open: false, message: '', severity: 'success' })}
          anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        >
          <Alert 
            onClose={() => setNotification({ open: false, message: '', severity: 'success' })} 
            severity={notification.severity}
            sx={{ width: '100%' }}
          >
            {notification.message}
          </Alert>
        </Snackbar>
      </motion.div>
    </DashboardLayout>
  );
};

export default EmployeeJobsPage;