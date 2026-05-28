const mongoose = require("mongoose");

const inventorySchema = new mongoose.Schema(
  {
    partNumber: {
      type: String,
      required: [true, "Part number is required"],
      unique: true,
      uppercase: true,
      trim: true,
    },
    name: {
      type: String,
      required: [true, "Part name is required"],
      trim: true,
      maxlength: [200, "Part name cannot exceed 200 characters"],
    },

    category: {
      type: String,
      required: [true, "Category is required"],
      enum: [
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
      ],
    },
    manufacturer: {
      type: String,
      trim: true,
    },
    unitPrice: {
      type: Number,
      required: [true, "Unit price is required"],
      min: [0, "Unit price cannot be negative"],
    },
    currency: {
      type: String,
      default: "LKR",
      enum: ["LKR", "USD", "EUR"],
    },
    stock: {
      quantity: {
        type: Number,
        required: [true, "Quantity is required"],
        min: [0, "Quantity cannot be negative"],
        default: 0,
      },
      currentQuantity: {
        type: Number,
        min: [0, "Current Quantity cannot be negative"],
      },
      unit: {
        type: String,
        required: [true, "Unit is required"],
        enum: [
          "pieces",
          "liters",
          "meters",
          "kilograms",
          "sets",
          "bottles",
          "tubes",
          "gallons",
        ],
        default: "pieces",
      },
    },
    supplier: {
      name: { type: String, trim: true },
      contact: { type: String, trim: true },
      email: { type: String, trim: true },
      phone: { type: String, trim: true },
    },
    location: {
      warehouse: { type: String, trim: true },
      section: { type: String, trim: true },
      shelf: { type: String, trim: true },
      bin: { type: String, trim: true },
    },

    purchaseHistory: [
      {
        date: { type: Date, required: true },
        quantity: { type: Number, required: true },
        unitPrice: { type: Number, required: true },
        supplier: { type: String, trim: true },
        invoiceNumber: { type: String, trim: true },
        totalCost: { type: Number, required: true },
      },
    ],
    usageHistory: [
      {
        date: { type: Date, required: true, default: Date.now },
        quantity: { type: Number, required: true },
        jobNumber: { type: String, trim: true },
        usedBy: { type: String, trim: true },
        reason: { type: String, trim: true },
      },
    ],
    status: {
      type: String,
      enum: ["Active", "Discontinued", "Out of Stock", "Backordered"],
      default: "Active",
    },
    alerts: {
      lowStock: { type: Boolean, default: false },
      expiring: { type: Boolean, default: false },
      discontinued: { type: Boolean, default: false },
    },

    barcodes: [String],

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    lastUpdatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
  },
  {
    timestamps: true,
  }
);

// Pre-save hook to initialize currentQuantity
inventorySchema.pre("save", function (next) {
  if (this.isNew) {
    this.stock.currentQuantity = this.stock.quantity;
  }
  next();
});

// Update low stock alert before saving -- if currentQuantity below or equal to 10
inventorySchema.pre("save", function (next) {
  this.alerts.lowStock = this.stock.currentQuantity <= 10;
  // Update out of stock status
  if (this.stock.currentQuantity === 0) {
    this.status = "Out of Stock";
  } else if (this.status === "Out of Stock" && this.stock.currentQuantity > 0) {
    this.status = "Active";
  }
  next();
});

// Virtual for stock status
inventorySchema.virtual("stockStatus").get(function () {
  if (this.stock.currentQuantity === 0) return "Out of Stock";
  if (this.stock.currentQuantity <= 10) return "Low Stock";
  return "In Stock";
});

// Virtual for total value
inventorySchema.virtual("totalValue").get(function () {
  return this.stock.currentQuantity * this.unitPrice;
});

// Method to use inventory
inventorySchema.methods.useInventory = function (
  quantity,
  jobNumber,
  usedBy,
  reason = "Job usage"
) {
  if (this.stock.currentQuantity < quantity) {
    throw new Error("Insufficient stock available");
  }

  this.stock.currentQuantity -= quantity;
  this.usageHistory.unshift({
    date: new Date(),
    quantity,
    jobNumber,
    usedBy,
    reason,
  });

  // Keep only last 50 usage records
  if (this.usageHistory.length > 50) {
    this.usageHistory = this.usageHistory.slice(0, 50);
  }

  return this.save();
};

// Method to restock inventory
inventorySchema.methods.restockInventory = function (
  quantity,
  unitPrice,
  supplier,
  invoiceNumber
) {
  this.stock.currentQuantity += quantity;
  this.stock.quantity += quantity; // Update total quantity as well

  const totalCost = quantity * unitPrice;
  this.purchaseHistory.unshift({
    date: new Date(),
    quantity,
    unitPrice,
    supplier,
    invoiceNumber,
    totalCost,
  });

  // Keep only last 50 purchase records
  if (this.purchaseHistory.length > 50) {
    this.purchaseHistory = this.purchaseHistory.slice(0, 50);
  }

  return this.save();
};

module.exports = mongoose.model("Inventory", inventorySchema);
