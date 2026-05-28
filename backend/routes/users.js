const express = require("express");
const { body, validationResult } = require("express-validator");
const User = require("../models/User");
const Job = require("../models/Job");
const { protect, admin } = require("../middleware/auth");
const emailService = require("../services/EmailService");

const router = express.Router();

// @desc    Get all users (Admin only)
// @route   GET /api/users
// @access  Private/Admin
router.get("/", protect, admin, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const search = req.query.search || "";
    const role = req.query.role || "";

    const query = {};

    if (search) {
      query.$or = [
        { firstName: { $regex: search, $options: "i" } },
        { lastName: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
        { phone: { $regex: search, $options: "i" } },
      ];
    }

    if (role) {
      query.role = role;
    }

    const users = await User.find(query)
      .select("-password")
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await User.countDocuments(query);

    res.json({
      users,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error fetching users" });
  }
});

// @desc    Get all customers (Admin only)
// @route   GET /api/users/customers
// @access  Private/Admin
router.get("/customers", protect, admin, async (req, res) => {
  try {
    const search = req.query.search || "";

    const query = { role: "customer" };

    if (search) {
      query.$or = [
        { firstName: { $regex: search, $options: "i" } },
        { lastName: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
        { phone: { $regex: search, $options: "i" } },
      ];
    }

    const customers = await User.find(query)
      .select("-password")
      .sort({ createdAt: -1 });

    // Aggregate job statistics for each customer
    const mongoose = require("mongoose");
    const customersWithStats = await Promise.all(
      customers.map(async (customer) => {
        const customerObj = customer.toObject();
        const customerId = new mongoose.Types.ObjectId(customer._id);

        // Get total jobs count
        const totalJobs = await Job.countDocuments({ customer: customerId });

        // Get active jobs count (not Completed, Delivered, or Cancelled)
        const activeJobs = await Job.countDocuments({
          customer: customerId,
          status: { $nin: ["Completed", "Delivered", "Cancelled"] },
        });

        // Get total spent (sum of completed jobs)
        const spendingResult = await Job.aggregate([
          {
            $match: {
              customer: customerId,
              status: { $in: ["Completed", "Delivered"] },
            },
          },
          {
            $group: {
              _id: null,
              total: { $sum: "$actualCost.total" },
            },
          },
        ]);

        const totalSpent =
          spendingResult.length > 0 ? spendingResult[0].total : 0;

        // Get last visit (most recent job creation date)
        const lastJob = await Job.findOne({ customer: customerId })
          .sort({ createdAt: -1 })
          .select("createdAt");

        return {
          ...customerObj,
          totalJobs,
          activeJobs,
          totalSpent,
          lastVisit: lastJob ? lastJob.createdAt : null,
        };
      })
    );

    res.json(customersWithStats);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error fetching customers" });
  }
});

// @desc    Get customer's vehicles (Admin only)
// @route   GET /api/users/customers/:id/vehicles
// @access  Private/Admin
router.get("/customers/:id/vehicles", protect, admin, async (req, res) => {
  try {
    console.log("=== GET CUSTOMER VEHICLES REQUEST ===");
    console.log("Customer ID:", req.params.id);

    const customer = await User.findById(req.params.id).select(
      "vehicles firstName lastName email role"
    );

    if (!customer) {
      console.log("Customer not found");
      return res.status(404).json({ message: "Customer not found" });
    }

    console.log("Customer found:", customer.firstName, customer.lastName);
    console.log("Customer role:", customer.role);
    console.log(
      "Customer vehicles count:",
      customer.vehicles ? customer.vehicles.length : 0
    );

    // More lenient role check - accept both 'customer' and users without explicit role (legacy users)
    if (customer.role && customer.role !== "customer") {
      console.log("User is not a customer, role:", customer.role);
      return res.status(400).json({ message: "User is not a customer" });
    }

    res.json({
      customer: {
        id: customer._id,
        firstName: customer.firstName,
        lastName: customer.lastName,
        email: customer.email,
      },
      vehicles: customer.vehicles || [],
    });
  } catch (error) {
    console.error("Error fetching customer vehicles:", error);
    res
      .status(500)
      .json({ message: "Server error fetching customer vehicles" });
  }
});

// @desc    Add vehicle to a specific customer (Admin only)
// @route   POST /api/users/customers/:id/vehicles
// @access  Private/Admin
router.post(
  "/customers/:id/vehicles",
  protect,
  admin,
  [
    body("make").trim().notEmpty().withMessage("Make is required"),
    body("model").trim().notEmpty().withMessage("Model is required"),
    body("year")
      .isInt({ min: 1886, max: new Date().getFullYear() + 1 })
      .withMessage("Valid year is required"),
    body("licensePlate")
      .trim()
      .notEmpty()
      .withMessage("License plate is required"),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res
          .status(400)
          .json({ message: "Validation failed", errors: errors.array() });
      }

      const customerId = req.params.id;
      const customer = await User.findById(customerId);
      if (!customer)
        return res.status(404).json({ message: "Customer not found" });

      // Build vehicle object
      const vehicle = {
        make: req.body.make,
        model: req.body.model,
        year: req.body.year,
        licensePlate: req.body.licensePlate,
        vin: req.body.vin || "",
        color: req.body.color || "",
        mileage: req.body.mileage || 0,
        notes: req.body.notes || "",
      };

      customer.vehicles.push(vehicle);
      await customer.save();

      const added = customer.vehicles[customer.vehicles.length - 1];
      res
        .status(201)
        .json({ message: "Vehicle added successfully", vehicle: added });
    } catch (error) {
      console.error("Error adding vehicle for customer:", error);
      if (error.name === "ValidationError") {
        return res.status(400).json({ message: error.message });
      }
      res.status(500).json({ message: "Server error adding vehicle" });
    }
  }
);

// @desc    Create new customer (Admin only)
// @route   POST /api/users/customers
// @access  Private/Admin
router.post(
  "/customers",
  protect,
  admin,
  [
    body("firstName").trim().notEmpty().withMessage("First name is required"),
    body("lastName").trim().notEmpty().withMessage("Last name is required"),
    body("email")
      .isEmail()
      .normalizeEmail()
      .withMessage("Valid email is required"),
    body("phone").trim().notEmpty().withMessage("Phone is required"),
    body("password")
      .isLength({ min: 6 })
      .withMessage("Password must be at least 6 characters"),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          message: "Validation failed",
          errors: errors.array(),
        });
      }

      const { firstName, lastName, email, phone, password, address } = req.body;

      // Check if user already exists
      const existingUser = await User.findOne({ email });
      if (existingUser) {
        return res
          .status(400)
          .json({ message: "Customer with this email already exists" });
      }

      // Create new customer
      const customer = new User({
        firstName,
        lastName,
        email,
        phone,
        password,
        role: "customer",
        address: address || {},
        isActive: true,
      });

      // Allow admin-created customers to use an admin-provided temporary password
      // by skipping the strict client-facing password policy. This flag is
      // cleared by the User model pre-save hook so it won't be persisted.
      customer._skipPasswordPolicy = true;

      await customer.save();

      // Send welcome email to new customer
      try {
        const customerName = `${customer.firstName} ${customer.lastName}`;
        await emailService.sendWelcomeEmail(customer.email, customerName);
        console.log(`Welcome email sent to ${customer.email}`);
      } catch (emailError) {
        console.error("Failed to send welcome email:", emailError);
        // Don't fail the request if email fails
      }

      res.status(201).json({
        message: "Customer created successfully",
        customer: {
          id: customer._id,
          firstName: customer.firstName,
          lastName: customer.lastName,
          email: customer.email,
          phone: customer.phone,
          role: customer.role,
          address: customer.address,
          vehicles: customer.vehicles,
          isActive: customer.isActive,
          createdAt: customer.createdAt,
        },
      });
    } catch (error) {
      console.error("Error in POST /api/users/customers:", error);
      // If validation from the User model failed, return 400 with the message so frontend can display it
      if (error && error.name === "ValidationError") {
        return res.status(400).json({ message: error.message });
      }
      res.status(500).json({ message: "Server error creating customer" });
    }
  }
);

// @desc    Update customer
// @route   PUT /api/users/customers/:id
// @access  Private/Admin
router.put(
  "/customers/:id",
  protect,
  admin,
  [
    body("firstName")
      .optional()
      .trim()
      .notEmpty()
      .withMessage("First name cannot be empty"),
    body("lastName")
      .optional()
      .trim()
      .notEmpty()
      .withMessage("Last name cannot be empty"),
    body("email")
      .optional()
      .isEmail()
      .normalizeEmail()
      .withMessage("Valid email is required"),
    body("phone")
      .optional()
      .trim()
      .notEmpty()
      .withMessage("Phone cannot be empty"),
  ],
  async (req, res) => {
    console.log("🔵 PUT /customers/:id route HIT");
    console.log("🔵 Customer ID:", req.params.id);
    console.log("🔵 Request body:", req.body);

    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          message: "Validation failed",
          errors: errors.array(),
        });
      }

      const customer = await User.findById(req.params.id);

      if (!customer) {
        return res.status(404).json({ message: "Customer not found" });
      }

      // Check if user is a customer
      if (customer.role !== "customer") {
        return res.status(400).json({ message: "User is not a customer" });
      }

      const { firstName, lastName, email, phone, address } = req.body;

      // Check if email is being changed and if it's already taken
      if (email && email !== customer.email) {
        const emailExists = await User.findOne({
          email,
          _id: { $ne: req.params.id },
        });
        if (emailExists) {
          return res.status(400).json({ message: "Email is already in use" });
        }
        customer.email = email;
      }

      // Update fields
      if (firstName) customer.firstName = firstName;
      if (lastName) customer.lastName = lastName;
      if (phone) customer.phone = phone;
      if (address) customer.address = { ...customer.address, ...address };

      await customer.save();

      res.json({
        message: "Customer updated successfully",
        customer: {
          id: customer._id,
          firstName: customer.firstName,
          lastName: customer.lastName,
          email: customer.email,
          phone: customer.phone,
          address: customer.address,
          role: customer.role,
        },
      });
    } catch (error) {
      console.error("Error updating customer:", error);
      if (error.name === "ValidationError") {
        return res.status(400).json({ message: error.message });
      }
      res.status(500).json({ message: "Server error updating customer" });
    }
  }
);

// @desc    Delete customer
// @route   DELETE /api/users/customers/:id
// @access  Private/Admin
router.delete("/customers/:id", protect, admin, async (req, res) => {
  try {
    const customer = await User.findById(req.params.id);

    if (!customer) {
      return res.status(404).json({ message: "Customer not found" });
    }

    // Check if user is a customer
    if (customer.role !== "customer") {
      return res.status(400).json({ message: "User is not a customer" });
    }

    // Delete the customer
    await User.findByIdAndDelete(req.params.id);

    res.json({
      message: "Customer deleted successfully",
      deletedCustomer: {
        id: customer._id,
        name: `${customer.firstName} ${customer.lastName}`,
        email: customer.email,
      },
    });
  } catch (error) {
    console.error("Error deleting customer:", error);
    res.status(500).json({ message: "Server error deleting customer" });
  }
});

// @desc    Get current user profile
// @route   GET /api/users/profile
// @access  Private
router.get("/profile", protect, async (req, res) => {
  try {
    console.log("=== GET PROFILE REQUEST ===");
    console.log("User ID from token:", req.user?.id);
    console.log("User object from middleware:", req.user);

    const user = await User.findById(req.user.id).select("-password");

    if (!user) {
      console.log("User not found in database");
      return res.status(404).json({ message: "User not found" });
    }

    console.log("User found:", user.firstName, user.lastName);
    console.log(
      "User vehicles count:",
      user.vehicles ? user.vehicles.length : 0
    );

    res.json({
      user: {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        phone: user.phone,
        role: user.role,
        avatar: user.avatar,
        address: user.address,
        vehicles: user.vehicles,
      },
    });
  } catch (error) {
    console.error("Error fetching user profile:", error);
    res.status(500).json({ message: "Server error fetching profile" });
  }
});

// @desc    Update user profile
// @route   PUT /api/users/profile
// @access  Private
router.put(
  "/profile",
  protect,
  [
    body("firstName")
      .optional()
      .trim()
      .notEmpty()
      .withMessage("First name cannot be empty"),
    body("lastName")
      .optional()
      .trim()
      .notEmpty()
      .withMessage("Last name cannot be empty"),
    body("phone")
      .optional()
      .trim()
      .notEmpty()
      .withMessage("Phone cannot be empty"),
    body("email")
      .optional()
      .isEmail()
      .normalizeEmail()
      .withMessage("Valid email is required"),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          message: "Validation failed",
          errors: errors.array(),
        });
      }

      const { firstName, lastName, phone, address, avatar } = req.body;

      const user = await User.findById(req.user.id);

      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      // Update fields
      if (firstName) user.firstName = firstName;
      if (lastName) user.lastName = lastName;
      if (phone) user.phone = phone;
      if (address) user.address = { ...user.address, ...address };
      if (avatar) user.avatar = avatar;

      await user.save();

      res.json({
        message: "Profile updated successfully",
        user: {
          id: user._id,
          firstName: user.firstName,
          lastName: user.lastName,
          email: user.email,
          phone: user.phone,
          role: user.role,
          avatar: user.avatar,
          address: user.address,
        },
      });
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: "Server error updating profile" });
    }
  }
);

// @desc    Add vehicle to user
// @route   POST /api/users/vehicles
// @access  Private
router.post(
  "/vehicles",
  protect,
  [
    body("make").trim().notEmpty().withMessage("Make is required"),
    body("model").trim().notEmpty().withMessage("Model is required"),
    body("year")
      .isInt({ min: 1900, max: new Date().getFullYear() + 1 })
      .withMessage("Valid year is required"),
    body("licensePlate")
      .trim()
      .notEmpty()
      .withMessage("License plate is required"),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          message: "Validation failed",
          errors: errors.array(),
        });
      }

      const user = await User.findById(req.user.id);

      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      const vehicle = {
        make: req.body.make,
        model: req.body.model,
        year: req.body.year,
        licensePlate: req.body.licensePlate,
        vin: req.body.vin || "",
        color: req.body.color || "",
        mileage: req.body.mileage || 0,
        notes: req.body.notes || "",
      };

      user.vehicles.push(vehicle);
      await user.save();

      res.status(201).json({
        message: "Vehicle added successfully",
        vehicle: user.vehicles[user.vehicles.length - 1],
      });
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: "Server error adding vehicle" });
    }
  }
);

// @desc    Update vehicle
// @route   PUT /api/users/vehicles/:vehicleId
// @access  Private
router.put("/vehicles/:vehicleId", protect, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const vehicle = user.vehicles.id(req.params.vehicleId);

    if (!vehicle) {
      return res.status(404).json({ message: "Vehicle not found" });
    }

    // Update vehicle fields
    Object.keys(req.body).forEach((key) => {
      if (req.body[key] !== undefined) {
        vehicle[key] = req.body[key];
      }
    });

    await user.save();

    res.json({
      message: "Vehicle updated successfully",
      vehicle,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error updating vehicle" });
  }
});

// @desc    Delete vehicle
// @route   DELETE /api/users/vehicles/:vehicleId
// @access  Private
router.delete("/vehicles/:vehicleId", protect, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    user.vehicles.pull(req.params.vehicleId);
    await user.save();

    res.json({ message: "Vehicle deleted successfully" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error deleting vehicle" });
  }
});

// @desc    Reset user password (Admin only)
// @route   PUT /api/users/:id/reset-password
// @access  Private/Admin
router.put(
  "/:id/reset-password",
  protect,
  admin,
  [
    body("newPassword")
      .isLength({ min: 6 })
      .withMessage("Password must be at least 6 characters"),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          message: "Validation failed",
          errors: errors.array(),
        });
      }

      const user = await User.findById(req.params.id);

      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      user.password = req.body.newPassword;
      await user.save();

      res.json({ message: "Password reset successfully" });
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: "Server error resetting password" });
    }
  }
);

// @desc    Toggle user active status (Admin only)
// @route   PUT /api/users/:id/toggle-status
// @access  Private/Admin
router.put("/:id/toggle-status", protect, admin, async (req, res) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    user.isActive = !user.isActive;
    await user.save();

    res.json({
      message: `User ${
        user.isActive ? "activated" : "deactivated"
      } successfully`,
      isActive: user.isActive,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error updating user status" });
  }
});

// IMPORTANT: Generic routes must come AFTER all specific routes
// This catches any /:id pattern that wasn't matched above
// @desc    Get user by ID (Generic user lookup)
// @route   GET /api/users/:id
// @access  Private/Admin
router.get("/:id", protect, admin, async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select("-password");

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.json({ user });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error fetching user" });
  }
});

module.exports = router;
