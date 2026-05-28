import React, { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Button,
  Chip,
  Rating,
  Stack,
  Alert,
  CircularProgress,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Tabs,
  Tab,
  Avatar,
  Tooltip,
  Badge
} from '@mui/material';
import {
  CheckCircle,
  Cancel,
  Home,
  Visibility,
  Delete,
  Star,
  DirectionsCar,
  Person,
  Assignment,
  HomeWork,
  Pending,
  Verified
} from '@mui/icons-material';
import DashboardLayout from '../../components/layouts/DashboardLayout';
import { feedbackAPI } from '../../services/api';
import { format } from 'date-fns';

const FeedbackPage = () => {
  const [feedbackList, setFeedbackList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedFeedback, setSelectedFeedback] = useState(null);
  const [viewDialog, setViewDialog] = useState(false);
  const [adminNotes, setAdminNotes] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [currentTab, setCurrentTab] = useState(0); // 0: All, 1: Pending, 2: Approved, 3: On Homepage
  const [successMessage, setSuccessMessage] = useState('');

  const fetchFeedback = async () => {
    try {
      setLoading(true);
      setError('');

      let params = {};
      if (currentTab === 1) params.status = 'pending';
      if (currentTab === 2) params.status = 'approved';
      if (currentTab === 3) params.pushed = 'true';

      const response = await feedbackAPI.getAllFeedback(params);
      setFeedbackList(response.data.feedback);
    } catch (err) {
      console.error('Error fetching feedback:', err);
      setError('Failed to load feedback');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFeedback();
  }, [currentTab]);

  const handleViewFeedback = (feedback) => {
    setSelectedFeedback(feedback);
    setAdminNotes(feedback.adminNotes || '');
    setViewDialog(true);
  };

  const handleApprove = async (feedbackId) => {
    try {
      setActionLoading(true);
      await feedbackAPI.approveFeedback(feedbackId, adminNotes);
      setSuccessMessage('Feedback approved successfully');
      setViewDialog(false);
      fetchFeedback();
    } catch (err) {
      console.error('Error approving feedback:', err);
      setError(err.response?.data?.message || 'Failed to approve feedback');
    } finally {
      setActionLoading(false);
    }
  };

  const handlePushToHomepage = async (feedbackId) => {
    try {
      setActionLoading(true);
      await feedbackAPI.pushToHomepage(feedbackId);
      setSuccessMessage('Feedback pushed to homepage successfully');
      setViewDialog(false);
      fetchFeedback();
    } catch (err) {
      console.error('Error pushing to homepage:', err);
      setError(err.response?.data?.message || 'Failed to push to homepage');
    } finally {
      setActionLoading(false);
    }
  };

  const handleRemoveFromHomepage = async (feedbackId) => {
    try {
      setActionLoading(true);
      await feedbackAPI.removeFromHomepage(feedbackId);
      setSuccessMessage('Feedback removed from homepage');
      setViewDialog(false);
      fetchFeedback();
    } catch (err) {
      console.error('Error removing from homepage:', err);
      setError(err.response?.data?.message || 'Failed to remove from homepage');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async (feedbackId) => {
    if (!window.confirm('Are you sure you want to delete this feedback?')) {
      return;
    }

    try {
      setActionLoading(true);
      await feedbackAPI.deleteFeedback(feedbackId);
      setSuccessMessage('Feedback deleted successfully');
      setViewDialog(false);
      fetchFeedback();
    } catch (err) {
      console.error('Error deleting feedback:', err);
      setError(err.response?.data?.message || 'Failed to delete feedback');
    } finally {
      setActionLoading(false);
    }
  };

  const getStatusChip = (feedback) => {
    if (feedback.isPushedToHomepage) {
      return <Chip icon={<Home />} label="On Homepage" color="success" size="small" />;
    }
    if (feedback.isApproved) {
      return <Chip icon={<Verified />} label="Approved" color="primary" size="small" />;
    }
    return <Chip icon={<Pending />} label="Pending" color="warning" size="small" />;
  };

  const stats = {
    total: feedbackList.length,
    pending: feedbackList.filter(f => !f.isApproved).length,
    approved: feedbackList.filter(f => f.isApproved).length,
    onHomepage: feedbackList.filter(f => f.isPushedToHomepage).length
  };

  return (
    <DashboardLayout>
      <Box sx={{ p: 3 }}>
        <Typography variant="h4" gutterBottom sx={{ fontWeight: 700, mb: 3 }}>
          Customer Feedback Management
        </Typography>

        {error && (
          <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>
            {error}
          </Alert>
        )}

        {successMessage && (
          <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSuccessMessage('')}>
            {successMessage}
          </Alert>
        )}

        {/* Stats Cards */}
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} sx={{ mb: 3 }}>
          <Card sx={{ flex: 1 }}>
            <CardContent>
              <Typography color="text.secondary" variant="body2">Total Feedback</Typography>
              <Typography variant="h4" sx={{ fontWeight: 700 }}>{stats.total}</Typography>
            </CardContent>
          </Card>
          <Card sx={{ flex: 1 }}>
            <CardContent>
              <Typography color="text.secondary" variant="body2">Pending Review</Typography>
              <Typography variant="h4" sx={{ fontWeight: 700, color: 'warning.main' }}>
                {stats.pending}
              </Typography>
            </CardContent>
          </Card>
          <Card sx={{ flex: 1 }}>
            <CardContent>
              <Typography color="text.secondary" variant="body2">Approved</Typography>
              <Typography variant="h4" sx={{ fontWeight: 700, color: 'primary.main' }}>
                {stats.approved}
              </Typography>
            </CardContent>
          </Card>
          <Card sx={{ flex: 1 }}>
            <CardContent>
              <Typography color="text.secondary" variant="body2">On Homepage</Typography>
              <Typography variant="h4" sx={{ fontWeight: 700, color: 'success.main' }}>
                {stats.onHomepage}
              </Typography>
            </CardContent>
          </Card>
        </Stack>

        {/* Tabs */}
        <Card>
          <Tabs value={currentTab} onChange={(e, val) => setCurrentTab(val)}>
            <Tab label={`All (${stats.total})`} />
            <Tab 
              label={
                <Badge badgeContent={stats.pending} color="warning">
                  Pending
                </Badge>
              } 
            />
            <Tab label={`Approved (${stats.approved})`} />
            <Tab label={`On Homepage (${stats.onHomepage})`} />
          </Tabs>

          {loading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', p: 5 }}>
              <CircularProgress />
            </Box>
          ) : feedbackList.length === 0 ? (
            <Box sx={{ p: 5, textAlign: 'center' }}>
              <Typography color="text.secondary">No feedback found</Typography>
            </Box>
          ) : (
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Customer</TableCell>
                    <TableCell>Job</TableCell>
                    <TableCell>Vehicle</TableCell>
                    <TableCell>Rating</TableCell>
                    <TableCell>Comment</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell>Date</TableCell>
                    <TableCell align="center">Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {feedbackList.map((feedback) => (
                    <TableRow key={feedback._id} hover>
                      <TableCell>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <Avatar sx={{ width: 32, height: 32 }}>
                            {feedback.customer?.firstName?.[0]}
                          </Avatar>
                          <Box>
                            <Typography variant="body2" sx={{ fontWeight: 500 }}>
                              {feedback.customer?.firstName} {feedback.customer?.lastName}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              {feedback.customer?.email}
                            </Typography>
                          </Box>
                        </Box>
                      </TableCell>
                      <TableCell>
                        <Chip 
                          label={feedback.job?.jobNumber} 
                          size="small" 
                          icon={<Assignment />}
                        />
                        <Typography variant="caption" display="block" color="text.secondary">
                          {feedback.serviceType}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2">
                          {feedback.vehicleInfo?.make} {feedback.vehicleInfo?.model}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {feedback.vehicleInfo?.year}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                          <Rating value={feedback.rating} readOnly size="small" />
                          <Typography variant="body2" sx={{ fontWeight: 600 }}>
                            {feedback.rating}
                          </Typography>
                        </Box>
                      </TableCell>
                      <TableCell sx={{ maxWidth: 250 }}>
                        <Typography variant="body2" noWrap>
                          {feedback.comment}
                        </Typography>
                      </TableCell>
                      <TableCell>{getStatusChip(feedback)}</TableCell>
                      <TableCell>
                        <Typography variant="caption">
                          {format(new Date(feedback.createdAt), 'MMM dd, yyyy')}
                        </Typography>
                      </TableCell>
                      <TableCell align="center">
                        <Tooltip title="View Details">
                          <IconButton
                            size="small"
                            onClick={() => handleViewFeedback(feedback)}
                            color="primary"
                          >
                            <Visibility />
                          </IconButton>
                        </Tooltip>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </Card>

        {/* View/Action Dialog */}
        <Dialog open={viewDialog} onClose={() => !actionLoading && setViewDialog(false)} maxWidth="md" fullWidth>
          {selectedFeedback && (
            <>
              <DialogTitle>
                Feedback Details
              </DialogTitle>
              <DialogContent>
                <Stack spacing={3} sx={{ pt: 1 }}>
                  {/* Customer Info */}
                  <Box>
                    <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                      Customer
                    </Typography>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Avatar>{selectedFeedback.customer?.firstName?.[0]}</Avatar>
                      <Box>
                        <Typography variant="body1" sx={{ fontWeight: 600 }}>
                          {selectedFeedback.customer?.firstName} {selectedFeedback.customer?.lastName}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          {selectedFeedback.customer?.email}
                        </Typography>
                      </Box>
                    </Box>
                  </Box>

                  {/* Job & Vehicle Info */}
                  <Stack direction="row" spacing={2}>
                    <Box sx={{ flex: 1 }}>
                      <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                        Job
                      </Typography>
                      <Chip label={selectedFeedback.job?.jobNumber} icon={<Assignment />} />
                      <Typography variant="body2" sx={{ mt: 1 }}>
                        {selectedFeedback.serviceType}
                      </Typography>
                    </Box>
                    <Box sx={{ flex: 1 }}>
                      <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                        Vehicle
                      </Typography>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <DirectionsCar color="action" />
                        <Typography variant="body2">
                          {selectedFeedback.vehicleInfo?.make} {selectedFeedback.vehicleInfo?.model} ({selectedFeedback.vehicleInfo?.year})
                        </Typography>
                      </Box>
                    </Box>
                  </Stack>

                  {/* Rating */}
                  <Box>
                    <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                      Rating
                    </Typography>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Rating value={selectedFeedback.rating} readOnly size="large" />
                      <Typography variant="h6">{selectedFeedback.rating}/5</Typography>
                    </Box>
                  </Box>

                  {/* Comment */}
                  <Box>
                    <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                      Comment
                    </Typography>
                    <Paper sx={{ p: 2, bgcolor: 'background.default' }}>
                      <Typography variant="body1">
                        {selectedFeedback.comment}
                      </Typography>
                    </Paper>
                  </Box>

                  {/* Status */}
                  <Box>
                    <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                      Status
                    </Typography>
                    {getStatusChip(selectedFeedback)}
                  </Box>

                  {/* Admin Notes */}
                  {!selectedFeedback.isApproved && (
                    <Box>
                      <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                        Admin Notes (Optional)
                      </Typography>
                      <TextField
                        fullWidth
                        multiline
                        rows={2}
                        value={adminNotes}
                        onChange={(e) => setAdminNotes(e.target.value)}
                        placeholder="Add internal notes about this feedback..."
                        disabled={actionLoading}
                      />
                    </Box>
                  )}

                  {/* Approval/Homepage Info */}
                  {selectedFeedback.isApproved && (
                    <Box>
                      <Typography variant="caption" color="text.secondary">
                        Approved on {format(new Date(selectedFeedback.approvedAt), 'MMM dd, yyyy HH:mm')}
                        {selectedFeedback.approvedBy && ` by ${selectedFeedback.approvedBy.firstName} ${selectedFeedback.approvedBy.lastName}`}
                      </Typography>
                    </Box>
                  )}

                  {selectedFeedback.isPushedToHomepage && (
                    <Alert severity="success" icon={<Home />}>
                      This review is currently displayed on the homepage
                    </Alert>
                  )}
                </Stack>
              </DialogContent>
              <DialogActions sx={{ px: 3, pb: 2, gap: 1 }}>
                <Button
                  onClick={() => setViewDialog(false)}
                  disabled={actionLoading}
                >
                  Close
                </Button>
                
                {!selectedFeedback.isApproved && (
                  <Button
                    onClick={() => handleApprove(selectedFeedback._id)}
                    variant="contained"
                    color="primary"
                    startIcon={actionLoading ? <CircularProgress size={20} /> : <CheckCircle />}
                    disabled={actionLoading}
                  >
                    Approve
                  </Button>
                )}

                {selectedFeedback.isApproved && !selectedFeedback.isPushedToHomepage && (
                  <Button
                    onClick={() => handlePushToHomepage(selectedFeedback._id)}
                    variant="contained"
                    color="success"
                    startIcon={actionLoading ? <CircularProgress size={20} /> : <Home />}
                    disabled={actionLoading}
                  >
                    Push to Homepage
                  </Button>
                )}

                {selectedFeedback.isPushedToHomepage && (
                  <Button
                    onClick={() => handleRemoveFromHomepage(selectedFeedback._id)}
                    variant="outlined"
                    color="warning"
                    startIcon={<Cancel />}
                    disabled={actionLoading}
                  >
                    Remove from Homepage
                  </Button>
                )}

                <Button
                  onClick={() => handleDelete(selectedFeedback._id)}
                  variant="outlined"
                  color="error"
                  startIcon={<Delete />}
                  disabled={actionLoading}
                >
                  Delete
                </Button>
              </DialogActions>
            </>
          )}
        </Dialog>
      </Box>
    </DashboardLayout>
  );
};

export default FeedbackPage;
