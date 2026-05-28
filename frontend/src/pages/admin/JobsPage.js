import React, { useState, useEffect } from 'react';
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
  Alert,
  Autocomplete,
  Tooltip,
  Radio,
  RadioGroup,
  FormControlLabel,
  Checkbox
} from '@mui/material';
import {
  Add,
  FilterList,
  Search,
  MoreVert,
  Edit,
  Delete,
  Visibility,
  DirectionsCar,
  Assignment,
  Person,
  Build,
  Receipt,
  AttachMoney,
  PictureAsPdf,
  Download,
  CheckCircle
} from '@mui/icons-material';
import { motion } from 'framer-motion';
import DashboardLayout from '../../components/layouts/DashboardLayout';
import { jobsAPI, usersAPI, employeesAPI, paymentsAPI } from '../../services/api';
import { useNotification } from '../../contexts/NotificationContext';
import jsPDF from 'jspdf';
import 'jspdf-autotable';

const JobsPage = () => {
  const { showSuccess, showError, showInfo } = useNotification();
  const [jobs, setJobs] = useState([]);
  const [filteredJobs, setFilteredJobs] = useState([]);
  const [openDialog, setOpenDialog] = useState(false);
  const [selectedJob, setSelectedJob] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [anchorEl, setAnchorEl] = useState(null);
  const [menuJob, setMenuJob] = useState(null);
  const [viewDialog, setViewDialog] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [statusUpdateDialog, setStatusUpdateDialog] = useState(false);
  const [statusUpdateJob, setStatusUpdateJob] = useState(null);
  const [newStatus, setNewStatus] = useState('');
  const [statusNote, setStatusNote] = useState('');
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // Payment related state
  const [advancePayments, setAdvancePayments] = useState([]);
  const [allPayments, setAllPayments] = useState([]); // All payments for the job
  const [pendingPaymentsCount, setPendingPaymentsCount] = useState(0);
  const [pendingPayments, setPendingPayments] = useState([]);
  const [pendingPaymentsDialog, setPendingPaymentsDialog] = useState(false);
  
  // Job creation form state
  const [customers, setCustomers] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [customerVehicles, setCustomerVehicles] = useState([]);
  const [selectedVehicle, setSelectedVehicle] = useState(null);
  const [useExistingVehicle, setUseExistingVehicle] = useState(false);
  const [loadingCustomerVehicles, setLoadingCustomerVehicles] = useState(false);
  const [formData, setFormData] = useState({
    customer: '',
    customerInfo: {
      firstName: '',
      lastName: '',
      email: '',
      phone: ''
    },
    vehicle: {
      make: '',
      model: '',
      year: '',
      licensePlate: '',
      vin: '',
      mileage: ''
    },
    serviceType: '',
    description: '',
    priority: 'Medium',
    assignedEmployee: '',
    estimatedCost: {
      labor: 0,
      parts: 0,
      total: 0
    },
    laborHours: {
      estimated: 0
    },
    estimatedCompletionDate: '',
    advancePayment: {
      amount: 0,
      method: 'cash',
      notes: ''
    },
    collectAdvancePayment: false
  });
  const [submitting, setSubmitting] = useState(false);
  const [validationErrors, setValidationErrors] = useState({});

  // Invoice-related state
  const [invoiceDialog, setInvoiceDialog] = useState(false);
  const [invoiceFormData, setInvoiceFormData] = useState({
    items: [{ description: '', quantity: 1, amount: 0 }],
    taxRate: 10,
    dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0] // 30 days from now
  });
  const [submittingInvoice, setSubmittingInvoice] = useState(false);
  const [advancePaymentData, setAdvancePaymentData] = useState(null);

  // Payment management state
  const [paymentDialog, setPaymentDialog] = useState(false);
  const [selectedJobForPayment, setSelectedJobForPayment] = useState(null);
  const [jobPayments, setJobPayments] = useState([]);
  const [jobInvoice, setJobInvoice] = useState(null);
  const [manualPaymentDialog, setManualPaymentDialog] = useState(false);
  const [manualPaymentData, setManualPaymentData] = useState({
    amount: '',
    paymentMethod: 'cash',
    paymentReference: '',
    notes: ''
  });

  // Fetch jobs function - defined here so it can be reused
  const fetchJobs = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await jobsAPI.getAllJobs();
      const jobsData = response.data.jobs || response.data || [];
      setJobs(jobsData);
      setFilteredJobs(jobsData);
    } catch (err) {
      console.error('Error fetching jobs:', err);
      setError('Failed to load jobs. Please try again.');
      setJobs([]);
      setFilteredJobs([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchPendingPayments = async () => {
    try {
      const response = await paymentsAPI.getPendingPayments();
      if (response.data.success) {
        setPendingPaymentsCount(response.data.count);
        setPendingPayments(response.data.payments);
      }
    } catch (err) {
      console.error('Error fetching pending payments:', err);
    }
  };

  // Fetch jobs from API on component mount
  useEffect(() => {
    fetchJobs();
    fetchPendingPayments();
  }, []);

  // Fetch customers and employees for dropdowns
  useEffect(() => {
    const fetchData = async () => {
      try {
        const [customersResponse, employeesResponse] = await Promise.all([
          usersAPI.getAllCustomers(),
          employeesAPI.getEmployeesForAssignment()
        ]);
        setCustomers(customersResponse.data || []);
        setEmployees(employeesResponse.data.employees || []);
      } catch (err) {
        console.error('Error fetching customers/employees:', err);
      }
    };

    fetchData();
  }, []);

  // Handle form field changes
  const handleFormChange = (field, value) => {
    if (field.includes('.')) {
      const parts = field.split('.');
      if (parts.length === 2) {
        const [parent, child] = parts;
        setFormData(prev => ({
          ...prev,
          [parent]: {
            ...prev[parent],
            [child]: value
          }
        }));
      } else if (parts.length === 3) {
        const [grandParent, parent, child] = parts;
        setFormData(prev => ({
          ...prev,
          [grandParent]: {
            ...prev[grandParent],
            [parent]: {
              ...prev[grandParent][parent],
              [child]: value
            }
          }
        }));
      }
    } else {
      setFormData(prev => ({
        ...prev,
        [field]: value
      }));
    }
  };

  // Handle customer selection
  const handleCustomerSelect = async (customer) => {
    if (customer) {
      setFormData(prev => ({
        ...prev,
        customer: customer._id,
        customerInfo: {
          firstName: customer.firstName,
          lastName: customer.lastName,
          email: customer.email,
          phone: customer.phone
        }
      }));
      
      // Fetch customer's vehicles
      await fetchCustomerVehicles(customer._id);
    } else {
      setFormData(prev => ({
        ...prev,
        customer: '',
        customerInfo: {
          firstName: '',
          lastName: '',
          email: '',
          phone: ''
        }
      }));
      setCustomerVehicles([]);
      setSelectedVehicle(null);
      setUseExistingVehicle(false);
    }
  };

  // Fetch customer vehicles
  const fetchCustomerVehicles = async (customerId) => {
    try {
      console.log('=== FRONTEND: Fetching customer vehicles ===');
      console.log('Customer ID:', customerId);
      
      setLoadingCustomerVehicles(true);
      const response = await usersAPI.getCustomerVehicles(customerId);
      
      console.log('Response received:', response);
      console.log('Vehicle data:', response.data);
      console.log('Vehicles array:', response.data.vehicles);
      
      setCustomerVehicles(response.data.vehicles || []);
      
      // If customer has vehicles, suggest using existing vehicle
      if (response.data.vehicles && response.data.vehicles.length > 0) {
        console.log('Customer has vehicles, setting useExistingVehicle to true');
        setUseExistingVehicle(true);
      } else {
        console.log('Customer has no vehicles, setting useExistingVehicle to false');
        // If no vehicles, default to manual entry
        setUseExistingVehicle(false);
      }
    } catch (error) {
      console.error('Error fetching customer vehicles:', error);
      console.error('Error response:', error.response);
      console.error('Error message:', error.message);
      setCustomerVehicles([]);
      setUseExistingVehicle(false);
    } finally {
      setLoadingCustomerVehicles(false);
    }
  };

  // Handle existing vehicle selection
  const handleExistingVehicleSelect = (vehicle) => {
    if (vehicle) {
      setSelectedVehicle(vehicle);
      setFormData(prev => ({
        ...prev,
        vehicle: {
          make: vehicle.make,
          model: vehicle.model,
          year: vehicle.year  || new Date().getFullYear(),
          licensePlate: vehicle.licensePlate,
          vin: vehicle.vin || '',
          mileage: vehicle.mileage || 0
        }
      }));
    } else {
      setSelectedVehicle(null);
      // Don't clear vehicle form data when deselecting, let user choose
    }
  };

  // Handle vehicle input mode toggle
  const handleVehicleInputModeChange = (useExisting) => {
    setUseExistingVehicle(useExisting);
    if (!useExisting) {
      // Clear selected vehicle but keep form data
      setSelectedVehicle(null);
    } else if (customerVehicles.length === 1) {
      // Auto-select if only one vehicle available
      handleExistingVehicleSelect(customerVehicles[0]);
    } else if (customerVehicles.length === 0) {
      // If no vehicles exist, switch back to manual mode
      setUseExistingVehicle(false);
      alert('This customer has no existing vehicles. Please enter vehicle details manually.');
    }
  };

  // Handle form submission
  const handleSubmit = async () => {
    try {
      // Check for validation errors before submitting
      if (Object.keys(validationErrors).length > 0) {
        showError('Please fix validation errors before submitting');
        return;
      }
      
      // Additional validation: check year
      const currentYear = new Date().getFullYear();
      if (formData.vehicle.year > currentYear) {
        showError(`Vehicle year cannot be greater than ${currentYear}`);
        return;
      }
      if (formData.vehicle.year < 1900) {
        showError('Vehicle year must be 1900 or later');
        return;
      }
      
      setSubmitting(true);
      
      // Calculate total cost
      const totalCost = parseFloat(formData.estimatedCost.labor) + parseFloat(formData.estimatedCost.parts);
      
      const jobData = {
        ...formData,
        estimatedCost: {
          ...formData.estimatedCost,
          total: totalCost
        }
      };

      console.log('Submitting job data:', jobData); // Debug log
      console.log('Advance payment settings:', {
        collectAdvancePayment: formData.collectAdvancePayment,
        advancePayment: formData.advancePayment
      });

      let response;
      if (editMode && selectedJob) {
        console.log('Updating job:', selectedJob._id);
        console.log('Job update data:', jobData);
        response = await jobsAPI.updateJob(selectedJob._id, jobData);
      } else {
        response = await jobsAPI.createJob(jobData);
        console.log('Job creation response:', response.data);
        
        // Create advance payment if requested
        if (formData.collectAdvancePayment && formData.advancePayment.amount > 0) {
          try {
            console.log('Creating advance payment:', formData.advancePayment);
            const newJobId = response.data.job._id;
            if (!newJobId) {
              throw new Error('Job ID not found in response');
            }
            const advancePaymentData = {
              jobId: newJobId,
              amount: parseFloat(formData.advancePayment.amount),
              paymentMethod: formData.advancePayment.method,
              notes: formData.advancePayment.notes || 'Advance payment collected during job creation'
            };
            
            console.log('Advance payment data:', advancePaymentData);
            const paymentResponse = await paymentsAPI.createAdvancePayment(advancePaymentData);
            console.log('Advance payment created successfully:', paymentResponse.data);
          } catch (paymentError) {
            console.error('Error creating advance payment:', paymentError);
            console.error('Payment error details:', paymentError.response?.data);
            // Don't fail the entire job creation if advance payment fails
            alert(`Job created but failed to record advance payment: ${paymentError.response?.data?.message || paymentError.message}`);
          }
        }
      }
      
      // Refresh jobs list
      const jobsResponse = await jobsAPI.getAllJobs();
      const jobsData = jobsResponse.data.jobs || jobsResponse.data || [];
      setJobs(jobsData);
      setFilteredJobs(jobsData);
      
      // Close dialog and reset form
      setOpenDialog(false);
      setEditMode(false);
      setSelectedJob(null);
      resetForm();
      
      // Show success message from backend
      const successMessage = response.data?.message || (editMode ? 'Job updated successfully!' : 'Job created successfully!');
      showSuccess(successMessage, 6000);
    } catch (err) {
      console.error('Error saving job:', err);
      const errorMessage = err.response?.data?.message || err.response?.data?.errors?.[0]?.msg || err.message || 'Failed to save job. Please try again.';
      showError(`Failed to save job: ${errorMessage}`, 8000);
    } finally {
      setSubmitting(false);
    }
  };

  // Reset form
  const resetForm = () => {
    setFormData({
      customer: '',
      customerInfo: {
        firstName: '',
        lastName: '',
        email: '',
        phone: ''
      },
      vehicle: {
        make: '',
        model: '',
        year: new Date().getFullYear(),
        licensePlate: '',
        vin: '',
        mileage: ''
      },
      serviceType: '',
      description: '',
      priority: 'Medium',
      assignedEmployee: '',
      estimatedCost: {
        labor: 0,
        parts: 0,
        total: 0
      },
      laborHours: {
        estimated: 0
      },
      estimatedCompletionDate: '',
      advancePayment: {
        amount: 0,
        method: 'cash',
        notes: ''
      },
      collectAdvancePayment: false
    });
    
    // Reset vehicle selection states
    setCustomerVehicles([]);
    setSelectedVehicle(null);
    setUseExistingVehicle(false);
    setLoadingCustomerVehicles(false);
  };

  // Handle dialog close
  const handleDialogClose = () => {
    setOpenDialog(false);
    setEditMode(false);
    setSelectedJob(null);
    setValidationErrors({}); // Clear validation errors
    resetForm();
  };

  // Handle view job
  const handleViewJob = async (job) => {
    try {
      // Fetch fresh job data to get updated actualCost
      const jobResponse = await jobsAPI.getAllJobs();
      const freshJob = jobResponse.data.jobs?.find(j => j._id === job._id) || job;
      console.log('=== Job Details Debug ===');
      console.log('Fresh Job Data:', freshJob);
      console.log('Estimated Cost:', freshJob.estimatedCost);
      console.log('Actual Cost:', freshJob.actualCost);
      setSelectedJob(freshJob);
      
      // Fetch payments and invoice for this job
      const [paymentsResponse, invoiceResponse] = await Promise.all([
        paymentsAPI.getJobPayments(job._id),
        paymentsAPI.getJobInvoice(job._id).catch(() => ({ data: { invoice: null } }))
      ]);
      
      const payments = paymentsResponse.data.payments || [];
      console.log('All Payments:', payments);
      
      // Store all payments
      setAllPayments(payments);
      
      // Filter advance payments
      const advancePayments = payments.filter(payment => payment.paymentType === 'advance' && payment.status === 'completed');
      console.log('Advance Payments:', advancePayments);
      setAdvancePayments(advancePayments);
      
      // Set invoice data if exists
      if (invoiceResponse.data.invoice) {
        console.log('Invoice Found:', invoiceResponse.data.invoice);
        setJobInvoice(invoiceResponse.data.invoice);
      } else {
        console.log('No Invoice Found');
        setJobInvoice(null);
      }
    } catch (error) {
      console.error('Error fetching job details:', error);
      setSelectedJob(job); // Fallback to original job data
      setAdvancePayments([]);
      setAllPayments([]);
      setJobInvoice(null);
    }
    
    setViewDialog(true);
    setAnchorEl(null);
  };

  // Handle edit job
  const handleEditJob = (job) => {
    setSelectedJob(job);
    setEditMode(true);
    setFormData({
      customer: job.customer?._id || '',
      customerInfo: {
        firstName: job.customer?.firstName || job.customerInfo?.firstName || '',
        lastName: job.customer?.lastName || job.customerInfo?.lastName || '',
        email: job.customer?.email || job.customerInfo?.email || '',
        phone: job.customer?.phone || job.customerInfo?.phone || ''
      },
      vehicle: {
        make: job.vehicle?.make || '',
        model: job.vehicle?.model || '',
        year: job.vehicle?.year || new Date().getFullYear(),
        licensePlate: job.vehicle?.licensePlate || '',
        vin: job.vehicle?.vin || '',
        mileage: job.vehicle?.mileage || ''
      },
      serviceType: job.serviceType || '',
      description: job.description || '',
      priority: job.priority || 'Medium',
      assignedEmployee: job.assignedEmployee?._id || '',
      estimatedCost: {
        labor: job.estimatedCost?.labor || 0,
        parts: job.estimatedCost?.parts || 0,
        total: job.estimatedCost?.total || 0
      },
      laborHours: {
        estimated: job.laborHours?.estimated || 0
      },
      estimatedCompletionDate: job.estimatedCompletionDate ? job.estimatedCompletionDate.split('T')[0] : ''
    });
    setOpenDialog(true);
    setAnchorEl(null);
  };

  // Handle delete job
  const handleDeleteJob = async (job) => {
    if (window.confirm(`Are you sure you want to delete job ${job.jobNumber}?`)) {
      try {
        await jobsAPI.deleteJob(job._id);
        
        // Refresh jobs list
        const jobsResponse = await jobsAPI.getAllJobs();
        const jobsData = jobsResponse.data.jobs || jobsResponse.data || [];
        setJobs(jobsData);
        setFilteredJobs(jobsData);
        
        alert('Job deleted successfully!');
      } catch (err) {
        console.error('Error deleting job:', err);
        alert('Failed to delete job. Please try again.');
      }
    }
    setAnchorEl(null);
  };

  // Handle menu click
  const handleMenuClick = (event, job) => {
    setAnchorEl(event.currentTarget);
    setMenuJob(job);
  };

  // Handle status update
  const handleStatusUpdate = (job) => {
    setStatusUpdateJob(job);
    setNewStatus(job.status);
    setStatusNote('');
    setStatusUpdateDialog(true);
  };

  // Calculate progress based on status
  const getProgressFromStatus = (status) => {
    switch (status) {
      case 'Pending': return 0;
      case 'In Progress': return 25;
      case 'Waiting for Parts': return 40;
      case 'Quality Check': return 80;
      case 'Completed': return 100;
      case 'Delivered': return 100;
      case 'Cancelled': return 0;
      default: return 0;
    }
  };

  // Submit status update
  const handleStatusSubmit = async () => {
    if (!statusUpdateJob || !newStatus) return;

    try {
      setUpdatingStatus(true);

      // Calculate progress based on new status
      const progress = getProgressFromStatus(newStatus);

      // Update job status using the status update API endpoint
      const statusData = {
        status: newStatus,
        note: statusNote || undefined
      };

      await jobsAPI.updateJobStatus(statusUpdateJob._id, statusData);

      // Refresh jobs list
      const jobsResponse = await jobsAPI.getAllJobs();
      const jobsData = jobsResponse.data.jobs || jobsResponse.data || [];
      
      // Update progress in local state
      const updatedJobs = jobsData.map(job => ({
        ...job,
        progress: job._id === statusUpdateJob._id ? progress : (job.progress || getProgressFromStatus(job.status))
      }));
      
      setJobs(updatedJobs);
      setFilteredJobs(updatedJobs);

      // Close dialog and reset
      setStatusUpdateDialog(false);
      setStatusUpdateJob(null);
      setNewStatus('');
      setStatusNote('');

      showSuccess(
        `Job ${statusUpdateJob.jobNumber} status updated to ${newStatus} successfully!`,
        5000
      );
    } catch (err) {
      console.error('Error updating job status:', err);
      showError('Failed to update job status. Please try again.');
    } finally {
      setUpdatingStatus(false);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'Pending': return 'warning';
      case 'In Progress': return 'info';
      case 'Waiting for Parts': return 'secondary';
      case 'Quality Check': return 'primary';
      case 'Completed': return 'success';
      case 'Delivered': return 'primary';
      case 'Cancelled': return 'error';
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

  const handleSearch = (term) => {
    setSearchTerm(term);
    filterJobs(term, statusFilter);
  };

  const handleStatusFilter = (status) => {
    setStatusFilter(status);
    filterJobs(searchTerm, status);
  };

  const filterJobs = (search, status) => {
    // Ensure jobs is always an array
    const jobsArray = Array.isArray(jobs) ? jobs : [];
    let filtered = jobsArray;

    if (search) {
      filtered = filtered.filter(job =>
        job.jobNumber?.toLowerCase().includes(search.toLowerCase()) ||
        `${job.customer?.firstName || ''} ${job.customer?.lastName || ''}`.toLowerCase().includes(search.toLowerCase()) ||
        `${job.vehicle?.make || ''} ${job.vehicle?.model || ''}`.toLowerCase().includes(search.toLowerCase())
      );
    }

    if (status !== 'All') {
      filtered = filtered.filter(job => job.status === status);
    }

    setFilteredJobs(filtered);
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
    
    doc.autoTable({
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
    
    doc.autoTable({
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
    
    doc.autoTable({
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
    
    // Always show estimated costs first
    const costData = [
      ['=== ESTIMATED COSTS (Initial Quote) ===', ''],
      ['Labor Cost (Estimate)', `LKR ${job.estimatedCost?.labor?.toLocaleString() || '0'}`],
      ['Parts Cost (Estimate)', `LKR ${job.estimatedCost?.parts?.toLocaleString() || '0'}`],
      ['Total Cost (Estimate)', `LKR ${job.estimatedCost?.total?.toLocaleString() || '0'}`],
      ['Estimated Labor Hours', `${job.laborHours?.estimated || 0} hours`]
    ];
    
    // If invoice exists, add final costs
    if (jobInvoice) {
      costData.push(
        ['', ''],
        ['=== FINAL COSTS (Invoice) ===', ''],
        ['Labor Cost (Final)', `LKR ${job.actualCost?.labor?.toLocaleString() || '0'}`],
        ['Parts Cost (Final)', `LKR ${job.actualCost?.parts?.toLocaleString() || '0'}`],
        ['Total Cost (Final)', `LKR ${job.actualCost?.total?.toLocaleString() || '0'}`],
        ['Actual Labor Hours', `${job.laborHours?.actual || job.laborHours?.estimated || 0} hours`]
      );
    }
    
    doc.autoTable({
      startY: currentY + 5,
      head: [['Field', 'Value']],
      body: costData,
      theme: 'grid',
      styles: { fontSize: 10 },
      headStyles: { fillColor: [25, 118, 210] },
      bodyStyles: (data) => {
        const row = costData[data.row.index];
        // Bold the section headers and final costs
        if (row[0].includes('===') || row[0].includes('Final')) {
          return { fontStyle: 'bold', fillColor: row[0].includes('===') ? [240, 240, 240] : [255, 255, 255] };
        }
        return {};
      }
    });
    
    // Advance Payments Section
    if (advancePayments && advancePayments.length > 0) {
      currentY = doc.lastAutoTable.finalY + 15;
      
      // Check if we need a new page
      if (currentY > 250) {
        doc.addPage();
        currentY = 20;
      }
      
      doc.setFontSize(14);
      doc.text('Advance Payments', 20, currentY);
      
      const totalAdvanceAmount = advancePayments.reduce((sum, payment) => sum + payment.amount, 0);
      
      const advanceData = advancePayments.map(payment => [
        new Date(payment.createdAt || payment.paymentDate).toLocaleDateString(),
        payment.paymentMethod || 'N/A',
        `LKR ${payment.amount.toLocaleString()}`,
        payment.notes || payment.description || 'Advance Payment'
      ]);
      
      // Add total row
      advanceData.push(['', 'Total Advance Payments', `LKR ${totalAdvanceAmount.toLocaleString()}`, '']);
      
      doc.autoTable({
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
    
    // Invoice/Billing Section
    if (jobInvoice) {
      currentY = doc.lastAutoTable.finalY + 15;
      
      // Check if we need a new page
      if (currentY > 250) {
        doc.addPage();
        currentY = 20;
      }
      
      doc.setFontSize(14);
      doc.text('Invoice & Billing', 20, currentY);
      
      const invoiceData = [
        ['Invoice Number', jobInvoice.invoiceNumber || 'N/A'],
        ['Status', jobInvoice.status === 'paid' ? 'Paid' : jobInvoice.status === 'partially_paid' ? 'Partially Paid' : 'Unpaid'],
        ['Issue Date', jobInvoice.issuedDate ? new Date(jobInvoice.issuedDate).toLocaleDateString() : 'N/A'],
        ['Due Date', jobInvoice.dueDate ? new Date(jobInvoice.dueDate).toLocaleDateString() : 'N/A'],
        ['', ''],
        ['Subtotal', `LKR ${jobInvoice.subtotal?.toLocaleString() || '0'}`],
      ];
      
      if (jobInvoice.tax?.amount > 0) {
        invoiceData.push(['Tax (' + (jobInvoice.tax.rate || 0) + '%)', `LKR ${jobInvoice.tax.amount.toLocaleString()}`]);
      }
      
      if (jobInvoice.discount?.amount > 0) {
        invoiceData.push(['Discount', `-LKR ${jobInvoice.discount.amount.toLocaleString()}`]);
      }
      
      invoiceData.push(
        ['', ''],
        ['Total Amount', `LKR ${jobInvoice.totalAmount?.toLocaleString() || '0'}`],
        ['Paid Amount', `LKR ${jobInvoice.paidAmount?.toLocaleString() || '0'}`],
        ['Balance Due', `LKR ${jobInvoice.balanceAmount?.toLocaleString() || '0'}`]
      );
      
      doc.autoTable({
        startY: currentY + 5,
        head: [['Field', 'Value']],
        body: invoiceData,
        theme: 'grid',
        styles: { fontSize: 10 },
        headStyles: { fillColor: [25, 118, 210] },
        bodyStyles: (data) => {
          // Style total rows
          const row = invoiceData[data.row.index];
          if (row[0] === 'Total Amount' || row[0] === 'Paid Amount' || row[0] === 'Balance Due') {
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
    
    doc.autoTable({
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
      
      doc.autoTable({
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

  // Invoice handlers
  const handleCreateInvoice = async (job) => {
    setSelectedJob(job);
    setInvoiceFormData({
      items: [
        {
          description: `Service: ${job.serviceType}`,
          quantity: 1,
          amount: job.actualCost?.total || job.estimatedCost?.total || 0
        }
      ],
      taxRate: 10,
      dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
    });

    // Fetch advance payment data for this job
    try {
      const response = await paymentsAPI.getJobPayments(job._id);
      setAdvancePaymentData(response.data);
    } catch (error) {
      console.error('Error fetching advance payment data:', error);
      setAdvancePaymentData(null);
    }

    setInvoiceDialog(true);
  };

  const handleViewInvoice = async (job) => {
    try {
      setSelectedJobForPayment(job);
      
      // Fetch invoice
      const invoiceResponse = await paymentsAPI.getJobInvoice(job._id);
      setJobInvoice(invoiceResponse.data.invoice);
      
      // Fetch payments
      const paymentsResponse = await paymentsAPI.getJobPayments(job._id);
      setJobPayments(paymentsResponse.data.payments || []);
      
      setPaymentDialog(true);
    } catch (error) {
      console.error('Error fetching invoice/payments:', error);
      showError('No invoice found for this job or error loading invoice.');
    }
  };

  const handleInvoiceItemChange = (index, field, value) => {
    const newItems = [...invoiceFormData.items];
    newItems[index][field] = value;
    setInvoiceFormData({ ...invoiceFormData, items: newItems });
  };

  const addInvoiceItem = () => {
    setInvoiceFormData({
      ...invoiceFormData,
      items: [...invoiceFormData.items, { description: '', quantity: 1, amount: 0 }]
    });
  };

  const removeInvoiceItem = (index) => {
    const newItems = invoiceFormData.items.filter((_, i) => i !== index);
    setInvoiceFormData({ ...invoiceFormData, items: newItems });
  };

  const calculateInvoiceTotal = () => {
    const subtotal = invoiceFormData.items.reduce((sum, item) => sum + (item.quantity * item.amount), 0);
    const taxAmount = subtotal * (invoiceFormData.taxRate / 100);
    const total = subtotal + taxAmount;
    
    // Calculate advance payment amount
    const advanceAmount = advancePaymentData?.summary?.totalPaid || 0;
    const balanceAmount = Math.max(0, total - advanceAmount);
    
    return { subtotal, taxAmount, total, advanceAmount, balanceAmount };
  };

  const submitInvoice = async () => {
    try {
      setSubmittingInvoice(true);
      
      // Calculate totals from form items
      const itemsTotal = invoiceFormData.items.reduce((sum, item) => sum + (item.quantity * item.amount), 0);
      const taxAmount = itemsTotal * (invoiceFormData.taxRate / 100);
      const totalWithTax = itemsTotal + taxAmount;
      
      const invoiceData = {
        jobId: selectedJob._id,
        items: invoiceFormData.items.map(item => ({
          description: item.description,
          quantity: item.quantity,
          unitPrice: item.amount  // Backend expects unitPrice, not amount
        })),
        // Don't send labor and parts separately - they're included in items
        labor: {
          hours: 0,
          rate: 0
        },
        parts: {
          items: [],
          total: 0
        },
        tax: {
          rate: invoiceFormData.taxRate  // Backend expects tax object with rate
        },
        dueDate: invoiceFormData.dueDate
      };

      console.log('Submitting invoice data:', invoiceData);
      console.log('Expected Total:', totalWithTax.toLocaleString());
      await paymentsAPI.createInvoice(invoiceData);
      showSuccess('Invoice created successfully!');
      setInvoiceDialog(false);
      setAdvancePaymentData(null); // Clear advance payment data
      
      // Refresh jobs list
      await fetchJobs();
    } catch (error) {
      console.error('Error creating invoice:', error);
      console.error('Error response:', error.response?.data);
      
      // Show more specific error message if available
      const errorMessage = error.response?.data?.message || 'Failed to create invoice. Please try again.';
      showError(errorMessage);
    } finally {
      setSubmittingInvoice(false);
    }
  };

  // Payment management functions
  const handleOpenManualPayment = () => {
    setManualPaymentData({
      amount: jobInvoice?.balanceAmount || '',
      paymentMethod: 'cash',
      paymentReference: '',
      notes: ''
    });
    setManualPaymentDialog(true);
  };

  const handleSubmitManualPayment = async () => {
    try {
      await paymentsAPI.createManualPayment({
        invoiceId: jobInvoice._id,
        amount: parseFloat(manualPaymentData.amount),
        paymentMethod: manualPaymentData.paymentMethod,
        paymentReference: manualPaymentData.paymentReference,
        notes: manualPaymentData.notes
      });

      showSuccess('Payment recorded successfully');
      setManualPaymentDialog(false);
      
      // Refresh payment data
      const invoiceResponse = await paymentsAPI.getJobInvoice(selectedJobForPayment._id);
      setJobInvoice(invoiceResponse.data.invoice);
      
      const paymentsResponse = await paymentsAPI.getJobPayments(selectedJobForPayment._id);
      setJobPayments(paymentsResponse.data.payments || []);
      
      await fetchJobs(); // Refresh jobs list
    } catch (error) {
      console.error('Error recording payment:', error);
      showError(error.response?.data?.message || 'Failed to record payment');
    }
  };

  const handleUpdatePaymentStatus = async (paymentId, newStatus) => {
    try {
      await paymentsAPI.updatePaymentStatus(paymentId, { status: newStatus });
      showSuccess('Payment status updated successfully');
      
      // Refresh payment data if dialog is open
      if (selectedJobForPayment && selectedJobForPayment._id) {
        const invoiceResponse = await paymentsAPI.getJobInvoice(selectedJobForPayment._id);
        setJobInvoice(invoiceResponse.data.invoice);
        
        const paymentsResponse = await paymentsAPI.getJobPayments(selectedJobForPayment._id);
        setJobPayments(paymentsResponse.data.payments || []);
      }
      
      await fetchJobs(); // Refresh jobs list
      await fetchPendingPayments(); // Refresh pending payments count
    } catch (error) {
      console.error('Error updating payment status:', error);
      showError(error.response?.data?.message || 'Failed to update payment status');
    }
  };

  if (loading) {
    return (
      <DashboardLayout title="Job Management">
        <Box display="flex" justifyContent="center" alignItems="center" height="400px">
          <LinearProgress sx={{ width: '50%' }} />
        </Box>
      </DashboardLayout>
    );
  }

  // Error state
  if (error) {
    return (
      <DashboardLayout title="Job Management">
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
    <DashboardLayout title="Job Management">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        {/* Pending Payments Alert */}
        {pendingPaymentsCount > 0 && (
          <Alert 
            severity="warning" 
            icon={<AttachMoney />}
            sx={{ 
              mb: 3, 
              borderRadius: 2
            }}
            action={
              <Button 
                color="inherit" 
                size="small"
                variant="outlined"
                onClick={() => setPendingPaymentsDialog(true)}
                sx={{ fontWeight: 'bold' }}
              >
                Review Payments
              </Button>
            }
          >
            <Box display="flex" justifyContent="space-between" alignItems="center">
              <Box>
                <Typography variant="body1" fontWeight="bold">
                  {pendingPaymentsCount} Pending Payment{pendingPaymentsCount !== 1 ? 's' : ''} Awaiting Approval
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Customers are waiting for payment verification
                </Typography>
              </Box>
            </Box>
          </Alert>
        )}

        {/* Header */}
        <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
          <Typography variant="h4" fontWeight={700}>
            Jobs Management
          </Typography>
          <Button
            variant="contained"
            startIcon={<Add />}
            onClick={() => setOpenDialog(true)}
            sx={{ borderRadius: 2 }}
          >
            Create New Job
          </Button>
        </Box>

        {/* Stats Cards */}
        <Grid container spacing={3} mb={4}>
          <Grid item xs={12} sm={6} md={3}>
            <Card sx={{ borderRadius: 3 }}>
              <CardContent>
                <Box display="flex" alignItems="center" gap={2}>
                  <Avatar sx={{ bgcolor: 'primary.main' }}>
                    <Assignment />
                  </Avatar>
                  <Box>
                    <Typography variant="h4" fontWeight={700}>
                      {Array.isArray(jobs) ? jobs.length : 0}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Total Jobs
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
                  <Avatar sx={{ bgcolor: 'info.main' }}>
                    <Build />
                  </Avatar>
                  <Box>
                    <Typography variant="h4" fontWeight={700}>
                      {Array.isArray(jobs) ? jobs.filter(job => job.status === 'In Progress').length : 0}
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
            <Card sx={{ borderRadius: 3 }}>
              <CardContent>
                <Box display="flex" alignItems="center" gap={2}>
                  <Avatar sx={{ bgcolor: 'warning.main' }}>
                    <Assignment />
                  </Avatar>
                  <Box>
                    <Typography variant="h4" fontWeight={700}>
                      {Array.isArray(jobs) ? jobs.filter(job => job.status === 'Pending').length : 0}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Pending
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
                  <Avatar sx={{ bgcolor: 'success.main' }}>
                    <Assignment />
                  </Avatar>
                  <Box>
                    <Typography variant="h4" fontWeight={700}>
                      {Array.isArray(jobs) ? jobs.filter(job => job.status === 'Completed').length : 0}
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

        {/* Filters */}
        <Card sx={{ borderRadius: 3, mb: 3 }}>
          <CardContent>
            <Grid container spacing={3} alignItems="center">
              <Grid item xs={12} md={4}>
                <TextField
                  fullWidth
                  placeholder="Search jobs..."
                  value={searchTerm}
                  onChange={(e) => handleSearch(e.target.value)}
                  InputProps={{
                    startAdornment: <Search sx={{ mr: 1, color: 'text.secondary' }} />
                  }}
                />
              </Grid>
              <Grid item xs={12} md={3}>
                <FormControl fullWidth>
                  <InputLabel>Status Filter</InputLabel>
                  <Select
                    value={statusFilter}
                    label="Status Filter"
                    onChange={(e) => handleStatusFilter(e.target.value)}
                  >
                    <MenuItem value="All">All Status</MenuItem>
                    <MenuItem value="Pending">Pending</MenuItem>
                    <MenuItem value="In Progress">In Progress</MenuItem>
                    <MenuItem value="Waiting for Parts">Waiting for Parts</MenuItem>
                    <MenuItem value="Quality Check">Quality Check</MenuItem>
                    <MenuItem value="Completed">Completed</MenuItem>
                    <MenuItem value="Delivered">Delivered</MenuItem>
                    <MenuItem value="Cancelled">Cancelled</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
            </Grid>
          </CardContent>
        </Card>

        {/* Jobs Table */}
        <Card sx={{ borderRadius: 3 }}>
          <CardContent sx={{ p: 0 }}>
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Job Number</TableCell>
                    <TableCell>Customer</TableCell>
                    <TableCell>Vehicle</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell>Priority</TableCell>
                    <TableCell>Progress</TableCell>
                    <TableCell>Cost</TableCell>
                    <TableCell>Payment Status</TableCell>
                    <TableCell>Employee</TableCell>
                    <TableCell>Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {filteredJobs.map((job) => (
                    <TableRow key={job._id} hover>
                      <TableCell>
                        <Typography variant="subtitle2" fontWeight={600}>
                          {job.jobNumber}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {job.createdAt ? new Date(job.createdAt).toLocaleDateString() : 'N/A'}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Box display="flex" alignItems="center" gap={1}>
                          <Avatar sx={{ width: 32, height: 32 }}>
                            <Person fontSize="small" />
                          </Avatar>
                          <Box>
                            <Typography variant="body2" fontWeight={500}>
                              {job.customer?.firstName || job.customerInfo?.firstName || 'N/A'} {job.customer?.lastName || job.customerInfo?.lastName || ''}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              {job.customer?.email || job.customerInfo?.email || 'N/A'}
                            </Typography>
                          </Box>
                        </Box>
                      </TableCell>
                      <TableCell>
                        <Box display="flex" alignItems="center" gap={1}>
                          <DirectionsCar fontSize="small" color="action" />
                          <Box>
                            <Typography variant="body2" fontWeight={500}>
                              {job.vehicle?.make || 'N/A'} {job.vehicle?.model || ''}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              {job.vehicle?.licensePlate || 'N/A'} • {job.vehicle?.year || 'N/A'}
                            </Typography>
                          </Box>
                        </Box>
                      </TableCell>
                      <TableCell>
                        <Tooltip title="Click to update status" arrow>
                          <Chip
                            label={job.status}
                            color={getStatusColor(job.status)}
                            size="small"
                            onClick={() => handleStatusUpdate(job)}
                            sx={{ 
                              cursor: 'pointer',
                              '&:hover': {
                                opacity: 0.8,
                                transform: 'scale(1.05)'
                              },
                              transition: 'all 0.2s ease-in-out'
                            }}
                          />
                        </Tooltip>
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={job.priority}
                          color={getPriorityColor(job.priority)}
                          variant="outlined"
                          size="small"
                        />
                      </TableCell>
                      <TableCell>
                        <Box display="flex" alignItems="center" gap={1}>
                          <LinearProgress
                            variant="determinate"
                            value={job.progress || getProgressFromStatus(job.status)}
                            sx={{ width: 60, height: 6, borderRadius: 3 }}
                          />
                          <Typography variant="caption">
                            {job.progress || getProgressFromStatus(job.status)}%
                          </Typography>
                        </Box>
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2" fontWeight={600}>
                          LKR {job.actualCost?.total || job.estimatedCost?.total || 0}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        {job.invoice ? (
                          job.invoice.status === 'paid' ? (
                            <Chip 
                              label="Paid" 
                              size="small" 
                              color="success"
                              icon={<CheckCircle fontSize="small" />}
                            />
                          ) : job.invoice.status === 'partially_paid' ? (
                            <Chip 
                              label="Partial" 
                              size="small" 
                              color="warning"
                            />
                          ) : (
                            <Chip 
                              label="Unpaid" 
                              size="small" 
                              color="default"
                            />
                          )
                        ) : (
                          job.status === 'Completed' ? (
                            <Chip 
                              label="No Invoice" 
                              size="small" 
                              variant="outlined"
                              color="default"
                            />
                          ) : (
                            <Typography variant="caption" color="text.secondary">-</Typography>
                          )
                        )}
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2">
                          {job.assignedEmployee?.firstName} {job.assignedEmployee?.lastName}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <IconButton
                          size="small"
                          onClick={(e) => handleMenuClick(e, job)}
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
          <MenuItemComponent onClick={() => handleViewJob(menuJob)}>
            <Visibility fontSize="small" sx={{ mr: 1 }} />
            View Details
          </MenuItemComponent>
          <MenuItemComponent onClick={() => {
            handleStatusUpdate(menuJob);
            setAnchorEl(null);
          }}>
            <Assignment fontSize="small" sx={{ mr: 1 }} />
            Update Status
          </MenuItemComponent>
          {menuJob?.status === 'Completed' && (
            <MenuItemComponent onClick={() => {
              handleCreateInvoice(menuJob);
              setAnchorEl(null);
            }}>
              <Receipt fontSize="small" sx={{ mr: 1 }} />
              Create Invoice
            </MenuItemComponent>
          )}
          {menuJob?.invoice && (
            <MenuItemComponent onClick={() => {
              handleViewInvoice(menuJob);
              setAnchorEl(null);
            }}>
              <Visibility fontSize="small" sx={{ mr: 1 }} />
              View Invoice
            </MenuItemComponent>
          )}
          <MenuItemComponent onClick={() => handleEditJob(menuJob)}>
            <Edit fontSize="small" sx={{ mr: 1 }} />
            Edit Job
          </MenuItemComponent>
          <MenuItemComponent onClick={() => handleDeleteJob(menuJob)}>
            <Delete fontSize="small" sx={{ mr: 1 }} />
            Delete Job
          </MenuItemComponent>
        </Menu>

        {/* Create/Edit Job Dialog */}
        <Dialog 
          open={openDialog} 
          onClose={handleDialogClose}
          maxWidth="md"
          fullWidth
        >
          <DialogTitle>{editMode ? 'Edit Job' : 'Create New Job'}</DialogTitle>
          <DialogContent>
            <Grid container spacing={3} sx={{ mt: 1 }}>
              {/* Customer Selection */}
              <Grid item xs={12}>
                <Autocomplete
                  options={Array.isArray(customers) ? customers : []}
                  getOptionLabel={(option) => `${option.firstName} ${option.lastName} (${option.email})`}
                  value={customers.find(c => c._id === formData.customer) || null}
                  onChange={(event, value) => handleCustomerSelect(value)}
                  renderInput={(params) => (
                    <TextField {...params} label="Select Customer" fullWidth />
                  )}
                />
              </Grid>

              {/* Customer Info (if no customer selected) */}
              {!formData.customer && (
                <>
                  <Grid item xs={6}>
                    <TextField
                      label="First Name"
                      value={formData.customerInfo.firstName}
                      onChange={(e) => handleFormChange('customerInfo.firstName', e.target.value)}
                      fullWidth
                    />
                  </Grid>
                  <Grid item xs={6}>
                    <TextField
                      label="Last Name"
                      value={formData.customerInfo.lastName}
                      onChange={(e) => handleFormChange('customerInfo.lastName', e.target.value)}
                      fullWidth
                    />
                  </Grid>
                  <Grid item xs={6}>
                    <TextField
                      label="Email"
                      type="email"
                      value={formData.customerInfo.email}
                      onChange={(e) => handleFormChange('customerInfo.email', e.target.value)}
                      fullWidth
                    />
                  </Grid>
                  <Grid item xs={6}>
                    <TextField
                      label="Phone"
                      value={formData.customerInfo.phone}
                      onChange={(e) => handleFormChange('customerInfo.phone', e.target.value)}
                      fullWidth
                    />
                  </Grid>
                </>
              )}

              {/* Vehicle Information */}
              <Grid item xs={12}>
                <Typography variant="h6" gutterBottom>Vehicle Information</Typography>
                
                {/* Vehicle Selection Toggle */}
                {formData.customer && (
                  <Box sx={{ mb: 2, p: 2, bgcolor: 'background.paper', borderRadius: 1, border: '1px solid', borderColor: 'divider' }}>
                    <Typography variant="subtitle2" gutterBottom>
                      {customerVehicles.length > 0 
                        ? `Found ${customerVehicles.length} existing vehicle(s) for this customer`
                        : 'No existing vehicles found for this customer'
                      }
                    </Typography>
                    <FormControl component="fieldset">
                      <RadioGroup
                        row
                        value={useExistingVehicle ? 'existing' : 'manual'}
                        onChange={(e) => handleVehicleInputModeChange(e.target.value === 'existing')}
                      >
                        <FormControlLabel 
                          value="existing" 
                          control={<Radio />} 
                          label="Select from existing vehicles" 
                          disabled={customerVehicles.length === 0}
                        />
                        <FormControlLabel 
                          value="manual" 
                          control={<Radio />} 
                          label="Enter vehicle details manually" 
                        />
                      </RadioGroup>
                    </FormControl>
                  </Box>
                )}

                {/* Existing Vehicle Selection */}
                {useExistingVehicle && customerVehicles.length > 0 && (
                  <Grid item xs={12} sx={{ mb: 2 }}>
                    <Autocomplete
                      options={customerVehicles}
                      getOptionLabel={(vehicle) => `${vehicle.make} ${vehicle.model} (${vehicle.licensePlate}) - ${vehicle.year}`}
                      value={selectedVehicle}
                      onChange={(event, value) => handleExistingVehicleSelect(value)}
                      loading={loadingCustomerVehicles}
                      renderInput={(params) => (
                        <TextField 
                          {...params} 
                          label="Select Existing Vehicle" 
                          fullWidth
                          helperText="Choose from customer's registered vehicles"
                        />
                      )}
                      renderOption={(props, vehicle) => (
                        <Box component="li" {...props}>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, width: '100%' }}>
                            <DirectionsCar fontSize="small" color="action" />
                            <Box>
                              <Typography variant="body2" fontWeight={500}>
                                {vehicle.make} {vehicle.model} ({vehicle.year})
                              </Typography>
                              <Typography variant="caption" color="text.secondary">
                                {vehicle.licensePlate} • {vehicle.mileage ? `${vehicle.mileage} km` : 'No mileage'}
                              </Typography>
                            </Box>
                          </Box>
                        </Box>
                      )}
                    />
                  </Grid>
                )}
              </Grid>
              
              {/* Manual Vehicle Input Fields */}
              {(!useExistingVehicle || customerVehicles.length === 0) && (
                <>
                  <Grid item xs={6}>
                    <TextField
                      label="Make"
                      value={formData.vehicle.make}
                      onChange={(e) => handleFormChange('vehicle.make', e.target.value)}
                      fullWidth
                      required
                    />
                  </Grid>
                  <Grid item xs={6}>
                    <TextField
                      label="Model"
                      value={formData.vehicle.model}
                      onChange={(e) => handleFormChange('vehicle.model', e.target.value)}
                      fullWidth
                      required
                    />
                  </Grid>
                  <Grid item xs={4}>
                    <TextField
                      label="Year"
                      type="number"
                      value={formData.vehicle.year}
                      onChange={(e) => {
                        const year = parseInt(e.target.value);
                        const currentYear = new Date().getFullYear();
                        
                        // Validate year
                        if (year > currentYear) {
                          setValidationErrors({
                            ...validationErrors,
                            vehicleYear: `Year cannot be greater than ${currentYear}`
                          });
                        } else if (year < 1900) {
                          setValidationErrors({
                            ...validationErrors,
                            vehicleYear: 'Year must be 1900 or later'
                          });
                        } else {
                          // Clear error if valid
                          const { vehicleYear, ...rest } = validationErrors;
                          setValidationErrors(rest);
                        }
                        
                        handleFormChange('vehicle.year', year);
                      }}
                      error={Boolean(validationErrors.vehicleYear)}
                      helperText={validationErrors.vehicleYear || `Max: ${new Date().getFullYear()}`}
                      fullWidth
                      required
                      inputProps={{ 
                        min: 1900, 
                        max: new Date().getFullYear() 
                      }}
                    />
                  </Grid>
                  <Grid item xs={4}>
                    <TextField
                      label="License Plate"
                      value={formData.vehicle.licensePlate}
                      onChange={(e) => handleFormChange('vehicle.licensePlate', e.target.value)}
                      fullWidth
                      required
                    />
                  </Grid>
                  <Grid item xs={4}>
                    <TextField
                      label="Mileage"
                      type="number"
                      value={formData.vehicle.mileage}
                      onChange={(e) => handleFormChange('vehicle.mileage', e.target.value)}
                      fullWidth
                    />
                  </Grid>
                </>
              )}

              {/* Selected Vehicle Preview */}
              {useExistingVehicle && selectedVehicle && (
                <Grid item xs={12}>
                  <Box sx={{ p: 2, bgcolor: 'success.light', color: 'success.contrastText', borderRadius: 1 }}>
                    <Typography variant="subtitle2" gutterBottom>
                      Selected Vehicle:
                    </Typography>
                    <Typography variant="body2">
                      {selectedVehicle.make} {selectedVehicle.model} ({selectedVehicle.year}) - {selectedVehicle.licensePlate}
                      {selectedVehicle.mileage && ` • ${selectedVehicle.mileage} km`}
                    </Typography>
                  </Box>
                </Grid>
              )}

              {/* Service Information */}
              <Grid item xs={12}>
                <Typography variant="h6" gutterBottom>Service Information</Typography>
              </Grid>
              <Grid item xs={6}>
                <FormControl fullWidth required>
                  <InputLabel>Service Type</InputLabel>
                  <Select
                    value={formData.serviceType}
                    onChange={(e) => handleFormChange('serviceType', e.target.value)}
                    label="Service Type"
                  >
                    <MenuItem value="Oil Change">Oil Change</MenuItem>
                    <MenuItem value="Brake Service">Brake Service</MenuItem>
                    <MenuItem value="Engine Repair">Engine Repair</MenuItem>
                    <MenuItem value="Transmission">Transmission</MenuItem>
                    <MenuItem value="Electrical">Electrical</MenuItem>
                    <MenuItem value="Body Work">Body Work</MenuItem>
                    <MenuItem value="Diagnostics">Diagnostics</MenuItem>
                    <MenuItem value="Tire Service">Tire Service</MenuItem>
                    <MenuItem value="General Maintenance">General Maintenance</MenuItem>
                    <MenuItem value="Emergency Repair">Emergency Repair</MenuItem>
                    <MenuItem value="Other">Other</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={6}>
                <FormControl fullWidth>
                  <InputLabel>Priority</InputLabel>
                  <Select
                    value={formData.priority}
                    onChange={(e) => handleFormChange('priority', e.target.value)}
                    label="Priority"
                  >
                    <MenuItem value="Low">Low</MenuItem>
                    <MenuItem value="Medium">Medium</MenuItem>
                    <MenuItem value="High">High</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12}>
                <TextField
                  label="Description"
                  value={formData.description}
                  onChange={(e) => handleFormChange('description', e.target.value)}
                  fullWidth
                  multiline
                  rows={3}
                  required
                />
              </Grid>

              {/* Assignment */}
              <Grid item xs={6}>
                <FormControl fullWidth>
                  <InputLabel>Assigned Employee</InputLabel>
                  <Select
                    value={formData.assignedEmployee}
                    onChange={(e) => handleFormChange('assignedEmployee', e.target.value)}
                    label="Assigned Employee"
                  >
                    <MenuItem value="">None</MenuItem>
                    {Array.isArray(employees) && employees.map((employee) => (
                      <MenuItem key={employee._id} value={employee._id}>
                        {employee.firstName} {employee.lastName} - {employee.position}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={6}>
                <TextField
                  label="Estimated Completion Date"
                  type="date"
                  value={formData.estimatedCompletionDate}
                  onChange={(e) => handleFormChange('estimatedCompletionDate', e.target.value)}
                  fullWidth
                  InputLabelProps={{ shrink: true }}
                  inputProps={{ 
                    min: new Date().toISOString().split('T')[0] 
                  }}
                />
              </Grid>

              {/* Cost Estimation */}
              <Grid item xs={12}>
                <Typography variant="h6" gutterBottom>Cost Estimation</Typography>
              </Grid>
              <Grid item xs={4}>
                <TextField
                  label="Labor Cost (LKR)"
                  type="number"
                  value={formData.estimatedCost.labor}
                  onChange={(e) => handleFormChange('estimatedCost.labor', parseFloat(e.target.value) || 0)}
                  fullWidth
                />
              </Grid>
              <Grid item xs={4}>
                <TextField
                  label="Parts Cost (LKR)"
                  type="number"
                  value={formData.estimatedCost.parts}
                  onChange={(e) => handleFormChange('estimatedCost.parts', parseFloat(e.target.value) || 0)}
                  fullWidth
                />
              </Grid>
              <Grid item xs={4}>
                <TextField
                  label="Total Cost (LKR)"
                  value={(parseFloat(formData.estimatedCost.labor) + parseFloat(formData.estimatedCost.parts)).toFixed(2)}
                  fullWidth
                  disabled
                />
              </Grid>
              <Grid item xs={6}>
                <TextField
                  label="Estimated Labor Hours"
                  type="number"
                  value={formData.laborHours.estimated}
                  onChange={(e) => handleFormChange('laborHours.estimated', parseFloat(e.target.value) || 0)}
                  fullWidth
                />
              </Grid>

              {/* Advance Payment Section - Only for new jobs */}
              {!editMode && (
                <>
                  <Grid item xs={12}>
                    <Typography variant="h6" gutterBottom>Advance Payment</Typography>
                  </Grid>
                  <Grid item xs={12}>
                    <FormControlLabel
                      control={
                        <Checkbox
                          checked={formData.collectAdvancePayment}
                          onChange={(e) => handleFormChange('collectAdvancePayment', e.target.checked)}
                        />
                      }
                      label="Collect advance payment from customer"
                    />
                  </Grid>
                  {formData.collectAdvancePayment && (
                    <>
                      <Grid item xs={4}>
                        <TextField
                          label="Advance Amount (LKR)"
                          type="number"
                          value={formData.advancePayment.amount}
                          onChange={(e) => handleFormChange('advancePayment.amount', parseFloat(e.target.value) || 0)}
                          fullWidth
                          inputProps={{ min: 0, max: parseFloat(formData.estimatedCost.labor) + parseFloat(formData.estimatedCost.parts) }}
                        />
                      </Grid>
                      <Grid item xs={4}>
                        <FormControl fullWidth>
                          <InputLabel>Payment Method</InputLabel>
                          <Select
                            value={formData.advancePayment.method}
                            label="Payment Method"
                            onChange={(e) => handleFormChange('advancePayment.method', e.target.value)}
                          >
                            <MenuItem value="cash">Cash</MenuItem>
                            <MenuItem value="card">Credit/Debit Card</MenuItem>
                            <MenuItem value="bank_transfer">Bank Transfer</MenuItem>
                            <MenuItem value="online">Online Payment</MenuItem>
                          </Select>
                        </FormControl>
                      </Grid>
                      <Grid item xs={4}>
                        <TextField
                          label="Payment Notes"
                          value={formData.advancePayment.notes}
                          onChange={(e) => handleFormChange('advancePayment.notes', e.target.value)}
                          fullWidth
                          placeholder="Optional payment notes"
                        />
                      </Grid>
                    </>
                  )}
                </>
              )}
            </Grid>
          </DialogContent>
          <DialogActions>
            <Button onClick={handleDialogClose}>Cancel</Button>
            <Button 
              onClick={handleSubmit} 
              variant="contained" 
              disabled={submitting}
            >
              {submitting ? (editMode ? 'Updating...' : 'Creating...') : (editMode ? 'Update Job' : 'Create Job')}
            </Button>
          </DialogActions>
        </Dialog>

        {/* View Job Dialog */}
        <Dialog 
          open={viewDialog} 
          onClose={() => setViewDialog(false)}
          maxWidth="md"
          fullWidth
        >
          <DialogTitle>Job Details</DialogTitle>
          <DialogContent>
            {selectedJob && (
              <Grid container spacing={3} sx={{ mt: 1 }}>
                {/* Job Information */}
                <Grid item xs={12}>
                  <Typography variant="h6" gutterBottom>Job Information</Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="subtitle2" color="text.secondary">Job Number</Typography>
                  <Typography variant="body1">{selectedJob.jobNumber}</Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="subtitle2" color="text.secondary">Status</Typography>
                  <Chip label={selectedJob.status} color={getStatusColor(selectedJob.status)} size="small" />
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="subtitle2" color="text.secondary">Priority</Typography>
                  <Chip label={selectedJob.priority} color={getPriorityColor(selectedJob.priority)} variant="outlined" size="small" />
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="subtitle2" color="text.secondary">Service Type</Typography>
                  <Typography variant="body1">{selectedJob.serviceType}</Typography>
                </Grid>
                <Grid item xs={12}>
                  <Typography variant="subtitle2" color="text.secondary">Description</Typography>
                  <Typography variant="body1">{selectedJob.description}</Typography>
                </Grid>

                {/* Customer Information */}
                <Grid item xs={12}>
                  <Typography variant="h6" gutterBottom>Customer Information</Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="subtitle2" color="text.secondary">Name</Typography>
                  <Typography variant="body1">
                    {selectedJob.customer?.firstName || selectedJob.customerInfo?.firstName} {selectedJob.customer?.lastName || selectedJob.customerInfo?.lastName}
                  </Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="subtitle2" color="text.secondary">Email</Typography>
                  <Typography variant="body1">{selectedJob.customer?.email || selectedJob.customerInfo?.email}</Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="subtitle2" color="text.secondary">Phone</Typography>
                  <Typography variant="body1">{selectedJob.customer?.phone || selectedJob.customerInfo?.phone}</Typography>
                </Grid>

                {/* Vehicle Information */}
                <Grid item xs={12}>
                  <Typography variant="h6" gutterBottom>Vehicle Information</Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="subtitle2" color="text.secondary">Make & Model</Typography>
                  <Typography variant="body1">{selectedJob.vehicle?.make} {selectedJob.vehicle?.model}</Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="subtitle2" color="text.secondary">Year</Typography>
                  <Typography variant="body1">{selectedJob.vehicle?.year}</Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="subtitle2" color="text.secondary">License Plate</Typography>
                  <Typography variant="body1">{selectedJob.vehicle?.licensePlate}</Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="subtitle2" color="text.secondary">Mileage</Typography>
                  <Typography variant="body1">{selectedJob.vehicle?.mileage}</Typography>
                </Grid>

                {/* Cost Information */}
                <Grid item xs={12}>
                  <Typography variant="h6" gutterBottom>
                    Cost Information
                    {jobInvoice && (
                      <Chip 
                        label="Invoice Created" 
                        color="primary" 
                        size="small" 
                        sx={{ ml: 2 }}
                      />
                    )}
                  </Typography>
                </Grid>

                {/* Show Estimated Costs */}
                <Grid item xs={12}>
                  <Typography variant="subtitle1" color="text.secondary" gutterBottom>
                    Estimated Costs (Initial Quote)
                  </Typography>
                </Grid>
                <Grid item xs={4}>
                  <Typography variant="subtitle2" color="text.secondary">Labor Cost (Estimate)</Typography>
                  <Typography variant="body1">
                    LKR {(selectedJob.estimatedCost?.labor || 0).toLocaleString()}
                  </Typography>
                </Grid>
                <Grid item xs={4}>
                  <Typography variant="subtitle2" color="text.secondary">Parts Cost (Estimate)</Typography>
                  <Typography variant="body1">
                    LKR {(selectedJob.estimatedCost?.parts || 0).toLocaleString()}
                  </Typography>
                </Grid>
                <Grid item xs={4}>
                  <Typography variant="subtitle2" color="text.secondary">Total Cost (Estimate)</Typography>
                  <Typography variant="body1" fontWeight={500}>
                    LKR {(selectedJob.estimatedCost?.total || 0).toLocaleString()}
                  </Typography>
                </Grid>

                {/* Show Final Costs if invoice exists */}
                {jobInvoice && (
                  <>
                    <Grid item xs={12}>
                      <Typography variant="subtitle1" color="primary" gutterBottom sx={{ mt: 2 }}>
                        Final Costs (Invoice)
                      </Typography>
                    </Grid>
                    <Grid item xs={4}>
                      <Typography variant="subtitle2" color="text.secondary">Labor Cost (Final)</Typography>
                      <Typography variant="body1" color="primary.main" fontWeight={600}>
                        LKR {(selectedJob.actualCost?.labor || 0).toLocaleString()}
                      </Typography>
                    </Grid>
                    <Grid item xs={4}>
                      <Typography variant="subtitle2" color="text.secondary">Parts Cost (Final)</Typography>
                      <Typography variant="body1" color="primary.main" fontWeight={600}>
                        LKR {(selectedJob.actualCost?.parts || 0).toLocaleString()}
                      </Typography>
                    </Grid>
                    <Grid item xs={4}>
                      <Typography variant="subtitle2" color="text.secondary">Total Cost (Final)</Typography>
                      <Typography variant="body1" color="primary.main" fontWeight={700}>
                        LKR {(selectedJob.actualCost?.total || 0).toLocaleString()}
                      </Typography>
                    </Grid>
                  </>
                )}

                {/* Assignment Information */}
                <Grid item xs={12}>
                  <Typography variant="h6" gutterBottom>Assignment Information</Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="subtitle2" color="text.secondary">Assigned Employee</Typography>
                  <Typography variant="body1">
                    {selectedJob.assignedEmployee ? 
                      `${selectedJob.assignedEmployee.firstName} ${selectedJob.assignedEmployee.lastName}` : 
                      'Not assigned'
                    }
                  </Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="subtitle2" color="text.secondary">Estimated Labor Hours</Typography>
                  <Typography variant="body1">{selectedJob.laborHours?.estimated || 0} hours</Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="subtitle2" color="text.secondary">Created Date</Typography>
                  <Typography variant="body1">
                    {selectedJob.createdAt ? new Date(selectedJob.createdAt).toLocaleDateString() : 'N/A'}
                  </Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="subtitle2" color="text.secondary">Estimated Completion</Typography>
                  <Typography variant="body1">
                    {selectedJob.estimatedCompletionDate ? new Date(selectedJob.estimatedCompletionDate).toLocaleDateString() : 'Not set'}
                  </Typography>
                </Grid>

                {/* Advance Payments Section */}
                {advancePayments && advancePayments.length > 0 && (
                  <>
                    <Grid item xs={12}>
                      <Typography variant="h6" gutterBottom>Advance Payments</Typography>
                    </Grid>
                    <Grid item xs={12}>
                      <Paper sx={{ p: 2, bgcolor: 'grey.50' }}>
                        <Grid container spacing={2}>
                          <Grid item xs={4}>
                            <Typography variant="subtitle2" color="text.secondary">Total Advance Paid</Typography>
                            <Typography variant="h6" color="primary">
                              LKR {advancePayments.reduce((sum, payment) => sum + payment.amount, 0).toLocaleString()}
                            </Typography>
                          </Grid>
                          <Grid item xs={4}>
                            <Typography variant="subtitle2" color="text.secondary">Remaining Balance</Typography>
                            <Typography variant="h6" color="warning.main">
                              LKR {Math.max(0, (selectedJob.actualCost?.total || selectedJob.estimatedCost?.total || 0) - advancePayments.reduce((sum, payment) => sum + payment.amount, 0)).toLocaleString()}
                            </Typography>
                          </Grid>
                          <Grid item xs={4}>
                            <Typography variant="subtitle2" color="text.secondary">Coverage</Typography>
                            <Typography variant="h6" color="success.main">
                              {((advancePayments.reduce((sum, payment) => sum + payment.amount, 0) / (selectedJob.actualCost?.total || selectedJob.estimatedCost?.total || 1)) * 100).toFixed(1)}%
                            </Typography>
                          </Grid>
                        </Grid>
                        <Box sx={{ mt: 2 }}>
                          {advancePayments.map((payment, index) => (
                            <Box key={payment._id || index} sx={{ mb: 1, p: 1, bgcolor: 'white', borderRadius: 1 }}>
                              <Typography variant="body2">
                                <strong>LKR {payment.amount.toLocaleString()}</strong> - {payment.paymentMethod || 'Cash'} 
                                <Typography component="span" color="text.secondary">
                                  {' '}on {new Date(payment.createdAt || payment.paymentDate).toLocaleDateString()}
                                </Typography>
                              </Typography>
                              {payment.notes && (
                                <Typography variant="caption" color="text.secondary">
                                  {payment.notes}
                                </Typography>
                              )}
                            </Box>
                          ))}
                        </Box>
                      </Paper>
                    </Grid>
                  </>
                )}

                {/* Invoice/Billing Section */}
                {jobInvoice && (
                  <>
                    <Grid item xs={12}>
                      <Typography variant="h6" gutterBottom>Invoice & Billing</Typography>
                    </Grid>
                    <Grid item xs={12}>
                      <Paper sx={{ p: 2, bgcolor: 'primary.50', border: '1px solid', borderColor: 'primary.200' }}>
                        <Grid container spacing={2}>
                          <Grid item xs={6}>
                            <Typography variant="subtitle2" color="text.secondary">Invoice Number</Typography>
                            <Typography variant="body1" fontWeight={600}>
                              {jobInvoice.invoiceNumber}
                            </Typography>
                          </Grid>
                          <Grid item xs={6}>
                            <Typography variant="subtitle2" color="text.secondary">Status</Typography>
                            <Chip 
                              label={jobInvoice.status === 'paid' ? 'Paid' : jobInvoice.status === 'partially_paid' ? 'Partially Paid' : 'Unpaid'}
                              color={jobInvoice.status === 'paid' ? 'success' : jobInvoice.status === 'partially_paid' ? 'warning' : 'default'}
                              size="small"
                              icon={jobInvoice.status === 'paid' ? <CheckCircle fontSize="small" /> : undefined}
                            />
                          </Grid>
                          <Grid item xs={6}>
                            <Typography variant="subtitle2" color="text.secondary">Issue Date</Typography>
                            <Typography variant="body1">
                              {new Date(jobInvoice.issuedDate).toLocaleDateString()}
                            </Typography>
                          </Grid>
                          <Grid item xs={6}>
                            <Typography variant="subtitle2" color="text.secondary">Due Date</Typography>
                            <Typography variant="body1">
                              {new Date(jobInvoice.dueDate).toLocaleDateString()}
                            </Typography>
                          </Grid>
                          <Grid item xs={12}>
                            <Box sx={{ mt: 1, p: 2, bgcolor: 'white', borderRadius: 1 }}>
                              <Grid container spacing={1}>
                                <Grid item xs={6}>
                                  <Typography variant="body2" color="text.secondary">Subtotal:</Typography>
                                </Grid>
                                <Grid item xs={6} textAlign="right">
                                  <Typography variant="body2">LKR {jobInvoice.subtotal?.toLocaleString()}</Typography>
                                </Grid>
                                {jobInvoice.tax?.amount > 0 && (
                                  <>
                                    <Grid item xs={6}>
                                      <Typography variant="body2" color="text.secondary">Tax ({jobInvoice.tax.rate}%):</Typography>
                                    </Grid>
                                    <Grid item xs={6} textAlign="right">
                                      <Typography variant="body2">LKR {jobInvoice.tax.amount?.toLocaleString()}</Typography>
                                    </Grid>
                                  </>
                                )}
                                {jobInvoice.discount?.amount > 0 && (
                                  <>
                                    <Grid item xs={6}>
                                      <Typography variant="body2" color="success.main">Discount:</Typography>
                                    </Grid>
                                    <Grid item xs={6} textAlign="right">
                                      <Typography variant="body2" color="success.main">-LKR {jobInvoice.discount.amount?.toLocaleString()}</Typography>
                                    </Grid>
                                  </>
                                )}
                                <Grid item xs={12}>
                                  <Box sx={{ borderTop: '1px solid', borderColor: 'divider', my: 1 }} />
                                </Grid>
                                <Grid item xs={6}>
                                  <Typography variant="h6" fontWeight={700}>Total:</Typography>
                                </Grid>
                                <Grid item xs={6} textAlign="right">
                                  <Typography variant="h6" fontWeight={700} color="primary.main">
                                    LKR {jobInvoice.totalAmount?.toLocaleString()}
                                  </Typography>
                                </Grid>
                                <Grid item xs={6}>
                                  <Typography variant="body2" color="success.main" fontWeight={600}>Paid Amount:</Typography>
                                </Grid>
                                <Grid item xs={6} textAlign="right">
                                  <Typography variant="body2" color="success.main" fontWeight={600}>
                                    LKR {jobInvoice.paidAmount?.toLocaleString()}
                                  </Typography>
                                </Grid>
                                <Grid item xs={6}>
                                  <Typography variant="body2" color="error.main" fontWeight={600}>Balance Due:</Typography>
                                </Grid>
                                <Grid item xs={6} textAlign="right">
                                  <Typography variant="body2" color="error.main" fontWeight={600}>
                                    LKR {jobInvoice.balanceAmount?.toLocaleString()}
                                  </Typography>
                                </Grid>
                              </Grid>
                            </Box>
                          </Grid>

                          {/* Payment Status Summary */}
                          <Grid item xs={12}>
                            <Box sx={{ mt: 2, p: 2, bgcolor: jobInvoice.status === 'paid' ? 'success.50' : 'warning.50', borderRadius: 1, border: '1px solid', borderColor: jobInvoice.status === 'paid' ? 'success.main' : 'warning.main' }}>
                              <Grid container spacing={2} alignItems="center">
                                <Grid item xs={12}>
                                  <Typography variant="subtitle1" fontWeight={700} color={jobInvoice.status === 'paid' ? 'success.main' : 'warning.main'}>
                                    {jobInvoice.status === 'paid' ? '✓ FULLY PAID' : jobInvoice.status === 'partially_paid' ? '⚠ PARTIALLY PAID' : '✗ UNPAID'}
                                  </Typography>
                                </Grid>
                                {jobInvoice.status === 'paid' && (
                                  <Grid item xs={12}>
                                    <Typography variant="body2" color="success.dark">
                                      All payments have been received and approved for this job.
                                    </Typography>
                                  </Grid>
                                )}
                                {jobInvoice.status === 'partially_paid' && (
                                  <Grid item xs={12}>
                                    <Typography variant="body2" color="warning.dark">
                                      Partial payment received. Remaining balance: LKR {jobInvoice.balanceAmount?.toLocaleString()}
                                    </Typography>
                                  </Grid>
                                )}
                              </Grid>
                            </Box>
                          </Grid>
                        </Grid>
                      </Paper>
                    </Grid>
                  </>
                )}

                {/* All Payments History Section */}
                {allPayments && allPayments.length > 0 && (
                  <>
                    <Grid item xs={12}>
                      <Typography variant="h6" gutterBottom>Payment History</Typography>
                    </Grid>
                    <Grid item xs={12}>
                      <Paper sx={{ p: 2, bgcolor: 'grey.50' }}>
                        {allPayments.map((payment, index) => (
                          <Box 
                            key={payment._id || index} 
                            sx={{ 
                              mb: 2, 
                              p: 2, 
                              bgcolor: 'white', 
                              borderRadius: 1,
                              border: '1px solid',
                              borderColor: payment.status === 'completed' ? 'success.light' : payment.status === 'pending' ? 'warning.light' : 'error.light'
                            }}
                          >
                            <Grid container spacing={2} alignItems="center">
                              <Grid item xs={12} sm={3}>
                                <Typography variant="subtitle2" color="text.secondary">Amount</Typography>
                                <Typography variant="h6" color="primary">
                                  LKR {payment.amount.toLocaleString()}
                                </Typography>
                              </Grid>
                              <Grid item xs={12} sm={3}>
                                <Typography variant="subtitle2" color="text.secondary">Type</Typography>
                                <Chip 
                                  label={payment.paymentType === 'advance' ? 'Advance' : payment.paymentType === 'partial' ? 'Partial' : 'Full Payment'}
                                  size="small"
                                  color="info"
                                  variant="outlined"
                                />
                              </Grid>
                              <Grid item xs={12} sm={3}>
                                <Typography variant="subtitle2" color="text.secondary">Method</Typography>
                                <Typography variant="body2">
                                  {payment.paymentMethod === 'bank_transfer' ? 'Bank Transfer' : 
                                   payment.paymentMethod === 'cash' ? 'Cash' : 
                                   payment.paymentMethod === 'paypal' ? 'PayPal' : 
                                   payment.paymentMethod || 'N/A'}
                                </Typography>
                              </Grid>
                              <Grid item xs={12} sm={3}>
                                <Typography variant="subtitle2" color="text.secondary">Status</Typography>
                                <Chip 
                                  label={payment.status === 'completed' ? '✓ Approved & Paid' : payment.status === 'pending' ? '⏳ Pending Approval' : 'Failed'}
                                  size="small"
                                  color={payment.status === 'completed' ? 'success' : payment.status === 'pending' ? 'warning' : 'error'}
                                  sx={{ fontWeight: 600 }}
                                />
                              </Grid>
                              <Grid item xs={12} sm={6}>
                                <Typography variant="caption" color="text.secondary">
                                  Payment Date: {new Date(payment.createdAt || payment.paymentDate).toLocaleString()}
                                </Typography>
                              </Grid>
                              {payment.approvedAt && (
                                <Grid item xs={12} sm={6}>
                                  <Typography variant="caption" color="success.main">
                                    Approved: {new Date(payment.approvedAt).toLocaleString()}
                                  </Typography>
                                </Grid>
                              )}
                              {payment.notes && (
                                <Grid item xs={12}>
                                  <Typography variant="caption" color="text.secondary">
                                    Notes: {payment.notes}
                                  </Typography>
                                </Grid>
                              )}
                            </Grid>
                          </Box>
                        ))}
                      </Paper>
                    </Grid>
                  </>
                )}
              </Grid>
            )}
          </DialogContent>
          <DialogActions>
            <Button onClick={() => generateJobPDF(selectedJob)} startIcon={<PictureAsPdf />} color="primary">
              Download PDF
            </Button>
            <Button onClick={() => setViewDialog(false)}>Close</Button>
            <Button 
              onClick={() => {
                setViewDialog(false);
                handleEditJob(selectedJob);
              }} 
              variant="contained"
            >
              Edit Job
            </Button>
          </DialogActions>
        </Dialog>

        {/* Status Update Dialog */}
        <Dialog 
          open={statusUpdateDialog} 
          onClose={() => setStatusUpdateDialog(false)}
          maxWidth="sm"
          fullWidth
        >
          <DialogTitle>Update Job Status</DialogTitle>
          <DialogContent>
            {statusUpdateJob && (
              <Box sx={{ mt: 2 }}>
                <Typography variant="subtitle1" fontWeight={600} gutterBottom>
                  Job: {statusUpdateJob.jobNumber}
                </Typography>
                <Typography variant="body2" color="text.secondary" gutterBottom>
                  Customer: {statusUpdateJob.customer?.firstName || statusUpdateJob.customerInfo?.firstName} {statusUpdateJob.customer?.lastName || statusUpdateJob.customerInfo?.lastName}
                </Typography>
                <Typography variant="body2" color="text.secondary" gutterBottom>
                  Vehicle: {statusUpdateJob.vehicle?.make} {statusUpdateJob.vehicle?.model} ({statusUpdateJob.vehicle?.licensePlate})
                </Typography>
                
                <Box sx={{ mt: 3 }}>
                  <Typography variant="subtitle2" gutterBottom>Current Status</Typography>
                  <Chip 
                    label={statusUpdateJob.status} 
                    color={getStatusColor(statusUpdateJob.status)} 
                    size="small" 
                    sx={{ mb: 2 }}
                  />
                </Box>

                <FormControl fullWidth sx={{ mb: 3 }}>
                  <InputLabel>New Status</InputLabel>
                  <Select
                    value={newStatus}
                    label="New Status"
                    onChange={(e) => setNewStatus(e.target.value)}
                  >
                    <MenuItem value="Pending">Pending</MenuItem>
                    <MenuItem value="In Progress">In Progress</MenuItem>
                    <MenuItem value="Waiting for Parts">Waiting for Parts</MenuItem>
                    <MenuItem value="Quality Check">Quality Check</MenuItem>
                    <MenuItem value="Completed">Completed</MenuItem>
                    <MenuItem value="Delivered">Delivered</MenuItem>
                    <MenuItem value="Cancelled">Cancelled</MenuItem>
                  </Select>
                </FormControl>

                <TextField
                  fullWidth
                  label="Status Note (Optional)"
                  multiline
                  rows={3}
                  value={statusNote}
                  onChange={(e) => setStatusNote(e.target.value)}
                  placeholder="Add a note about this status change..."
                  helperText="This note will be visible to the customer"
                />

                {newStatus && newStatus !== statusUpdateJob.status && (
                  <Box sx={{ mt: 2, p: 2, bgcolor: 'background.paper', borderRadius: 1, border: '1px solid', borderColor: 'divider' }}>
                    <Typography variant="subtitle2" gutterBottom>Progress Preview</Typography>
                    <Box display="flex" alignItems="center" gap={1}>
                      <LinearProgress
                        variant="determinate"
                        value={getProgressFromStatus(newStatus)}
                        sx={{ width: 100, height: 6, borderRadius: 3 }}
                      />
                      <Typography variant="caption">
                        {getProgressFromStatus(newStatus)}%
                      </Typography>
                    </Box>
                  </Box>
                )}
              </Box>
            )}
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setStatusUpdateDialog(false)}>Cancel</Button>
            <Button 
              onClick={handleStatusSubmit} 
              variant="contained" 
              disabled={!newStatus || newStatus === statusUpdateJob?.status || updatingStatus}
            >
              {updatingStatus ? 'Updating...' : 'Update Status'}
            </Button>
          </DialogActions>
        </Dialog>

        {/* Invoice Creation Dialog */}
        <Dialog 
          open={invoiceDialog} 
          onClose={() => setInvoiceDialog(false)}
          maxWidth="md"
          fullWidth
        >
          <DialogTitle>
            Create Invoice
            {selectedJob && (
              <Typography variant="body2" color="text.secondary">
                Job: {selectedJob.jobNumber} - {selectedJob.customer?.firstName} {selectedJob.customer?.lastName}
                {advancePaymentData?.summary?.totalPaid > 0 && (
                  <Box component="span" sx={{ ml: 2, px: 1, py: 0.5, bgcolor: 'success.light', color: 'success.dark', borderRadius: 1, fontSize: '0.75rem' }}>
                    Advance Payment: LKR {advancePaymentData.summary.totalPaid.toFixed(2)}
                  </Box>
                )}
              </Typography>
            )}
          </DialogTitle>
          <DialogContent>
            <Box sx={{ mt: 2 }}>
              <Typography variant="h6" gutterBottom>Invoice Items</Typography>
              
              {invoiceFormData.items.map((item, index) => (
                <Grid container spacing={2} key={index} sx={{ mb: 2, alignItems: 'center' }}>
                  <Grid item xs={12} md={5}>
                    <TextField
                      fullWidth
                      label="Description"
                      value={item.description}
                      onChange={(e) => handleInvoiceItemChange(index, 'description', e.target.value)}
                    />
                  </Grid>
                  <Grid item xs={6} md={2}>
                    <TextField
                      fullWidth
                      label="Quantity"
                      type="number"
                      value={item.quantity}
                      onChange={(e) => handleInvoiceItemChange(index, 'quantity', parseInt(e.target.value) || 1)}
                    />
                  </Grid>
                  <Grid item xs={6} md={3}>
                    <TextField
                      fullWidth
                      label="Unit Price (LKR)"
                      type="number"
                      value={item.amount}
                      onChange={(e) => handleInvoiceItemChange(index, 'amount', parseFloat(e.target.value) || 0)}
                    />
                  </Grid>
                  <Grid item xs={12} md={2}>
                    <Button
                      variant="outlined"
                      color="error"
                      onClick={() => removeInvoiceItem(index)}
                      disabled={invoiceFormData.items.length === 1}
                      fullWidth
                    >
                      Remove
                    </Button>
                  </Grid>
                </Grid>
              ))}

              <Button
                variant="outlined"
                onClick={addInvoiceItem}
                sx={{ mb: 3 }}
                startIcon={<Add />}
              >
                Add Item
              </Button>

              <Grid container spacing={3}>
                <Grid item xs={12} md={6}>
                  <TextField
                    fullWidth
                    label="Tax Rate (%)"
                    type="number"
                    value={invoiceFormData.taxRate}
                    onChange={(e) => setInvoiceFormData({
                      ...invoiceFormData,
                      taxRate: parseFloat(e.target.value) || 0
                    })}
                  />
                </Grid>
                <Grid item xs={12} md={6}>
                  <TextField
                    fullWidth
                    label="Due Date"
                    type="date"
                    value={invoiceFormData.dueDate}
                    onChange={(e) => setInvoiceFormData({
                      ...invoiceFormData,
                      dueDate: e.target.value
                    })}
                    InputLabelProps={{ shrink: true }}
                  />
                </Grid>
              </Grid>

              {/* Invoice Summary */}
              <Paper sx={{ p: 3, mt: 3, bgcolor: 'grey.50' }}>
                <Typography variant="h6" gutterBottom>Invoice Summary</Typography>
                <Box display="flex" justifyContent="space-between" mb={1}>
                  <Typography>Subtotal:</Typography>
                  <Typography>LKR {calculateInvoiceTotal().subtotal.toFixed(2)}</Typography>
                </Box>
                <Box display="flex" justifyContent="space-between" mb={1}>
                  <Typography>Tax ({invoiceFormData.taxRate}%):</Typography>
                  <Typography>LKR {calculateInvoiceTotal().taxAmount.toFixed(2)}</Typography>
                </Box>
                <Box display="flex" justifyContent="space-between" mb={1} sx={{ borderTop: '1px solid', borderColor: 'divider', pt: 1 }}>
                  <Typography variant="subtitle1" fontWeight="bold">Total Amount:</Typography>
                  <Typography variant="subtitle1" fontWeight="bold">LKR {calculateInvoiceTotal().total.toFixed(2)}</Typography>
                </Box>
                
                {/* Show advance payment if exists */}
                {advancePaymentData?.summary?.totalPaid > 0 && (
                  <>
                    <Box display="flex" justifyContent="space-between" mb={1} sx={{ color: 'success.main' }}>
                      <Typography>Less: Advance Payment:</Typography>
                      <Typography>- LKR {calculateInvoiceTotal().advanceAmount.toFixed(2)}</Typography>
                    </Box>
                    <Box display="flex" justifyContent="space-between" sx={{ borderTop: '1px solid', borderColor: 'divider', pt: 1 }}>
                      <Typography variant="h6" color="primary">Balance Due:</Typography>
                      <Typography variant="h6" color="primary">LKR {calculateInvoiceTotal().balanceAmount.toFixed(2)}</Typography>
                    </Box>
                  </>
                )}
                
                {/* If no advance payment, show total as balance due */}
                {(!advancePaymentData?.summary?.totalPaid || advancePaymentData.summary.totalPaid === 0) && (
                  <Box display="flex" justifyContent="space-between" sx={{ borderTop: '1px solid', borderColor: 'divider', pt: 1 }}>
                    <Typography variant="h6" color="primary">Balance Due:</Typography>
                    <Typography variant="h6" color="primary">LKR {calculateInvoiceTotal().total.toFixed(2)}</Typography>
                  </Box>
                )}
              </Paper>
            </Box>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setInvoiceDialog(false)}>Cancel</Button>
            <Button
              onClick={submitInvoice}
              variant="contained"
              disabled={submittingInvoice || invoiceFormData.items.some(item => !item.description || item.amount <= 0)}
            >
              {submittingInvoice ? 'Creating...' : 'Create Invoice'}
            </Button>
          </DialogActions>
        </Dialog>

        {/* Payment Management Dialog */}
        <Dialog
          open={paymentDialog}
          onClose={() => setPaymentDialog(false)}
          maxWidth="md"
          fullWidth
        >
          <DialogTitle>
            <Typography variant="h6">Invoice & Payment Management</Typography>
            {jobInvoice && (
              <Typography variant="body2" color="text.secondary">
                Invoice: {jobInvoice.invoiceNumber} | Job: {selectedJobForPayment?.jobNumber}
              </Typography>
            )}
          </DialogTitle>
          <DialogContent>
            {jobInvoice ? (
              <Box>
                {/* Invoice Summary */}
                <Paper elevation={2} sx={{ p: 2, mb: 3 }}>
                  <Grid container spacing={2}>
                    <Grid item xs={6}>
                      <Typography variant="body2" color="text.secondary">Total Amount</Typography>
                      <Typography variant="h6">LKR {jobInvoice.totalAmount?.toFixed(2)}</Typography>
                    </Grid>
                    <Grid item xs={6}>
                      <Typography variant="body2" color="text.secondary">Paid Amount</Typography>
                      <Typography variant="h6" color="success.main">
                        LKR {jobInvoice.paidAmount?.toFixed(2)}
                      </Typography>
                    </Grid>
                    <Grid item xs={6}>
                      <Typography variant="body2" color="text.secondary">Balance Due</Typography>
                      <Typography variant="h6" color="error.main">
                        LKR {jobInvoice.balanceAmount?.toFixed(2)}
                      </Typography>
                    </Grid>
                    <Grid item xs={6}>
                      <Typography variant="body2" color="text.secondary">Status</Typography>
                      <Chip
                        label={jobInvoice.status?.toUpperCase()}
                        color={jobInvoice.status === 'paid' ? 'success' : jobInvoice.status === 'partially_paid' ? 'warning' : 'default'}
                        size="small"
                      />
                    </Grid>
                  </Grid>
                </Paper>

                {/* Payments List */}
                <Typography variant="h6" gutterBottom>Payment History</Typography>
                {jobPayments.length > 0 ? (
                  <TableContainer component={Paper} sx={{ mb: 2 }}>
                    <Table size="small">
                      <TableHead>
                        <TableRow>
                          <TableCell>Date</TableCell>
                          <TableCell>Amount</TableCell>
                          <TableCell>Method</TableCell>
                          <TableCell>Type</TableCell>
                          <TableCell>Status</TableCell>
                          <TableCell>Actions</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {jobPayments.map((payment) => (
                          <TableRow key={payment._id}>
                            <TableCell>
                              {new Date(payment.createdAt).toLocaleDateString()}
                            </TableCell>
                            <TableCell>LKR {payment.amount?.toFixed(2)}</TableCell>
                            <TableCell>
                              <Chip label={payment.paymentMethod} size="small" />
                            </TableCell>
                            <TableCell>{payment.paymentType}</TableCell>
                            <TableCell>
                              <Chip
                                label={payment.status}
                                size="small"
                                color={payment.status === 'completed' ? 'success' : payment.status === 'pending' ? 'warning' : 'error'}
                              />
                            </TableCell>
                            <TableCell>
                              {payment.status === 'pending' && (
                                <Box sx={{ display: 'flex', gap: 1 }}>
                                  <Button
                                    size="small"
                                    variant="contained"
                                    color="success"
                                    onClick={() => handleUpdatePaymentStatus(payment._id, 'completed')}
                                  >
                                    Approve
                                  </Button>
                                  <Button
                                    size="small"
                                    variant="outlined"
                                    color="error"
                                    onClick={() => handleUpdatePaymentStatus(payment._id, 'failed')}
                                  >
                                    Reject
                                  </Button>
                                </Box>
                              )}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </TableContainer>
                ) : (
                  <Alert severity="info" sx={{ mb: 2 }}>No payments recorded yet</Alert>
                )}

                {/* Add Manual Payment Button */}
                {jobInvoice.balanceAmount > 0 && (
                  <Button
                    variant="contained"
                    startIcon={<AttachMoney />}
                    onClick={handleOpenManualPayment}
                    fullWidth
                  >
                    Record Manual Payment
                  </Button>
                )}
              </Box>
            ) : (
              <Alert severity="warning">No invoice found for this job</Alert>
            )}
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setPaymentDialog(false)}>Close</Button>
          </DialogActions>
        </Dialog>

        {/* Manual Payment Dialog */}
        <Dialog
          open={manualPaymentDialog}
          onClose={() => setManualPaymentDialog(false)}
          maxWidth="sm"
          fullWidth
        >
          <DialogTitle>Record Manual Payment</DialogTitle>
          <DialogContent>
            <Box sx={{ mt: 2 }}>
              <TextField
                fullWidth
                label="Amount"
                type="number"
                value={manualPaymentData.amount}
                onChange={(e) => setManualPaymentData({ ...manualPaymentData, amount: e.target.value })}
                sx={{ mb: 2 }}
                InputProps={{
                  startAdornment: <Typography sx={{ mr: 1 }}>LKR</Typography>
                }}
              />
              
              <FormControl fullWidth sx={{ mb: 2 }}>
                <InputLabel>Payment Method</InputLabel>
                <Select
                  value={manualPaymentData.paymentMethod}
                  label="Payment Method"
                  onChange={(e) => setManualPaymentData({ ...manualPaymentData, paymentMethod: e.target.value })}
                >
                  <MenuItem value="cash">Cash</MenuItem>
                  <MenuItem value="bank_transfer">Bank Transfer</MenuItem>
                  <MenuItem value="card">Card</MenuItem>
                </Select>
              </FormControl>

              <TextField
                fullWidth
                label="Payment Reference"
                value={manualPaymentData.paymentReference}
                onChange={(e) => setManualPaymentData({ ...manualPaymentData, paymentReference: e.target.value })}
                placeholder="Check number, transaction ID, etc."
                sx={{ mb: 2 }}
              />

              <TextField
                fullWidth
                label="Notes"
                multiline
                rows={3}
                value={manualPaymentData.notes}
                onChange={(e) => setManualPaymentData({ ...manualPaymentData, notes: e.target.value })}
              />
            </Box>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setManualPaymentDialog(false)}>Cancel</Button>
            <Button
              variant="contained"
              onClick={handleSubmitManualPayment}
              disabled={!manualPaymentData.amount || parseFloat(manualPaymentData.amount) <= 0}
            >
              Record Payment
            </Button>
          </DialogActions>
        </Dialog>

        {/* Pending Payments Review Dialog */}
        <Dialog
          open={pendingPaymentsDialog}
          onClose={() => setPendingPaymentsDialog(false)}
          maxWidth="md"
          fullWidth
        >
          <DialogTitle>
            <Box display="flex" alignItems="center" gap={1}>
              <AttachMoney color="warning" />
              <Typography variant="h6">Pending Payments Review</Typography>
            </Box>
            <Typography variant="body2" color="text.secondary">
              {pendingPaymentsCount} payment{pendingPaymentsCount !== 1 ? 's' : ''} awaiting approval
            </Typography>
          </DialogTitle>
          <DialogContent>
            {pendingPayments.length > 0 ? (
              <TableContainer component={Paper}>
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell>Customer</TableCell>
                      <TableCell>Job</TableCell>
                      <TableCell>Amount</TableCell>
                      <TableCell>Method</TableCell>
                      <TableCell>Reference</TableCell>
                      <TableCell>Date</TableCell>
                      <TableCell>Actions</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {pendingPayments.map((payment) => (
                      <TableRow key={payment._id}>
                        <TableCell>
                          <Typography variant="body2" fontWeight={500}>
                            {payment.customer?.firstName} {payment.customer?.lastName}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {payment.customer?.email}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Chip label={payment.job?.jobNumber} size="small" />
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2" fontWeight={600}>
                            ${payment.amount?.toFixed(2)}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Chip 
                            label={payment.paymentMethod === 'bank_transfer' ? 'Bank Transfer' : 'Cash'} 
                            size="small"
                            color={payment.paymentMethod === 'bank_transfer' ? 'primary' : 'default'}
                          />
                        </TableCell>
                        <TableCell>
                          {payment.paymentReference ? (
                            <Typography variant="caption" sx={{ fontFamily: 'monospace' }}>
                              {payment.paymentReference}
                            </Typography>
                          ) : (
                            <Typography variant="caption" color="text.secondary">-</Typography>
                          )}
                        </TableCell>
                        <TableCell>
                          <Typography variant="caption">
                            {new Date(payment.createdAt).toLocaleDateString()}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Box sx={{ display: 'flex', gap: 1 }}>
                            <Button
                              size="small"
                              variant="contained"
                              color="success"
                              onClick={() => {
                                handleUpdatePaymentStatus(payment._id, 'completed');
                              }}
                            >
                              Approve
                            </Button>
                            <Button
                              size="small"
                              variant="outlined"
                              color="error"
                              onClick={() => {
                                handleUpdatePaymentStatus(payment._id, 'failed');
                              }}
                            >
                              Reject
                            </Button>
                          </Box>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            ) : (
              <Alert severity="info">No pending payments at this time</Alert>
            )}
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setPendingPaymentsDialog(false)}>Close</Button>
          </DialogActions>
        </Dialog>
      </motion.div>
    </DashboardLayout>
  );
};

export default JobsPage;
