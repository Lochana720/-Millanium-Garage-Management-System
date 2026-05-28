// Simple test script to verify PDF export functionality
import { exportDashboardToPDF } from './pdfExport.js';

// Test data
const testData = {
  overview: {
    totalJobs: 150,
    totalCustomers: 85,
    totalEmployees: 12,
    totalAppointments: 45,
    todayJobs: 8,
    todayAppointments: 5
  },
  revenue: {
    monthly: 250000,
    yearly: 3000000,
    trend: [
      { _id: { month: 8, year: 2025 }, revenue: 250000, jobCount: 28 },
      { _id: { month: 7, year: 2025 }, revenue: 220000, jobCount: 25 }
    ]
  },
  jobStatusCounts: [
    { _id: 'Pending', count: 25 },
    { _id: 'In Progress', count: 35 },
    { _id: 'Completed', count: 80 }
  ],
  serviceTypeStats: [
    { _id: 'Engine Repair', count: 45, averageRevenue: 15000 },
    { _id: 'Oil Change', count: 80, averageRevenue: 3500 }
  ],
  recentJobs: [],
  topEmployees: []
};

// Test export
console.log('Testing PDF export...');
exportDashboardToPDF(testData)
  .then(fileName => console.log('PDF export successful:', fileName))
  .catch(error => console.error('PDF export failed:', error));
