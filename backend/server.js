const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, ".env") });

// Import routes
const authRoutes = require("./routes/auth");
const userRoutes = require("./routes/users");
const jobRoutes = require("./routes/jobs");
const appointmentRoutes = require("./routes/appointments");
const employeeRoutes = require("./routes/employees");
const dashboardRoutes = require("./routes/dashboard");
const emailRoutes = require("./routes/emails");
const paymentRoutes = require("./routes/payments");
const billingDashboardRoutes = require("./routes/billingDashboard");
const vehicleRoutes = require("./routes/vehicles");
const inventoryRoutes = require("./routes/inventory");
const feedbackRoutes = require("./routes/feedback");
const contactRoutes = require("./routes/contacts");
const newsletterRoutes = require("./routes/newsletter");

const app = express();

// Trust proxy settings (for rate limiting and real IP detection)
app.set("trust proxy", 1);

// Security middleware
app.use(helmet());

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 1000, // limit each IP to 1000 requests per windowMs
  standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
  legacyHeaders: false, // Disable the `X-RateLimit-*` headers
  skip: (req) => {
    // Skip rate limiting for health check endpoint
    return req.path === "/api/health";
  },
  handler: (req, res) => {
    res.status(429).json({
      error: "Too many requests",
      message: "Please try again later",
      retryAfter: Math.round(15 * 60), // 15 minutes in seconds
    });
  },
});
app.use(limiter);

// Middleware
const allowedOrigins =
  process.env.NODE_ENV === "production"
    ? [process.env.FRONTEND_URL, "https://your-frontend-url.onrender.com"]
    : ["http://localhost:3000", "http://localhost:3001"];

app.use(
  cors({
    origin: function (origin, callback) {
      // Allow requests with no origin (like mobile apps or curl requests)
      if (!origin) return callback(null, true);

      if (
        allowedOrigins.indexOf(origin) !== -1 ||
        process.env.NODE_ENV !== "production"
      ) {
        callback(null, true);
      } else {
        callback(new Error("Not allowed by CORS"));
      }
    },
    credentials: true,
  })
);

app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/jobs", jobRoutes);
app.use("/api/appointments", appointmentRoutes);
app.use("/api/employees", employeeRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/emails", emailRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/billing-dashboard", billingDashboardRoutes);
app.use("/api/vehicles", vehicleRoutes);
app.use("/api/inventory", inventoryRoutes);
app.use("/api/feedback", feedbackRoutes);
app.use("/api/contacts", contactRoutes);
app.use("/api/newsletter", newsletterRoutes);

// Health check endpoint
app.get("/api/health", (req, res) => {
  res.status(200).json({
    status: "OK",
    timestamp: new Date().toISOString(),
    service: "Millanium Werksatt API",
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    message: "Something went wrong!",
    error: process.env.NODE_ENV === "development" ? err.message : {},
  });
});

// 404 handler
app.use("*", (req, res) => {
  console.warn(`Unhandled route: ${req.method} ${req.originalUrl}`);
  res.status(404).json({ message: "Route not found" });
});

// Connect to MongoDB
mongoose
  .connect(process.env.MONGODB_URI)
  .then(() => {
    console.log("Connected to MongoDB Atlas");
    console.log("Database:", mongoose.connection.name);

    // Initialize email service after database connection
    try {
      const emailService = require("./services/EmailService");
      console.log("Email service is ready to send messages");
    } catch (error) {
      console.warn("Email service initialization warning:", error.message);
    }

    // Start invoice scheduler
    try {
      const invoiceScheduler = require("./services/InvoiceScheduler");
      invoiceScheduler.start();
    } catch (error) {
      console.warn("Invoice scheduler initialization warning:", error.message);
    }
  })
  .catch((error) => {
    console.error("MongoDB connection error:", error);
    process.exit(1);
  });

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`🚗 Millanium Werksatt Server is running on port ${PORT}`);
  console.log(`Environment: ${process.env.NODE_ENV}`);
});
