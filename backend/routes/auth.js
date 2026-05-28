const express = require("express");
const jwt = require("jsonwebtoken");
const { body, validationResult } = require("express-validator");
const User = require("../models/User");
const { protect } = require("../middleware/auth");
const emailService = require("../services/EmailService");
const {
  createAuthRateLimit,
  accountLockoutProtection,
  trackLoginAttempt,
  detectSuspiciousActivity,
  validatePasswordChange,
} = require("../middleware/accountSecurity");
const { getPasswordRequirements } = require("../utils/passwordPolicy");

const router = express.Router();

// Rate limiting for auth endpoints
const loginRateLimit = createAuthRateLimit(5, 15); // 5 attempts per 15 minutes
const registerRateLimit = createAuthRateLimit(3, 60); // 3 registrations per hour

// Generate JWT Token
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE,
  });
};

// @desc    Register user
// @route   POST /api/auth/register
// @access  Public
router.post(
  "/register",
  registerRateLimit,
  [
    body("firstName").trim().notEmpty().withMessage("First name is required"),
    body("lastName").trim().notEmpty().withMessage("Last name is required"),
    body("email")
      .isEmail()
      .normalizeEmail()
      .withMessage("Valid email is required"),
    body("password")
      .isLength({ min: 8 })
      .withMessage("Password must be at least 8 characters"),
    body("phone").trim().notEmpty().withMessage("Phone number is required"),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          message: "Validation failed",
          errors: errors.array(),
          passwordRequirements: getPasswordRequirements(),
        });
      }

      const { firstName, lastName, email, password, phone, address } = req.body;

      // Check if user exists
      const userExists = await User.findOne({ email });
      if (userExists) {
        return res
          .status(400)
          .json({ message: "User already exists with this email" });
      }

      // Additional password validation with strength checking
      const userData = { firstName, lastName, email, phone };
      const tempUser = new User({ firstName, lastName, email, phone });
      const passwordValidation = tempUser.validatePasswordStrength(password);

      if (!passwordValidation.isValid) {
        return res.status(400).json({
          message: "Password does not meet security requirements",
          errors: passwordValidation.errors,
          strength: passwordValidation.strength,
          requirements: getPasswordRequirements(),
        });
      }

      // Create user
      const user = await User.create({
        firstName,
        lastName,
        email,
        password,
        phone,
        address: address || {},
      });

      // Update last login
      user.lastLogin = new Date();
      await user.save();

      res.status(201).json({
        message: "User registered successfully",
        user: {
          id: user._id,
          firstName: user.firstName,
          lastName: user.lastName,
          email: user.email,
          phone: user.phone,
          role: user.role,
          avatar: user.avatar,
        },
        token: generateToken(user._id),
      });
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: "Server error during registration" });
    }
  }
);

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
router.post(
  "/login",
  loginRateLimit,
  detectSuspiciousActivity,
  [
    body("email")
      .isEmail()
      .normalizeEmail()
      .withMessage("Valid email is required"),
    body("password").notEmpty().withMessage("Password is required"),
  ],
  accountLockoutProtection,
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          message: "Validation failed",
          errors: errors.array(),
        });
      }

      const { password } = req.body;
      const user = req.user; // User is attached by accountLockoutProtection middleware
      const ip = req.ip || req.connection.remoteAddress;
      const userAgent = req.get("User-Agent");

      // Check password
      const isMatch = await user.comparePassword(password);

      if (!isMatch) {
        // Track failed login attempt
        await user.incLoginAttempts(ip, userAgent);

        return res.status(401).json({
          message: "Invalid credentials",
          remainingAttempts: Math.max(
            0,
            5 - (user.accountSecurity?.failedLoginAttempts || 0)
          ),
        });
      }

      // Check if password needs to be changed
      const needsPasswordChange = user.needsPasswordChange();

      // Successful login - reset failed attempts
      await user.resetLoginAttempts(ip, userAgent);

      const response = {
        message: "Login successful",
        user: {
          id: user._id,
          firstName: user.firstName,
          lastName: user.lastName,
          email: user.email,
          phone: user.phone,
          role: user.role,
          avatar: user.avatar,
          lastLogin: user.lastLogin,
          needsPasswordChange,
        },
        token: generateToken(user._id),
      };

      // Warn if password is close to expiration
      if (needsPasswordChange) {
        response.passwordWarning =
          "Your password has expired. Please change it for security.";
      }

      res.json(response);
    } catch (error) {
      console.error("Login error:", error);

      // Track failed attempt if user exists
      if (req.user) {
        const ip = req.ip || req.connection.remoteAddress;
        const userAgent = req.get("User-Agent");
        await req.user.incLoginAttempts(ip, userAgent);
      }

      res.status(500).json({ message: "Server error during login" });
    }
  }
);

// @desc    Get current user
// @route   GET /api/auth/me
// @access  Private
router.get("/me", protect, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    console.log("User found:", user?.firstName, user?.lastName);
    console.log("User vehicles:", user?.vehicles?.length || 0);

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
        vehicles: user.vehicles || [],
        lastLogin: user.lastLogin,
        createdAt: user.createdAt,
      },
    });
  } catch (error) {
    console.error("Error in /me route:", error);
    res.status(500).json({ message: "Server error fetching user data" });
  }
});

// @desc    Update user profile
// @route   PUT /api/auth/profile
// @access  Private
router.put(
  "/profile",
  protect,
  [
    body("firstName")
      .optional()
      .trim()
      .isLength({ min: 1, max: 50 })
      .withMessage("First name must be 1-50 characters"),
    body("lastName")
      .optional()
      .trim()
      .isLength({ min: 1, max: 50 })
      .withMessage("Last name must be 1-50 characters"),
    body("email")
      .optional()
      .isEmail()
      .withMessage("Please enter a valid email"),
    body("phone")
      .optional()
      .trim()
      .isLength({ min: 1 })
      .withMessage("Phone number is required"),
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

      const { firstName, lastName, email, phone, address } = req.body;

      const user = await User.findById(req.user.id);

      // Check if email is already taken by another user
      if (email && email !== user.email) {
        const existingUser = await User.findOne({ email });
        if (existingUser) {
          return res.status(400).json({ message: "Email is already in use" });
        }
      }

      // Update fields
      if (firstName !== undefined) user.firstName = firstName;
      if (lastName !== undefined) user.lastName = lastName;
      if (email !== undefined) user.email = email;
      if (phone !== undefined) user.phone = phone;
      if (address !== undefined) user.address = { ...user.address, ...address };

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
          address: user.address,
          vehicles: user.vehicles,
        },
      });
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: "Server error updating profile" });
    }
  }
);

// @desc    Add vehicle to user profile
// @route   POST /api/auth/profile/vehicles
// @access  Private
router.post(
  "/profile/vehicles",
  protect,
  [
    body("make").trim().notEmpty().withMessage("Vehicle make is required"),
    body("model").trim().notEmpty().withMessage("Vehicle model is required"),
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
      console.log("=== ADD VEHICLE REQUEST ===");
      console.log("User ID:", req.user.id);
      console.log("Request body:", req.body);

      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        console.log("Validation errors:", errors.array());
        return res.status(400).json({
          message: "Validation failed",
          errors: errors.array(),
        });
      }

      const { make, model, year, licensePlate, vin, color, mileage, notes } =
        req.body;

      const user = await User.findById(req.user.id);
      console.log("User found:", user ? "Yes" : "No");
      console.log("Current vehicles count:", user?.vehicles?.length || 0);

      // Check if vehicle with same license plate already exists
      const existingVehicle = user.vehicles.find(
        (v) => v.licensePlate.toLowerCase() === licensePlate.toLowerCase()
      );

      if (existingVehicle) {
        console.log("Vehicle with license plate already exists");
        return res
          .status(400)
          .json({ message: "Vehicle with this license plate already exists" });
      }

      const newVehicle = {
        make,
        model,
        year,
        licensePlate,
        vin: vin || "",
        color: color || "",
        mileage: mileage || 0,
        notes: notes || "",
      };

      console.log("Adding vehicle:", newVehicle);
      user.vehicles.push(newVehicle);

      await user.save();
      console.log("Vehicle saved successfully");
      console.log("New vehicles count:", user.vehicles.length);

      res.status(201).json({
        message: "Vehicle added successfully",
        vehicle: user.vehicles[user.vehicles.length - 1],
      });
    } catch (error) {
      console.error("Error adding vehicle:", error);
      res.status(500).json({ message: "Server error adding vehicle" });
    }
  }
);

// @desc    Update vehicle in user profile
// @route   PUT /api/auth/profile/vehicles/:vehicleId
// @access  Private
router.put("/profile/vehicles/:vehicleId", protect, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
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

// @desc    Delete vehicle from user profile
// @route   DELETE /api/auth/profile/vehicles/:vehicleId
// @access  Private
router.delete("/profile/vehicles/:vehicleId", protect, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    const vehicle = user.vehicles.id(req.params.vehicleId);

    if (!vehicle) {
      return res.status(404).json({ message: "Vehicle not found" });
    }

    user.vehicles.pull(req.params.vehicleId);
    await user.save();

    res.json({ message: "Vehicle deleted successfully" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error deleting vehicle" });
  }
});

// @desc    Update password
// @route   PUT /api/auth/change-password
// @access  Private
router.put(
  "/change-password",
  protect,
  [
    body("currentPassword")
      .notEmpty()
      .withMessage("Current password is required"),
    body("newPassword")
      .isLength({ min: 8 })
      .withMessage("New password must be at least 8 characters"),
  ],
  validatePasswordChange,
  async (req, res) => {
    try {
      const { newPassword } = req.body;
      const user = req.validatedUser; // User is validated by middleware

      // Update password (will be hashed by pre-save hook)
      user.password = newPassword;
      await user.save();

      res.json({
        message: "Password updated successfully",
        passwordStrength: user.validatePasswordStrength(newPassword).strength,
      });
    } catch (error) {
      console.error("Password change error:", error);
      res.status(500).json({ message: "Server error updating password" });
    }
  }
);

// @desc    Get password requirements
// @route   GET /api/auth/password-requirements
// @access  Public
router.get("/password-requirements", (req, res) => {
  res.json({
    requirements: getPasswordRequirements(),
    policy: {
      minLength: 8,
      requireUppercase: true,
      requireLowercase: true,
      requireNumbers: true,
      requireSymbols: true,
      preventCommonPasswords: true,
      preventUserInfo: true,
    },
  });
});

// @desc    Validate password strength
// @route   POST /api/auth/validate-password
// @access  Public
router.post(
  "/validate-password",
  [body("password").notEmpty().withMessage("Password is required")],
  (req, res) => {
    try {
      const { password, userData = {} } = req.body;

      const tempUser = new User(userData);
      const validation = tempUser.validatePasswordStrength(password);

      res.json({
        isValid: validation.isValid,
        errors: validation.errors,
        strength: validation.strength,
      });
    } catch (error) {
      console.error("Password validation error:", error);
      res.status(500).json({ message: "Password validation failed" });
    }
  }
);

// @desc    Forgot password
// @route   POST /api/auth/forgot-password
// @access  Public
router.post(
  "/forgot-password",
  createAuthRateLimit(3, 60),
  [
    body("email")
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

      const { email } = req.body;

      // Find user by email
      const user = await User.findOne({ email });

      // Don't reveal if user exists or not
      const response = {
        message:
          "If a user with this email exists, a password reset link has been sent.",
        success: true,
      };

      if (!user) {
        // Still return success to prevent email enumeration
        return res.json(response);
      }

      // Check if user is active
      if (!user.isActive) {
        return res.json(response);
      }

      // Generate reset token
      const resetToken = user.createPasswordResetToken();
      await user.save({ validateBeforeSave: false });

      // Create reset URL - Use frontend URL (not backend URL)
      const frontendURL = process.env.FRONTEND_URL || "http://localhost:3000";
      const resetURL = `${frontendURL}/reset-password/${resetToken}`;

      // Send password reset email
      try {
        console.log("=== SENDING PASSWORD RESET EMAIL ===");
        console.log("Recipient email:", user.email);
        console.log("Reset URL:", resetURL);
        console.log("Frontend URL:", frontendURL);

        await emailService.sendPasswordResetEmail(
          user.email,
          `${user.firstName} ${user.lastName}`,
          {
            resetUrl: resetURL,
            expirationTime: "10 minutes",
          }
        );

        console.log("✅ Password reset email sent successfully");
        res.json(response);
      } catch (emailError) {
        console.error("❌ Password reset email failed:", emailError);
        console.error("Email error details:", {
          message: emailError.message,
          code: emailError.code,
          command: emailError.command,
        });

        // Clear reset token if email fails
        user.clearPasswordResetToken();
        await user.save({ validateBeforeSave: false });

        res.status(500).json({
          message: "Email could not be sent. Please try again later.",
          success: false,
          error: emailError.message,
        });
      }
    } catch (error) {
      console.error("Forgot password error:", error);
      res.status(500).json({
        message: "Server error during password reset request",
        success: false,
      });
    }
  }
);

// @desc    Reset password
// @route   POST /api/auth/reset-password
// @access  Public
router.post(
  "/reset-password",
  createAuthRateLimit(5, 60),
  [
    body("token").notEmpty().withMessage("Reset token is required"),
    body("password")
      .isLength({ min: 8 })
      .withMessage("Password must be at least 8 characters"),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          message: "Validation failed",
          errors: errors.array(),
          passwordRequirements: getPasswordRequirements(),
        });
      }

      const { token, password } = req.body;

      // Find user with valid reset token
      const user = await User.findOne({
        passwordResetToken: { $exists: true },
        passwordResetExpires: { $gt: Date.now() },
      });

      if (!user || !user.verifyPasswordResetToken(token)) {
        return res.status(400).json({
          message: "Invalid or expired password reset token",
          success: false,
        });
      }

      // Check if user is active
      if (!user.isActive) {
        return res.status(400).json({
          message: "Account is deactivated",
          success: false,
        });
      }

      // Set new password (will be hashed by pre-save middleware)
      user.password = password;
      user.clearPasswordResetToken();

      // Reset login attempts on successful password reset
      if (user.accountSecurity) {
        user.accountSecurity.failedLoginAttempts = 0;
        user.accountSecurity.lockUntil = undefined;
      }

      try {
        await user.save();
      } catch (saveError) {
        // Handle password validation errors from User model
        if (saveError.name === "ValidationError") {
          return res.status(400).json({
            message: saveError.message,
            success: false,
            passwordRequirements: getPasswordRequirements(),
          });
        }
        throw saveError; // Re-throw if it's not a validation error
      }

      // Send password change confirmation email
      try {
        await emailService.sendPasswordChangeConfirmation(
          user.email,
          `${user.firstName} ${user.lastName}`
        );
      } catch (emailError) {
        console.error("Password change confirmation email failed:", emailError);
        // Don't fail the request if email fails
      }

      res.json({
        message: "Password has been reset successfully",
        success: true,
      });
    } catch (error) {
      console.error("Reset password error:", error);

      // Handle validation errors (password policy violations)
      if (error.name === "ValidationError") {
        return res.status(400).json({
          message:
            error.message || "Password does not meet security requirements",
          success: false,
          passwordRequirements: getPasswordRequirements(),
        });
      }

      // Handle other errors
      res.status(500).json({
        message: "Server error during password reset",
        success: false,
      });
    }
  }
);

module.exports = router;
