const express = require("express");
const { body, validationResult } = require("express-validator");
const Inventory = require("../models/Inventory");
const { protect, admin } = require("../middleware/auth");
const generatePartNumber = require("../utils/partNumberGenerator");

const router = express.Router();

// --- NEW ROUTE: Get all unique inventory categories ---
// @desc    Get all unique inventory categories for dropdowns
// @route   GET /api/inventory/categories
// @access  Private
router.get("/categories/list", protect, async (req, res) => {
  try {
    // Get distinct categories from the Inventory model
    const categories = await Inventory.distinct("category");
    res.json({ data: categories }); // Wrap the result in a 'data' object for consistency
  } catch (error) {
    console.error("Error fetching categories:", error);
    res.status(500).json({ message: "Server error fetching categories" });
  }
});

// --- NEW ROUTE: Get all inventory items (only name, category, stock for dropdowns) ---
// @desc    Get all essential inventory data
// @route   GET /api/inventory/all
// @access  Private
router.get("/all", protect, async (req, res) => {
  try {
    // Fetch only the fields needed by the frontend for filtering and stock check
    const items = await Inventory.find({}).select(
      "name category stock.currentQuantity _id"
    );
    res.json({ data: items });
  } catch (error) {
    console.error("Error fetching all inventory items:", error);
    res
      .status(500)
      .json({ message: "Server error fetching all inventory items" });
  }
});

// @desc    display all inventory items
// @route   GET /api/inventory
// @access  Private/Admin
router.get("/", protect, admin, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const search = req.query.search || "";
    const category = req.query.category || "";
    const status = req.query.status || "";
    const lowStock = req.query.lowStock === "true";

    const query = {};

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: "i" } },
        { partNumber: { $regex: search, $options: "i" } },
        { manufacturer: { $regex: search, $options: "i" } },
      ];
    }

    if (category) {
      query.category = category;
    }

    if (status) {
      query.status = status;
    }

    if (lowStock) {
      query["alerts.lowStock"] = true;
    }

    const inventory = await Inventory.find(query)
      .populate("createdBy", "firstName lastName")
      .populate("lastUpdatedBy", "firstName lastName")
      .sort({ updatedAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Inventory.countDocuments(query);

    // Calculate summary statistics
    const totalValue = await Inventory.aggregate([
      { $match: query },
      {
        $group: {
          _id: null,
          totalValue: {
            $sum: { $multiply: ["$stock.currentQuantity", "$unitPrice"] },
          },
        },
      },
    ]);

    const lowStockCount = await Inventory.countDocuments({
      "alerts.lowStock": true,
    });
    const outOfStockCount = await Inventory.countDocuments({
      status: "Out of Stock",
    });

    res.json({
      inventory,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total,
      summary: {
        totalValue: totalValue[0]?.totalValue || 0,
        lowStockCount,
        outOfStockCount,
        totalItems: total,
      },
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error fetching inventory" });
  }
});

// @desc    Get inventory item by ID,  view details
// @route   GET /api/inventory/:id
// @access  Private/Admin
router.get("/:id", protect, admin, async (req, res) => {
  try {
    const item = await Inventory.findById(req.params.id)
      .populate("createdBy", "firstName lastName")
      .populate("lastUpdatedBy", "firstName lastName");

    if (!item) {
      return res.status(404).json({ message: "Inventory item not found" });
    }

    res.json({ item });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error fetching inventory item" });
  }
});

// @desc    Create new inventory item  - add new item
// @route   POST /api/inventory
// @access  Private/Admin
router.post(
  "/",
  protect,
  admin,
  [
    body("name").trim().notEmpty().withMessage("Part name is required"),
    body("category").notEmpty().withMessage("Category is required"),
    body("unitPrice")
      .isFloat({ min: 0 })
      .withMessage("Unit price must be a positive number"),
    body("stock.quantity")
      .isInt({ min: 0 })
      .withMessage("Current quantity must be a non-negative integer"),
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

      const partNumber = await generatePartNumber();

      const inventoryData = {
        ...req.body,
        partNumber,
        createdBy: req.user.id,
        lastUpdatedBy: req.user.id,
      };

      const item = await Inventory.create(inventoryData);

      const populatedItem = await Inventory.findById(item._id)
        .populate("createdBy", "firstName lastName")
        .populate("lastUpdatedBy", "firstName lastName");

      res.status(201).json({
        message: "Inventory item created successfully",
        item: populatedItem,
      });
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: "Server error creating inventory item" });
    }
  }
);

// @desc    Update inventory item  -  edit/update item
// @route   PUT /api/inventory/:id
// @access  Private/Admin
router.put(
  "/:id",
  protect,
  admin,
  [
    body("name")
      .optional()
      .trim()
      .notEmpty()
      .withMessage("Part name is required"),
    body("category").optional().notEmpty().withMessage("Category is required"),
    body("unitPrice")
      .optional()
      .isFloat({ min: 0 })
      .withMessage("Unit price must be a positive number"),
    body("stock.quantity")
      .optional()
      .isInt({ min: 0 })
      .withMessage("Current quantity must be a non-negative integer"),
    body("stock.currentQuantity")
      .optional()
      .isInt({ min: 0 })
      .withMessage("Current quantity must be a non-negative integer"),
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

      const item = await Inventory.findById(req.params.id);

      if (!item) {
        return res.status(404).json({ message: "Inventory item not found" });
      }

      // Update item fields except partNumber
      Object.keys(req.body).forEach((key) => {
        if (req.body[key] !== undefined) {
          if (
            typeof req.body[key] === "object" &&
            req.body[key] !== null &&
            !Array.isArray(req.body[key])
          ) {
            item[key] = { ...item[key], ...req.body[key] };
          } else {
            item[key] = req.body[key];
          }
        }
      });

      item.lastUpdatedBy = req.user.id;
      await item.save();

      const populatedItem = await Inventory.findById(item._id)
        .populate("createdBy", "firstName lastName")
        .populate("lastUpdatedBy", "firstName lastName");

      res.json({
        message: "Inventory item updated successfully",
        item: populatedItem,
      });
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: "Server error updating inventory item" });
    }
  }
);

// @desc    Use inventory function
// @route   POST /api/inventory/:id/use
// @access  Private/Admin
router.post(
  "/:id/use",
  protect,
  admin,
  [
    body("quantity")
      .isInt({ min: 1 })
      .withMessage("Quantity must be a positive integer"),
    body("jobNumber").trim().notEmpty().withMessage("Job number is required"),
    body("usedBy").trim().notEmpty().withMessage("Used by field is required"),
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

      const item = await Inventory.findById(req.params.id);
      if (!item) {
        return res.status(404).json({ message: "Inventory item not found" });
      }

      const { quantity, jobNumber, usedBy, reason } = req.body;

      if (item.stock.currentQuantity < quantity) {
        return res.status(400).json({
          message: `Insufficient stock. Available: ${item.stock.currentQuantity}, Requested: ${quantity}`,
        });
      }

      await item.useInventory(quantity, jobNumber, usedBy, reason);

      const updatedItem = await Inventory.findById(item._id)
        .populate("createdBy", "firstName lastName")
        .populate("lastUpdatedBy", "firstName lastName");

      res.json({
        message: "Inventory used successfully",
        item: updatedItem,
      });
    } catch (error) {
      console.error(error);
      res
        .status(500)
        .json({ message: error.message || "Server error using inventory" });
    }
  }
);

// @desc    Restock inventory function
// @route   POST /api/inventory/:id/restock
// @access  Private/Admin
router.post(
  "/:id/restock",
  protect,
  admin,
  [
    body("quantity")
      .isInt({ min: 1 })
      .withMessage("Quantity must be a positive integer"),
    body("unitPrice")
      .isFloat({ min: 0 })
      .withMessage("Unit price must be a positive number"),
    body("supplier").trim().notEmpty().withMessage("Supplier is required"),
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

      const item = await Inventory.findById(req.params.id);
      if (!item) {
        return res.status(404).json({ message: "Inventory item not found" });
      }

      const { quantity, unitPrice, supplier, invoiceNumber } = req.body;

      await item.restockInventory(quantity, unitPrice, supplier, invoiceNumber);

      await item.save(); // Save the item after restocking

      const updatedItem = await Inventory.findById(item._id)
        .populate("createdBy", "firstName lastName")
        .populate("lastUpdatedBy", "firstName lastName");

      res.json({
        message: "Inventory restocked successfully",
        item: updatedItem,
      });
    } catch (error) {
      console.error(error);
      res.status(500).json({
        message: error.message || "Server error restocking inventory",
      });
    }
  }
);

// @desc    Delete inventory item
// @route   DELETE /api/inventory/:id
// @access  Private/Admin
router.delete("/:id", protect, admin, async (req, res) => {
  try {
    const item = await Inventory.findById(req.params.id);

    if (!item) {
      return res.status(404).json({ message: "Inventory item not found" });
    }

    await Inventory.findByIdAndDelete(req.params.id);

    res.json({ message: "Inventory item deleted successfully" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error deleting inventory item" });
  }
});

// @desc    Get inventory categories Analystics pie chart
// @route   GET /api/inventory/categories
// @access  Private/Admin
router.get("/categories/list", protect, admin, async (req, res) => {
  try {
    const categories = await Inventory.distinct("category");
    res.json({ categories });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error fetching categories" });
  }
});

// @desc    Get low stock Alerts tab
// @route   GET /api/inventory/alerts/low-stock
// @access  Private/Admin
router.get("/alerts/low-stock", protect, admin, async (req, res) => {
  try {
    const lowStockItems = await Inventory.find({ "alerts.lowStock": true })
      .sort({ "stock.currentQuantity": 1 })
      .limit(20);

    res.json({ items: lowStockItems });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error fetching low stock alerts" });
  }
});

// @desc    Get inventory Analystics bar chart
// @route   GET /api/inventory/analytics
// @access  Private/Admin
router.get("/analytics/summary", protect, admin, async (req, res) => {
  try {
    const analytics = await Inventory.aggregate([
      {
        $group: {
          _id: "$category",
          totalItems: { $sum: 1 },
          totalQuantity: { $sum: "$stock.currentQuantity" },
          totalValue: {
            $sum: { $multiply: ["$stock.currentQuantity", "$unitPrice"] },
          },
          lowStockItems: {
            $sum: { $cond: ["$alerts.lowStock", 1, 0] },
          },
        },
      },
      { $sort: { totalValue: -1 } },
    ]);

    const overallStats = await Inventory.aggregate([
      {
        $group: {
          _id: null,
          totalItems: { $sum: 1 },
          totalValue: {
            $sum: { $multiply: ["$stock.currentQuantity", "$unitPrice"] },
          },
          averageValue: {
            $avg: { $multiply: ["$stock.currentQuantity", "$unitPrice"] },
          },
          lowStockCount: { $sum: { $cond: ["$alerts.lowStock", 1, 0] } },
          outOfStockCount: {
            $sum: { $cond: [{ $eq: ["$stock.currentQuantity", 0] }, 1, 0] },
          },
        },
      },
    ]);

    res.json({
      categoryAnalytics: analytics,
      overallStats: overallStats[0] || {
        totalItems: 0,
        totalValue: 0,
        averageValue: 0,
        lowStockCount: 0,
        outOfStockCount: 0,
      },
    });
  } catch (error) {
    console.error(error);
    res
      .status(500)
      .json({ message: "Server error fetching inventory analytics" });
  }
});

module.exports = router;
