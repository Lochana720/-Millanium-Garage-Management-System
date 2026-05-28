import React, { useState, useEffect, useRef } from "react";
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
  Snackbar,
  Tabs,
  Tab,
  CircularProgress,
  InputAdornment,
  Autocomplete,
  Collapse,
} from "@mui/material";
import {
  Add,
  Search,
  FilterList,
  MoreVert,
  Edit,
  Delete,
  Visibility,
  Inventory,
  Warning,
  TrendingUp,
  ShoppingCart,
  LocalShipping,
  Category,
  AttachMoney,
  Remove,
  AddShoppingCart,
  GetApp,
  Upload,
  PictureAsPdf,
  ExpandLess,
  ExpandMore,
  MoreVertIcon,
} from "@mui/icons-material";
import { motion } from "framer-motion";
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import CountUp from "react-countup";
import DashboardLayout from "../../components/layouts/DashboardLayout";
import { inventoryAPI, emailAPI } from "../../services/api";
import jsPDF from "jspdf";
import autoTable from 'jspdf-autotable';

const InventoryPage = () => {
  const [inventory, setInventory] = useState([]);
  const [filteredInventory, setFilteredInventory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [currentTab, setCurrentTab] = useState(0);
  const [showMoreDetails, setShowMoreDetails] = useState(false);
  const [searchInput, setSearchInput] = useState("");
  //const [notifiedItems, setNotifiedItems] = useState(new Set());
  //const notifiedItemsRef = useRef(new Set());
  const notifiedItemsRef = useRef(
    new Set(JSON.parse(sessionStorage.getItem('notifiedLowStockItems')) || [])
  );
  // Add this line with your other state variables
  const [lowStockLoading, setLowStockLoading] = useState(true);

  // Dialog states
  const [selectedItem, setSelectedItem] = useState(null);
  const [editMode, setEditMode] = useState(false);
  const [viewDialog, setViewDialog] = useState(false);
  const [useDialog, setUseDialog] = useState(false);
  const [restockDialog, setRestockDialog] = useState(false);
  const [openCreateDialog, setOpenCreateDialog] = useState(false);
  const [openEditDialog, setOpenEditDialog] = useState(false);

  // Menu state
  const [anchorEl, setAnchorEl] = useState(null);
  const [menuItem, setMenuItem] = useState(null);

  // Analytics state
  const [analytics, setAnalytics] = useState(null);
  const [lowStockAlerts, setLowStockAlerts] = useState([]);

  // Notification state
  const [notification, setNotification] = useState({
    open: false,
    message: "",
    severity: "success",
  });
  const [lowStockAlertShown, setLowStockAlertShown] = useState(false);

  // Form states
  const [formData, setFormData] = useState({
    partNumber: "",
    name: "",

    category: "",
    manufacturer: "",
    unitPrice: "",
    currency: "LKR",
    stock: {
      quantity: "",
      currentQuantity: "",
      unit: "pieces",
    },
    supplier: {
      name: "",
      contact: "",
      email: "",
      phone: "",
    },
    location: {
      warehouse: "",
      section: "",
      shelf: "",
      bin: "",
    },
    barcodes: [""],
  });

  //use inventory
  const [useFormData, setUseFormData] = useState({
    quantity: "",
    jobNumber: "",
    usedBy: "",
    reason: "",
  });

  //restock inventory
  const [restockFormData, setRestockFormData] = useState({
    quantity: "",
    unitPrice: "",
    supplier: "",
    invoiceNumber: "",
  });

  const categories = [
    "Engine Parts",
    "Transmission Parts",
    "Brake System",
    "Electrical",
    "Body Parts",
    "Suspension",
    "Exhaust System",
    "Filters",
    "Oils & Fluids",
    "Belts & Hoses",
    "Tires",
    "Batteries",
    "Tools",
    "Other",
  ];

  const units = [
    "pieces",
    "liters",
    "meters",
    "kilograms",
    "sets",
    "bottles",
    "tubes",
    "gallons",
  ];

  //tabs
  useEffect(() => {
    fetchInventory();
    fetchAnalytics();
    fetchLowStockAlerts();
  }, []);

  // This new useEffect handles all filtering logic automatically.
  useEffect(() => {
    let items = [...inventory];

    if (searchTerm) {
      items = items.filter(
        (item) =>
          item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          item.partNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
          item.manufacturer?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (categoryFilter) {
      items = items.filter((item) => item.category === categoryFilter);
    }

    if (statusFilter) {
      items = items.filter((item) => item.status === statusFilter);
    }

    setFilteredInventory(items);
  }, [inventory, searchTerm, categoryFilter, statusFilter]); // It re-runs whenever the data or filters change.

  // Notify about low stock alerts, but only if another notification isn't open
  useEffect(() => {
    if (
      lowStockAlerts.length > 0 &&
      !notification.open &&
      !lowStockAlertShown
    ) {
      setNotification({
        open: true,
        message: `${lowStockAlerts.length} items need restocking. Click to view.`,
        severity: "warning",
      });
      // Mark the alert as shown to prevent it from re-appearing when closed.
      setLowStockAlertShown(true);
    }
  }, [lowStockAlerts, notification.open, lowStockAlertShown]);


  // debounce search apply
  useEffect(() => {
    const delay = setTimeout(() => {
      setSearchTerm(searchInput); // apply filter after 400ms
    }, 400);

    return () => clearTimeout(delay);
  }, [searchInput]);

  // Send notifications for new low-stock items and clean up restocked items
  useEffect(() => {
  // GUARD CLAUSE: Don't run this logic until the initial fetch is complete.
  if (lowStockLoading) {
    return;
  }

  const manageLowStockNotifications = async () => {
    // Find new alerts to notify about
    const newAlerts = lowStockAlerts.filter(item => !notifiedItemsRef.current.has(item._id));

    if (newAlerts.length > 0) {
      // Add new items to the ref *before* sending emails
      newAlerts.forEach(item => notifiedItemsRef.current.add(item._id));
      
      console.log(`Found ${newAlerts.length} new low stock items to notify about.`);
      await Promise.all(newAlerts.map(async (item) => {
        try {
          const itemData = {
            name: item.name,
            partNumber: item.partNumber,
            currentQuantity: item.stock.currentQuantity,
            unit: item.stock.unit,
          };
          await emailAPI.notifyAdminLowStock(itemData);
        } catch (error) {
          console.error(`Failed to send low stock notification for ${item.name}:`, error);
        }
      }));
    }

    // Find restocked items to remove from the ref
    const currentLowStockIds = new Set(lowStockAlerts.map(item => item._id));
    notifiedItemsRef.current.forEach(id => {
      if (!currentLowStockIds.has(id)) {
        notifiedItemsRef.current.delete(id);
      }
    });
    
    // Finally, save the updated set to sessionStorage
    sessionStorage.setItem('notifiedLowStockItems', JSON.stringify([...notifiedItemsRef.current]));
  };

  manageLowStockNotifications();
  // Add the new loading state to the dependency array
}, [lowStockAlerts, lowStockLoading]);


  // fetch inventory items
  const fetchInventory = async () => {
    try {
      setLoading(true);
      const response = await inventoryAPI.getAll();
      
      setInventory(response.data.inventory || []);
    } catch (err) {
      console.error("Error fetching inventory:", err);
      setError("Failed to load inventory. Please try again.");
    } finally {
      setLoading(false);
    }
  };
  // fetch analytics data
  const fetchAnalytics = async () => {
    try {
      const response = await inventoryAPI.getAnalytics();
      setAnalytics(response.data);
    } catch (err) {
      console.error("Error fetching analytics:", err);
    }
  };
  // fetch low stock alerts
  const fetchLowStockAlerts = async () => {
    try {
      const response = await inventoryAPI.getLowStockAlerts();
      setLowStockAlerts(response.data.items || []);
    } catch (err) {
      console.error("Error fetching low stock alerts:", err);
    } finally {
      setLowStockLoading(false);
    }
  };

  // pdf generation
  const generateItemPDF = (item) => {
    if (!item) return;

    const doc = new jsPDF();
    const today = new Date();
    const date = today.toLocaleDateString("en-LK", { timeZone: "Asia/Colombo" });

    // Define consistent column styles for all tables
    const tableColumnStyles = {
        0: { cellWidth: 90 },
        1: { cellWidth: 'auto' },
    };

    // Add Header
    doc.setFontSize(20);
    doc.text("Inventory Item Details", 14, 22);
    doc.setFontSize(12);
    doc.text(`Generated on: ${date}`, 14, 30);
    doc.setLineWidth(0.5);
    doc.line(14, 32, 196, 32);

    // Generate tables with the new, consistent column styles
    autoTable(doc, {
        startY: 40,
        head: [['Item Information', '']],
        body: [
            ['Part Number', item.partNumber],
            ['Name', item.name],
            ['Brand / Manufacturer', item.manufacturer || 'N/A'],
            ['Category', item.category],
        ],
        theme: 'grid',
        headStyles: { fillColor: [41, 128, 185] },
        columnStyles: tableColumnStyles,
    });

    autoTable(doc, {
        startY: doc.lastAutoTable.finalY + 10,
        head: [['Stock & Pricing', '']],
        body: [
            ['Current Quantity', `${item.stock?.currentQuantity || 0} ${item.stock?.unit || ''}`],
            ['Total Quantity', `${item.stock?.quantity || 0} ${item.stock?.unit || ''}`],
            ['Unit Price', `LKR ${item.unitPrice?.toLocaleString() || '0'}`],
            ['Total Value', `LKR ${(item.unitPrice * (item.stock?.currentQuantity || 0)).toLocaleString()}`],
        ],
        theme: 'grid',
        headStyles: { fillColor: [39, 174, 96] },
        columnStyles: tableColumnStyles,
    });

    autoTable(doc, {
        startY: doc.lastAutoTable.finalY + 10,
        head: [['Supplier Information', '']],
        body: [
            ['Supplier Name', item.supplier?.name || 'N/A'],
            ['Supplier Contact', item.supplier?.phone || 'N/A'],
        ],
        theme: 'grid',
        headStyles: { fillColor: [41, 128, 185] },
        columnStyles: tableColumnStyles,
    });

    autoTable(doc, {
        startY: doc.lastAutoTable.finalY + 10,
        head: [['Location & Identification', '']],
        body: [
            ['Warehouse', item.location?.warehouse || 'N/A'],
            ['Section', item.location?.section || 'N/A'],
            ['Barcode', item.barcodes?.join(', ') || 'N/A'],
        ],
        theme: 'grid',
        headStyles: { fillColor: [41, 128, 185] },
        columnStyles: tableColumnStyles,
    });
    
    // Add a footer
    const pageCount = doc.internal.getNumberOfPages();
    for(let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.setFontSize(10);
        doc.text(`Page ${i} of ${pageCount}`, 14, doc.internal.pageSize.height - 10);
    }
    doc.save(`item-details-${item.partNumber}-${date}.pdf`);
  };

  const handleSearch = (term) => {
    setSearchTerm(term);
  };

  const handleCategoryFilter = (category) => {
    setCategoryFilter(category);
  };

  const handleStatusFilter = (status) => {
    setStatusFilter(status);
  };

  // Create new item
  const handleCreateItem = () => {
    setSelectedItem(null);
    setEditMode(false);
    setFormData({
      partNumber: "",
      name: "",

      category: "",
      manufacturer: "",
      unitPrice: "",
      currency: "LKR",
      stock: {
        quantity: "",
        //minQuantity: '',
        //currentQuantity: '',
        unit: "pieces",
      },
      supplier: {
        name: "",
        contact: "",
        email: "",
        phone: "",
      },
      location: {
        warehouse: "",
        section: "",
        shelf: "",
        bin: "",
      },
      barcodes: [""],
    });
    setOpenCreateDialog(true);
  };
  // Edit existing item
  const handleEditItem = (item) => {
    setSelectedItem(item);
    setEditMode(true);
    setFormData({
      ...item,
      unitPrice: item.unitPrice.toString(),
      stock: {
        ...item.stock,
        quantity: item.stock.quantity.toString(),
        currentQuantity: item.stock.currentQuantity?.toString() || "",
      },
    });
    setOpenEditDialog(true);
  };
  // View item details
  const handleViewItem = (item) => {
    setSelectedItem(item);
    setViewDialog(true);
  };

  //Use Inventory
  const handleUseItem = (item) => {
    setSelectedItem(item);
    setUseFormData({
      quantity: "",
      jobNumber: "",
      usedBy: "",
      reason: "Job usage",
    });
    setUseDialog(true);
  };

  //Restock Inventory
  const handleRestockItem = (item) => {
    setSelectedItem(item);
    setRestockFormData({
      quantity: "",
      unitPrice: item.unitPrice.toString(),
      supplier: item.supplier?.name || "",
      invoiceNumber: "",
    });
    setRestockDialog(true);
  };

  // Handle Create new item dialog
  const handleCreateInventory = async () => {
    try {
      const data = {
        ...formData,
        unitPrice: parseFloat(formData.unitPrice),
        stock: {
          ...formData.stock,
          quantity: parseInt(formData.stock.quantity),
          currentQuantity: formData.stock.currentQuantity
            ? parseInt(formData.stock.currentQuantity)
            : undefined,
        },
      };

      await inventoryAPI.create(data);
      setNotification({
        open: true,
        message: "Item created successfully",
        severity: "success",
      });
      setOpenCreateDialog(false);
      fetchLowStockAlerts();
      fetchInventory();
      fetchAnalytics();
    } catch (err) {
      console.error("Error creating item:", err);
      setNotification({
        open: true,
        message: err.response?.data?.message || "Failed to create item",
        severity: "error",
      });
    }
  };

  // Handle Update existing item dialog
  const handleEditInventory = async () => {
    const totalQuantity = parseInt(formData.stock.quantity, 10);
    const currentQuantity = parseInt(formData.stock.currentQuantity, 10);

    if (!isNaN(totalQuantity) && !isNaN(currentQuantity) && totalQuantity < currentQuantity) {
      setNotification({
        open: true,
        message: "Total quantity cannot be less than the current quantity.",
        severity: "error",
      });
      return; // Stop the function from proceeding
    }
    try {
      const data = {
        ...formData,
        unitPrice: parseFloat(formData.unitPrice),
        stock: {
          ...formData.stock,
          quantity: parseInt(formData.stock.quantity),
          currentQuantity: formData.stock.currentQuantity
            ? parseInt(formData.stock.currentQuantity)
            : undefined,
        },
      };

      await inventoryAPI.update(selectedItem._id, data);
      setNotification({
        open: true,
        message: "Item updated successfully",
        severity: "success",
      });
      setOpenEditDialog(false);
      fetchLowStockAlerts();
      fetchInventory();
      fetchAnalytics();
    } catch (err) {
      console.error("Error updating item:", err);
      setNotification({
        open: true,
        message: err.response?.data?.message || "Failed to update item",
        severity: "error",
      });
    }
  };

  // Handle Use Inventory dialog
  const handleUseInventory = async () => {
    try {
      await inventoryAPI.useInventory(selectedItem._id, {
        ...useFormData,
        quantity: parseInt(useFormData.quantity),
      });

      setNotification({
        open: true,
        message: "Inventory used successfully",
        severity: "success",
      });
      setUseDialog(false);
      fetchLowStockAlerts();
      fetchInventory();
      fetchAnalytics();
    } catch (err) {
      console.error("Error using inventory:", err);
      setNotification({
        open: true,
        message: err.response?.data?.message || "Failed to use inventory",
        severity: "error",
      });
    }
  };


  // Handle Restock Inventory dialog
  const handleRestockInventory = async () => {
    try {
      const newUnitPrice = parseFloat(restockFormData.unitPrice);
      const restockQuantity = parseInt(restockFormData.quantity);
      const originalCurrentQuantity = selectedItem.stock?.currentQuantity || 0;
      const originalUnitPrice = selectedItem.unitPrice;

      // Case 1: Item is completely out of stock. Delete the old record and create a new one.
      if (originalCurrentQuantity === 0) {
        const newItemData = {
          ...selectedItem,
          partNumber: `${selectedItem.partNumber}-R`, // New part number for "Re-added"
          unitPrice: newUnitPrice,
          stock: {
            ...selectedItem.stock,
            quantity: restockQuantity,
            currentQuantity: restockQuantity,
          },
          supplier: {
            ...selectedItem.supplier,
            name: restockFormData.supplier,
          },
        };
        delete newItemData._id; // Remove the old ID to create a new document

        // --- FIX: Remove stale timestamps before creating the new item ---
        delete newItemData.createdAt;
        delete newItemData.updatedAt;

        // Perform delete and create operations
        await inventoryAPI.delete(selectedItem._id);
        await inventoryAPI.create(newItemData);

        setNotification({
          open: true,
          message: "Out-of-stock item was re-added to inventory.",
          severity: "success",
        });
      } else {
        // Case 2: Item is in stock. Proceed with the price-checking logic.
        
        // Subcase 2a: Price is the same, perform a standard restock.
        if (newUnitPrice === originalUnitPrice) {
          await inventoryAPI.restock(selectedItem._id, {
            ...restockFormData,
            quantity: restockQuantity,
            unitPrice: newUnitPrice,
          });

          setNotification({
            open: true,
            message: "Inventory restocked successfully",
            severity: "success",
          });
        }
        // Subcase 2b: Price is different, create a new item while keeping the old one.
        else {
          const newItemData = {
            ...selectedItem,
            partNumber: `${selectedItem.partNumber}-NP`, // New part number for "New Price"
            unitPrice: newUnitPrice,
            stock: {
              ...selectedItem.stock,
              quantity: restockQuantity,
              currentQuantity: restockQuantity,
            },
            supplier: {
              ...selectedItem.supplier,
              name: restockFormData.supplier,
            },
          };
          delete newItemData._id;

          // --- FIX: Remove stale timestamps before creating the new item ---
          delete newItemData.createdAt;
          delete newItemData.updatedAt;

          await inventoryAPI.create(newItemData);

          setNotification({
            open: true,
            message: "Price changed. A new inventory item has been created.",
            severity: "info",
          });
        }
      }

      // Common actions after any successful operation
      setRestockDialog(false);
      fetchLowStockAlerts();
      fetchInventory();
      fetchAnalytics();
    } catch (err) {
      console.error("Error in restock process:", err);
      setNotification({
        open: true,
        message:
          err.response?.data?.message || "Failed to process restock request",
        severity: "error",
      });
    }
  };

  // Handle Delete Item
  const handleDeleteItem = async (item) => {
    if (window.confirm(`Are you sure you want to delete ${item.name}?`)) {
      try {
        await inventoryAPI.delete(item._id);
        setNotification({
          open: true,
          message: "Item deleted successfully",
          severity: "success",
        });
        fetchInventory();
        fetchAnalytics();
      } catch (err) {
        console.error("Error deleting item:", err);
        setNotification({
          open: true,
          message: err.response?.data?.message || "Failed to delete item",
          severity: "error",
        });
      }
    }
  };

  //status color
  const getStatusColor = (status) => {
    switch (status) {
      case "Active":
        return "success";
      case "Out of Stock":
        return "error";
      case "Discontinued":
        return "warning";
      case "Backordered":
        return "info";
      default:
        return "default";
    }
  };

  //stock status
  const getStockStatusColor = (item) => {
    if (item.stock.currentQuantity === 0) return "error";
    if (item.stock.currentQuantity <= 10) return "warning";
    return "success";
  };

  const getStockStatusText = (item) => {
    if (item.stock.currentQuantity === 0) return "Out of Stock";
    if (item.stock.currentQuantity <= 10) return "Low Stock";
    return "In Stock";
  };

  // Menu handlers
  const handleMenuClick = (event, item) => {
    setAnchorEl(event.currentTarget); // Use a new state to avoid conflict
    setMenuItem(item);
  };

  const handleMenuClose = () => {
    setAnchorEl(null); // Close the menu by setting the anchor to null
    setMenuItem(null);
  };

  const handleFormChange = (field, value) => {
    if (field.includes(".")) {
      const parts = field.split(".");
      if (parts.length === 2) {
        const [parent, child] = parts;
        setFormData((prev) => ({
          ...prev,
          [parent]: {
            ...prev[parent],
            [child]: value,
          },
        }));
      }
    } else {
      setFormData((prev) => ({
        ...prev,
        [field]: value,
      }));
    }
  };

  // Analytics data for charts
  const categoryData =
    analytics?.categoryAnalytics.map((item) => ({
      name: item._id,
      value: item.totalValue,
      items: item.totalItems,
    })) || [];

  const statCards = [
    {
      title: "Total Items",
      value: analytics?.overallStats.totalItems || 0,
      icon: <Inventory />,
      color: "#3f51b5",
      change: "+5 this week",
    },
    {
      title: "Total Value",
      value: analytics?.overallStats.totalValue || 0,
      icon: <AttachMoney />,
      color: "#4caf50",
      prefix: "LKR ",
      change: "+12% this month",
    },
    {
      title: "Low Stock Items",
      value: analytics?.overallStats.lowStockCount - analytics?.overallStats.outOfStockCount || 0,
      icon: <Warning />,
      color: "#ff9800",
      change: `${analytics?.overallStats.lowStockCount - analytics?.overallStats.outOfStockCount || 0} need attention`,
    },
    {
      title: "Out of Stock",
      value: analytics?.overallStats.outOfStockCount || 0,
      icon: <Remove />,
      color: "#f44336",
      change: "Immediate action required",
    },
  ];

  const TabPanel = ({ children, value, index }) => (
    <div hidden={value !== index}>
      {value === index && <Box sx={{ pt: 3 }}>{children}</Box>}
    </div>
  );

  if (loading && inventory.length === 0) {
    return (
      <DashboardLayout title="Inventory Management">
        <Box
          display="flex"
          justifyContent="center"
          alignItems="center"
          height="400px"
        >
          <CircularProgress />
        </Box>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="Inventory Management">
      {/* Header */}
      <Box mb={4}>
        <Box
          display="flex"
          justifyContent="space-between"
          alignItems="flex-start"
          mb={2}
        >
          <Box>
            <Typography variant="h4" fontWeight={700} gutterBottom>
              Inventory Management 📦
            </Typography>
            <Typography variant="body1" color="text.secondary">
              Manage your spare parts and inventory with real-time tracking.
            </Typography>
          </Box>
          <Button
            variant="contained"
            startIcon={<Add />}
            onClick={handleCreateItem}
            sx={{ borderRadius: 2 }}
          >
            Add New Item
          </Button>
        </Box>
      </Box>

      {/* Tabs */}
      <Box sx={{ borderBottom: 1, borderColor: "divider", mb: 3 }}>
        <Tabs
          value={currentTab}
          onChange={(e, newValue) => setCurrentTab(newValue)}
        >
          <Tab label="Inventory Items" />
          <Tab label="Analytics" />
          <Tab label="Low Stock Items" />
        </Tabs>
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
              <Card sx={{ borderRadius: 3, height: "100%" }}>
                <CardContent sx={{ p: 3 }}>
                  <Box
                    display="flex"
                    alignItems="center"
                    justifyContent="space-between"
                    mb={2}
                  >
                    <Box
                      sx={{
                        p: 1.5,
                        borderRadius: 2,
                        backgroundColor: `${card.color}20`,
                        color: card.color,
                      }}
                    >
                      {card.icon}
                    </Box>
                  </Box>
                  <Typography variant="h4" fontWeight={700} gutterBottom>
                    {card.prefix}
                    <CountUp end={card.value} duration={2} separator="," />
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {card.title}
                  </Typography>
                  <Typography
                    variant="caption"
                    color={card.color}
                    fontWeight={600}
                  >
                    {card.change}
                  </Typography>
                </CardContent>
              </Card>
            </motion.div>
          </Grid>
        ))}
      </Grid>

      {/* Tab Panels - Inventory Items */}
      {currentTab === 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          {/* Filters */}
          <Box mb={3}>
            <Grid container spacing={2}>
              <Grid item xs={12} md={4}>
                <TextField
                  fullWidth
                  placeholder="Search inventory..."
                  value={searchTerm}
                  onChange={(e) => handleSearch(e.target.value)}
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <Search />
                      </InputAdornment>
                    ),
                  }}
                />
              </Grid>
              <Grid item xs={12} md={3}>
                <FormControl fullWidth>
                  <InputLabel>Category</InputLabel>
                  <Select
                    value={categoryFilter}
                    label="Category"
                    onChange={(e) => handleCategoryFilter(e.target.value)}
                  >
                    <MenuItem value="">All Categories</MenuItem>
                    {categories.map((category) => (
                      <MenuItem key={category} value={category}>
                        {category}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} md={3}>
                <FormControl fullWidth>
                  <InputLabel>Status</InputLabel>
                  <Select
                    value={statusFilter}
                    label="Status"
                    onChange={(e) => handleStatusFilter(e.target.value)}
                  >
                    <MenuItem value="">All Status</MenuItem>
                    <MenuItem value="Active">Active</MenuItem>
                    <MenuItem value="Out of Stock">Out of Stock</MenuItem>
                    <MenuItem value="Discontinued">Discontinued</MenuItem>
                    <MenuItem value="Backordered">Backordered</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} md={2}>
                <Button
                  fullWidth
                  variant="outlined"
                  startIcon={<FilterList />}
                  sx={{ height: "56px" }}
                  onClick={() => {
                    setSearchTerm("");
                    setCategoryFilter("");
                    setStatusFilter("");
                    fetchInventory("");
                  }}
                >
                  Clear
                </Button>
              </Grid>
            </Grid>
          </Box>
          {/*  Inventory Table */}
          <Card sx={{ borderRadius: 3 }}>
            <CardContent sx={{ p: 0 }}>
              <TableContainer>
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell>Part Number</TableCell>
                      <TableCell>Name</TableCell>
                      <TableCell>Category</TableCell>
                      <TableCell>Stock</TableCell>
                      <TableCell>Unit Price</TableCell>
                      <TableCell>Total Value</TableCell>
                      <TableCell>Status</TableCell>
                      <TableCell>Actions</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {filteredInventory.map((item) => (
                      <TableRow key={item._id} hover>
                        <TableCell>
                          <Typography variant="subtitle2" fontWeight={600}>
                            {item.partNumber}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2" fontWeight={500}>
                            {item.name}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {item.manufacturer}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Chip
                            label={item.category}
                            size="small"
                            variant="outlined"
                          />
                        </TableCell>
                        <TableCell>
                          <Box>
                            <Typography variant="body2" fontWeight={600}>
                              {item.stock.currentQuantity}/{item.stock.quantity}{" "}
                              {item.stock.unit}
                            </Typography>
                            <Chip
                              label={getStockStatusText(item)}
                              size="small"
                              color={getStockStatusColor(item)}
                              variant="outlined"
                            />
                          </Box>
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2">
                            {item.currency}{" "}
                            {(item.unitPrice ?? 0).toLocaleString()}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2" fontWeight={600}>
                            {item.currency}{" "}
                            {(
                              (item.stock?.currentQuantity ?? 0) *
                              (item.unitPrice ?? 0)
                            ).toLocaleString()}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Chip
                            label={item.status}
                            size="small"
                            color={getStatusColor(item.status)}
                          />
                        </TableCell>
                        <TableCell>
                          <IconButton
                            size="small"
                            onClick={(e) => handleMenuClick(e, item)}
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
        </motion.div>
      )}

      <TabPanel value={currentTab} index={0}></TabPanel>

      {/* Tab Panels - Analytics */}
      <TabPanel value={currentTab} index={1}>
        <Grid container spacing={3}>
          {/* Category Distribution */}
          <Grid item xs={12} md={6}>
            <Card sx={{ borderRadius: 3, height: "400px" }}>
              <CardContent sx={{ p: 3, height: "100%" }}>
                <Typography variant="h6" fontWeight={600} mb={3}>
                  Value by Category
                </Typography>
                <ResponsiveContainer width="100%" height="85%">
                  <PieChart>
                    <Pie
                      data={categoryData}
                      cx="50%"
                      cy="50%"
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="value"
                      label={({ name, percent }) =>
                        `${name} ${(percent * 100).toFixed(0)}%`
                      }
                    >
                      {categoryData.map((entry, index) => (
                        <Cell
                          key={`cell-${index}`}
                          fill={`hsl(${index * 45}, 70%, 50%)`}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value) => [
                        `LKR ${value.toLocaleString()}`,
                        "Value",
                      ]}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </Grid>

          {/* Top Categories by Item Count */}
          <Grid item xs={12} md={6}>
            <Card sx={{ borderRadius: 3, height: "400px" }}>
              <CardContent sx={{ p: 3, height: "100%" }}>
                <Typography variant="h6" fontWeight={600} mb={3}>
                  Items by Category
                </Typography>
                <ResponsiveContainer width="100%" height="85%">
                  <BarChart data={categoryData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis
                      dataKey="name"
                      angle={-45}
                      textAnchor="end"
                      height={100}
                    />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="items" fill="#3f51b5" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      </TabPanel>

      {/* Tab Panels - Low Stock Items */}
      <TabPanel value={currentTab} index={2}>
        <Card sx={{ borderRadius: 3 }}>
          <CardContent>
            <Typography variant="h6" fontWeight={600} mb={3}>
              Low Stock Alerts
            </Typography>
            {lowStockAlerts.length === 0 ? (
              <Box textAlign="center" py={4}>
                <Typography variant="body1" color="text.secondary">
                  No low stock items at the moment.
                </Typography>
              </Box>
            ) : (
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Part Number</TableCell>
                    <TableCell>Name</TableCell>
                    <TableCell>Current Stock</TableCell>
                    <TableCell>Unit</TableCell>
                    <TableCell>Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {lowStockAlerts.map((item) => (
                    <TableRow key={item._id}>
                      <TableCell>{item.partNumber}</TableCell>
                      <TableCell>{item.name}</TableCell>
                      <TableCell>
                        <Chip
                          label={`${item.stock.currentQuantity} ${item.stock.unit}`}
                          size="small"
                          color="warning"
                        />
                      </TableCell>
                      <TableCell>
                        {item.stock.minQuantity} {item.stock.unit}
                      </TableCell>
                      <TableCell>
                        <Button
                          size="small"
                          variant="contained"
                          startIcon={<AddShoppingCart />}
                          onClick={() => handleRestockItem(item)}
                        >
                          Restock
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </TabPanel>

      {/* Menu for item actions */}
      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={handleMenuClose}
      >
        <MenuItemComponent
          onClick={() => {
            handleMenuClose();
            handleViewItem(menuItem);
          }}
        >
          <Visibility sx={{ mr: 1 }} /> View Details
        </MenuItemComponent>
        <MenuItemComponent
          onClick={() => {
            handleMenuClose();
            handleEditItem(menuItem);
          }}
        >
          <Edit sx={{ mr: 1 }} /> Update
        </MenuItemComponent>
        <MenuItemComponent
          onClick={() => {
            handleMenuClose();
            handleUseItem(menuItem);
          }}
        >
          <Remove sx={{ mr: 1 }} /> Use Inventory
        </MenuItemComponent>
        <MenuItemComponent
          onClick={() => {
            handleMenuClose();
            handleRestockItem(menuItem);
          }}
        >
          <AddShoppingCart sx={{ mr: 1 }} /> Restock
        </MenuItemComponent>
        <MenuItemComponent
          onClick={() => {
            handleMenuClose();
            handleDeleteItem(menuItem);
          }}
          sx={{ color: "error.main" }}
        >
          <Delete sx={{ mr: 1 }} /> Delete
        </MenuItemComponent>
      </Menu>

      {/* Create Item Dialog  */}
      <Dialog
        open={openCreateDialog}
        onClose={() => setOpenCreateDialog(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>Add New Inventory Item</DialogTitle>
        <DialogContent>
          <Grid container spacing={2} sx={{ mt: 1 }}>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Name"
                value={formData.name}
                onChange={(e) => handleFormChange("name", e.target.value)}
                required
              />
            </Grid>

            <Grid item xs={12} md={6}>
              <FormControl fullWidth required>
                <InputLabel>Category</InputLabel>
                <Select
                  value={formData.category}
                  label="Category"
                  onChange={(e) => handleFormChange("category", e.target.value)}
                >
                  {categories.map((category) => (
                    <MenuItem key={category} value={category}>
                      {category}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>

            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label="Manufacturer"
                value={formData.manufacturer}
                onChange={(e) =>
                  handleFormChange("manufacturer", e.target.value)
                }
              />
            </Grid>

            <Grid item xs={12} md={4}>
              <TextField
                fullWidth
                label="Unit Price"
                type="number"
                value={formData.unitPrice}
                onChange={(e) => handleFormChange("unitPrice", e.target.value)}
                required
              />
            </Grid>

            <Grid item xs={12} md={4}>
              <TextField
                fullWidth
                label="Quantity"
                type="number"
                value={formData.stock.quantity}
                onChange={(e) =>
                  handleFormChange("stock.quantity", e.target.value)
                }
                required
              />
            </Grid>

            <Grid item xs={12} md={4}>
              <FormControl fullWidth>
                <InputLabel>Unit</InputLabel>
                <Select
                  value={formData.stock.unit}
                  label="Unit"
                  onChange={(e) =>
                    handleFormChange("stock.unit", e.target.value)
                  }
                >
                  {units.map((unit) => (
                    <MenuItem key={unit} value={unit}>
                      {unit}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>

            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label="Supplier Name"
                value={formData.supplier.name}
                onChange={(e) => {
                  if (/^[A-Za-z\s.&'-]*$/.test(e.target.value)) {
                    handleFormChange("supplier.name", e.target.value)
                  }
                }}
              />
            </Grid>
             <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label="Supplier Phone"
                type="tel"
                value={formData.supplier.phone}
                onChange={(e) => {
                  if (/^[0-9+]{0,13}$/.test(e.target.value)) {
                    handleFormChange("supplier.phone", e.target.value);
                  }
                }}
              />
            </Grid>
            <Grid item xs={12} md={6}>
              <Button
                onClick={() => setShowMoreDetails((prev) => !prev)}
                endIcon={showMoreDetails ? <ExpandLess /> : <ExpandMore />}
                sx={{ mt: 1, mb: 1 }}
              >
                More Details
              </Button>
            </Grid>
            <Grid item xs={12}>
              <Collapse in={showMoreDetails}>
                <Grid container spacing={2}>
                  {" "}
                  <Grid item xs={12} md={4}>
                    <TextField
                      fullWidth
                      label="Barcode"
                      value={formData.barcodes[0]}
                      onChange={(e) =>
                        handleFormChange("barcodes", [e.target.value])
                      }
                    />
                  </Grid>
                  <Grid item xs={12} md={4}>
                    <TextField
                      fullWidth
                      label="Warehouse"
                      value={formData.location.warehouse}
                      onChange={(e) =>
                        handleFormChange("location.warehouse", e.target.value)
                      }
                    />
                  </Grid>
                  <Grid item xs={12} md={4}>
                    <TextField
                      fullWidth
                      label="Section"
                      value={formData.location.section}
                      onChange={(e) =>
                        handleFormChange("location.section", e.target.value)
                      }
                    />
                  </Grid>
                  {/* add section, shelf, bin, etc. */}
                </Grid>
              </Collapse>
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenCreateDialog(false)}>Cancel</Button>
          <Button onClick={handleCreateInventory} variant="contained">
            Create
          </Button>
        </DialogActions>
      </Dialog>

      {/* Edit Item Dialog  */}
      <Dialog
        open={openEditDialog}
        onClose={() => setOpenEditDialog(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>Update Inventory Item</DialogTitle>
        <DialogContent>
          <Grid container spacing={2} sx={{ mt: 1 }}>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Name"
                value={formData.name}
                onChange={(e) => handleFormChange("name", e.target.value)}
                required
              />
            </Grid>

            <Grid item xs={12} md={6}>
              <FormControl fullWidth required>
                <InputLabel>Category</InputLabel>
                <Select
                  value={formData.category}
                  label="Category"
                  onChange={(e) => handleFormChange("category", e.target.value)}
                >
                  {categories.map((category) => (
                    <MenuItem key={category} value={category}>
                      {category}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>

            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label="Manufacturer"
                value={formData.manufacturer}
                onChange={(e) =>
                  handleFormChange("manufacturer", e.target.value)
                }
              />
            </Grid>

            <Grid item xs={12} md={4}>
              <TextField
                fullWidth
                label="Unit Price"
                type="number"
                value={formData.unitPrice}
                onChange={(e) => handleFormChange("unitPrice", e.target.value)}
                required
              />
            </Grid>

            <Grid item xs={12} md={4}>
              <TextField
                fullWidth
                label="Current Quantity"
                type="number"
                value={formData.stock.currentQuantity}
                onChange={(e) =>
                  handleFormChange("stock.currentQuantity", e.target.value)
                }
                required
              />
            </Grid>

            <Grid item xs={12} md={4}>
              <TextField
                fullWidth
                label="Quantity"
                type="number"
                value={formData.stock.quantity}
                onChange={(e) =>
                  handleFormChange("stock.quantity", e.target.value)
                }
                required
              />
            </Grid>

            <Grid item xs={12} md={4}>
              <FormControl fullWidth>
                <InputLabel>Unit</InputLabel>
                <Select
                  value={formData.stock.unit}
                  label="Unit"
                  onChange={(e) =>
                    handleFormChange("stock.unit", e.target.value)
                  }
                >
                  {units.map((unit) => (
                    <MenuItem key={unit} value={unit}>
                      {unit}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} md={8}></Grid>

            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label="Supplier Name"
                value={formData.supplier.name}
                onChange={(e) => {
                  if (/^[A-Za-z\s.&'-]*$/.test(e.target.value)) {
                    handleFormChange("supplier.name", e.target.value);
                  }
                }}
              />
            </Grid>
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label="Supplier Phone"
                type="tel"
                value={formData.supplier.phone}
                onChange={(e) => {
                  if (/^[0-9+]{0,13}$/.test(e.target.value)) {
                    handleFormChange("supplier.phone", e.target.value);
                  }
                }}
              />
            </Grid>
            <Grid item xs={12} md={6}>
              <Button
                onClick={() => setShowMoreDetails((prev) => !prev)}
                endIcon={showMoreDetails ? <ExpandLess /> : <ExpandMore />}
                sx={{ mt: 1, mb: 1 }}
              >
                More Details
              </Button>
            </Grid>
            <Grid item xs={12}>
              <Collapse in={showMoreDetails}>
                <Grid container spacing={2}>
                  {" "}
                  <Grid item xs={12} md={4}>
                    <TextField
                      fullWidth
                      label="Barcode"
                      value={formData.barcodes[0]}
                      onChange={(e) =>
                        handleFormChange("barcodes", [e.target.value])
                      }
                    />
                  </Grid>
                  <Grid item xs={12} md={4}>
                    <TextField
                      fullWidth
                      label="Warehouse"
                      value={formData.location.warehouse}
                      onChange={(e) =>
                        handleFormChange("location.warehouse", e.target.value)
                      }
                    />
                  </Grid>
                  <Grid item xs={12} md={4}>
                    <TextField
                      fullWidth
                      label="Section"
                      value={formData.location.section}
                      onChange={(e) =>
                        handleFormChange("location.section", e.target.value)
                      }
                    />
                  </Grid>
                  {/* add section, shelf, bin, etc. */}
                </Grid>
              </Collapse>
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenEditDialog(false)}>Cancel</Button>
          <Button onClick={handleEditInventory} variant="contained">
            Update
          </Button>
        </DialogActions>
      </Dialog>

      {/* View Item Dialog  */}
      <Dialog
        open={viewDialog}
        onClose={() => setViewDialog(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>Item Details</DialogTitle>
        <DialogContent>
          {selectedItem && (
            <Grid container spacing={3} sx={{ mt: 1 }}>
              {/* Basic Information */}
              <Grid item xs={12}>
                <Typography variant="h6" gutterBottom>
                  Item Information
                </Typography>
              </Grid>
              <Grid item xs={6}>
                <Typography variant="subtitle2" color="text.secondary">
                  Part Number
                </Typography>
                <Typography variant="body1">
                  {selectedItem.partNumber}
                </Typography>
              </Grid>
              <Grid item xs={6}>
                <Typography variant="subtitle2" color="text.secondary">
                  Name
                </Typography>
                <Typography variant="body1">{selectedItem.name}</Typography>
              </Grid>
              <Grid item xs={6}>
                <Typography variant="subtitle2" color="text.secondary">
                  Brand
                </Typography>
                <Typography variant="body1">
                  {selectedItem.manufacturer}
                </Typography>
              </Grid>
              <Grid item xs={6}>
                <Typography variant="subtitle2" color="text.secondary">
                  Category
                </Typography>
                <Typography variant="body1">{selectedItem.category}</Typography>
              </Grid>
              <Grid item xs={6}></Grid>

              {/* Stock Information */}
              <Grid item xs={12}>
                <Typography variant="h6" gutterBottom>
                  Stock Information
                </Typography>
              </Grid>
              <Grid item xs={4}>
                <Typography variant="subtitle2" color="text.secondary">
                  Total Quantity
                </Typography>
                <Chip
                  label={`${selectedItem.stock?.quantity || 0} ${
                    selectedItem.stock?.unit || ""
                  }`}
                />
              </Grid>
              <Grid item xs={4}>
                <Typography variant="subtitle2" color="text.secondary">
                  Current Quantity
                </Typography>
                <Chip
                  label={`${selectedItem.stock?.currentQuantity || 0} ${
                    selectedItem.stock?.unit || ""
                  }`}
                  /*color={
                  (selectedItem.stock?.currentQuantity || 0) > 0
                    ? "success"
                    : "error"
                }*/
                  //size="small"
                />
              </Grid>
              <Grid item xs={4}>
                <Typography variant="subtitle2" color="text.secondary">
                  Unit
                </Typography>
                <Typography variant="body1">
                  {selectedItem.stock?.unit}
                </Typography>
              </Grid>

              {/* Pricing Information */}
              <Grid item xs={12}>
                <Typography variant="h6" gutterBottom>
                  Pricing Information
                </Typography>
              </Grid>
              <Grid item xs={6}>
                <Typography variant="subtitle2" color="text.secondary">
                  Unit Price
                </Typography>
                <Typography variant="body1">
                  LKR {selectedItem.unitPrice?.toLocaleString()}
                </Typography>
              </Grid>
              <Grid item xs={6}>
                <Typography variant="subtitle2" color="text.secondary">
                  Total Price
                </Typography>
                <Typography variant="body1">
                  LKR{" "}
                  {selectedItem.unitPrice *
                    (selectedItem.stock?.currentQuantity || 0).toLocaleString()}
                </Typography>
              </Grid>

              {/* Supplier Information */}
              <Grid item xs={12}>
                <Typography variant="h6" gutterBottom>
                  Supplier Information
                </Typography>
              </Grid>
              <Grid item xs={6}>
                <Typography variant="subtitle2" color="text.secondary">
                  Supplier Name
                </Typography>
                <Typography variant="body1">
                  {selectedItem.supplier?.name}
                </Typography>
              </Grid>
              <Grid item xs={6}>
                <Typography variant="subtitle2" color="text.secondary">
                  Supplier Contact
                </Typography>
                <Typography variant="body1">
                  {selectedItem.supplier?.phone}
                </Typography>
              </Grid>

              {/*Additional Infromation*/}
              <Grid item xs={12}>
                <Typography variant="h6" gutterBottom>
                  Additional Infromation
                </Typography>
              </Grid>
              <Grid item xs={4}>
                <Typography variant="subtitle2" color="text.secondary">
                  Barcode
                </Typography>
                <Typography variant="body1">{selectedItem.barcodes}</Typography>
              </Grid>
              <Grid item xs={4}>
                <Typography variant="subtitle2" color="text.secondary">
                  Warehouse
                </Typography>
                <Typography variant="body1">
                  {selectedItem.location?.warehouse}
                </Typography>
              </Grid>
              <Grid item xs={4}>
                <Typography variant="subtitle2" color="text.secondary">
                  Section
                </Typography>
                <Typography variant="body1">
                  {selectedItem.location?.section}
                </Typography>
              </Grid>
            </Grid>
          )}
        </DialogContent>
        <DialogActions>
          <Button
            onClick={() => generateItemPDF(selectedItem)}
            startIcon={<PictureAsPdf />}
            color="primary"
          >
            Download PDF
          </Button>
          <Button onClick={() => setViewDialog(false)}>Close</Button>
          <Button
            onClick={() => {
              setViewDialog(false);
              handleEditItem(selectedItem);
            }}
            variant="contained"
          >
            Edit Item
          </Button>
        </DialogActions>
      </Dialog>

      {/* Use Inventory Dialog  */}
      <Dialog
        open={useDialog}
        onClose={() => setUseDialog(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>Use Inventory - {selectedItem?.name}</DialogTitle>
        <DialogContent>
          <Box sx={{ pt: 2 }}>
            <TextField
              fullWidth
              label="Quantity to Use"
              type="number"
              value={useFormData.quantity}
              onChange={(e) =>
                setUseFormData((prev) => ({
                  ...prev,
                  quantity: e.target.value,
                }))
              }
              sx={{ mb: 2 }}
              inputProps={{ max: selectedItem?.stock.currentQuantity }}
              helperText={`Available: ${selectedItem?.stock.currentQuantity} ${selectedItem?.stock.unit}`}
            />
            <TextField
              fullWidth
              label="Job Number"
              value={useFormData.jobNumber}
              onChange={(e) =>
                setUseFormData((prev) => ({
                  ...prev,
                  jobNumber: e.target.value,
                }))
              }
              sx={{ mb: 2 }}
            />
            <TextField
              fullWidth
              label="Used By"
              value={useFormData.usedBy}
              onChange={(e) => {
                if (/^[A-Za-z\s]*$/.test(e.target.value)) {
                  setUseFormData((prev) => ({ ...prev, usedBy: e.target.value }));
                }
              }}
              sx={{ mb: 2 }}
            />
            <TextField
              fullWidth
              label="Reason"
              value={useFormData.reason}
              onChange={(e) =>
                setUseFormData((prev) => ({ ...prev, reason: e.target.value }))
              }
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setUseDialog(false)}>Cancel</Button>
          <Button onClick={handleUseInventory} variant="contained">
            Use Inventory
          </Button>
        </DialogActions>
      </Dialog>

      {/* Restock Dialog  */}
      <Dialog
        open={restockDialog}
        onClose={() => setRestockDialog(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>Restock Inventory - {selectedItem?.name}</DialogTitle>
        <DialogContent>
          <Box sx={{ pt: 2 }}>
            <TextField
              fullWidth
              label="Quantity to Add"
              type="number"
              value={restockFormData.quantity}
              onChange={(e) =>
                setRestockFormData((prev) => ({
                  ...prev,
                  quantity: e.target.value,
                }))
              }
              sx={{ mb: 2 }}
            />
            <TextField
              fullWidth
              label="Unit Price"
              type="number"
              value={restockFormData.unitPrice}
              onChange={(e) =>
                setRestockFormData((prev) => ({
                  ...prev,
                  unitPrice: e.target.value,
                }))
              }
              sx={{ mb: 2 }}
            />
            <TextField
              fullWidth
              label="Supplier"
              value={restockFormData.supplier}
              onChange={(e) => {
                if (/^[A-Za-z\s.&'-]*$/.test(e.target.value)) {
                  setRestockFormData((prev) => ({
                    ...prev,
                    supplier: e.target.value,
                  }));
                }
              }}
              sx={{ mb: 2 }}
            />
            <TextField
              fullWidth
              label="Invoice Number"
              value={restockFormData.invoiceNumber}
              onChange={(e) =>
                setRestockFormData((prev) => ({
                  ...prev,
                  invoiceNumber: e.target.value,
                }))
              }
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setRestockDialog(false)}>Cancel</Button>
          <Button onClick={handleRestockInventory} variant="contained">
            Restock
          </Button>
        </DialogActions>
      </Dialog>

      {/* Notification Snackbar */}
      <Snackbar
        open={notification.open}
        onClick={() => setCurrentTab(2)}
        autoHideDuration={6000}
        onClose={() =>
          setNotification({ open: false, message: "", severity: "success" })
        }
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
      >
        <Alert
          onClose={() =>
            setNotification({ open: false, message: "", severity: "success" })
          }
          severity={notification.severity}
          sx={{ width: "100%" }}
        >
          {notification.message}
        </Alert>
      </Snackbar>
    </DashboardLayout>
  );
};

export default InventoryPage;
