import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Card,
  CardContent,
  Grid,
  Chip,
  Avatar,
  LinearProgress,
  Stepper,
  Step,
  StepLabel,
  Button,
  Alert,
  useTheme,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Divider,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Paper,
  Stack
} from '@mui/material';
import {
  DirectionsCar,
  Assignment,
  Build,
  CheckCircle,
  AccessTime,
  Person,
  AttachMoney,
  Receipt,
  Engineering,
  Info,
  Warning,
  Error,
  Add,
  Close,
  PlayArrow,
  Construction,
  LocalShipping,
  Notes,
  Category,
  CalendarToday,
  PictureAsPdf,
  Download,
  RateReview
} from '@mui/icons-material';
import { motion } from 'framer-motion';
import DashboardLayout from '../../components/layouts/DashboardLayout';
import PaymentComponent from '../../components/PaymentComponent';
import FeedbackDialog from '../../components/FeedbackDialog';
import { jobsAPI, paymentsAPI } from '../../services/api';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

const CustomerJobsPage = () => {
  const theme = useTheme();
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedJob, setSelectedJob] = useState(null);
  const [jobDetailsOpen, setJobDetailsOpen] = useState(false);
  
  // Payment related state
  const [invoiceModalOpen, setInvoiceModalOpen] = useState(false);
  const [jobInvoice, setJobInvoice] = useState(null);
  const [advancePayments, setAdvancePayments] = useState([]);
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [jobPayments, setJobPayments] = useState([]);

  // Feedback related state
  const [feedbackDialogOpen, setFeedbackDialogOpen] = useState(false);
  const [feedbackJob, setFeedbackJob] = useState(null);
  const [successMessage, setSuccessMessage] = useState('');

  // Fetch jobs data
  useEffect(() => {
    const fetchJobs = async () => {
      try {
        setLoading(true);
        setError(null);
        const response = await jobsAPI.getCustomerJobs();
        setJobs(response.data);
      } catch (err) {
        console.error('Error fetching jobs:', err);
        setError('Failed to load jobs. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    fetchJobs();
  }, []);

  // Helper function to calculate progress based on status
  const calculateProgress = (status) => {
    const progressMap = {
      'Pending': 10,
      'In Progress': 40,
      'Waiting for Parts': 60,
      'Quality Check': 80,
      'Completed': 100,
      'Delivered': 100,
      'Cancelled': 0
    };
    return progressMap[status] || 0;
  };

  // Helper function to get progress color
  const getProgressColor = (status) => {
    const colorMap = {
      'Pending': 'warning',
      'In Progress': 'info',
      'Waiting for Parts': 'warning',
      'Quality Check': 'secondary',
      'Completed': 'success',
      'Delivered': 'success',
      'Cancelled': 'error'
    };
    return colorMap[status] || 'primary';
  };

  // Get status steps for timeline
  const getStatusSteps = () => {
    return [
      { label: 'Job Created', icon: <Assignment />, status: 'Pending' },
      { label: 'Work Started', icon: <PlayArrow />, status: 'In Progress' },
      { label: 'Parts Check', icon: <Construction />, status: 'Waiting for Parts' },
      { label: 'Quality Check', icon: <CheckCircle />, status: 'Quality Check' },
      { label: 'Completed', icon: <LocalShipping />, status: 'Completed' },
      { label: 'Delivered', icon: <CheckCircle />, status: 'Delivered' }
    ];
  };

  // Invoice related functions
  const handleViewInvoice = async (job) => {
    setSelectedJob(job);
    setInvoiceModalOpen(true);
    
    // Fetch invoice and payments for this job
    try {
      const [invoiceResponse, paymentsResponse] = await Promise.all([
        paymentsAPI.getJobInvoice(job._id),
        paymentsAPI.getJobPayments(job._id)
      ]);
      setJobInvoice(invoiceResponse.data.invoice);
      setJobPayments(paymentsResponse.data.payments || []);
    } catch (error) {
      console.error('Error fetching invoice:', error);
      setJobInvoice(null);
      setJobPayments([]);
    }
  };

  const handlePayInvoice = () => {
    setPaymentModalOpen(true);
  };

  const handleDownloadInvoicePDF = async () => {
    try {
      if (!jobInvoice?._id) {
        alert('No invoice available to download');
        return;
      }

      // Show loading state
      const response = await paymentsAPI.downloadInvoicePDF(jobInvoice._id);
      
      // Create blob from response
      const blob = new Blob([response.data], { type: 'application/pdf' });
      
      // Create download link
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `Invoice_${jobInvoice.invoiceNumber}.pdf`;
      
      // Trigger download
      document.body.appendChild(link);
      link.click();
      
      // Cleanup
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Error downloading invoice PDF:', error);
      alert('Failed to download invoice. Please try again.');
    }
  };

  const handlePaymentSuccess = async (paymentData) => {
    try {
      // Refresh invoice data
      const response = await paymentsAPI.getJobInvoice(selectedJob._id);
      setJobInvoice(response.data.invoice);
      
      // Refresh jobs list
      const jobsResponse = await jobsAPI.getCustomerJobs();
      setJobs(jobsResponse.data);
      
      setPaymentModalOpen(false);
    } catch (error) {
      console.error('Error refreshing data after payment:', error);
    }
  };

  // Feedback handlers
  const handleOpenFeedback = (job, event) => {
    if (event) event.stopPropagation();
    setFeedbackJob(job);
    setFeedbackDialogOpen(true);
  };

  const handleFeedbackSuccess = async () => {
    setSuccessMessage('Thank you for your feedback! It will be reviewed by our team.');
    // Refresh jobs list to update hasFeedback flag
    try {
      const response = await jobsAPI.getCustomerJobs();
      setJobs(response.data);
    } catch (error) {
      console.error('Error refreshing jobs:', error);
    }
  };

  // Get current step index
  const getCurrentStepIndex = (status) => {
    const steps = getStatusSteps();
    const stepIndex = steps.findIndex(step => step.status === status);
    return stepIndex === -1 ? 0 : stepIndex;
  };

  // Handle job card click
  const handleJobClick = async (job) => {
    try {
      // Fetch detailed job data
      const response = await jobsAPI.getJobById(job._id);
      setSelectedJob(response.data.job); // Fix: access job property from response
      
      // Fetch advance payments for this job
      try {
        const paymentsResponse = await paymentsAPI.getJobPayments(job._id);
        const payments = paymentsResponse.data.payments || [];
        const advancePayments = payments.filter(payment => payment.type === 'advance');
        setAdvancePayments(advancePayments);
      } catch (paymentError) {
        console.error('Error fetching advance payments:', paymentError);
        setAdvancePayments([]);
      }
      
      setJobDetailsOpen(true);
    } catch (err) {
      console.error('Error fetching job details:', err);
      setError('Failed to load job details.');
    }
  };

  // Generate PDF report for job details
  const generateJobPDF = (job) => {
    const doc = new jsPDF();
    
    // Header
    doc.setFontSize(20);
    doc.setTextColor(25, 118, 210);
    doc.text('Millanium Werksatt', 20, 20);
    
    doc.setFontSize(16);
    doc.setTextColor(0, 0, 0);
    doc.text('Job Details Report', 20, 35);
    
    doc.setFontSize(12);
    doc.setTextColor(100, 100, 100);
    doc.text(`Generated on: ${new Date().toLocaleDateString()}`, 20, 45);
    
    // Job Information
    doc.setFontSize(14);
    doc.setTextColor(0, 0, 0);
    doc.text('Job Information', 20, 65);
    
    const jobData = [
      ['Job Number', job.jobNumber || 'N/A'],
      ['Status', job.status || 'N/A'],
      ['Priority', job.priority || 'N/A'],
      ['Service Type', job.serviceType || 'N/A'],
      ['Description', job.description || 'N/A'],
      ['Created Date', job.createdAt ? new Date(job.createdAt).toLocaleDateString() : 'N/A'],
      ['Estimated Completion', job.estimatedCompletionDate ? new Date(job.estimatedCompletionDate).toLocaleDateString() : 'N/A'],
      ['Actual Completion', job.actualCompletionDate ? new Date(job.actualCompletionDate).toLocaleDateString() : 'N/A']
    ];
    
    autoTable(doc, {
      startY: 70,
      head: [['Field', 'Value']],
      body: jobData,
      theme: 'grid',
      styles: { fontSize: 10 },
      headStyles: { fillColor: [25, 118, 210] }
    });
    
    // Customer Information
    let currentY = doc.lastAutoTable.finalY + 15;
    doc.setFontSize(14);
    doc.text('Customer Information', 20, currentY);
    
    const customerData = [
      ['Name', `${job.customer?.firstName || job.customerInfo?.firstName || ''} ${job.customer?.lastName || job.customerInfo?.lastName || ''}`.trim() || 'N/A'],
      ['Email', job.customer?.email || job.customerInfo?.email || 'N/A'],
      ['Phone', job.customer?.phone || job.customerInfo?.phone || 'N/A']
    ];
    
    autoTable(doc, {
      startY: currentY + 5,
      head: [['Field', 'Value']],
      body: customerData,
      theme: 'grid',
      styles: { fontSize: 10 },
      headStyles: { fillColor: [25, 118, 210] }
    });
    
    // Vehicle Information
    currentY = doc.lastAutoTable.finalY + 15;
    doc.setFontSize(14);
    doc.text('Vehicle Information', 20, currentY);
    
    const vehicleData = [
      ['Make & Model', `${job.vehicle?.make || 'N/A'} ${job.vehicle?.model || 'N/A'}`],
      ['Year', job.vehicle?.year?.toString() || 'N/A'],
      ['License Plate', job.vehicle?.licensePlate || 'N/A'],
      ['Mileage', job.vehicle?.mileage ? `${job.vehicle.mileage.toLocaleString()} km` : 'N/A']
    ];
    
    autoTable(doc, {
      startY: currentY + 5,
      head: [['Field', 'Value']],
      body: vehicleData,
      theme: 'grid',
      styles: { fontSize: 10 },
      headStyles: { fillColor: [25, 118, 210] }
    });
    
    // Cost Information
    currentY = doc.lastAutoTable.finalY + 15;
    doc.setFontSize(14);
    doc.text('Cost Information', 20, currentY);
    
    const costData = [
      ['Estimated Labor Cost', `LKR ${job.estimatedCost?.labor?.toLocaleString() || '0'}`],
      ['Estimated Parts Cost', `LKR ${job.estimatedCost?.parts?.toLocaleString() || '0'}`],
      ['Total Estimated Cost', `LKR ${job.estimatedCost?.total?.toLocaleString() || '0'}`],
      ['Actual Labor Cost', `LKR ${job.actualCost?.labor?.toLocaleString() || '0'}`],
      ['Actual Parts Cost', `LKR ${job.actualCost?.parts?.toLocaleString() || '0'}`],
      ['Total Actual Cost', `LKR ${job.actualCost?.total?.toLocaleString() || '0'}`],
      ['Labor Hours (Estimated)', `${job.laborHours?.estimated || 0} hours`],
      ['Labor Hours (Actual)', `${job.laborHours?.actual || 0} hours`]
    ];
    
    autoTable(doc, {
      startY: currentY + 5,
      head: [['Field', 'Value']],
      body: costData,
      theme: 'grid',
      styles: { fontSize: 10 },
      headStyles: { fillColor: [25, 118, 210] }
    });
    
    // Advance Payments Section
    if (advancePayments && advancePayments.length > 0) {
      currentY = doc.lastAutoTable.finalY + 15;
      doc.setFontSize(14);
      doc.text('Advance Payments', 20, currentY);
      
      const totalAdvanceAmount = advancePayments.reduce((sum, payment) => sum + payment.amount, 0);
      
      const advanceData = advancePayments.map(payment => [
        new Date(payment.paymentDate).toLocaleDateString(),
        payment.paymentMethod || 'N/A',
        `LKR ${payment.amount.toLocaleString()}`,
        payment.description || 'Advance Payment'
      ]);
      
      // Add total row
      advanceData.push(['', 'Total Advance Payments', `LKR ${totalAdvanceAmount.toLocaleString()}`, '']);
      
      autoTable(doc, {
        startY: currentY + 5,
        head: [['Date', 'Method', 'Amount', 'Description']],
        body: advanceData,
        theme: 'grid',
        styles: { fontSize: 10 },
        headStyles: { fillColor: [25, 118, 210] },
        bodyStyles: (data) => {
          // Style the total row differently
          if (data.row.index === advanceData.length - 1) {
            return { fontStyle: 'bold', fillColor: [240, 240, 240] };
          }
          return {};
        }
      });
    }
    
    // Assigned Technician
    currentY = doc.lastAutoTable.finalY + 15;
    doc.setFontSize(14);
    doc.text('Assignment Information', 20, currentY);
    
    const assignmentData = [
      ['Assigned Technician', job.assignedEmployee ? `${job.assignedEmployee.firstName} ${job.assignedEmployee.lastName}` : 'Not assigned'],
      ['Position', job.assignedEmployee?.position || 'N/A']
    ];
    
    autoTable(doc, {
      startY: currentY + 5,
      head: [['Field', 'Value']],
      body: assignmentData,
      theme: 'grid',
      styles: { fontSize: 10 },
      headStyles: { fillColor: [25, 118, 210] }
    });
    
    // Parts Used (if any)
    if (job.partsUsed && job.partsUsed.length > 0) {
      currentY = doc.lastAutoTable.finalY + 15;
      doc.setFontSize(14);
      doc.text('Parts Used', 20, currentY);
      
      const partsData = job.partsUsed.map(part => [
        part.name || 'N/A',
        part.partNumber || 'N/A',
        part.quantity?.toString() || '0',
        `LKR ${part.unitPrice?.toLocaleString() || '0'}`,
        `LKR ${(part.quantity * part.unitPrice)?.toLocaleString() || '0'}`
      ]);
      
      autoTable(doc, {
        startY: currentY + 5,
        head: [['Part Name', 'Part Number', 'Quantity', 'Unit Price', 'Total']],
        body: partsData,
        theme: 'grid',
        styles: { fontSize: 10 },
        headStyles: { fillColor: [25, 118, 210] }
      });
    }
    
    // Footer
    const pageCount = doc.internal.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      doc.setFontSize(8);
      doc.setTextColor(150, 150, 150);
      doc.text(`Page ${i} of ${pageCount}`, doc.internal.pageSize.width - 40, doc.internal.pageSize.height - 10);
      doc.text('Millanium Werksatt - Professional Vehicle Service', 20, doc.internal.pageSize.height - 10);
    }
    
    // Save the PDF
    doc.save(`Job_Details_${job.jobNumber || job._id}.pdf`);
  };

  // Helper functions
  const getStatusColor = (status) => {
    const colors = {
      'Pending': 'warning',
      'In Progress': 'info',
      'Completed': 'success',
      'Delivered': 'success',
      'Cancelled': 'error'
    };
    return colors[status] || 'default';
  };

  const getStatusIcon = (status) => {
    const icons = {
      'Pending': <Warning />,
      'In Progress': <Info />,
      'Completed': <CheckCircle />,
      'Delivered': <CheckCircle />,
      'Cancelled': <Error />
    };
    return icons[status] || <Info />;
  };

  const getServiceIcon = (serviceName) => {
    if (serviceName.toLowerCase().includes('brake')) return <Build />;
    if (serviceName.toLowerCase().includes('oil')) return <Receipt />;
    if (serviceName.toLowerCase().includes('tire')) return <DirectionsCar />;
    if (serviceName.toLowerCase().includes('engine')) return <Engineering />;
    return <Assignment />;
  };

  const getStepColor = (status) => {
    switch (status) {
      case 'Completed': return 'success';
      case 'In Progress': return 'primary';
      case 'Pending': return 'default';
      default: return 'default';
    }
  };

  // Loading state
  if (loading) {
    return (
      <DashboardLayout title="My Jobs">
        <Box display="flex" justifyContent="center" alignItems="center" height="400px">
          <LinearProgress sx={{ width: '50%' }} />
        </Box>
      </DashboardLayout>
    );
  }

  // Error state
  if (error) {
    return (
      <DashboardLayout title="My Jobs">
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
        <Button variant="contained" onClick={() => window.location.reload()}>
          Retry
        </Button>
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
            My Service Jobs
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Track the progress of your vehicle services
          </Typography>
        </Box>

        {/* Jobs Grid */}
        {jobs && jobs.length > 0 ? (
          <Grid container spacing={3}>
            {jobs.map((job) => (
              <Grid item xs={12} key={job._id}>
                <motion.div
                  whileHover={{ scale: 1.01 }}
                  transition={{ type: "spring", stiffness: 300 }}
                >
                  <Card 
                    sx={{ 
                      borderRadius: 3, 
                      overflow: 'hidden',
                      cursor: 'pointer',
                      '&:hover': {
                        boxShadow: theme.shadows[4]
                      }
                    }}
                    onClick={() => handleJobClick(job)}
                  >
                    {/* Job Header */}
                    <CardContent sx={{ bgcolor: 'grey.50', borderBottom: '1px solid', borderColor: 'divider' }}>
                      <Grid container spacing={2} alignItems="center">
                        <Grid item xs={12} md={3}>
                          <Box display="flex" alignItems="center" gap={2}>
                            <Avatar sx={{ bgcolor: 'primary.main' }}>
                              <Assignment />
                            </Avatar>
                            <Box>
                              <Typography variant="h6" fontWeight={700}>
                                {job.jobNumber}
                              </Typography>
                              <Typography variant="caption" color="text.secondary">
                                {new Date(job.createdAt).toLocaleDateString()}
                              </Typography>
                            </Box>
                          </Box>
                        </Grid>
                        <Grid item xs={12} md={3}>
                          <Box display="flex" alignItems="center" gap={1}>
                            <DirectionsCar color="action" />
                            <Box>
                              <Typography variant="subtitle2" fontWeight={600}>
                                {job.vehicle?.make} {job.vehicle?.model}
                              </Typography>
                              <Typography variant="caption" color="text.secondary">
                                {job.vehicle?.licensePlate} • {job.vehicle?.year}
                              </Typography>
                            </Box>
                          </Box>
                        </Grid>
                        <Grid item xs={12} md={2}>
                          <Box display="flex" alignItems="center" gap={1} flexWrap="wrap">
                            <Chip
                              label={job.status}
                              color={getStatusColor(job.status)}
                              icon={getStatusIcon(job.status)}
                              sx={{ fontWeight: 600 }}
                            />
                            {job.invoice && job.invoice.status === 'paid' && (
                              <Chip
                                label="Paid"
                                color="success"
                                size="small"
                                icon={<CheckCircle />}
                                sx={{ fontWeight: 600, bgcolor: 'success.main', color: 'white' }}
                              />
                            )}
                          </Box>
                        </Grid>
                        <Grid item xs={12} md={2}>
                          <Box display="flex" alignItems="center" gap={1}>
                            <Person color="action" />
                            <Typography variant="body2">
                              {job.assignedEmployee?.firstName} {job.assignedEmployee?.lastName}
                            </Typography>
                          </Box>
                        </Grid>
                        <Grid item xs={12} md={2}>
                          <Box display="flex" alignItems="center" gap={1}>
                            <AttachMoney color="action" />
                            <Typography variant="h6" fontWeight={700} color="success.main">
                              LKR {job.actualCost?.total || job.estimatedCost?.total || 0}
                            </Typography>
                          </Box>
                        </Grid>
                      </Grid>
                    </CardContent>

                    {/* Job Details */}
                    <CardContent>
                      <Grid container spacing={3}>
                        {/* Progress */}
                        <Grid item xs={12} md={6}>
                          <Typography variant="subtitle2" fontWeight={600} gutterBottom>
                            Progress
                          </Typography>
                          <Box display="flex" alignItems="center" gap={2}>
                            <LinearProgress
                              variant="determinate"
                              value={calculateProgress(job.status)}
                              color={getProgressColor(job.status)}
                              sx={{
                                flex: 1,
                                height: 8,
                                borderRadius: 4,
                                bgcolor: 'grey.200',
                                '& .MuiLinearProgress-bar': {
                                  borderRadius: 4,
                                }
                              }}
                            />
                            <Typography variant="body2" fontWeight={600}>
                              {calculateProgress(job.status)}%
                            </Typography>
                          </Box>
                        </Grid>

                        {/* Services */}
                        <Grid item xs={12} md={6}>
                          <Typography variant="subtitle2" fontWeight={600} gutterBottom>
                            Services
                          </Typography>
                          <Box>
                            {job.serviceType ? (
                              <Box
                                sx={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: 2,
                                  p: 1.5,
                                  borderRadius: 1,
                                  bgcolor: 'grey.50'
                                }}
                              >
                                <Build color="primary" />
                                <Box flex={1}>
                                  <Typography variant="body2" fontWeight={500}>
                                    {job.serviceType}
                                  </Typography>
                                  <Typography variant="caption" color="text.secondary">
                                    {job.description}
                                  </Typography>
                                </Box>
                              </Box>
                            ) : (
                              <Typography variant="body2" color="text.secondary">
                                No services listed
                              </Typography>
                            )}
                          </Box>
                        </Grid>
                      </Grid>

                      {/* Completion Information */}
                      {job.status === 'Completed' && job.completedAt && (
                        <Box
                          sx={{
                            mt: 3,
                            p: 2,
                            borderRadius: 2,
                            bgcolor: 'success.50',
                            border: '1px solid',
                            borderColor: 'success.200'
                          }}
                        >
                          <Box display="flex" alignItems="center" gap={2}>
                            <CheckCircle color="success" />
                            <Box>
                              <Typography variant="subtitle2" fontWeight={600} color="success.main">
                                Job Completed
                              </Typography>
                              <Typography variant="body2" color="blue">
                                Completed on {new Date(job.completedAt).toLocaleDateString()}
                              </Typography>
                            </Box>
                          </Box>
                        </Box>
                      )}

                      {/* Estimated Completion */}
                      {job.status === 'In Progress' && job.estimatedCompletion && (
                        <Box
                          sx={{
                            mt: 3,
                            p: 2,
                            borderRadius: 2,
                            bgcolor: 'info.50',
                            border: '1px solid',
                            borderColor: 'info.200'
                          }}
                        >
                          <Box display="flex" alignItems="center" gap={2}>
                            <AccessTime color="info" />
                            <Box>
                              <Typography variant="subtitle2" fontWeight={600} color="info.main">
                                Estimated Completion
                              </Typography>
                              <Typography variant="body2" color="text.secondary">
                                {new Date(job.estimatedCompletion).toLocaleDateString()}
                              </Typography>
                            </Box>
                          </Box>
                        </Box>
                      )}

                      {/* Payment Status Section */}
                      {job.invoice && (
                        <Box
                          sx={{
                            mt: 3,
                            p: 2,
                            borderRadius: 2,
                            bgcolor: job.invoice.status === 'paid' ? 'success.50' : job.invoice.status === 'partially_paid' ? 'warning.50' : 'grey.50',
                            border: '1px solid',
                            borderColor: job.invoice.status === 'paid' ? 'success.200' : job.invoice.status === 'partially_paid' ? 'warning.200' : 'grey.300'
                          }}
                        >
                          <Box display="flex" alignItems="center" justifyContent="space-between" flexWrap="wrap" gap={2}>
                            <Box display="flex" alignItems="center" gap={2}>
                              {job.invoice.status === 'paid' ? (
                                <CheckCircle color="success" sx={{ fontSize: 32 }} />
                              ) : job.invoice.status === 'partially_paid' ? (
                                <Warning color="warning" sx={{ fontSize: 32 }} />
                              ) : (
                                <Error color="error" sx={{ fontSize: 32 }} />
                              )}
                              <Box>
                                <Typography variant="subtitle2" fontWeight={700} color={job.invoice.status === 'paid' ? 'success.main' : job.invoice.status === 'partially_paid' ? 'warning.main' : 'text.primary'}>
                                  {job.invoice.status === 'paid' ? '✓ Fully Paid' : job.invoice.status === 'partially_paid' ? 'Partially Paid' : 'Payment Pending'}
                                </Typography>
                                <Typography variant="caption" color="text.secondary">
                                  {job.invoice.status === 'paid' 
                                    ? `Paid Amount: LKR ${job.invoice.paidAmount?.toLocaleString() || 0}`
                                    : `Paid: LKR ${job.invoice.paidAmount?.toLocaleString() || 0} / Total: LKR ${job.invoice.totalAmount?.toLocaleString() || 0}`
                                  }
                                </Typography>
                                {job.invoice.status !== 'paid' && job.invoice.balanceAmount > 0 && (
                                  <Typography variant="caption" color="error.main" display="block">
                                    Balance Due: LKR {job.invoice.balanceAmount?.toLocaleString()}
                                  </Typography>
                                )}
                              </Box>
                            </Box>
                            {job.invoice.status !== 'paid' && (
                              <Button
                                variant="contained"
                                color={job.invoice.status === 'partially_paid' ? 'warning' : 'primary'}
                                startIcon={<Receipt />}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleViewInvoice(job);
                                }}
                                size="small"
                              >
                                {job.invoice.status === 'partially_paid' ? 'Pay Balance' : 'View Invoice & Pay'}
                              </Button>
                            )}
                            {job.invoice.status === 'paid' && (
                              <>
                                <Button
                                  variant="outlined"
                                  color="success"
                                  startIcon={<Receipt />}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleViewInvoice(job);
                                  }}
                                  size="small"
                                >
                                  View Invoice
                                </Button>
                                <Button
                                  variant="outlined"
                                  color="primary"
                                  startIcon={<Download />}
                                  onClick={async (e) => {
                                    e.stopPropagation();
                                    try {
                                      const response = await paymentsAPI.downloadInvoicePDF(job.invoice._id);
                                      const blob = new Blob([response.data], { type: 'application/pdf' });
                                      const url = window.URL.createObjectURL(blob);
                                      const link = document.createElement('a');
                                      link.href = url;
                                      link.download = `Invoice_${job.invoice.invoiceNumber || 'invoice'}.pdf`;
                                      document.body.appendChild(link);
                                      link.click();
                                      document.body.removeChild(link);
                                      window.URL.revokeObjectURL(url);
                                    } catch (error) {
                                      console.error('Error downloading invoice:', error);
                                      alert('Failed to download invoice');
                                    }
                                  }}
                                  size="small"
                                >
                                  Download PDF
                                </Button>
                              </>
                            )}
                          </Box>
                        </Box>
                      )}

                      {/* Legacy Payment Section - Only show if no invoice but job is completed */}
                      {!job.invoice && job.status === 'Completed' && (
                        <Box sx={{ mt: 3, p: 2, borderTop: '1px solid', borderColor: 'divider' }}>
                          <Typography variant="subtitle2" fontWeight={600} gutterBottom>
                            Invoice & Payment
                          </Typography>
                          <Box display="flex" gap={2} flexWrap="wrap">
                            <Button
                              variant="outlined"
                              color="primary"
                              startIcon={<Receipt />}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleViewInvoice(job);
                              }}
                              size="small"
                            >
                              View Invoice & Pay
                            </Button>
                          </Box>
                        </Box>
                      )}

                      {/* Feedback Section - Show for delivered jobs */}
                      {job.status === 'Delivered' && (
                        <Box 
                          sx={{ 
                            mt: 3, 
                            p: 2, 
                            borderTop: '1px solid', 
                            borderColor: 'divider',
                            bgcolor: job.hasFeedback ? 'success.50' : 'grey.50',
                            borderRadius: 1
                          }}
                        >
                          <Box display="flex" alignItems="center" justifyContent="space-between" flexWrap="wrap" gap={2}>
                            <Box display="flex" alignItems="center" gap={2}>
                              <RateReview 
                                color={job.hasFeedback ? 'success' : 'action'} 
                                sx={{ fontSize: 28 }} 
                              />
                              <Box>
                                <Typography variant="subtitle2" fontWeight={600}>
                                  {job.hasFeedback ? 'Feedback Submitted' : 'Share Your Experience'}
                                </Typography>
                                <Typography variant="caption" color="text.secondary">
                                  {job.hasFeedback 
                                    ? 'Thank you for your feedback!' 
                                    : 'Help us improve by sharing your experience'
                                  }
                                </Typography>
                              </Box>
                            </Box>
                            {!job.hasFeedback && (
                              <Button
                                variant="contained"
                                color="primary"
                                startIcon={<RateReview />}
                                onClick={(e) => handleOpenFeedback(job, e)}
                                size="small"
                              >
                                Leave Feedback
                              </Button>
                            )}
                            {job.hasFeedback && (
                              <Chip 
                                icon={<CheckCircle />} 
                                label="Feedback Received" 
                                color="success" 
                                variant="outlined"
                              />
                            )}
                          </Box>
                        </Box>
                      )}
                    </CardContent>
                  </Card>
                </motion.div>
              </Grid>
            ))}
          </Grid>
        ) : (
          // Empty state
          <Box textAlign="center" py={8}>
            <Assignment sx={{ fontSize: 80, color: 'text.secondary', mb: 3 }} />
            <Typography variant="h5" fontWeight={600} gutterBottom>
              No Service Jobs Yet
            </Typography>
            <Typography variant="body1" color="text.secondary" mb={4}>
              Your service history will appear here once you book your first appointment
            </Typography>
            <Button
              variant="contained"
              size="large"
              startIcon={<Add />}
              sx={{ borderRadius: 2 }}
            >
              Book Your First Service
            </Button>
          </Box>
        )}

        {/* Job Details Modal */}
        <Dialog
          open={jobDetailsOpen}
          onClose={() => setJobDetailsOpen(false)}
          maxWidth="lg"
          fullWidth
          PaperProps={{
            sx: { borderRadius: 3 }
          }}
        >
          <DialogTitle sx={{ pb: 1 }}>
            <Box display="flex" justifyContent="space-between" alignItems="center">
              <Box>
                <Typography variant="h5" fontWeight={700}>
                  {selectedJob?.jobNumber}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Job Details & Repair History
                </Typography>
              </Box>
              <Button
                onClick={() => setJobDetailsOpen(false)}
                sx={{ minWidth: 'auto', p: 1 }}
              >
                <Close />
              </Button>
            </Box>
          </DialogTitle>

          <DialogContent>
            {selectedJob && (
              <Grid container spacing={3}>
                {/* Job Overview */}
                <Grid item xs={12}>
                  <Paper sx={{ p: 3, borderRadius: 2, bgcolor: 'grey.50' }}>
                    <Typography variant="h6" fontWeight={600} gutterBottom>
                      Job Overview
                    </Typography>
                    <Grid container spacing={3}>
                      {/* Customer Information */}
                      <Grid item xs={12} md={6}>
                        <Box display="flex" alignItems="center" gap={2} mb={2}>
                          <Person color="primary" />
                          <Box>
                            <Typography variant="subtitle2" fontWeight={600}>
                              Customer Information
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                              {selectedJob.customer ? 
                                `${selectedJob.customer.firstName || ''} ${selectedJob.customer.lastName || ''}`.trim() :
                                `${selectedJob.customerInfo?.firstName || ''} ${selectedJob.customerInfo?.lastName || ''}`.trim() || 'N/A'
                              }
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                              Email: {selectedJob.customer?.email || selectedJob.customerInfo?.email || 'N/A'}
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                              Phone: {selectedJob.customer?.phone || selectedJob.customerInfo?.phone || 'N/A'}
                            </Typography>
                          </Box>
                        </Box>
                      </Grid>

                      {/* Vehicle Information */}
                      <Grid item xs={12} md={6}>
                        <Box display="flex" alignItems="center" gap={2} mb={2}>
                          <DirectionsCar color="primary" />
                          <Box>
                            <Typography variant="subtitle2" fontWeight={600}>
                              Vehicle Information
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                              {selectedJob.vehicle?.make || 'N/A'} {selectedJob.vehicle?.model || 'N/A'} ({selectedJob.vehicle?.year || 'N/A'})
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                              License: {selectedJob.vehicle?.licensePlate || 'N/A'}
                            </Typography>
                            {selectedJob.vehicle?.mileage && (
                              <Typography variant="body2" color="text.secondary">
                                Mileage: {selectedJob.vehicle.mileage.toLocaleString()} km
                              </Typography>
                            )}
                          </Box>
                        </Box>
                      </Grid>

                      {/* Service Details */}
                      <Grid item xs={12} md={6}>
                        <Box display="flex" alignItems="center" gap={2} mb={2}>
                          <Category color="primary" />
                          <Box>
                            <Typography variant="subtitle2" fontWeight={600}>
                              Service Details
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                              Type: {selectedJob.serviceType || 'N/A'}
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                              Priority: {selectedJob.priority || 'N/A'}
                            </Typography>
                          </Box>
                        </Box>
                      </Grid>

                      {/* Timeline */}
                      <Grid item xs={12} md={6}>
                        <Box display="flex" alignItems="center" gap={2} mb={2}>
                          <CalendarToday color="primary" />
                          <Box>
                            <Typography variant="subtitle2" fontWeight={600}>
                              Timeline
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                              Started: {selectedJob.startDate ? new Date(selectedJob.startDate).toLocaleDateString() : 'N/A'}
                            </Typography>
                            {selectedJob.estimatedCompletionDate && (
                              <Typography variant="body2" color="text.secondary">
                                Est. Completion: {new Date(selectedJob.estimatedCompletionDate).toLocaleDateString()}
                              </Typography>
                            )}
                            {selectedJob.actualCompletionDate && (
                              <Typography variant="body2" color="text.secondary">
                                Completed: {new Date(selectedJob.actualCompletionDate).toLocaleDateString()}
                              </Typography>
                            )}
                          </Box>
                        </Box>
                      </Grid>

                      {/* Assigned Technician */}
                      <Grid item xs={12}>
                        <Box display="flex" alignItems="center" justifyContent="space-between">
                          <Box display="flex" alignItems="center" gap={2}>
                            <Engineering color="primary" />
                            <Box>
                              <Typography variant="subtitle2" fontWeight={600}>
                                Assigned Technician
                              </Typography>
                              <Typography variant="body2" color="text.secondary">
                                {selectedJob.assignedEmployee ? 
                                  `${selectedJob.assignedEmployee.firstName} ${selectedJob.assignedEmployee.lastName}` : 
                                  'Not yet assigned'}
                              </Typography>
                              {selectedJob.assignedEmployee?.position && (
                                <Typography variant="body2" color="text.secondary">
                                  {selectedJob.assignedEmployee.position}
                                </Typography>
                              )}
                            </Box>
                          </Box>
                          {!selectedJob.assignedEmployee ? (
                            <Chip 
                              label="Awaiting Assignment" 
                              color="warning" 
                              size="small"
                            />
                          ) : (
                            <Chip 
                              label="Assigned" 
                              color="success" 
                              size="small"
                            />
                          )}
                        </Box>
                      </Grid>
                    </Grid>
                  </Paper>
                </Grid>

                <Grid item xs={12}>
                  <Box display="flex" alignItems="center" justifyContent="space-between" mb={2}>
                    <Typography variant="h6" fontWeight={600}>
                      Current Status
                    </Typography>
                    <Chip
                      label={selectedJob.status}
                      color={getStatusColor(selectedJob.status)}
                      icon={getStatusIcon(selectedJob.status)}
                      sx={{ fontWeight: 600, fontSize: '0.875rem' }}
                    />
                  </Box>
                  <LinearProgress
                    variant="determinate"
                    value={calculateProgress(selectedJob.status)}
                    color={getProgressColor(selectedJob.status)}
                    sx={{
                      height: 12,
                      borderRadius: 6,
                      bgcolor: 'grey.200',
                      mb: 1,
                      '& .MuiLinearProgress-bar': {
                        borderRadius: 6,
                      }
                    }}
                  />
                  <Typography variant="body2" color="text.secondary" align="center">
                    {calculateProgress(selectedJob.status)}% Complete
                  </Typography>
                </Grid>

                {/* Progress Timeline */}
                <Grid item xs={12} md={6}>
                  <Typography variant="h6" fontWeight={600} gutterBottom>
                    Progress Timeline
                  </Typography>
                  <Paper sx={{ p: 3, borderRadius: 2, bgcolor: 'white', border: '1px solid', borderColor: 'grey.200' }}>
                    <Stepper activeStep={getCurrentStepIndex(selectedJob.status)} orientation="vertical">
                      {getStatusSteps().map((step, index) => (
                        <Step key={step.status}>
                          <StepLabel
                            icon={
                              <Avatar
                                sx={{
                                  bgcolor: index <= getCurrentStepIndex(selectedJob.status) ? 'primary.main' : 'grey.300',
                                  width: 36,
                                  height: 36,
                                  boxShadow: index <= getCurrentStepIndex(selectedJob.status) ? 2 : 0
                                }}
                              >
                                {step.icon}
                              </Avatar>
                            }
                          >
                            <Box>
                              <Typography variant="subtitle2" fontWeight={600}>
                                {step.label}
                              </Typography>
                              {step.status === selectedJob.status && (
                                <Chip
                                  label="Current Stage"
                                  size="small"
                                  color="primary"
                                  sx={{ mt: 0.5, fontWeight: 600 }}
                                />
                              )}
                              {index < getCurrentStepIndex(selectedJob.status) && (
                                <Chip
                                  label="Completed"
                                  size="small"
                                  color="success"
                                  icon={<CheckCircle />}
                                  sx={{ mt: 0.5, fontWeight: 600 }}
                                />
                              )}
                            </Box>
                          </StepLabel>
                        </Step>
                      ))}
                    </Stepper>
                  </Paper>
                </Grid>

                {/* Cost Information */}
                <Grid item xs={12} md={6}>
                  <Typography variant="h6" fontWeight={600} gutterBottom>
                    Cost Information
                  </Typography>
                  <Paper sx={{ p: 3, borderRadius: 2, bgcolor: 'white', border: '1px solid', borderColor: 'grey.200' }}>
                    <Grid container spacing={3}>
                      <Grid item xs={6}>
                        <Box sx={{ textAlign: 'center', p: 2, borderRadius: 2, bgcolor: 'info.50', border: '1px solid', borderColor: 'info.200' }}>
                          <Typography variant="subtitle2" color="info.main" fontWeight={600} gutterBottom>
                            💰 Estimated Cost
                          </Typography>
                          <Typography variant="h5" fontWeight={700} color="info.main" gutterBottom>
                            LKR {selectedJob.estimatedCost?.total?.toLocaleString() || '0'}
                          </Typography>
                          <Box sx={{ textAlign: 'left', mt: 2 }}>
                            <Typography variant="caption" color="text.secondary" display="block">
                              🔧 Labor: LKR {selectedJob.estimatedCost?.labor?.toLocaleString() || '0'}
                            </Typography>
                            <Typography variant="caption" color="text.secondary" display="block">
                              🔩 Parts: LKR {selectedJob.estimatedCost?.parts?.toLocaleString() || '0'}
                            </Typography>
                          </Box>
                        </Box>
                      </Grid>
                      <Grid item xs={6}>
                        <Box sx={{ textAlign: 'center', p: 2, borderRadius: 2, bgcolor: 'success.50', border: '1px solid', borderColor: 'success.200' }}>
                          <Typography variant="subtitle2" color="success.main" fontWeight={600} gutterBottom>
                            💳 Actual Cost
                          </Typography>
                          <Typography variant="h5" fontWeight={700} color="success.main" gutterBottom>
                            LKR {selectedJob.actualCost?.total?.toLocaleString() || '0'}
                          </Typography>
                          <Box sx={{ textAlign: 'left', mt: 2 }}>
                            <Typography variant="caption" color="text.secondary" display="block">
                              🔧 Labor: LKR {selectedJob.actualCost?.labor?.toLocaleString() || '0'}
                            </Typography>
                            <Typography variant="caption" color="text.secondary" display="block">
                              🔩 Parts: LKR {selectedJob.actualCost?.parts?.toLocaleString() || '0'}
                            </Typography>
                          </Box>
                        </Box>
                      </Grid>
                    </Grid>

                    {/* Labor Hours */}
                    <Box mt={3} sx={{ p: 2, borderRadius: 2, bgcolor: 'grey.50' }}>
                      <Typography variant="subtitle2" fontWeight={600} gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        ⏱️ Labor Hours
                      </Typography>
                      <Grid container spacing={2}>
                        <Grid item xs={6}>
                          <Typography variant="body2" color="text.secondary">
                            📋 Estimated: <Typography component="span" fontWeight={600}>{selectedJob.laborHours?.estimated || 0} hours</Typography>
                          </Typography>
                        </Grid>
                        <Grid item xs={6}>
                          <Typography variant="body2" color="text.secondary">
                            ✅ Actual: <Typography component="span" fontWeight={600}>{selectedJob.laborHours?.actual || 0} hours</Typography>
                          </Typography>
                        </Grid>
                      </Grid>
                    </Box>
                  </Paper>
                </Grid>

                {/* Advance Payments Section */}
                {advancePayments && advancePayments.length > 0 && (
                  <Grid item xs={12}>
                    <Typography variant="h6" fontWeight={600} gutterBottom>
                      Advance Payments
                    </Typography>
                    <Paper sx={{ p: 3, borderRadius: 2, bgcolor: 'white', border: '1px solid', borderColor: 'grey.200' }}>
                      <Grid container spacing={2}>
                        {/* Payment Summary */}
                        <Grid item xs={12} md={4}>
                          <Box sx={{ textAlign: 'center', p: 2, borderRadius: 2, bgcolor: 'warning.50', border: '1px solid', borderColor: 'warning.200' }}>
                            <Typography variant="subtitle2" color="warning.main" fontWeight={600} gutterBottom>
                              💰 Total Advance Paid
                            </Typography>
                            <Typography variant="h5" fontWeight={700} color="warning.main" gutterBottom>
                              LKR {advancePayments.reduce((sum, payment) => sum + payment.amount, 0).toLocaleString()}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              {advancePayments.length} payment{advancePayments.length > 1 ? 's' : ''} made
                            </Typography>
                          </Box>
                        </Grid>
                        
                        {/* Remaining Balance */}
                        <Grid item xs={12} md={4}>
                          <Box sx={{ textAlign: 'center', p: 2, borderRadius: 2, bgcolor: 'info.50', border: '1px solid', borderColor: 'info.200' }}>
                            <Typography variant="subtitle2" color="info.main" fontWeight={600} gutterBottom>
                              📊 Remaining Balance
                            </Typography>
                            <Typography variant="h5" fontWeight={700} color="info.main" gutterBottom>
                              LKR {Math.max(0, (selectedJob.actualCost?.total || selectedJob.estimatedCost?.total || 0) - advancePayments.reduce((sum, payment) => sum + payment.amount, 0)).toLocaleString()}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              After advance payments
                            </Typography>
                          </Box>
                        </Grid>
                        
                        {/* Payment Coverage */}
                        <Grid item xs={12} md={4}>
                          <Box sx={{ textAlign: 'center', p: 2, borderRadius: 2, bgcolor: 'success.50', border: '1px solid', borderColor: 'success.200' }}>
                            <Typography variant="subtitle2" color="success.main" fontWeight={600} gutterBottom>
                              📈 Coverage Percentage
                            </Typography>
                            <Typography variant="h5" fontWeight={700} color="success.main" gutterBottom>
                              {((advancePayments.reduce((sum, payment) => sum + payment.amount, 0) / (selectedJob.actualCost?.total || selectedJob.estimatedCost?.total || 1)) * 100).toFixed(1)}%
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              Of total cost covered
                            </Typography>
                          </Box>
                        </Grid>
                      </Grid>

                      {/* Payment Details List */}
                      <Box sx={{ mt: 3 }}>
                        <Typography variant="subtitle2" fontWeight={600} gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          💳 Payment Details
                        </Typography>
                        <List sx={{ bgcolor: 'grey.50', borderRadius: 2 }}>
                          {advancePayments.map((payment, index) => (
                            <React.Fragment key={payment._id || index}>
                              <ListItem>
                                <ListItemIcon>
                                  <AttachMoney color="success" />
                                </ListItemIcon>
                                <ListItemText
                                  primary={
                                    <Box display="flex" justifyContent="space-between" alignItems="center">
                                      <Typography variant="subtitle2" fontWeight={600}>
                                        LKR {payment.amount.toLocaleString()}
                                      </Typography>
                                      <Chip 
                                        label={payment.paymentMethod || 'Cash'} 
                                        size="small" 
                                        color="primary" 
                                        variant="outlined"
                                      />
                                    </Box>
                                  }
                                  secondary={
                                    <Box>
                                      <Typography variant="body2" color="text.secondary">
                                        Date: {new Date(payment.paymentDate).toLocaleDateString()}
                                        {payment.paymentDate && ` at ${new Date(payment.paymentDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`}
                                      </Typography>
                                      {payment.description && (
                                        <Typography variant="body2" color="text.secondary">
                                          Note: {payment.description}
                                        </Typography>
                                      )}
                                      {payment.transactionId && (
                                        <Typography variant="body2" color="text.secondary">
                                          Transaction ID: {payment.transactionId}
                                        </Typography>
                                      )}
                                    </Box>
                                  }
                                />
                              </ListItem>
                              {index < advancePayments.length - 1 && <Divider />}
                            </React.Fragment>
                          ))}
                        </List>
                      </Box>
                    </Paper>
                  </Grid>
                )}

                {/* Parts Used - Only show if parts exist */}
                {selectedJob.partsUsed && selectedJob.partsUsed.length > 0 && (
                  <Grid item xs={12}>
                    <Typography variant="h6" fontWeight={600} gutterBottom>
                      Parts Used
                    </Typography>
                    <Paper sx={{ borderRadius: 2 }}>
                      <List>
                        {selectedJob.partsUsed.map((part, index) => (
                          <React.Fragment key={index}>
                            <ListItem>
                              <ListItemIcon>
                                <Build color="primary" />
                              </ListItemIcon>
                              <ListItemText
                                primary={
                                  <Box display="flex" justifyContent="space-between" alignItems="center">
                                    <Typography variant="subtitle2" fontWeight={600}>
                                      {part.name}
                                    </Typography>
                                    <Typography variant="subtitle2" fontWeight={600} color="success.main">
                                      LKR {(part.quantity * part.unitPrice).toLocaleString()}
                                    </Typography>
                                  </Box>
                                }
                                secondary={
                                  <Box>
                                    <Typography variant="body2" color="text.secondary">
                                      Part #: {part.partNumber || 'N/A'} | Quantity: {part.quantity} | 
                                      Unit Price: LKR {part.unitPrice.toLocaleString()}
                                    </Typography>
                                    {part.supplier && (
                                      <Typography variant="body2" color="text.secondary">
                                        Supplier: {part.supplier}
                                      </Typography>
                                    )}
                                  </Box>
                                }
                              />
                            </ListItem>
                            {index < selectedJob.partsUsed.length - 1 && <Divider />}
                          </React.Fragment>
                        ))}
                      </List>
                    </Paper>
                  </Grid>
                )}

                {/* Repair History & Notes - Only show if notes exist */}
                {selectedJob.notes && selectedJob.notes.filter(note => note.isVisibleToCustomer).length > 0 && (
                  <Grid item xs={12}>
                    <Typography variant="h6" fontWeight={600} gutterBottom>
                      Repair History & Updates
                    </Typography>
                    <Stack spacing={2}>
                      {selectedJob.notes
                        .filter(note => note.isVisibleToCustomer)
                        .sort((a, b) => new Date(b.addedAt) - new Date(a.addedAt))
                        .map((note, index) => (
                          <Paper key={index} sx={{ p: 3, borderRadius: 2, borderLeft: '4px solid', borderLeftColor: 'primary.main' }}>
                            <Box display="flex" justifyContent="space-between" alignItems="flex-start" mb={1}>
                              <Box display="flex" alignItems="center" gap={1}>
                                <Notes color="primary" fontSize="small" />
                                <Typography variant="subtitle2" fontWeight={600}>
                                  Update from {note.addedBy}
                                </Typography>
                              </Box>
                              <Typography variant="caption" color="text.secondary">
                                {new Date(note.addedAt).toLocaleDateString()} at{' '}
                                {new Date(note.addedAt).toLocaleTimeString([], { 
                                  hour: '2-digit', 
                                  minute: '2-digit' 
                                })}
                              </Typography>
                            </Box>
                            <Typography variant="body2" color="text.secondary">
                              {note.text}
                            </Typography>
                          </Paper>
                        ))}
                    </Stack>
                  </Grid>
                )}

                {/* Job Description */}
                <Grid item xs={12}>
                  <Typography variant="h6" fontWeight={600} gutterBottom>
                    Job Description
                  </Typography>
                  <Paper sx={{ p: 2, borderRadius: 2, bgcolor: 'grey.50' }}>
                    <Typography variant="body1" sx={{ whiteSpace: 'pre-wrap' }}>
                      {selectedJob.description || 'No description provided'}
                    </Typography>
                  </Paper>
                </Grid>
                </Grid>
            )}
          </DialogContent>
          
          <DialogActions sx={{ p: 3, gap: 2 }}>
            <Button
              onClick={() => generateJobPDF(selectedJob)}
              variant="outlined"
              startIcon={<PictureAsPdf />}
              sx={{ borderRadius: 2 }}
              color="primary"
            >
              Download PDF
            </Button>
            <Button
              onClick={() => setJobDetailsOpen(false)}
              variant="contained"
              sx={{ borderRadius: 2 }}
            >
              Close
            </Button>
          </DialogActions>
        </Dialog>

        {/* Invoice Modal */}
        <Dialog 
          open={invoiceModalOpen} 
          onClose={() => setInvoiceModalOpen(false)}
          maxWidth="lg"
          fullWidth
        >
          <DialogTitle>
            <Typography variant="h6" fontWeight={600}>
              Invoice
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Job: {selectedJob?.title}
            </Typography>
          </DialogTitle>
          <DialogContent>
            {jobInvoice ? (
              <Box sx={{ mt: 2 }}>
                <Paper sx={{ p: 3, mb: 3 }}>
                  <Grid container spacing={3}>
                    <Grid item xs={12} md={6}>
                      <Typography variant="h6" gutterBottom>
                        Invoice #{jobInvoice.invoiceNumber}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        Date: {new Date(jobInvoice.createdAt).toLocaleDateString()}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        Due Date: {new Date(jobInvoice.dueDate).toLocaleDateString()}
                      </Typography>
                    </Grid>
                    <Grid item xs={12} md={6}>
                      <Box textAlign="right">
                        <Chip
                          label={jobInvoice.status}
                          color={jobInvoice.status === 'paid' ? 'success' : 'warning'}
                          size="large"
                        />
                      </Box>
                    </Grid>
                  </Grid>
                </Paper>

                <Paper sx={{ p: 3, mb: 3 }}>
                  <Typography variant="h6" gutterBottom>
                    Invoice Items
                  </Typography>
                  <List>
                    {jobInvoice.items.map((item, index) => (
                      <ListItem key={index} divider>
                        <ListItemText
                          primary={item.description}
                          secondary={`Quantity: ${item.quantity}`}
                        />
                        <Typography variant="body1" fontWeight={600}>
                          LKR {item.total}
                        </Typography>
                      </ListItem>
                    ))}
                  </List>
                </Paper>

                {/* Payment Status Section */}
                {jobPayments.length > 0 && (
                  <Paper sx={{ p: 3, mb: 3 }}>
                    <Typography variant="h6" gutterBottom>
                      Payment Status
                    </Typography>
                    <List>
                      {jobPayments.map((payment, index) => (
                        <ListItem key={index} divider>
                          <ListItemIcon>
                            {payment.status === 'completed' ? (
                              <CheckCircle color="success" />
                            ) : payment.status === 'pending' ? (
                              <AccessTime color="warning" />
                            ) : (
                              <Error color="error" />
                            )}
                          </ListItemIcon>
                          <ListItemText
                            primary={
                              <Box display="flex" alignItems="center" gap={1}>
                                <Typography variant="body2" fontWeight={500}>
                                  LKR {payment.amount?.toFixed(2)} via {payment.paymentMethod === 'bank_transfer' ? 'Bank Transfer' : payment.paymentMethod === 'cash' ? 'Cash' : payment.paymentMethod}
                                </Typography>
                                <Chip 
                                  label={payment.status === 'completed' ? 'Approved' : payment.status === 'pending' ? 'Awaiting Approval' : 'Rejected'}
                                  size="small"
                                  color={payment.status === 'completed' ? 'success' : payment.status === 'pending' ? 'warning' : 'error'}
                                />
                              </Box>
                            }
                            secondary={
                              <Box>
                                <Typography variant="caption" color="text.secondary">
                                  Submitted: {new Date(payment.createdAt).toLocaleDateString()}
                                </Typography>
                                {payment.status === 'pending' && (
                                  <Box sx={{ mt: 1 }}>
                                    <Typography variant="caption" color="warning.main" fontWeight="bold">
                                      ⏳ Your payment is being verified by our team (1-2 business days)
                                    </Typography>
                                    <LinearProgress 
                                      variant="indeterminate" 
                                      color="warning"
                                      sx={{ mt: 0.5, height: 4, borderRadius: 2 }}
                                    />
                                  </Box>
                                )}
                                {payment.status === 'completed' && payment.processedAt && (
                                  <Typography variant="caption" color="success.main">
                                    ✓ Approved on {new Date(payment.processedAt).toLocaleDateString()}
                                  </Typography>
                                )}
                                {payment.status === 'failed' && payment.notes && (
                                  <Typography variant="caption" color="error.main">
                                    ✗ {payment.notes}
                                  </Typography>
                                )}
                                {payment.paymentReference && (
                                  <Typography variant="caption" display="block" sx={{ mt: 0.5 }}>
                                    Reference: {payment.paymentReference}
                                  </Typography>
                                )}
                              </Box>
                            }
                          />
                        </ListItem>
                      ))}
                    </List>
                  </Paper>
                )}

                <Paper sx={{ p: 3 }}>
                  <Grid container spacing={2}>
                    <Grid item xs={12} md={6}>
                      <Typography variant="subtitle2" gutterBottom>
                        Subtotal: LKR {jobInvoice.subtotal}
                      </Typography>
                      {jobInvoice.discount?.amount > 0 && (
                        <Typography variant="subtitle2" gutterBottom color="success.main">
                          Discount ({jobInvoice.discount.type === 'percentage' ? `${jobInvoice.discount.value}%` : 'Fixed'}): -LKR {jobInvoice.discount.amount}
                        </Typography>
                      )}
                      <Typography variant="subtitle2" gutterBottom>
                        Tax ({jobInvoice.tax?.rate || 0}%): LKR {jobInvoice.tax?.amount || 0}
                      </Typography>
                      <Typography variant="subtitle2" gutterBottom>
                        Total: LKR {jobInvoice.totalAmount}
                      </Typography>
                      {jobInvoice.paidAmount && jobInvoice.paidAmount > 0 && (
                        <>
                          <Typography variant="subtitle2" gutterBottom color="success.main">
                            Advance Paid: -LKR {jobInvoice.paidAmount}
                          </Typography>
                          <Divider sx={{ my: 1 }} />
                          <Typography variant="h6" fontWeight={600} color="primary.main">
                            Amount Due: LKR {jobInvoice.balanceAmount || (jobInvoice.totalAmount - jobInvoice.paidAmount)}
                          </Typography>
                        </>
                      )}
                      {(!jobInvoice.paidAmount || jobInvoice.paidAmount === 0) && (
                        <>
                          <Divider sx={{ my: 1 }} />
                          <Typography variant="h6" fontWeight={600} color="primary.main">
                            Amount Due: LKR {jobInvoice.totalAmount}
                          </Typography>
                        </>
                      )}
                    </Grid>
                    <Grid item xs={12} md={6}>
                      {jobInvoice.status !== 'paid' && jobInvoice.balanceAmount > 0 && (
                        <Box textAlign="right">
                          <Button
                            variant="contained"
                            color="primary"
                            size="large"
                            startIcon={<AttachMoney />}
                            onClick={handlePayInvoice}
                          >
                            Pay Invoice
                          </Button>
                        </Box>
                      )}
                    </Grid>
                  </Grid>
                </Paper>
              </Box>
            ) : (
              <Box textAlign="center" py={4}>
                <Typography variant="body1" color="text.secondary">
                  No invoice available for this job yet.
                </Typography>
              </Box>
            )}
          </DialogContent>
          <DialogActions sx={{ p: 3 }}>
            {jobInvoice && (
              <Button 
                onClick={handleDownloadInvoicePDF}
                startIcon={<Download />}
                variant="outlined"
                color="primary"
              >
                Download PDF
              </Button>
            )}
            <Button onClick={() => setInvoiceModalOpen(false)}>
              Close
            </Button>
          </DialogActions>
        </Dialog>

        {/* Payment Modal */}
        <PaymentComponent
          open={paymentModalOpen}
          onClose={() => setPaymentModalOpen(false)}
          invoice={jobInvoice}
          onPaymentSuccess={handlePaymentSuccess}
        />

        {/* Feedback Dialog */}
        <FeedbackDialog
          open={feedbackDialogOpen}
          onClose={() => setFeedbackDialogOpen(false)}
          job={feedbackJob}
          onSuccess={handleFeedbackSuccess}
        />

        {/* Success Message Snackbar */}
        {successMessage && (
          <Alert 
            severity="success" 
            sx={{ position: 'fixed', bottom: 24, right: 24, zIndex: 9999 }}
            onClose={() => setSuccessMessage('')}
          >
            {successMessage}
          </Alert>
        )}
      </motion.div>
    </DashboardLayout>
  );
};

export default CustomerJobsPage;
