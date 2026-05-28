import axios from 'axios';

// Normalize API base so it always ends with '/api' regardless of how REACT_APP_API_URL is set
const rawApiUrl = process.env.REACT_APP_API_URL || 'http://localhost:5000';
const API_URL = rawApiUrl.endsWith('/api') ? rawApiUrl : `${rawApiUrl.replace(/\/$/, '')}/api`;

// Create axios instance with default config
const api = axios.create({
  baseURL: API_URL,
});

// Add auth token to requests
api.interceptors.request.use(
  (config) => {
    console.log('API Request:', config.method?.toUpperCase(), config.url);
    console.log('Full URL:', config.baseURL + config.url);
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Add response interceptor for debugging
api.interceptors.response.use(
  (response) => {
    console.log('API Response:', response.status, response.config.url);
    return response;
  },
  (error) => {
    console.error('API Error:', error.response?.status, error.response?.data, error.config?.url);
    return Promise.reject(error);
  }
);

// Dashboard API
export const dashboardAPI = {
  // Get customer dashboard data
  getCustomerDashboard: () => api.get('/dashboard/customer'),
  
  // Get admin dashboard data
  getAdminDashboard: () => api.get('/dashboard/admin'),
};

// Jobs API
export const jobsAPI = {
  // Get customer's jobs
  getCustomerJobs: () => api.get('/jobs/customer'),
  
  // Get specific job details
  getJobById: (jobId) => api.get(`/jobs/${jobId}`),
  
  // Create new job
  createJob: (jobData) => api.post('/jobs', jobData),
  
  // Update job
  updateJob: (jobId, jobData) => api.put(`/jobs/${jobId}`, jobData),
  
  // Update job status
  updateJobStatus: (jobId, statusData) => api.put(`/jobs/${jobId}/status`, statusData),
  
  // Delete job
  deleteJob: (jobId) => api.delete(`/jobs/${jobId}`),
  
  // Get all jobs (admin)
  getAllJobs: () => api.get('/jobs'),
};

// Appointments API
export const appointmentsAPI = {
  // Get customer's appointments
  getCustomerAppointments: () => api.get('/appointments/customer'),
  
  // Get all appointments (admin)
  getAllAppointments: () => api.get('/appointments'),
  
  // Create new appointment
  createAppointment: (appointmentData) => api.post('/appointments', appointmentData),
  
  // Update appointment
  updateAppointment: (appointmentId, appointmentData) => api.put(`/appointments/${appointmentId}`, appointmentData),
  
  // Delete appointment
  deleteAppointment: (appointmentId) => api.delete(`/appointments/${appointmentId}`),
  
  // Get available time slots
  getAvailableSlots: (date) => api.get(`/appointments/available-slots?date=${date}`),
};

// Users API
export const usersAPI = {
  // Get user profile
  getProfile: () => api.get('/auth/me'),
  
  // Update user profile
  updateProfile: (profileData) => api.put('/auth/profile', profileData),
  
  // Change password
  changePassword: (passwordData) => api.put('/auth/change-password', passwordData),
  
  // Get all customers (admin)
  getAllCustomers: () => api.get('/users/customers'),
  
  // Get customer's vehicles (admin)
  getCustomerVehicles: (customerId) => api.get(`/users/customers/${customerId}/vehicles`),
  
  // Create new customer (admin)
  createCustomer: (customerData) => api.post('/users/customers', customerData),
  // Add vehicle for a specific customer (admin)
  addVehicleForCustomer: (customerId, vehicleData) => api.post(`/users/customers/${customerId}/vehicles`, vehicleData),
  
  // Add vehicle to user profile
  addVehicle: (vehicleData) => api.post('/auth/profile/vehicles', vehicleData),
  
  // Update vehicle
  updateVehicle: (vehicleId, vehicleData) => api.put(`/auth/profile/vehicles/${vehicleId}`, vehicleData),
  
  // Delete vehicle
  deleteVehicle: (vehicleId) => api.delete(`/auth/profile/vehicles/${vehicleId}`),
};

// Employees API
export const employeesAPI = {
  // Get all employees
  getAllEmployees: () => api.get('/employees'),
  
  // Create new employee
  createEmployee: (employeeData) => api.post('/employees', employeeData),
  
  // Update employee
  updateEmployee: (employeeId, employeeData) => api.put(`/employees/${employeeId}`, employeeData),
  
  // Delete employee
  deleteEmployee: (employeeId) => api.delete(`/employees/${employeeId}`),
  
  // Get employee by ID
  getEmployeeById: (employeeId) => api.get(`/employees/${employeeId}`),
};

// Vehicles API
export const vehicleAPI = {
  // Get all vehicles
  getAll: () => api.get('/vehicles'),
  
  // Get vehicle by ID
  getById: (id) => api.get(`/vehicles/${id}`),

  // Create new vehicle
  create: (data) => api.post('/vehicles', data),

  // Update vehicle
  update: (id, data) => api.put(`/vehicles/${id}`, data),

  // Delete vehicle
  remove: (id) => api.delete(`/vehicles/${id}`)
};


// Auth API
export const authAPI = {
  // Login
  login: (credentials) => api.post('/auth/login', credentials),
  
  // Register
  register: (userData) => api.post('/auth/register', userData),
  
  // Logout
  logout: () => api.post('/auth/logout'),
  
  // Forgot password
  forgotPassword: (email) => api.post('/auth/forgot-password', { email }),
  
  // Reset password
  resetPassword: (token, password) => api.post('/auth/reset-password', { token, password }),
};

// Payments API
export const paymentsAPI = {
  // Create advance payment
  createAdvancePayment: (data) => api.post('/payments/advance', data),
  
  // Get payments for a job
  getJobPayments: (jobId) => api.get(`/payments/job/${jobId}`),
  
  // Create invoice for job
  createInvoice: (data) => api.post('/payments/invoice', data),
  
  // Get invoice for job
  getJobInvoice: (jobId) => api.get(`/payments/invoice/${jobId}`),
  
  // Process payment for invoice
  processInvoicePayment: (invoiceId, data) => api.post(`/payments/invoice/${invoiceId}/pay`, data),
};

export default api;
