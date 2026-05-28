import axios from "axios";

// Normalize API base so it always ends with '/api' regardless of how REACT_APP_API_URL is set
const rawApiUrl =
  process.env.REACT_APP_API_URL ||
  "https://itp-project-backend-new-01.onrender.com";
const API_URL = rawApiUrl.endsWith("/api")
  ? rawApiUrl
  : `${rawApiUrl.replace(/\/$/, "")}/api`;

// Create axios instance with default config
const api = axios.create({
  baseURL: API_URL,
});

// Add auth token to requests
api.interceptors.request.use(
  (config) => {
    console.log("API Request:", config.method?.toUpperCase(), config.url);
    console.log("Full URL:", config.baseURL + config.url);
    // Changed from localStorage to sessionStorage for better security
    const token = sessionStorage.getItem("token");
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
    console.log("API Response:", response.status, response.config.url);
    return response;
  },
  (error) => {
    console.error(
      "API Error:",
      error.response?.status,
      error.response?.data,
      error.config?.url
    );
    return Promise.reject(error);
  }
);

// Dashboard API
export const dashboardAPI = {
  // Get customer dashboard data
  getCustomerDashboard: () => api.get("/dashboard/customer"),

  // Get admin dashboard data
  getAdminDashboard: () => api.get("/dashboard/admin"),

  // Get employee dashboard data
  getEmployeeDashboard: () => api.get("/dashboard/employee"),
};

// Jobs API
export const jobsAPI = {
  // Get customer's jobs
  getCustomerJobs: () => api.get("/jobs/customer"),

  // Get employee's assigned jobs
  getEmployeeJobs: () => api.get("/jobs/employee"),

  // Get specific job details
  getJobById: (jobId) => api.get(`/jobs/${jobId}`),

  // Create new job
  createJob: (jobData) => api.post("/jobs", jobData),

  // Update job
  updateJob: (jobId, jobData) => api.put(`/jobs/${jobId}`, jobData),

  // Update job status
  updateJobStatus: (jobId, statusData) =>
    api.put(`/jobs/${jobId}/status`, statusData),

  // Update job status by employee
  //updateEmployeeJobStatus: (jobId, statusData) => api.patch(`/jobs/employee/${jobId}`, statusData),
  updateEmployeeJob: (jobId, data) =>
    api.patch(`/jobs/employee/${jobId}`, data),
  // Delete job
  deleteJob: (jobId) => api.delete(`/jobs/${jobId}`),

  // Get all jobs (admin)
  getAllJobs: () => api.get("/jobs"),

  // Allocate inventory item to job
  deleteAllocatedItem: (jobId, allocationId) =>
    api.delete(`/jobs/employee/${jobId}/allocations/${allocationId}`),
};

// Appointments API
export const appointmentsAPI = {
  // Get customer's appointments
  getCustomerAppointments: () => api.get("/appointments/customer"),

  // Get all appointments (admin)
  // Appointment-related API calls
  getAllAppointments: (params = {}) => api.get("/appointments", { params: { limit: params.limit || 1000, ...params } }),
  getAppointmentById: (id) => api.get(`/appointments/${id}`),

  // Create new appointment
  createAppointment: (appointmentData) =>
    api.post("/appointments", appointmentData),

  // Update appointment
  updateAppointment: (appointmentId, appointmentData) =>
    api.put(`/appointments/${appointmentId}`, appointmentData),

  // Delete appointment
  deleteAppointment: (appointmentId) =>
    api.delete(`/appointments/${appointmentId}`),

  // Get available time slots
  getAvailableSlots: (date) =>
    api.get(`/appointments/available-slots?date=${date}`),
};

// Users API
export const usersAPI = {
  // Get user profile
  getProfile: () => api.get("/users/profile"),

  // Update user profile
  updateProfile: (profileData) => api.put("/users/profile", profileData),

  // Change password
  changePassword: (passwordData) =>
    api.put("/auth/change-password", passwordData),

  // Get all customers (admin)
  getAllCustomers: () => api.get("/users/customers"),

  // Get customer's vehicles (admin)
  getCustomerVehicles: (customerId) =>
    api.get(`/users/customers/${customerId}/vehicles`),

  // Create new customer (admin)
  createCustomer: (customerData) => api.post("/users/customers", customerData),

  // Update customer (admin)
  updateCustomer: (customerId, customerData) =>
    api.put(`/users/customers/${customerId}`, customerData),

  // Delete customer (admin)
  deleteCustomer: (customerId) => api.delete(`/users/customers/${customerId}`),

  // Add vehicle for a specific customer (admin)
  addVehicleForCustomer: (customerId, vehicleData) =>
    api.post(`/users/customers/${customerId}/vehicles`, vehicleData),

  // Add vehicle to user profile
  addVehicle: (vehicleData) => api.post("/auth/profile/vehicles", vehicleData),

  // Update vehicle
  updateVehicle: (vehicleId, vehicleData) =>
    api.put(`/auth/profile/vehicles/${vehicleId}`, vehicleData),

  // Delete vehicle
  deleteVehicle: (vehicleId) =>
    api.delete(`/auth/profile/vehicles/${vehicleId}`),
};

// Employees API
export const employeesAPI = {
  // Get all employees
  getAllEmployees: () => api.get("/employees"),

  // Create new employee
  createEmployee: (employeeData) => api.post("/employees", employeeData),

  // Update employee
  updateEmployee: (employeeId, employeeData) =>
    api.put(`/employees/${employeeId}`, employeeData),

  // Delete employee
  deleteEmployee: (employeeId) => api.delete(`/employees/${employeeId}`),

  // Get employee by ID
  getEmployeeById: (employeeId) => api.get(`/employees/${employeeId}`),

  // Get employees for assignment (active only)
  getEmployeesForAssignment: () => api.get("/employees/for-assignment"),
};

// Inventory API
export const inventoryAPI = {
  // Get all inventory items
  getAll: (params) => api.get("/inventory", { params }),

  // Get all items for the JobsPage allocation dropdowns
  getAllItems: () => api.get("/inventory/all"),

  // Get inventory item by ID
  getById: (id) => api.get(`/inventory/${id}`),

  // Create new inventory item
  create: (data) => api.post("/inventory", data),

  // Update inventory item
  update: (id, data) => api.put(`/inventory/${id}`, data),

  // Delete inventory item
  delete: (id) => api.delete(`/inventory/${id}`),

  // Use inventory for job
  useInventory: (id, data) => api.post(`/inventory/${id}/use`, data),

  // Restock inventory
  restock: (id, data) => api.post(`/inventory/${id}/restock`, data),

  // Get categories
  getCategories: () => api.get("/inventory/categories/list"),

  // Get low stock alerts
  getLowStockAlerts: () => api.get("/inventory/alerts/low-stock"),

  // Get analytics
  getAnalytics: () => api.get("/inventory/analytics/summary"),
};

// Vehicles API
export const vehicleAPI = {
  // Get all vehicles
  getAll: () => api.get("/vehicles"),

  // Get vehicle by ID
  getById: (id) => api.get(`/vehicles/${id}`),

  // Create new vehicle
  create: (data) => api.post("/vehicles", data),

  // Update vehicle
  update: (id, data) => api.put(`/vehicles/${id}`, data),

  // Delete vehicle
  remove: (id) => api.delete(`/vehicles/${id}`),
};

// Auth API
export const authAPI = {
  // Login
  login: (credentials) => api.post("/auth/login", credentials),

  // Register
  register: (userData) => api.post("/auth/register", userData),

  // Logout
  logout: () => api.post("/auth/logout"),

  // Forgot password
  forgotPassword: (email) => api.post("/auth/forgot-password", { email }),

  // Reset password
  resetPassword: (token, password) =>
    api.post("/auth/reset-password", { token, password }),
};

// Payments API
export const paymentsAPI = {
  // Get pending payments (admin)
  getPendingPayments: () => api.get("/payments/pending"),

  // Create advance payment
  createAdvancePayment: (data) => api.post("/payments/advance", data),

  // Get payments for a job
  getJobPayments: (jobId) => api.get(`/payments/job/${jobId}`),

  // Create invoice for job
  createInvoice: (data) => api.post("/payments/invoice", data),

  // Get invoice for job
  getJobInvoice: (jobId) => api.get(`/payments/invoice/${jobId}`),

  // Process payment for invoice
  processInvoicePayment: (invoiceId, data) =>
    api.post(`/payments/invoice/${invoiceId}/pay`, data),

  // Download invoice PDF
  downloadInvoicePDF: (invoiceId) => {
    return api.get(`/payments/invoice/${invoiceId}/pdf`, {
      responseType: 'blob' // Important for binary data
    });
  },

  // Email invoice to customer (admin only)
  emailInvoice: (invoiceId) => api.post(`/payments/invoice/${invoiceId}/email`),

  // PayPal payment methods
  createPayPalOrder: (invoiceId) =>
    api.post("/payments/paypal/create-order", { invoiceId }),

  capturePayPalPayment: (data) =>
    api.post("/payments/paypal/capture-payment", data),

  // Customer payment submission (bank transfer, cash)
  submitCustomerPayment: (data) => api.post("/payments/customer/submit", data),

  // Manual payment (bank transfer, cash) - admin only
  createManualPayment: (data) => api.post("/payments/manual", data),

  // Update payment status (admin)
  updatePaymentStatus: (paymentId, data) =>
    api.put(`/payments/${paymentId}/status`, data),
};

// Billing Dashboard API
export const billingDashboardAPI = {
  // Get billing dashboard overview
  getOverview: () => api.get("/billing-dashboard/overview"),

  // Get invoice status breakdown
  getInvoiceStatus: (period = "month") =>
    api.get("/billing-dashboard/invoice-status", { params: { period } }),

  // Get revenue metrics and trends
  getRevenueMetrics: (period = "month", months = 6) =>
    api.get("/billing-dashboard/revenue-metrics", {
      params: { period, months },
    }),

  // Get pending and overdue invoices
  getPendingInvoices: () => api.get("/billing-dashboard/pending-invoices"),

  // Get payment activity feed
  getPaymentActivity: (days = 7, limit = 20) =>
    api.get("/billing-dashboard/payment-activity", { params: { days, limit } }),

  // Get top customers by revenue
  getTopCustomers: (period = "year", limit = 10) =>
    api.get("/billing-dashboard/top-customers", { params: { period, limit } }),

  // Get billing analytics summary
  getAnalytics: () => api.get("/billing-dashboard/analytics"),
};

// Feedback API
export const feedbackAPI = {
  // Submit feedback (customer)
  submitFeedback: (data) => api.post("/feedback", data),

  // Get all feedback (admin gets all, customer gets own)
  getAllFeedback: (params) => api.get("/feedback", { params }),

  // Get homepage reviews (public)
  getHomepageReviews: () => api.get("/feedback/homepage"),

  // Get single feedback
  getFeedbackById: (id) => api.get(`/feedback/${id}`),

  // Approve feedback (admin)
  approveFeedback: (id, adminNotes) =>
    api.patch(`/feedback/${id}/approve`, { adminNotes }),

  // Push to homepage (admin)
  pushToHomepage: (id) => api.patch(`/feedback/${id}/push-to-homepage`),

  // Remove from homepage (admin)
  removeFromHomepage: (id) => api.patch(`/feedback/${id}/remove-from-homepage`),

  // Delete feedback (admin)
  deleteFeedback: (id) => api.delete(`/feedback/${id}`),
};

// Contact API
export const contactAPI = {
  // Submit contact message (public)
  submitContact: (data) => api.post("/contacts", data),

  // Get all contacts (admin)
  getAllContacts: (params) => api.get("/contacts", { params }),

  // Get single contact
  getContactById: (id) => api.get(`/contacts/${id}`),

  // Reply to contact (admin)
  replyToContact: (id, data) => api.patch(`/contacts/${id}/reply`, data),

  // Update contact status (admin)
  updateContactStatus: (id, status) =>
    api.patch(`/contacts/${id}/status`, { status }),

  // Update admin notes (admin)
  updateContactNotes: (id, adminNotes) =>
    api.patch(`/contacts/${id}/notes`, { adminNotes }),

  // Delete contact (admin)
  deleteContact: (id) => api.delete(`/contacts/${id}`),
};

// Newsletter API
export const newsletterAPI = {
  // Subscribe to newsletter (public)
  subscribe: (data) => api.post("/newsletter/subscribe", data),

  // Unsubscribe from newsletter (public)
  unsubscribe: (email) => api.post("/newsletter/unsubscribe", { email }),

  // Get all subscriptions (admin)
  getAllSubscriptions: (params) => api.get("/newsletter", { params }),

  // Delete subscription (admin)
  deleteSubscription: (id) => api.delete(`/newsletter/${id}`),

  // Send bulk email (admin)
  sendBulkEmail: (data) => api.post("/newsletter/bulk-email", data),
};

// Email API
export const emailAPI = {
  // Notify admin about low stock for a specific item
  notifyAdminLowStock: (itemData) =>
    api.post("/emails/notify-low-stock", itemData),
};

export default api;
