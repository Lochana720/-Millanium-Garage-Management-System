import React, { useState, useEffect } from 'react';
import {
  Grid,
  Card,
  CardContent,
  Typography,
  Box,
  Chip,
  LinearProgress,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  useTheme,
  alpha,
  Alert,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Button,
  IconButton,
  Tooltip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions
} from '@mui/material';
import {
  AttachMoney,
  Receipt,
  TrendingUp,
  Warning,
  CheckCircle,
  Schedule,
  AccountBalance,
  CreditCard,
  Refresh,
  GetApp,
  Visibility,
  Send
} from '@mui/icons-material';
import { motion } from 'framer-motion';
import { 
  LineChart, 
  Line, 
  BarChart,
  Bar,
  PieChart, 
  Pie, 
  Cell, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip as ChartTooltip, 
  ResponsiveContainer,
  Legend 
} from 'recharts';
import CountUp from 'react-countup';
import DashboardLayout from '../../components/layouts/DashboardLayout';
import { billingDashboardAPI } from '../../services/api';

const BillingDashboard = () => {
  const theme = useTheme();
  
  // State management
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [selectedPeriod, setSelectedPeriod] = useState('month');
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [invoiceDialogOpen, setInvoiceDialogOpen] = useState(false);
  
  // Data state
  const [overview, setOverview] = useState(null);
  const [invoiceStatus, setInvoiceStatus] = useState(null);
  const [revenueMetrics, setRevenueMetrics] = useState(null);
  const [pendingInvoices, setPendingInvoices] = useState(null);
  const [paymentActivity, setPaymentActivity] = useState(null);
  const [topCustomers, setTopCustomers] = useState(null);
  const [analytics, setAnalytics] = useState(null);

  // Fetch all dashboard data
  const fetchDashboardData = async (showRefreshing = false) => {
    try {
      if (showRefreshing) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError(null);

      // Fetch all data in parallel
      const [
        overviewRes,
        invoiceStatusRes,
        revenueMetricsRes,
        pendingInvoicesRes,
        paymentActivityRes,
        topCustomersRes,
        analyticsRes
      ] = await Promise.all([
        billingDashboardAPI.getOverview(),
        billingDashboardAPI.getInvoiceStatus(selectedPeriod),
        billingDashboardAPI.getRevenueMetrics(selectedPeriod, 6),
        billingDashboardAPI.getPendingInvoices(),
        billingDashboardAPI.getPaymentActivity(7, 20),
        billingDashboardAPI.getTopCustomers('year', 5),
        billingDashboardAPI.getAnalytics()
      ]);

      setOverview(overviewRes.data);
      setInvoiceStatus(invoiceStatusRes.data);
      setRevenueMetrics(revenueMetricsRes.data);
      setPendingInvoices(pendingInvoicesRes.data);
      setPaymentActivity(paymentActivityRes.data);
      setTopCustomers(topCustomersRes.data);
      setAnalytics(analyticsRes.data);

    } catch (err) {
      console.error('Error fetching billing dashboard data:', err);
      setError('Failed to load billing dashboard data. Please try again.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // Initial load
  useEffect(() => {
    fetchDashboardData();
  }, []);

  // Refresh when period changes
  useEffect(() => {
    if (!loading) {
      fetchDashboardData(true);
    }
  }, [selectedPeriod]);

  const handleRefresh = () => {
    fetchDashboardData(true);
  };

  const handleViewInvoice = (invoice) => {
    setSelectedInvoice(invoice);
    setInvoiceDialogOpen(true);
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-LK', {
      style: 'currency',
      currency: 'LKR',
      minimumFractionDigits: 2
    }).format(amount);
  };

  const formatDate = (date) => {
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'paid': return theme.palette.success.main;
      case 'sent': return theme.palette.info.main;
      case 'partially_paid': return theme.palette.warning.main;
      case 'overdue': return theme.palette.error.main;
      default: return theme.palette.grey[500];
    }
  };

  // Stats cards configuration
  const statCards = [
    {
      title: 'Total Revenue',
      value: overview?.revenue.total || 0,
      icon: <AttachMoney />,
      color: theme.palette.success.main,
      prefix: 'LKR ',
      subtitle: `${formatCurrency(overview?.revenue.monthly || 0)} this month`
    },
    {
      title: 'Outstanding',
      value: overview?.revenue.outstanding || 0,
      icon: <AccountBalance />,
      color: theme.palette.warning.main,
      prefix: 'LKR ',
      subtitle: `${overview?.invoiceStats.pending || 0} pending invoices`
    },
    {
      title: 'Paid Invoices',
      value: overview?.invoiceStats.paid || 0,
      icon: <CheckCircle />,
      color: theme.palette.primary.main,
      subtitle: `of ${overview?.invoiceStats.total || 0} total`
    },
    {
      title: 'Overdue',
      value: overview?.invoiceStats.overdue || 0,
      icon: <Warning />,
      color: theme.palette.error.main,
      subtitle: 'Need attention'
    }
  ];

  // Prepare chart data
  const revenueChartData = revenueMetrics?.revenueTrend.map(item => ({
    month: `${item._id.year}-${String(item._id.month).padStart(2, '0')}`,
    revenue: item.revenue,
    count: item.invoiceCount
  })) || [];

  const statusPieData = invoiceStatus?.currentBreakdown.map(item => ({
    name: item._id,
    value: item.count,
    amount: item.totalAmount
  })) || [];

  const COLORS = {
    paid: theme.palette.success.main,
    sent: theme.palette.info.main,
    partially_paid: theme.palette.warning.main,
    overdue: theme.palette.error.main,
    draft: theme.palette.grey[500]
  };

  if (loading) {
    return (
      <DashboardLayout title="Billing Dashboard">
        <Box display="flex" justifyContent="center" alignItems="center" height="400px">
          <LinearProgress sx={{ width: '50%' }} />
        </Box>
      </DashboardLayout>
    );
  }

  if (error) {
    return (
      <DashboardLayout title="Billing Dashboard">
        <Box textAlign="center" py={4}>
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
          <Button variant="contained" onClick={() => fetchDashboardData()}>
            Retry
          </Button>
        </Box>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="Billing & Invoicing Dashboard">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        {/* Header */}
        <Box mb={4} display="flex" justifyContent="space-between" alignItems="center">
          <Box>
            <Typography variant="h4" fontWeight={700} gutterBottom>
              Billing Dashboard 💰
            </Typography>
            <Typography variant="body1" color="text.secondary">
              Real-time billing insights and revenue metrics
            </Typography>
          </Box>
          <Box display="flex" gap={2}>
            <FormControl size="small" sx={{ minWidth: 150 }}>
              <InputLabel>Period</InputLabel>
              <Select
                value={selectedPeriod}
                onChange={(e) => setSelectedPeriod(e.target.value)}
                label="Period"
              >
                <MenuItem value="week">This Week</MenuItem>
                <MenuItem value="month">This Month</MenuItem>
                <MenuItem value="year">This Year</MenuItem>
              </Select>
            </FormControl>
            <Tooltip title="Refresh Data">
              <IconButton 
                onClick={handleRefresh} 
                disabled={refreshing}
                color="primary"
                sx={{ 
                  border: `1px solid ${theme.palette.primary.main}`,
                  borderRadius: 2
                }}
              >
                <Refresh className={refreshing ? 'spin' : ''} />
              </IconButton>
            </Tooltip>
          </Box>
        </Box>

        {/* Stats Cards */}
        <Grid container spacing={3} mb={4}>
          {statCards.map((card, index) => (
            <Grid item xs={12} sm={6} md={3} key={index}>
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
              >
                <Card
                  sx={{
                    height: '100%',
                    background: `linear-gradient(135deg, ${card.color}15 0%, ${card.color}05 100%)`,
                    border: `1px solid ${card.color}20`,
                    borderRadius: 3
                  }}
                >
                  <CardContent sx={{ p: 3 }}>
                    <Box display="flex" alignItems="center" gap={2} mb={2}>
                      <Box
                        sx={{
                          p: 1.5,
                          borderRadius: 2,
                          backgroundColor: `${card.color}20`,
                          color: card.color
                        }}
                      >
                        {card.icon}
                      </Box>
                      <Typography variant="body2" color="text.secondary">
                        {card.title}
                      </Typography>
                    </Box>
                    <Typography variant="h4" fontWeight={700} gutterBottom>
                      {card.prefix && card.prefix}
                      <CountUp
                        end={card.value}
                        duration={2}
                        separator=","
                        decimals={card.prefix ? 2 : 0}
                      />
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {card.subtitle}
                    </Typography>
                  </CardContent>
                </Card>
              </motion.div>
            </Grid>
          ))}
        </Grid>

        {/* Growth Analytics */}
        {analytics && (
          <Grid container spacing={3} mb={4}>
            <Grid item xs={12}>
              <Card sx={{ borderRadius: 3, p: 3 }}>
                <Typography variant="h6" fontWeight={600} mb={3}>
                  Monthly Performance
                </Typography>
                <Grid container spacing={3}>
                  <Grid item xs={12} md={3}>
                    <Box>
                      <Typography variant="body2" color="text.secondary">
                        Invoices Created
                      </Typography>
                      <Typography variant="h5" fontWeight={700}>
                        {analytics.currentMonth.totalInvoices}
                      </Typography>
                      <Chip
                        label={`${analytics.growth.invoices > 0 ? '+' : ''}${analytics.growth.invoices}%`}
                        size="small"
                        color={analytics.growth.invoices >= 0 ? 'success' : 'error'}
                        sx={{ mt: 1 }}
                      />
                    </Box>
                  </Grid>
                  <Grid item xs={12} md={3}>
                    <Box>
                      <Typography variant="body2" color="text.secondary">
                        Revenue Growth
                      </Typography>
                      <Typography variant="h5" fontWeight={700}>
                        {formatCurrency(analytics.currentMonth.paidAmount)}
                      </Typography>
                      <Chip
                        label={`${analytics.growth.revenue > 0 ? '+' : ''}${analytics.growth.revenue}%`}
                        size="small"
                        color={analytics.growth.revenue >= 0 ? 'success' : 'error'}
                        sx={{ mt: 1 }}
                      />
                    </Box>
                  </Grid>
                  <Grid item xs={12} md={3}>
                    <Box>
                      <Typography variant="body2" color="text.secondary">
                        Avg Invoice Value
                      </Typography>
                      <Typography variant="h5" fontWeight={700}>
                        {formatCurrency(analytics.currentMonth.avgInvoiceValue)}
                      </Typography>
                    </Box>
                  </Grid>
                  <Grid item xs={12} md={3}>
                    <Box>
                      <Typography variant="body2" color="text.secondary">
                        Collection Rate
                      </Typography>
                      <Typography variant="h5" fontWeight={700}>
                        {analytics.currentMonth.collectionRate}%
                      </Typography>
                      <LinearProgress
                        variant="determinate"
                        value={analytics.currentMonth.collectionRate}
                        sx={{ mt: 1, height: 8, borderRadius: 4 }}
                      />
                    </Box>
                  </Grid>
                </Grid>
              </Card>
            </Grid>
          </Grid>
        )}

        <Grid container spacing={3}>
          {/* Revenue Trend Chart */}
          <Grid item xs={12} lg={8}>
            <Card sx={{ borderRadius: 3, height: '450px' }}>
              <CardContent sx={{ p: 3, height: '100%' }}>
                <Typography variant="h6" fontWeight={600} mb={3}>
                  Revenue Trend
                </Typography>
                <ResponsiveContainer width="100%" height="85%">
                  <LineChart data={revenueChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis dataKey="month" stroke="#666" />
                    <YAxis stroke="#666" />
                    <ChartTooltip
                      contentStyle={{
                        backgroundColor: 'white',
                        border: '1px solid #e0e0e0',
                        borderRadius: '8px',
                        boxShadow: '0 4px 20px rgba(0,0,0,0.1)'
                      }}
                      formatter={(value, name) => {
                        if (name === 'revenue') {
                          return [formatCurrency(value), 'Revenue'];
                        }
                        return [value, 'Invoices'];
                      }}
                    />
                    <Legend />
                    <Line
                      type="monotone"
                      dataKey="revenue"
                      stroke={theme.palette.success.main}
                      strokeWidth={3}
                      dot={{ fill: theme.palette.success.main, strokeWidth: 2, r: 6 }}
                      name="Revenue"
                    />
                    <Line
                      type="monotone"
                      dataKey="count"
                      stroke={theme.palette.primary.main}
                      strokeWidth={2}
                      dot={{ fill: theme.palette.primary.main, strokeWidth: 2, r: 4 }}
                      name="Invoice Count"
                    />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </Grid>

          {/* Invoice Status Pie Chart */}
          <Grid item xs={12} lg={4}>
            <Card sx={{ borderRadius: 3, height: '450px' }}>
              <CardContent sx={{ p: 3, height: '100%' }}>
                <Typography variant="h6" fontWeight={600} mb={3}>
                  Invoice Status
                </Typography>
                <ResponsiveContainer width="100%" height="70%">
                  <PieChart>
                    <Pie
                      data={statusPieData}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                      outerRadius={100}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {statusPieData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[entry.name] || theme.palette.grey[500]} />
                      ))}
                    </Pie>
                    <ChartTooltip
                      formatter={(value, name, props) => [
                        `${value} invoices (${formatCurrency(props.payload.amount)})`,
                        name
                      ]}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <Box mt={2}>
                  {statusPieData.map((item, index) => (
                    <Box key={index} display="flex" justifyContent="space-between" alignItems="center" mb={1}>
                      <Box display="flex" alignItems="center" gap={1}>
                        <Box
                          sx={{
                            width: 12,
                            height: 12,
                            borderRadius: '50%',
                            backgroundColor: COLORS[item.name]
                          }}
                        />
                        <Typography variant="body2" textTransform="capitalize">
                          {item.name.replace('_', ' ')}
                        </Typography>
                      </Box>
                      <Typography variant="body2" fontWeight={600}>
                        {item.value}
                      </Typography>
                    </Box>
                  ))}
                </Box>
              </CardContent>
            </Card>
          </Grid>

          {/* Overdue Invoices */}
          <Grid item xs={12} md={6}>
            <Card sx={{ borderRadius: 3 }}>
              <CardContent sx={{ p: 3 }}>
                <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
                  <Typography variant="h6" fontWeight={600}>
                    Overdue Invoices
                  </Typography>
                  <Chip
                    label={pendingInvoices?.overdue.length || 0}
                    color="error"
                    size="small"
                  />
                </Box>
                <TableContainer sx={{ maxHeight: 400 }}>
                  <Table stickyHeader size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell>Invoice</TableCell>
                        <TableCell>Customer</TableCell>
                        <TableCell>Due Date</TableCell>
                        <TableCell align="right">Amount</TableCell>
                        <TableCell align="center">Action</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {pendingInvoices?.overdue.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={5} align="center">
                            <Typography variant="body2" color="text.secondary" py={2}>
                              No overdue invoices 🎉
                            </Typography>
                          </TableCell>
                        </TableRow>
                      ) : (
                        pendingInvoices?.overdue.map((invoice) => (
                          <TableRow key={invoice._id} hover>
                            <TableCell>
                              <Typography variant="body2" fontWeight={600}>
                                {invoice.invoiceNumber}
                              </Typography>
                              <Typography variant="caption" color="text.secondary">
                                {invoice.job?.jobNumber}
                              </Typography>
                            </TableCell>
                            <TableCell>
                              <Typography variant="body2">
                                {invoice.customer?.firstName} {invoice.customer?.lastName}
                              </Typography>
                            </TableCell>
                            <TableCell>
                              <Typography variant="body2" color="error">
                                {formatDate(invoice.dueDate)}
                              </Typography>
                            </TableCell>
                            <TableCell align="right">
                              <Typography variant="body2" fontWeight={600}>
                                {formatCurrency(invoice.balanceAmount)}
                              </Typography>
                            </TableCell>
                            <TableCell align="center">
                              <Tooltip title="View Invoice">
                                <IconButton
                                  size="small"
                                  onClick={() => handleViewInvoice(invoice)}
                                >
                                  <Visibility fontSize="small" />
                                </IconButton>
                              </Tooltip>
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </TableContainer>
              </CardContent>
            </Card>
          </Grid>

          {/* Recent Payments */}
          <Grid item xs={12} md={6}>
            <Card sx={{ borderRadius: 3 }}>
              <CardContent sx={{ p: 3 }}>
                <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
                  <Typography variant="h6" fontWeight={600}>
                    Recent Payments
                  </Typography>
                  <Chip
                    label={`Last 7 days`}
                    size="small"
                    variant="outlined"
                  />
                </Box>
                <TableContainer sx={{ maxHeight: 400 }}>
                  <Table stickyHeader size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell>Date</TableCell>
                        <TableCell>Customer</TableCell>
                        <TableCell>Method</TableCell>
                        <TableCell align="right">Amount</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {paymentActivity?.recentPayments.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={4} align="center">
                            <Typography variant="body2" color="text.secondary" py={2}>
                              No recent payments
                            </Typography>
                          </TableCell>
                        </TableRow>
                      ) : (
                        paymentActivity?.recentPayments.slice(0, 10).map((payment) => (
                          <TableRow key={payment._id} hover>
                            <TableCell>
                              <Typography variant="body2">
                                {formatDate(payment.createdAt)}
                              </Typography>
                            </TableCell>
                            <TableCell>
                              <Typography variant="body2">
                                {payment.customer?.firstName} {payment.customer?.lastName}
                              </Typography>
                            </TableCell>
                            <TableCell>
                              <Chip
                                label={payment.paymentMethod}
                                size="small"
                                variant="outlined"
                              />
                            </TableCell>
                            <TableCell align="right">
                              <Typography variant="body2" fontWeight={600} color="success.main">
                                {formatCurrency(payment.amount)}
                              </Typography>
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </TableContainer>
              </CardContent>
            </Card>
          </Grid>

          {/* Top Customers */}
          <Grid item xs={12}>
            <Card sx={{ borderRadius: 3 }}>
              <CardContent sx={{ p: 3 }}>
                <Typography variant="h6" fontWeight={600} mb={3}>
                  Top Customers by Revenue
                </Typography>
                <TableContainer>
                  <Table>
                    <TableHead>
                      <TableRow>
                        <TableCell>Rank</TableCell>
                        <TableCell>Customer</TableCell>
                        <TableCell>Contact</TableCell>
                        <TableCell align="center">Invoices</TableCell>
                        <TableCell align="right">Total Revenue</TableCell>
                        <TableCell align="right">Avg Invoice</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {topCustomers?.topCustomers.map((customer, index) => (
                        <TableRow key={customer._id} hover>
                          <TableCell>
                            <Chip
                              label={`#${index + 1}`}
                              size="small"
                              color={index < 3 ? 'primary' : 'default'}
                            />
                          </TableCell>
                          <TableCell>
                            <Typography variant="body2" fontWeight={600}>
                              {customer.customerDetails.firstName} {customer.customerDetails.lastName}
                            </Typography>
                          </TableCell>
                          <TableCell>
                            <Typography variant="body2" color="text.secondary">
                              {customer.customerDetails.email}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              {customer.customerDetails.phone}
                            </Typography>
                          </TableCell>
                          <TableCell align="center">
                            <Chip
                              label={customer.invoiceCount}
                              size="small"
                              variant="outlined"
                            />
                          </TableCell>
                          <TableCell align="right">
                            <Typography variant="body2" fontWeight={700} color="success.main">
                              {formatCurrency(customer.totalRevenue)}
                            </Typography>
                          </TableCell>
                          <TableCell align="right">
                            <Typography variant="body2">
                              {formatCurrency(customer.averageInvoiceValue)}
                            </Typography>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      </motion.div>

      {/* Invoice Detail Dialog */}
      <Dialog
        open={invoiceDialogOpen}
        onClose={() => setInvoiceDialogOpen(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>
          Invoice Details
        </DialogTitle>
        <DialogContent>
          {selectedInvoice && (
            <Box>
              <Grid container spacing={2}>
                <Grid item xs={6}>
                  <Typography variant="caption" color="text.secondary">
                    Invoice Number
                  </Typography>
                  <Typography variant="body1" fontWeight={600}>
                    {selectedInvoice.invoiceNumber}
                  </Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="caption" color="text.secondary">
                    Status
                  </Typography>
                  <Box mt={0.5}>
                    <Chip
                      label={selectedInvoice.status}
                      size="small"
                      sx={{
                        backgroundColor: getStatusColor(selectedInvoice.status) + '20',
                        color: getStatusColor(selectedInvoice.status)
                      }}
                    />
                  </Box>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="caption" color="text.secondary">
                    Customer
                  </Typography>
                  <Typography variant="body1">
                    {selectedInvoice.customer?.firstName} {selectedInvoice.customer?.lastName}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {selectedInvoice.customer?.email}
                  </Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="caption" color="text.secondary">
                    Due Date
                  </Typography>
                  <Typography variant="body1">
                    {formatDate(selectedInvoice.dueDate)}
                  </Typography>
                </Grid>
                <Grid item xs={12}>
                  <Box sx={{ borderTop: '1px solid #e0e0e0', pt: 2, mt: 2 }}>
                    <Grid container spacing={2}>
                      <Grid item xs={6}>
                        <Typography variant="body2" color="text.secondary">
                          Total Amount
                        </Typography>
                        <Typography variant="h6" fontWeight={700}>
                          {formatCurrency(selectedInvoice.totalAmount)}
                        </Typography>
                      </Grid>
                      <Grid item xs={6}>
                        <Typography variant="body2" color="text.secondary">
                          Balance Due
                        </Typography>
                        <Typography variant="h6" fontWeight={700} color="error">
                          {formatCurrency(selectedInvoice.balanceAmount)}
                        </Typography>
                      </Grid>
                    </Grid>
                  </Box>
                </Grid>
              </Grid>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setInvoiceDialogOpen(false)}>
            Close
          </Button>
          <Button variant="contained" startIcon={<Send />}>
            Send Reminder
          </Button>
        </DialogActions>
      </Dialog>
    </DashboardLayout>
  );
};

export default BillingDashboard;
