import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { Box, CircularProgress } from '@mui/material';
import { useAuth } from './contexts/AuthContext';
import { NotificationProvider } from './contexts/NotificationContext';

// Import components
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import ContactPage from './pages/ContactPage';
import AdminDashboard from './pages/admin/AdminDashboard';
import CustomerDashboard from './pages/customer/CustomerDashboard';
import EmployeeDashboard from './pages/employee/EmployeeDashboard';
import EmployeeJobsPage from './pages/employee/JobsPage';
import JobsPage from './pages/admin/JobsPage';
import CustomersPage from './pages/admin/CustomersPage';
import EmployeesPage from './pages/admin/EmployeesPage';
import AppointmentsPage from './pages/admin/AppointmentsPage';
import CustomerAppointmentsPage from './pages/customer/AppointmentsPage';
import CustomerJobsPage from './pages/customer/JobsPage';
import ProfilePage from './pages/ProfilePage';
import ProtectedRoute from './components/ProtectedRoute';
import MyVehiclesPage from './pages/customer/MyVehiclePage.js';
import AdminVehiclesPage from './pages/admin/AdminVehiclePage.js';
import InventoryPage from './pages/admin/InventoryPage.js';
import FeedbackPage from './pages/admin/FeedbackPage.js';
import ContactsPage from './pages/admin/ContactsPage.js';
import NewsletterPage from './pages/admin/NewsletterPage.js';
import BillingDashboard from './pages/admin/BillingDashboard.js';
import PaymentSuccess from './pages/payment/PaymentSuccess.js';
import PaymentCancelled from './pages/payment/PaymentCancelled.js';

// Helper function to get dashboard route based on user role
const getDashboardRoute = (role) => {
  switch (role) {
    case 'admin':
      return '/admin/dashboard';
    case 'employee':
      return '/employee/dashboard';
    case 'customer':
    default:
      return '/customer/dashboard';
  }
};


function App() {
  const { isAuthenticated, loading, user } = useAuth();

  if (loading) {
    return (
      <Box
        display="flex"
        justifyContent="center"
        alignItems="center"
        minHeight="100vh"
        backgroundColor="#fafafa"
      >
        <CircularProgress size={60} thickness={4} />
      </Box>
    );
  }

  return (
    <NotificationProvider>
      <Routes>
        {/* Public Routes */}
        <Route path="/" element={<HomePage />} />
        <Route 
          path="/login" 
          element={
            isAuthenticated ? (
              <Navigate to={getDashboardRoute(user?.role)} replace />
            ) : (
              <LoginPage />
            )
          } 
        />
        <Route 
          path="/register" 
          element={
            isAuthenticated ? (
              <Navigate to={getDashboardRoute(user?.role)} replace />
            ) : (
              <RegisterPage />
            )
          } 
        />
        <Route 
          path="/forgot-password" 
          element={
            isAuthenticated ? (
              <Navigate to={getDashboardRoute(user?.role)} replace />
            ) : (
              <ForgotPasswordPage />
            )
          } 
        />
        <Route 
          path="/reset-password/:token" 
          element={<ResetPasswordPage />} 
        />
        <Route 
          path="/contact" 
          element={<ContactPage />} 
        />

        {/* Profile Route */}
        <Route 
          path="/profile" 
          element={
            <ProtectedRoute>
              <ProfilePage />
            </ProtectedRoute>
          } 
        />

        {/* Admin Routes */}
        <Route 
          path="/admin/dashboard" 
          element={
            <ProtectedRoute role="admin">
              <AdminDashboard />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/admin/jobs" 
          element={
            <ProtectedRoute role="admin">
              <JobsPage />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/admin/customers" 
          element={
            <ProtectedRoute role="admin">
              <CustomersPage />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/admin/employees" 
          element={
            <ProtectedRoute role="admin">
              <EmployeesPage />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/admin/appointments" 
          element={
            <ProtectedRoute role="admin">
              <AppointmentsPage />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/admin/inventory" 
          element={
            <ProtectedRoute role="admin">
              <InventoryPage />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/admin/feedback" 
          element={
            <ProtectedRoute role="admin">
              <FeedbackPage />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/admin/contacts" 
          element={
            <ProtectedRoute role="admin">
              <ContactsPage />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/admin/newsletter" 
          element={
            <ProtectedRoute role="admin">
              <NewsletterPage />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/admin/billing" 
          element={
            <ProtectedRoute role="admin">
              <BillingDashboard />
            </ProtectedRoute>
          } 
        />

        {/* Payment Routes */}
        <Route 
          path="/payment/success" 
          element={
            <ProtectedRoute>
              <PaymentSuccess />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/payment/cancelled" 
          element={
            <ProtectedRoute>
              <PaymentCancelled />
            </ProtectedRoute>
          } 
        />

        {/* Employee Routes */}
        <Route 
          path="/employee/dashboard" 
          element={
            <ProtectedRoute role="employee">
              <EmployeeDashboard />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/employee/jobs" 
          element={
            <ProtectedRoute role="employee">
              <EmployeeJobsPage />
            </ProtectedRoute>
          } 
        />

        {/* Customer Routes */}
        <Route 
          path="/customer/dashboard" 
          element={
            <ProtectedRoute role="customer">
              <CustomerDashboard />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/customer/appointments" 
          element={
            <ProtectedRoute role="customer">
              <CustomerAppointmentsPage />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/customer/jobs" 
          element={
            <ProtectedRoute role="customer">
              <CustomerJobsPage />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/customer/vehicles" 
          element={
            <ProtectedRoute role="customer">
              <MyVehiclesPage />
            </ProtectedRoute>
          }
        />
        <Route 
          path="/admin/vehicles" 
          element={
            <ProtectedRoute role="admin">
              <AdminVehiclesPage />
            </ProtectedRoute>
          } />

        {/* Redirect authenticated users to appropriate dashboard */}
        <Route 
          path="*" 
          element={
            isAuthenticated ? (
              <Navigate to={getDashboardRoute(user?.role)} replace />
            ) : (
              <Navigate to="/" replace />
            )
          } 
        />
      </Routes>
    </NotificationProvider>
  );
}

export default App;