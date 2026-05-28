import React, { useState } from "react";
import {
  Box,
  Drawer,
  AppBar,
  Toolbar,
  List,
  Typography,
  Divider,
  IconButton,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Avatar,
  Menu,
  MenuItem,
  useTheme,
  useMediaQuery,
  Collapse,
  Button,
} from "@mui/material";
import {
  Menu as MenuIcon,
  Dashboard,
  Build,
  People,
  Person,
  Schedule,
  AccountCircle,
  Logout,
  Settings,
  DirectionsCar,
  ExpandLess,
  ExpandMore,
  Work,
  Assessment,
  Assignment,
  Home,
  RateReview,
  ContactMail,
  Email,
  Receipt,
} from "@mui/icons-material";
import { useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";

const drawerWidth = 280;

const DashboardLayout = ({ children, title = "Dashboard" }) => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("md"));
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuth();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [anchorEl, setAnchorEl] = useState(null);
  const [openMenus, setOpenMenus] = useState({});

  const isAdmin = user?.role === "admin";
  const isEmployee = user?.role === "employee";

  const adminMenuItems = [
    {
      text: "Dashboard",
      icon: <Dashboard />,
      path: "/admin/dashboard",
    },
    {
      text: "Jobs",
      icon: <Build />,
      path: "/admin/jobs",
    },
    {
      text: "Appointments",
      icon: <Schedule />,
      path: "/admin/appointments",
    },
    {
      text: "Customers",
      icon: <People />,
      path: "/admin/customers",
    },
    {
      text: "Vehicles",
      icon: <DirectionsCar />,
      path: "/admin/vehicles",
    },
    {
      text: "Employees",
      icon: <Person />,
      path: "/admin/employees",
    },
    {
      text: "Inventory",
      icon: <Assessment />,
      path: "/admin/inventory",
    },
    {
      text: "Feedback",
      icon: <RateReview />,
      path: "/admin/feedback",
    },
    {
      text: "Contacts",
      icon: <ContactMail />,
      path: "/admin/contacts",
    },
    {
      text: "Newsletter",
      icon: <Email />,
      path: "/admin/newsletter",
    },
    {
      text: "Billing & Invoicing",
      icon: <Receipt />,
      path: "/admin/billing",
    },
  ];

  const employeeMenuItems = [
    {
      text: "Dashboard",
      icon: <Dashboard />,
      path: "/employee/dashboard",
    },
    {
      text: "My Jobs",
      icon: <Assignment />,
      path: "/employee/jobs",
    },
    {
      text: "Profile",
      icon: <Person />,
      path: "/profile",
    },
  ];

  const customerMenuItems = [
    {
      text: "Dashboard",
      icon: <Dashboard />,
      path: "/customer/dashboard",
    },
    {
      text: "My Jobs",
      icon: <Assignment />,
      path: "/customer/jobs",
    },
    {
      text: "Appointments",
      icon: <Schedule />,
      path: "/customer/appointments",
    },
  ];

  const menuItems = isAdmin
    ? adminMenuItems
    : isEmployee
    ? employeeMenuItems
    : customerMenuItems;

  const handleDrawerToggle = () => {
    setMobileOpen(!mobileOpen);
  };

  const handleProfileMenuOpen = (event) => {
    setAnchorEl(event.currentTarget);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
  };

  const handleLogout = () => {
    logout();
    navigate("/");
    handleMenuClose();
  };

  const handleProfile = () => {
    navigate("/profile");
    handleMenuClose();
  };

  const handleMenuClick = (path) => {
    navigate(path);
    if (isMobile) {
      setMobileOpen(false);
    }
  };

  const toggleSubmenu = (key) => {
    setOpenMenus((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const drawer = (
    <Box sx={{ height: "100%", display: "flex", flexDirection: "column" }}>
      {/* Logo */}
      <Box
        sx={{
          p: 3,
          background: "linear-gradient(135deg, #1a1a1a 0%, #333333 100%)",
          color: "white",
        }}
      >
        <Box display="flex" alignItems="center" justifyContent="center" mb={1}>
          <Box
            component="img"
            src="/assets/logo2.png"
            alt="Millanium Werkstatt"
            sx={{
              height: 35,
              width: "auto",
              filter: "brightness(1.1)",
            }}
          />
        </Box>
      </Box>

      {/* Back to Home Button */}
      <Box sx={{ px: 2, py: 1 }}>
        <Button
          fullWidth
          variant="outlined"
          startIcon={<Home />}
          onClick={() => navigate("/")}
          sx={{
            borderColor: "rgba(255, 107, 53, 0.3)",
            color: "#ff6b35",
            textTransform: "none",
            fontWeight: 600,
            borderRadius: 2,
            py: 1,
            "&:hover": {
              borderColor: "#ff6b35",
              backgroundColor: "rgba(255, 107, 53, 0.05)",
            },
          }}
        >
          Back to Home
        </Button>
      </Box>

      {/* Navigation Menu */}
      <List sx={{ flex: 1, px: 1, py: 2 }}>
        {menuItems.map((item) => (
          <ListItem key={item.text} disablePadding sx={{ mb: 0.5 }}>
            <ListItemButton
              onClick={() => handleMenuClick(item.path)}
              selected={location.pathname === item.path}
              sx={{
                borderRadius: 2,
                mx: 1,
                "&.Mui-selected": {
                  backgroundColor: "rgba(255, 107, 53, 0.1)",
                  color: "#ff6b35",
                  "& .MuiListItemIcon-root": {
                    color: "#ff6b35",
                  },
                },
                "&:hover": {
                  backgroundColor: "rgba(0, 0, 0, 0.04)",
                },
              }}
            >
              <ListItemIcon
                sx={{
                  minWidth: 40,
                  color:
                    location.pathname === item.path
                      ? "#ff6b35"
                      : "text.secondary",
                }}
              >
                {item.icon}
              </ListItemIcon>
              <ListItemText
                primary={item.text}
                primaryTypographyProps={{
                  fontWeight: location.pathname === item.path ? 600 : 400,
                }}
              />
            </ListItemButton>
          </ListItem>
        ))}
      </List>

      {/* User Info */}
      <Box sx={{ p: 2, borderTop: "1px solid rgba(0,0,0,0.1)" }}>
        <Box display="flex" alignItems="center" gap={2}>
          <Avatar
            sx={{
              width: 40,
              height: 40,
              bgcolor: "primary.main",
              fontSize: "0.9rem",
            }}
          >
            {user?.firstName?.[0]?.toUpperCase()}
          </Avatar>
          <Box flex={1} minWidth={0}>
            <Typography variant="subtitle2" fontWeight={600} noWrap>
              {user?.firstName} {user?.lastName}
            </Typography>
            <Typography variant="caption" color="text.secondary" noWrap>
              {user?.email}
            </Typography>
          </Box>
        </Box>
      </Box>
    </Box>
  );

  return (
    <Box
      sx={{ display: "flex", minHeight: "100vh", backgroundColor: "#fafafa" }}
    >
      {/* App Bar */}
      <AppBar
        position="fixed"
        sx={{
          width: { md: `calc(100% - ${drawerWidth}px)` },
          ml: { md: `${drawerWidth}px` },
          backgroundColor: "white",
          color: "text.primary",
          boxShadow: "0 2px 10px rgba(0,0,0,0.05)",
          borderBottom: "1px solid rgba(0,0,0,0.1)",
        }}
      >
        <Toolbar>
          <IconButton
            color="inherit"
            edge="start"
            onClick={handleDrawerToggle}
            sx={{ mr: 2, display: { md: "none" } }}
          >
            <MenuIcon />
          </IconButton>

          <Typography
            variant="h6"
            noWrap
            component="div"
            sx={{ flexGrow: 1, fontWeight: 600 }}
          >
            {title}
          </Typography>

          <IconButton onClick={handleProfileMenuOpen} sx={{ p: 0 }}>
            <Avatar
              sx={{
                width: 36,
                height: 36,
                bgcolor: "primary.main",
              }}
            >
              {user?.firstName?.[0]?.toUpperCase()}
            </Avatar>
          </IconButton>

          <Menu
            anchorEl={anchorEl}
            open={Boolean(anchorEl)}
            onClose={handleMenuClose}
            onClick={handleMenuClose}
            PaperProps={{
              elevation: 3,
              sx: {
                overflow: "visible",
                filter: "drop-shadow(0px 2px 8px rgba(0,0,0,0.15))",
                mt: 1.5,
                borderRadius: 2,
                minWidth: 200,
                "&:before": {
                  content: '""',
                  display: "block",
                  position: "absolute",
                  top: 0,
                  right: 14,
                  width: 10,
                  height: 10,
                  bgcolor: "background.paper",
                  transform: "translateY(-50%) rotate(45deg)",
                  zIndex: 0,
                },
              },
            }}
            transformOrigin={{ horizontal: "right", vertical: "top" }}
            anchorOrigin={{ horizontal: "right", vertical: "bottom" }}
          >
            <MenuItem onClick={handleProfile}>
              <Settings sx={{ mr: 2 }} />
              Profile & Settings
            </MenuItem>
            <Divider />
            <MenuItem onClick={handleLogout} sx={{ color: "error.main" }}>
              <Logout sx={{ mr: 2 }} />
              Logout
            </MenuItem>
          </Menu>
        </Toolbar>
      </AppBar>

      {/* Navigation Drawer */}
      <Box
        component="nav"
        sx={{ width: { md: drawerWidth }, flexShrink: { md: 0 } }}
      >
        <Drawer
          variant={isMobile ? "temporary" : "permanent"}
          open={isMobile ? mobileOpen : true}
          onClose={handleDrawerToggle}
          ModalProps={{
            keepMounted: true, // Better open performance on mobile.
          }}
          sx={{
            "& .MuiDrawer-paper": {
              boxSizing: "border-box",
              width: drawerWidth,
              border: "none",
              boxShadow: "2px 0 10px rgba(0,0,0,0.05)",
            },
          }}
        >
          {drawer}
        </Drawer>
      </Box>

      {/* Main Content */}
      <Box
        component="main"
        sx={{
          flexGrow: 1,
          width: { md: `calc(100% - ${drawerWidth}px)` },
          minHeight: "100vh",
        }}
      >
        <Toolbar />
        <Box sx={{ p: 3 }}>{children}</Box>
      </Box>
    </Box>
  );
};

export default DashboardLayout;
