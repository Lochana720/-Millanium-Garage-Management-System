import React, { useState } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  Rating,
  Box,
  Typography,
  Alert,
  CircularProgress,
  Stack,
  Chip
} from '@mui/material';
import {
  Star,
  StarBorder,
  CheckCircle,
  DirectionsCar
} from '@mui/icons-material';
import { feedbackAPI } from '../services/api';

const FeedbackDialog = ({ open, onClose, job, onSuccess }) => {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async () => {
    // Validation
    if (!comment.trim()) {
      setError('Please provide a comment');
      return;
    }

    if (comment.trim().length < 10) {
      setError('Comment must be at least 10 characters');
      return;
    }

    if (comment.trim().length > 500) {
      setError('Comment cannot exceed 500 characters');
      return;
    }

    try {
      setLoading(true);
      setError('');

      await feedbackAPI.submitFeedback({
        job: job._id,
        rating,
        comment: comment.trim()
      });

      if (onSuccess) {
        onSuccess();
      }

      // Reset form
      setRating(5);
      setComment('');
      onClose();
    } catch (err) {
      console.error('Error submitting feedback:', err);
      setError(err.response?.data?.message || 'Failed to submit feedback');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    if (!loading) {
      setRating(5);
      setComment('');
      setError('');
      onClose();
    }
  };

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
      <DialogTitle>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <CheckCircle color="success" />
          <Typography variant="h6">Share Your Experience</Typography>
        </Box>
      </DialogTitle>
      
      <DialogContent>
        {job && (
          <Box sx={{ mb: 3, p: 2, bgcolor: 'background.default', borderRadius: 1 }}>
            <Stack spacing={1}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <DirectionsCar color="action" fontSize="small" />
                <Typography variant="body2" color="text.secondary">
                  {job.vehicle.make} {job.vehicle.model} ({job.vehicle.year})
                </Typography>
              </Box>
              <Box>
                <Chip 
                  label={job.serviceType} 
                  size="small" 
                  color="primary" 
                  variant="outlined" 
                />
                <Chip 
                  label={job.jobNumber} 
                  size="small" 
                  sx={{ ml: 1 }}
                />
              </Box>
            </Stack>
          </Box>
        )}

        {error && (
          <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>
            {error}
          </Alert>
        )}

        <Stack spacing={3}>
          <Box>
            <Typography variant="subtitle2" gutterBottom>
              How would you rate our service?
            </Typography>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <Rating
                value={rating}
                onChange={(event, newValue) => {
                  setRating(newValue || 1);
                }}
                size="large"
                icon={<Star fontSize="inherit" />}
                emptyIcon={<StarBorder fontSize="inherit" />}
              />
              <Typography variant="h6" color="primary">
                {rating}/5
              </Typography>
            </Box>
          </Box>

          <Box>
            <Typography variant="subtitle2" gutterBottom>
              Tell us about your experience
            </Typography>
            <TextField
              multiline
              rows={4}
              fullWidth
              placeholder="Share details about the service, quality, communication, timeliness, etc."
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              disabled={loading}
              helperText={`${comment.length}/500 characters (min 10)`}
              error={comment.length > 0 && (comment.length < 10 || comment.length > 500)}
            />
          </Box>

          <Alert severity="info" variant="outlined">
            Your feedback will be reviewed by our team. Thank you for helping us improve!
          </Alert>
        </Stack>
      </DialogContent>

      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={handleClose} disabled={loading}>
          Cancel
        </Button>
        <Button
          onClick={handleSubmit}
          variant="contained"
          disabled={loading || !comment.trim() || comment.trim().length < 10}
          startIcon={loading ? <CircularProgress size={20} /> : <CheckCircle />}
        >
          {loading ? 'Submitting...' : 'Submit Feedback'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default FeedbackDialog;
