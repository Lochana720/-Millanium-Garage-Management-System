import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export const exportDashboardToPDF = async (dashboardData) => {
  return new Promise((resolve, reject) => {
    try {
      const doc = new jsPDF();
      const pageWidth = doc.internal.pageSize.width;
      const pageHeight = doc.internal.pageSize.height;
      let yPosition = 20;

      // Helper function to add new page if needed
      const checkAndAddPage = (requiredSpace) => {
        if (yPosition + requiredSpace > pageHeight - 20) {
          doc.addPage();
          yPosition = 20;
        }
      };

      // Helper function to format currency
      const formatCurrency = (amount) => {
        if (!amount && amount !== 0) return 'LKR 0.00';
        return `LKR ${Number(amount).toLocaleString('en-LK', { 
          minimumFractionDigits: 2, 
          maximumFractionDigits: 2 
        })}`;
      };

      // Helper function to format date
      const formatDate = (date) => {
        if (!date) return 'N/A';
        return new Date(date).toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'long',
          day: 'numeric'
        });
      };

      // Title and Header
      doc.setFontSize(20);
      doc.setTextColor(40, 44, 52);
      doc.text('Millanium Werksatt - Dashboard Report', pageWidth / 2, yPosition, { align: 'center' });
      
      yPosition += 10;
      doc.setFontSize(12);
      doc.setTextColor(100, 100, 100);
      doc.text(`Generated on: ${formatDate(new Date())}`, pageWidth / 2, yPosition, { align: 'center' });
      
      yPosition += 20;

      // Overview Statistics Section
      doc.setFontSize(16);
      doc.setTextColor(40, 44, 52);
      doc.text('Business Overview', 20, yPosition);
      yPosition += 10;

      const overview = dashboardData?.overview || {};
      const overviewData = [
        ['Metric', 'Value'],
        ['Total Jobs', (overview.totalJobs || 0).toString()],
        ['Active Customers', (overview.totalCustomers || 0).toString()],
        ['Total Employees', (overview.totalEmployees || 0).toString()],
        ['Total Appointments', (overview.totalAppointments || 0).toString()],
        ['Today\'s Jobs', (overview.todayJobs || 0).toString()],
        ['Today\'s Appointments', (overview.todayAppointments || 0).toString()]
      ];

      autoTable(doc, {
        startY: yPosition,
        head: [overviewData[0]],
        body: overviewData.slice(1),
        theme: 'grid',
        headStyles: { fillColor: [41, 128, 185], textColor: 255 },
        columnStyles: { 0: { fontStyle: 'bold' } },
        margin: { left: 20, right: 20 }
      });

      yPosition = doc.lastAutoTable.finalY + 20;
      checkAndAddPage(50);

      // Revenue Section
      doc.setFontSize(16);
      doc.setTextColor(40, 44, 52);
      doc.text('Revenue Analysis', 20, yPosition);
      yPosition += 10;

      const revenue = dashboardData?.revenue || {};
      const revenueData = [
        ['Period', 'Revenue'],
        ['Monthly Revenue', formatCurrency(revenue.monthly || 0)],
        ['Yearly Revenue', formatCurrency(revenue.yearly || 0)]
      ];

      autoTable(doc, {
        startY: yPosition,
        head: [revenueData[0]],
        body: revenueData.slice(1),
        theme: 'grid',
        headStyles: { fillColor: [46, 204, 113], textColor: 255 },
        columnStyles: { 0: { fontStyle: 'bold' } },
        margin: { left: 20, right: 20 }
      });

      yPosition = doc.lastAutoTable.finalY + 20;
      checkAndAddPage(50);

      // Monthly Revenue Trend
      if (revenue.trend && Array.isArray(revenue.trend) && revenue.trend.length > 0) {
        doc.setFontSize(16);
        doc.text('Monthly Revenue Trend', 20, yPosition);
        yPosition += 10;

        const monthNames = [
          'January', 'February', 'March', 'April', 'May', 'June',
          'July', 'August', 'September', 'October', 'November', 'December'
        ];

        const trendData = [['Month', 'Revenue', 'Jobs Completed']];

        revenue.trend.forEach(item => {
          if (item._id && item._id.month && item._id.year) {
            const monthName = monthNames[item._id.month - 1] || 'Unknown';
            const year = item._id.year;
            trendData.push([
              `${monthName} ${year}`,
              formatCurrency(item.revenue || 0),
              (item.jobCount || 0).toString()
            ]);
          }
        });

        if (trendData.length > 1) {
          autoTable(doc, {
            startY: yPosition,
            head: [trendData[0]],
            body: trendData.slice(1),
            theme: 'grid',
            headStyles: { fillColor: [155, 89, 182], textColor: 255 },
            margin: { left: 20, right: 20 }
          });

          yPosition = doc.lastAutoTable.finalY + 20;
          checkAndAddPage(50);
        }
      }

      // Job Status Distribution
      if (dashboardData?.jobStatusCounts && Array.isArray(dashboardData.jobStatusCounts) && dashboardData.jobStatusCounts.length > 0) {
        doc.setFontSize(16);
        doc.text('Job Status Distribution', 20, yPosition);
        yPosition += 10;

        const statusData = [['Status', 'Count', 'Percentage']];
        const totalJobs = dashboardData.jobStatusCounts.reduce((sum, item) => sum + (item.count || 0), 0);

        dashboardData.jobStatusCounts.forEach(item => {
          const count = item.count || 0;
          const percentage = totalJobs > 0 ? ((count / totalJobs) * 100).toFixed(1) : '0.0';
          statusData.push([
            item._id || 'Unknown',
            count.toString(),
            `${percentage}%`
          ]);
        });

        autoTable(doc, {
          startY: yPosition,
          head: [statusData[0]],
          body: statusData.slice(1),
          theme: 'grid',
          headStyles: { fillColor: [230, 126, 34], textColor: 255 },
          margin: { left: 20, right: 20 }
        });

        yPosition = doc.lastAutoTable.finalY + 20;
        checkAndAddPage(50);
      }

      // Service Type Statistics
      if (dashboardData?.serviceTypeStats && Array.isArray(dashboardData.serviceTypeStats) && dashboardData.serviceTypeStats.length > 0) {
        doc.setFontSize(16);
        doc.text('Service Type Performance', 20, yPosition);
        yPosition += 10;

        const serviceData = [['Service Type', 'Total Jobs', 'Average Revenue']];

        dashboardData.serviceTypeStats.forEach(item => {
          serviceData.push([
            item._id || 'Unknown',
            (item.count || 0).toString(),
            formatCurrency(item.averageRevenue || 0)
          ]);
        });

        autoTable(doc, {
          startY: yPosition,
          head: [serviceData[0]],
          body: serviceData.slice(1),
          theme: 'grid',
          headStyles: { fillColor: [52, 152, 219], textColor: 255 },
          margin: { left: 20, right: 20 }
        });

        yPosition = doc.lastAutoTable.finalY + 20;
        checkAndAddPage(50);
      }

      // Top Employees
      if (dashboardData?.topEmployees && Array.isArray(dashboardData.topEmployees) && dashboardData.topEmployees.length > 0) {
        doc.setFontSize(16);
        doc.text('Top Performing Employees (This Month)', 20, yPosition);
        yPosition += 10;

        const employeeData = [['Employee Name', 'Position', 'Completed Jobs', 'Total Revenue']];

        dashboardData.topEmployees.forEach(item => {
          const employee = item.employee || {};
          employeeData.push([
            `${employee.firstName || ''} ${employee.lastName || ''}`.trim() || 'Unknown',
            employee.position || 'N/A',
            (item.completedJobs || 0).toString(),
            formatCurrency(item.totalRevenue || 0)
          ]);
        });

        autoTable(doc, {
          startY: yPosition,
          head: [employeeData[0]],
          body: employeeData.slice(1),
          theme: 'grid',
          headStyles: { fillColor: [231, 76, 60], textColor: 255 },
          margin: { left: 20, right: 20 }
        });

        yPosition = doc.lastAutoTable.finalY + 20;
        checkAndAddPage(50);
      }

      // Recent Jobs Summary
      if (dashboardData?.recentJobs && Array.isArray(dashboardData.recentJobs) && dashboardData.recentJobs.length > 0) {
        doc.setFontSize(16);
        doc.text('Recent Jobs', 20, yPosition);
        yPosition += 10;

        const jobsData = [['Job Number', 'Customer', 'Vehicle', 'Status', 'Priority', 'Created Date']];

        dashboardData.recentJobs.forEach(job => {
          const customer = job.customer || {};
          const vehicle = job.vehicle || {};
          jobsData.push([
            job.jobNumber || 'N/A',
            `${customer.firstName || ''} ${customer.lastName || ''}`.trim() || 'N/A',
            `${vehicle.make || ''} ${vehicle.model || ''}`.trim() || 'N/A',
            job.status || 'N/A',
            job.priority || 'N/A',
            formatDate(job.createdAt)
          ]);
        });

        autoTable(doc, {
          startY: yPosition,
          head: [jobsData[0]],
          body: jobsData.slice(1),
          theme: 'grid',
          headStyles: { fillColor: [142, 68, 173], textColor: 255 },
          margin: { left: 20, right: 20 },
          columnStyles: {
            0: { cellWidth: 25 },
            1: { cellWidth: 30 },
            2: { cellWidth: 30 },
            3: { cellWidth: 25 },
            4: { cellWidth: 20 },
            5: { cellWidth: 30 }
          }
        });
      }

      // Add page numbers
      const pageCount = doc.internal.getNumberOfPages();
      for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.setFontSize(10);
        doc.setTextColor(150, 150, 150);
        doc.text('Millanium Werksatt Dashboard Report', 20, pageHeight - 10);
        doc.text(`Page ${i} of ${pageCount}`, pageWidth - 20, pageHeight - 10, { align: 'right' });
      }

      // Save the PDF
      const fileName = `Millanium_Werksatt_Dashboard_Report_${new Date().toISOString().split('T')[0]}.pdf`;
      doc.save(fileName);
      
      resolve(fileName);
    } catch (error) {
      console.error('PDF Export Error:', error);
      reject(error);
    }
  });
};

export const exportDetailedRevenueReport = async (dashboardData) => {
  return new Promise((resolve, reject) => {
    try {
      const doc = new jsPDF();
      const pageWidth = doc.internal.pageSize.width;
      const pageHeight = doc.internal.pageSize.height;
      let yPosition = 20;

      // Helper function to add new page if needed
      const checkAndAddPage = (requiredSpace) => {
        if (yPosition + requiredSpace > pageHeight - 20) {
          doc.addPage();
          yPosition = 20;
        }
      };

      // Helper function to format currency
      const formatCurrency = (amount) => {
        if (!amount && amount !== 0) return 'LKR 0.00';
        return `LKR ${Number(amount).toLocaleString('en-LK', { 
          minimumFractionDigits: 2, 
          maximumFractionDigits: 2 
        })}`;
      };

      // Title and Header
      doc.setFontSize(20);
      doc.setTextColor(40, 44, 52);
      doc.text('Detailed Revenue Report', pageWidth / 2, yPosition, { align: 'center' });
      
      yPosition += 10;
      doc.setFontSize(12);
      doc.setTextColor(100, 100, 100);
      doc.text(`Generated on: ${new Date().toLocaleDateString()}`, pageWidth / 2, yPosition, { align: 'center' });
      
      yPosition += 20;

      // Executive Summary
      doc.setFontSize(16);
      doc.setTextColor(40, 44, 52);
      doc.text('Executive Summary', 20, yPosition);
      yPosition += 15;

      doc.setFontSize(12);
      doc.setTextColor(60, 60, 60);
      
      const revenue = dashboardData?.revenue || {};
      const overview = dashboardData?.overview || {};
      
      const summaryText = [
        `Monthly Revenue: ${formatCurrency(revenue.monthly || 0)}`,
        `Yearly Revenue: ${formatCurrency(revenue.yearly || 0)}`,
        `Total Active Jobs: ${overview.totalJobs || 0}`,
        `Customer Base: ${overview.totalCustomers || 0} customers`,
        `Employee Count: ${overview.totalEmployees || 0} employees`
      ];

      summaryText.forEach(text => {
        doc.text(text, 25, yPosition);
        yPosition += 8;
      });

      yPosition += 10;
      checkAndAddPage(80);

      // Revenue Breakdown by Service Type
      if (dashboardData?.serviceTypeStats && Array.isArray(dashboardData.serviceTypeStats) && dashboardData.serviceTypeStats.length > 0) {
        doc.setFontSize(16);
        doc.setTextColor(40, 44, 52);
        doc.text('Revenue by Service Type', 20, yPosition);
        yPosition += 10;

        const serviceRevenueData = [['Service Type', 'Jobs Count', 'Average Revenue', 'Total Estimated Revenue']];

        dashboardData.serviceTypeStats.forEach(service => {
          const totalRevenue = (service.count || 0) * (service.averageRevenue || 0);
          serviceRevenueData.push([
            service._id || 'Unknown',
            (service.count || 0).toString(),
            formatCurrency(service.averageRevenue || 0),
            formatCurrency(totalRevenue)
          ]);
        });

        autoTable(doc, {
          startY: yPosition,
          head: [serviceRevenueData[0]],
          body: serviceRevenueData.slice(1),
          theme: 'striped',
          headStyles: { fillColor: [41, 128, 185], textColor: 255 },
          margin: { left: 20, right: 20 }
        });

        yPosition = doc.lastAutoTable.finalY + 20;
        checkAndAddPage(50);
      }

      // Performance Metrics
      doc.setFontSize(16);
      doc.setTextColor(40, 44, 52);
      doc.text('Key Performance Indicators', 20, yPosition);
      yPosition += 10;

      const jobStatusCounts = dashboardData?.jobStatusCounts || [];
      const completedJobs = jobStatusCounts.find(status => 
        status._id === 'Completed' || status._id === 'Delivered'
      );
      
      const totalJobs = overview.totalJobs || 0;
      const completionRate = totalJobs > 0 ? 
        ((completedJobs?.count || 0) / totalJobs * 100).toFixed(1) : 0;

      const averageRevenuePerJob = totalJobs > 0 ? 
        (revenue.yearly || 0) / totalJobs : 0;

      const customersCount = overview.totalCustomers || 0;
      const jobsPerCustomer = customersCount > 0 ? (totalJobs / customersCount).toFixed(2) : '0.00';

      const kpiData = [
        ['KPI', 'Value'],
        ['Job Completion Rate', `${completionRate}%`],
        ['Average Revenue per Job', formatCurrency(averageRevenuePerJob)],
        ['Jobs per Customer', jobsPerCustomer],
        ['Total Active Customers', customersCount.toString()],
        ['Current Employee Count', (overview.totalEmployees || 0).toString()]
      ];

      autoTable(doc, {
        startY: yPosition,
        head: [kpiData[0]],
        body: kpiData.slice(1),
        theme: 'grid',
        headStyles: { fillColor: [46, 204, 113], textColor: 255 },
        columnStyles: { 0: { fontStyle: 'bold' } },
        margin: { left: 20, right: 20 }
      });

      yPosition = doc.lastAutoTable.finalY + 20;

      // Monthly Trend Analysis (if available)
      if (revenue.trend && Array.isArray(revenue.trend) && revenue.trend.length > 0) {
        checkAndAddPage(80);
        
        doc.setFontSize(16);
        doc.setTextColor(40, 44, 52);
        doc.text('Monthly Performance Trend', 20, yPosition);
        yPosition += 10;

        const monthNames = [
          'January', 'February', 'March', 'April', 'May', 'June',
          'July', 'August', 'September', 'October', 'November', 'December'
        ];

        const trendAnalysisData = [['Month', 'Revenue', 'Jobs', 'Avg Revenue/Job']];

        revenue.trend.forEach(item => {
          if (item._id && item._id.month && item._id.year) {
            const monthName = monthNames[item._id.month - 1] || 'Unknown';
            const year = item._id.year;
            const avgRevenuePerJob = (item.jobCount || 0) > 0 ? 
              (item.revenue || 0) / item.jobCount : 0;
            
            trendAnalysisData.push([
              `${monthName} ${year}`,
              formatCurrency(item.revenue || 0),
              (item.jobCount || 0).toString(),
              formatCurrency(avgRevenuePerJob)
            ]);
          }
        });

        if (trendAnalysisData.length > 1) {
          autoTable(doc, {
            startY: yPosition,
            head: [trendAnalysisData[0]],
            body: trendAnalysisData.slice(1),
            theme: 'grid',
            headStyles: { fillColor: [155, 89, 182], textColor: 255 },
            margin: { left: 20, right: 20 }
          });

          yPosition = doc.lastAutoTable.finalY + 20;
        }
      }

      // Add page numbers
      const pageCount = doc.internal.getNumberOfPages();
      for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.setFontSize(10);
        doc.setTextColor(150, 150, 150);
        doc.text('Millanium Werksatt Revenue Report', 20, pageHeight - 10);
        doc.text(`Page ${i} of ${pageCount}`, pageWidth - 20, pageHeight - 10, { align: 'right' });
      }

      // Save the PDF
      const fileName = `Millanium_Werksatt_Revenue_Report_${new Date().toISOString().split('T')[0]}.pdf`;
      doc.save(fileName);
      
      resolve(fileName);
    } catch (error) {
      console.error('Revenue Report Export Error:', error);
      reject(error);
    }
  });
};

// Export monthly appointments to PDF
export const exportMonthlyAppointmentsToPDF = async (appointments) => {
  return new Promise((resolve, reject) => {
    try {
      const doc = new jsPDF();
      const pageWidth = doc.internal.pageSize.width;
      const pageHeight = doc.internal.pageSize.height;
      let yPosition = 20;

      // Helper function to format date
      const formatDate = (date) => {
        if (!date) return 'N/A';
        return new Date(date).toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'short',
          day: 'numeric'
        });
      };

      // Get current month and year
      const now = new Date();
      const monthName = now.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

      // Filter appointments for current month
      const currentMonth = now.getMonth();
      const currentYear = now.getFullYear();
      
      const monthlyAppointments = appointments.filter(apt => {
        const aptDate = new Date(apt.appointmentDate);
        return aptDate.getMonth() === currentMonth && aptDate.getFullYear() === currentYear;
      });

      // Company Header with green theme
      doc.setFillColor(46, 204, 113); // Green color
      doc.rect(0, 0, pageWidth, 45, 'F');
      
      doc.setFontSize(24);
      doc.setTextColor(255, 255, 255);
      doc.text('Millanium Werksatt', pageWidth / 2, 20, { align: 'center' });
      
      doc.setFontSize(14);
      doc.text(`Monthly Appointments Report - ${monthName}`, pageWidth / 2, 32, { align: 'center' });

      yPosition = 55;

      // Summary Statistics
      doc.setFontSize(12);
      doc.setTextColor(40, 44, 52);
      doc.text(`Total Appointments This Month: ${monthlyAppointments.length}`, 20, yPosition);
      yPosition += 7;
      doc.text(`Report Generated: ${formatDate(new Date())}`, 20, yPosition);
      yPosition += 15;

      // Status breakdown
      const statusCounts = {
        'Scheduled': 0,
        'Confirmed': 0,
        'In Progress': 0,
        'Completed': 0,
        'Cancelled': 0
      };

      monthlyAppointments.forEach(apt => {
        if (statusCounts.hasOwnProperty(apt.status)) {
          statusCounts[apt.status]++;
        }
      });

      // Summary table
      const summaryData = [
        ['Status', 'Count'],
        ['Scheduled', statusCounts['Scheduled'].toString()],
        ['Confirmed', statusCounts['Confirmed'].toString()],
        ['In Progress', statusCounts['In Progress'].toString()],
        ['Completed', statusCounts['Completed'].toString()],
        ['Cancelled', statusCounts['Cancelled'].toString()]
      ];

      autoTable(doc, {
        startY: yPosition,
        head: [summaryData[0]],
        body: summaryData.slice(1),
        theme: 'grid',
        headStyles: { 
          fillColor: [46, 204, 113], // Green header
          textColor: 255,
          fontSize: 11,
          fontStyle: 'bold'
        },
        columnStyles: {
          0: { cellWidth: 80, fontStyle: 'bold' },
          1: { cellWidth: 40, halign: 'center' }
        },
        margin: { left: 20, right: 20 }
      });

      yPosition = doc.lastAutoTable.finalY + 15;

      // Detailed appointments table
      doc.setFontSize(14);
      doc.setTextColor(46, 204, 113); // Green color
      doc.text('Appointment Details', 20, yPosition);
      yPosition += 10;

      // Prepare detailed table data
      const tableData = monthlyAppointments.map(apt => {
        const customerName = apt.customer 
          ? `${apt.customer.firstName || ''} ${apt.customer.lastName || ''}`.trim()
          : 'Guest';
        const customerPhone = apt.customer?.phone || 'N/A';
        const vehicle = `${apt.vehicle?.make || ''} ${apt.vehicle?.model || ''}`.trim() || 'N/A';
        const licensePlate = apt.vehicle?.licensePlate || 'N/A';
        const date = formatDate(apt.appointmentDate);
        const time = apt.timeSlot || 'N/A';
        const service = apt.serviceType || 'N/A';
        const status = apt.status || 'N/A';

        return [customerName, customerPhone, vehicle, licensePlate, date, time, service, status];
      });

      // Create detailed table
      autoTable(doc, {
        startY: yPosition,
        head: [['Customer', 'Phone', 'Vehicle', 'Plate', 'Date', 'Time', 'Service', 'Status']],
        body: tableData,
        theme: 'striped',
        headStyles: { 
          fillColor: [46, 204, 113], // Green header
          textColor: 255,
          fontSize: 9,
          fontStyle: 'bold'
        },
        styles: {
          fontSize: 8,
          cellPadding: 2
        },
        columnStyles: {
          0: { cellWidth: 25 },
          1: { cellWidth: 20 },
          2: { cellWidth: 25 },
          3: { cellWidth: 18 },
          4: { cellWidth: 20 },
          5: { cellWidth: 15 },
          6: { cellWidth: 25 },
          7: { cellWidth: 20 }
        },
        margin: { left: 10, right: 10 },
        didDrawPage: function(data) {
          // Footer on each page
          const pageCount = doc.internal.getNumberOfPages();
          const currentPage = doc.internal.getCurrentPageInfo().pageNumber;
          
          doc.setFontSize(9);
          doc.setTextColor(150, 150, 150);
          doc.text('Millanium Werksatt Monthly Report', 20, pageHeight - 10);
          doc.text(`Page ${currentPage} of ${pageCount}`, pageWidth - 20, pageHeight - 10, { align: 'right' });
        }
      });

      // Save the PDF
      const fileName = `Monthly_Appointments_${monthName.replace(' ', '_')}.pdf`;
      doc.save(fileName);
      
      resolve(fileName);
    } catch (error) {
      console.error('Monthly Appointments PDF Export Error:', error);
      reject(error);
    }
  });
};
