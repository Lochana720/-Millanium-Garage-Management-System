import React, { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Button,
  Chip,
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
  Badge,
  Tooltip,
  MenuItem,
  Select,
  FormControl,
  InputLabel
} from '@mui/material';
import {
  Email,
  Visibility,
  Delete,
  Reply,
  MarkEmailRead,
  Archive,
  Unarchive,
  Send,
  Close,
  Phone,
  Person,
  Subject,
  Message as MessageIcon,
  CheckCircle,
  NewReleases
} from '@mui/icons-material';
import DashboardLayout from '../../components/layouts/DashboardLayout';
import { contactAPI } from '../../services/api';
import { format } from 'date-fns';

const ContactsPage = () => {
  const [contacts, setContacts] = useState([]);
  const [stats, setStats] = useState({ total: 0, new: 0, read: 0, replied: 0, archived: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [currentTab, setCurrentTab] = useState(0); // 0: All, 1: New, 2: Read, 3: Replied, 4: Archived
  const [selectedContact, setSelectedContact] = useState(null);
  const [viewDialog, setViewDialog] = useState(false);
  const [replyDialog, setReplyDialog] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [adminNotes, setAdminNotes] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const fetchContacts = async () => {
    try {
      setLoading(true);
      setError('');

      let params = {};
      
      // Filter by status based on tab
      if (currentTab === 1) params.status = 'new';
      if (currentTab === 2) params.status = 'read';
      if (currentTab === 3) params.status = 'replied';
      if (currentTab === 4) params.status = 'archived';

      if (searchTerm) {
        params.search = searchTerm;
      }

      const response = await contactAPI.getAllContacts(params);
      setContacts(response.data.contacts);
      setStats(response.data.stats);
    } catch (err) {
      console.error('Error fetching contacts:', err);
      setError('Failed to load contacts');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchContacts();
  }, [currentTab, searchTerm]);

  const handleViewContact = async (contact) => {
    setSelectedContact(contact);
    setAdminNotes(contact.adminNotes || '');
    setViewDialog(true);
  };

  const handleReplyClick = (contact) => {
    setSelectedContact(contact);
    setReplyText('');
    setReplyDialog(true);
  };

  const handleSendReply = async () => {
    if (!replyText.trim() || replyText.trim().length < 10) {
      setError('Reply must be at least 10 characters');
      return;
    }

    try {
      setActionLoading(true);
      await contactAPI.replyToContact(selectedContact._id, {
        reply: replyText,
        adminNotes: adminNotes
      });
      setSuccess('Reply sent successfully!');
      setReplyDialog(false);
      setViewDialog(false);
      fetchContacts();
    } catch (err) {
      console.error('Error sending reply:', err);
      setError(err.response?.data?.message || 'Failed to send reply');
    } finally {
      setActionLoading(false);
    }
  };

  const handleUpdateStatus = async (contactId, newStatus) => {
    try {
      setActionLoading(true);
      await contactAPI.updateContactStatus(contactId, newStatus);
      setSuccess(`Status updated to ${newStatus}`);
      fetchContacts();
      if (viewDialog) setViewDialog(false);
    } catch (err) {
      console.error('Error updating status:', err);
      setError('Failed to update status');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async (contactId) => {
    if (!window.confirm('Are you sure you want to delete this contact message?')) {
      return;
    }

    try {
      setActionLoading(true);
      await contactAPI.deleteContact(contactId);
      setSuccess('Contact deleted successfully');
      setViewDialog(false);
      fetchContacts();
    } catch (err) {
      console.error('Error deleting contact:', err);
      setError('Failed to delete contact');
    } finally {
      setActionLoading(false);
    }
  };

  const getStatusChip = (status) => {
    const statusConfig = {
      new: { label: 'New', color: 'error', icon: <NewReleases /> },
      read: { label: 'Read', color: 'info', icon: <MarkEmailRead /> },
      replied: { label: 'Replied', color: 'success', icon: <CheckCircle /> },
      archived: { label: 'Archived', color: 'default', icon: <Archive /> }
    };

    const config = statusConfig[status] || statusConfig.new;
    return <Chip icon={config.icon} label={config.label} color={config.color} size="small" />;
  };

  return (
    <DashboardLayout>
      <Box sx={{ p: 3 }}>
        <Typography variant="h4" gutterBottom sx={{ fontWeight: 700, mb: 3 }}>
          Contact Messages
        </Typography>

        {error && (
          <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>
            {error}
          </Alert>
        )}

        {success && (
          <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSuccess('')}>
            {success}
          </Alert>
        )}

        {/* Statistics Cards */}
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} sx={{ mb: 3 }}>
          <Card sx={{ flex: 1 }}>
            <CardContent>
              <Typography color="text.secondary" variant="body2">Total Messages</Typography>
              <Typography variant="h4" sx={{ fontWeight: 700 }}>{stats.total}</Typography>
            </CardContent>
          </Card>
          <Card sx={{ flex: 1 }}>
            <CardContent>
              <Typography color="text.secondary" variant="body2">New Messages</Typography>
              <Typography variant="h4" sx={{ fontWeight: 700, color: 'error.main' }}>
                {stats.new}
              </Typography>
            </CardContent>
          </Card>
          <Card sx={{ flex: 1 }}>
            <CardContent>
              <Typography color="text.secondary" variant="body2">Read</Typography>
              <Typography variant="h4" sx={{ fontWeight: 700, color: 'info.main' }}>
                {stats.read}
              </Typography>
            </CardContent>
          </Card>
          <Card sx={{ flex: 1 }}>
            <CardContent>
              <Typography color="text.secondary" variant="body2">Replied</Typography>
              <Typography variant="h4" sx={{ fontWeight: 700, color: 'success.main' }}>
                {stats.replied}
              </Typography>
            </CardContent>
          </Card>
          <Card sx={{ flex: 1 }}>
            <CardContent>
              <Typography color="text.secondary" variant="body2">Archived</Typography>
              <Typography variant="h4" sx={{ fontWeight: 700 }}>
                {stats.archived}
              </Typography>
            </CardContent>
          </Card>
        </Stack>

        {/* Search */}
        <Box sx={{ mb: 2 }}>
          <TextField
            fullWidth
            placeholder="Search by name, email, or subject..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            size="small"
          />
        </Box>

        {/* Tabs and Table */}
        <Card>
          <Tabs value={currentTab} onChange={(e, val) => setCurrentTab(val)}>
            <Tab label={`All (${stats.total})`} />
            <Tab 
              label={
                <Badge badgeContent={stats.new} color="error">
                  New
                </Badge>
              } 
            />
            <Tab label={`Read (${stats.read})`} />
            <Tab label={`Replied (${stats.replied})`} />
            <Tab label={`Archived (${stats.archived})`} />
          </Tabs>

          {loading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', p: 5 }}>
              <CircularProgress />
            </Box>
          ) : contacts.length === 0 ? (
            <Box sx={{ p: 5, textAlign: 'center' }}>
              <Email sx={{ fontSize: 80, color: 'text.secondary', mb: 2 }} />
              <Typography color="text.secondary">No contacts found</Typography>
            </Box>
          ) : (
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Name</TableCell>
                    <TableCell>Email</TableCell>
                    <TableCell>Subject</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell>Date</TableCell>
                    <TableCell align="center">Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {contacts.map((contact) => (
                    <TableRow key={contact._id} hover>
                      <TableCell>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <Person color="action" />
                          <Typography variant="body2" sx={{ fontWeight: 500 }}>
                            {contact.name}
                          </Typography>
                        </Box>
                      </TableCell>
                      <TableCell>{contact.email}</TableCell>
                      <TableCell sx={{ maxWidth: 300 }}>
                        <Typography variant="body2" noWrap>
                          {contact.subject}
                        </Typography>
                      </TableCell>
                      <TableCell>{getStatusChip(contact.status)}</TableCell>
                      <TableCell>
                        <Typography variant="caption">
                          {format(new Date(contact.createdAt), 'MMM dd, yyyy HH:mm')}
                        </Typography>
                      </TableCell>
                      <TableCell align="center">
                        <Stack direction="row" spacing={1} justifyContent="center">
                          <Tooltip title="View Details">
                            <IconButton
                              size="small"
                              onClick={() => handleViewContact(contact)}
                              color="primary"
                            >
                              <Visibility />
                            </IconButton>
                          </Tooltip>
                          {contact.status !== 'replied' && (
                            <Tooltip title="Reply">
                              <IconButton
                                size="small"
                                onClick={() => handleReplyClick(contact)}
                                color="success"
                              >
                                <Reply />
                              </IconButton>
                            </Tooltip>
                          )}
                        </Stack>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </Card>

        {/* View Dialog */}
        <Dialog open={viewDialog} onClose={() => !actionLoading && setViewDialog(false)} maxWidth="md" fullWidth>
          {selectedContact && (
            <>
              <DialogTitle>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Typography variant="h6">Contact Details</Typography>
                  <IconButton onClick={() => setViewDialog(false)} disabled={actionLoading}>
                    <Close />
                  </IconButton>
                </Box>
              </DialogTitle>
              <DialogContent>
                <Stack spacing={3} sx={{ pt: 1 }}>
                  {/* Contact Info */}
                  <Box>
                    <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                      From
                    </Typography>
                    <Stack spacing={1}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Person color="action" />
                        <Typography variant="body1" sx={{ fontWeight: 600 }}>
                          {selectedContact.name}
                        </Typography>
                      </Box>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Email color="action" />
                        <Typography variant="body2">{selectedContact.email}</Typography>
                      </Box>
                      {selectedContact.phone && (
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <Phone color="action" />
                          <Typography variant="body2">{selectedContact.phone}</Typography>
                        </Box>
                      )}
                    </Stack>
                  </Box>

                  {/* Subject */}
                  <Box>
                    <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                      Subject
                    </Typography>
                    <Typography variant="body1" sx={{ fontWeight: 600 }}>
                      {selectedContact.subject}
                    </Typography>
                  </Box>

                  {/* Message */}
                  <Box>
                    <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                      Message
                    </Typography>
                    <Paper sx={{ p: 2, bgcolor: 'background.default' }}>
                      <Typography variant="body1" sx={{ whiteSpace: 'pre-wrap' }}>
                        {selectedContact.message}
                      </Typography>
                    </Paper>
                  </Box>

                  {/* Reply (if exists) */}
                  {selectedContact.reply && (
                    <Box>
                      <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                        Your Reply
                      </Typography>
                      <Paper sx={{ p: 2, bgcolor: 'success.50', border: '1px solid', borderColor: 'success.200' }}>
                        <Typography variant="body1" sx={{ whiteSpace: 'pre-wrap' }}>
                          {selectedContact.reply}
                        </Typography>
                        <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
                          Replied on {format(new Date(selectedContact.repliedAt), 'MMM dd, yyyy HH:mm')}
                          {selectedContact.repliedBy && ` by ${selectedContact.repliedBy.firstName} ${selectedContact.repliedBy.lastName}`}
                        </Typography>
                      </Paper>
                    </Box>
                  )}

                  {/* Status */}
                  <Box>
                    <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                      Status
                    </Typography>
                    <FormControl size="small" sx={{ minWidth: 200 }}>
                      <Select
                        value={selectedContact.status}
                        onChange={(e) => handleUpdateStatus(selectedContact._id, e.target.value)}
                        disabled={actionLoading}
                      >
                        <MenuItem value="new">New</MenuItem>
                        <MenuItem value="read">Read</MenuItem>
                        <MenuItem value="replied">Replied</MenuItem>
                        <MenuItem value="archived">Archived</MenuItem>
                      </Select>
                    </FormControl>
                  </Box>

                  {/* Admin Notes */}
                  <Box>
                    <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                      Admin Notes (Internal)
                    </Typography>
                    <TextField
                      fullWidth
                      multiline
                      rows={2}
                      value={adminNotes}
                      onChange={(e) => setAdminNotes(e.target.value)}
                      placeholder="Add internal notes..."
                      disabled={actionLoading}
                    />
                  </Box>
                </Stack>
              </DialogContent>
              <DialogActions sx={{ px: 3, pb: 2, gap: 1 }}>
                <Button onClick={() => setViewDialog(false)} disabled={actionLoading}>
                  Close
                </Button>
                {selectedContact.status !== 'replied' && (
                  <Button
                    onClick={() => {
                      setReplyDialog(true);
                      setViewDialog(false);
                    }}
                    variant="contained"
                    color="success"
                    startIcon={<Reply />}
                    disabled={actionLoading}
                  >
                    Reply
                  </Button>
                )}
                <Button
                  onClick={() => handleDelete(selectedContact._id)}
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

        {/* Reply Dialog */}
        <Dialog open={replyDialog} onClose={() => !actionLoading && setReplyDialog(false)} maxWidth="md" fullWidth>
          {selectedContact && (
            <>
              <DialogTitle>
                Reply to {selectedContact.name}
              </DialogTitle>
              <DialogContent>
                <Stack spacing={3} sx={{ pt: 2 }}>
                  <Box>
                    <Typography variant="subtitle2" gutterBottom>
                      Original Message
                    </Typography>
                    <Paper sx={{ p: 2, bgcolor: 'background.default' }}>
                      <Typography variant="body2" color="text.secondary">
                        <strong>Subject:</strong> {selectedContact.subject}
                      </Typography>
                      <Typography variant="body2" sx={{ mt: 1, whiteSpace: 'pre-wrap' }}>
                        {selectedContact.message}
                      </Typography>
                    </Paper>
                  </Box>

                  <Box>
                    <Typography variant="subtitle2" gutterBottom>
                      Your Reply
                    </Typography>
                    <TextField
                      fullWidth
                      multiline
                      rows={6}
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      placeholder="Type your reply here..."
                      disabled={actionLoading}
                      helperText={`${replyText.length}/2000 characters (min 10)`}
                      error={replyText.length > 0 && (replyText.length < 10 || replyText.length > 2000)}
                    />
                  </Box>

                  <Box>
                    <Typography variant="subtitle2" gutterBottom>
                      Admin Notes (Optional)
                    </Typography>
                    <TextField
                      fullWidth
                      multiline
                      rows={2}
                      value={adminNotes}
                      onChange={(e) => setAdminNotes(e.target.value)}
                      placeholder="Add internal notes..."
                      disabled={actionLoading}
                    />
                  </Box>
                </Stack>
              </DialogContent>
              <DialogActions sx={{ px: 3, pb: 2 }}>
                <Button onClick={() => setReplyDialog(false)} disabled={actionLoading}>
                  Cancel
                </Button>
                <Button
                  onClick={handleSendReply}
                  variant="contained"
                  color="success"
                  startIcon={actionLoading ? <CircularProgress size={20} /> : <Send />}
                  disabled={actionLoading || !replyText.trim() || replyText.trim().length < 10}
                >
                  {actionLoading ? 'Sending...' : 'Send Reply'}
                </Button>
              </DialogActions>
            </>
          )}
        </Dialog>
      </Box>
    </DashboardLayout>
  );
};

export default ContactsPage;
