import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const userSchema = new mongoose.Schema({
  name: { 
    type: String, 
    required: true,
    trim: true
  },
  email: { 
    type: String, 
    required: true, 
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, 'Please enter a valid email']
  },
  password: { 
    type: String, 
    required: true,
    minlength: 6
  },
  role: { 
    type: String, 
    enum: ["super_admin", "admin", "vendor", "customer", "master_admin"], 
    default: "customer" 
  },
  balance: { 
    type: Number, 
    default: 0,
    min: 0
  },
  isActive: { 
    type: Boolean, 
    default: true 
  },
  phone: {
    type: String,
    trim: true
  },
  commissionRate: {
    type: Number,
    default: 0,
    min: 0,
    max: 100
  },
  
  // Creator tracking - who created this user
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: function() {
      return this.role === 'admin' || this.role === 'vendor';
    }
  },
  createdByName: {
    type: String,
    trim: true
  },
  createdByRole: {
    type: String,
    enum: ["super_admin", "admin", "master_admin"]
  },
  
  // Ban system
  isBanned: {
    type: Boolean,
    default: false
  },
  banReason: {
    type: String,
    trim: true
  },
  bannedAt: {
    type: Date
  },
  bannedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  bannedByName: {
    type: String,
    trim: true
  },
  
  // Freeze system
  isFrozen: {
    type: Boolean,
    default: false
  },
  freezeReason: {
    type: String,
    trim: true
  },
  frozenAt: {
    type: Date
  },
  frozenBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  frozenByName: {
    type: String,
    trim: true
  },
  
  // Warning system
  warnings: [{
    message: {
      type: String,
      required: true,
      trim: true
    },
    severity: {
      type: String,
      enum: ['low', 'medium', 'high'],
      default: 'medium'
    },
    issuedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    issuedByName: {
      type: String,
      trim: true
    },
    issuedAt: {
      type: Date,
      default: Date.now
    },
    isAcknowledged: {
      type: Boolean,
      default: false
    },
    acknowledgedAt: Date
  }],
  
  lastWarningAt: Date,
  totalWarnings: {
    type: Number,
    default: 0
  },

  // Vendor specific fields
  vendorInfo: {
    businessName: {
      type: String,
      trim: true
    },
    businessType: {
      type: String,
      trim: true
    },
    description: {
      type: String,
      trim: true
    },
    address: {
      type: String,
      trim: true
    },
    taxId: {
      type: String,
      trim: true
    },
    website: {
      type: String,
      trim: true
    },
    socialMedia: {
      facebook: String,
      twitter: String,
      instagram: String,
      linkedin: String
    },
    verificationStatus: {
      type: String,
      enum: ['pending', 'verified', 'rejected'],
      default: 'pending'
    },
    verificationDocuments: [{
      documentType: String,
      documentUrl: String,
      uploadedAt: Date,
      verifiedAt: Date
    }]
  },

  // Customer specific fields
  customerInfo: {
    dateOfBirth: Date,
    gender: {
      type: String,
      enum: ['male', 'female', 'other', 'prefer_not_to_say']
    },
    preferences: {
      newsletter: {
        type: Boolean,
        default: false
      },
      marketingEmails: {
        type: Boolean,
        default: false
      },
      smsNotifications: {
        type: Boolean,
        default: false
      }
    },
    loyaltyPoints: {
      type: Number,
      default: 0
    }
  },

  // Profile information
  avatar: {
    type: String,
    default: null
  },
  address: {
    street: String,
    city: String,
    state: String,
    country: {
      type: String,
      default: 'Nigeria'
    },
    zipCode: String
  },
  
  // Security fields
  lastLogin: {
    type: Date
  },
  loginAttempts: {
    type: Number,
    default: 0
  },
  lockUntil: Date,
  
  // Password reset
  resetPasswordToken: String,
  resetPasswordExpires: Date,
  
  // Email verification
  emailVerified: {
    type: Boolean,
    default: false
  },
  emailVerificationToken: String,
  emailVerificationExpires: Date

}, { 
  timestamps: true 
});

// Indexes for better performance
userSchema.index({ email: 1 });
userSchema.index({ role: 1 });
userSchema.index({ isActive: 1 });
userSchema.index({ isBanned: 1 });
userSchema.index({ isFrozen: 1 });
userSchema.index({ createdBy: 1 });
userSchema.index({ 'vendorInfo.verificationStatus': 1 });
userSchema.index({ createdAt: -1 });
userSchema.index({ 'vendorInfo.businessName': 'text' });

// Virtual for user status
userSchema.virtual('status').get(function() {
  if (this.isBanned) return 'banned';
  if (this.isFrozen) return 'frozen';
  if (!this.isActive) return 'inactive';
  return 'active';
});

// Virtual for isVerified (for vendors)
userSchema.virtual('isVerified').get(function() {
  if (this.role === 'vendor') {
    return this.vendorInfo.verificationStatus === 'verified';
  }
  return true;
});

// Virtual for creator info
userSchema.virtual('creatorInfo').get(function() {
  if (this.createdByName && this.createdByRole) {
    return {
      name: this.createdByName,
      role: this.createdByRole
    };
  }
  return null;
});

// Virtual for account restrictions
userSchema.virtual('restrictions').get(function() {
  return {
    isBanned: this.isBanned,
    isFrozen: this.isFrozen,
    isActive: this.isActive,
    
    // General restrictions
    canLogin: this.isActive && !this.isBanned,
    canAccessDashboard: this.isActive && !this.isBanned && !this.isFrozen,
    canPerformActions: this.isActive && !this.isBanned && !this.isFrozen,
    
    // Role-specific restrictions
    // Admin restrictions when frozen
    canCreateVendors: this.role === 'admin' && this.isActive && !this.isBanned && !this.isFrozen,
    canManageVendors: this.role === 'admin' && this.isActive && !this.isBanned && !this.isFrozen,
    canAccessAdminPanel: this.role === 'admin' && this.isActive && !this.isBanned && !this.isFrozen,
    
    // Vendor restrictions when frozen
    canAddProducts: this.role === 'vendor' && this.isActive && !this.isBanned && !this.isFrozen,
    canManageProducts: this.role === 'vendor' && this.isActive && !this.isBanned && !this.isFrozen,
    canProcessOrders: this.role === 'vendor' && this.isActive && !this.isBanned && !this.isFrozen,
    canAccessVendorDashboard: this.role === 'vendor' && this.isActive && !this.isBanned && !this.isFrozen,
    
    // Customer restrictions when frozen
    canPlaceOrders: this.role === 'customer' && this.isActive && !this.isBanned && !this.isFrozen,
    canMakePayments: this.isActive && !this.isBanned && !this.isFrozen
  };
});

// Pre-save middleware to hash password
userSchema.pre("save", async function(next) {
  if (!this.isModified("password")) return next();
  
  try {
    this.password = await bcrypt.hash(this.password, 12);
    next();
  } catch (error) {
    next(error);
  }
});

// Pre-save middleware to update totalWarnings
userSchema.pre("save", function(next) {
  if (this.isModified('warnings')) {
    this.totalWarnings = this.warnings.length;
  }
  next();
});

// Pre-save middleware to update timestamps for ban/freeze
userSchema.pre("save", function(next) {
  const now = new Date();
  
  if (this.isModified('isBanned') && this.isBanned && !this.bannedAt) {
    this.bannedAt = now;
  }
  
  if (this.isModified('isFrozen') && this.isFrozen && !this.frozenAt) {
    this.frozenAt = now;
  }
  
  if (this.isModified('isBanned') && !this.isBanned) {
    this.banReason = undefined;
    this.bannedAt = undefined;
    this.bannedBy = undefined;
    this.bannedByName = undefined;
  }
  
  if (this.isModified('isFrozen') && !this.isFrozen) {
    this.freezeReason = undefined;
    this.frozenAt = undefined;
    this.frozenBy = undefined;
    this.frozenByName = undefined;
  }
  
  next();
});

// Pre-save middleware to handle creator info for admins/vendors
userSchema.pre("save", function(next) {
  // Set default commission rate for admins
  if (this.role === 'admin' && !this.commissionRate) {
    this.commissionRate = 10;
  }
  
  // Set default verification status for vendors
  if (this.role === 'vendor' && !this.vendorInfo.verificationStatus) {
    this.vendorInfo.verificationStatus = 'pending';
  }
  
  next();
});

// Method to compare password
userSchema.methods.comparePassword = async function(candidatePassword) {
  try {
    return await bcrypt.compare(candidatePassword, this.password);
  } catch (error) {
    throw new Error('Password comparison failed');
  }
};

// Method to check if user can perform actions
userSchema.methods.canPerformAction = function() {
  return this.isActive && !this.isBanned && !this.isFrozen;
};

// Method to check if user can login
userSchema.methods.canLogin = function() {
  return this.isActive && !this.isBanned;
};

// Method to check if user can access dashboard
userSchema.methods.canAccessDashboard = function() {
  return this.isActive && !this.isBanned && !this.isFrozen;
};

// Method to check if admin can perform admin actions
userSchema.methods.canPerformAdminActions = function() {
  return this.role === 'admin' && this.isActive && !this.isBanned && !this.isFrozen;
};

// Method to check if vendor can perform vendor actions
userSchema.methods.canPerformVendorActions = function() {
  return this.role === 'vendor' && this.isActive && !this.isBanned && !this.isFrozen;
};

// Method to check if admin can create vendors
userSchema.methods.canCreateVendors = function() {
  return this.role === 'admin' && this.isActive && !this.isBanned && !this.isFrozen;
};

// Method to check if vendor can add products
userSchema.methods.canAddProducts = function() {
  return this.role === 'vendor' && this.isActive && !this.isBanned && !this.isFrozen;
};

// Method to check if user can receive payments
userSchema.methods.canReceivePayments = function() {
  return this.isActive && !this.isBanned && !this.isFrozen;
};

// Method to get account restrictions message
userSchema.methods.getRestrictionsMessage = function() {
  if (this.isBanned) {
    return 'Your account has been banned. Please contact support.';
  }
  if (this.isFrozen) {
    if (this.role === 'admin') {
      return 'Your admin account has been frozen. You cannot access the admin panel or create vendors until your account is unfrozen.';
    }
    if (this.role === 'vendor') {
      return 'Your vendor account has been frozen. You cannot add products, manage your store, or access the vendor dashboard until your account is unfrozen.';
    }
    return 'Your account has been frozen. You cannot perform any actions until it is unfrozen.';
  }
  if (!this.isActive) {
    return 'Your account is inactive. Please contact support.';
  }
  return null;
};

// Method to get role-specific freeze message
userSchema.methods.getFreezeMessage = function() {
  if (!this.isFrozen) return null;
  
  const messages = {
    admin: 'Admin account frozen - Cannot access admin panel or create vendors',
    vendor: 'Vendor account frozen - Cannot add products or access vendor dashboard',
    customer: 'Account frozen - Cannot place orders or make payments',
    super_admin: 'Account frozen - Administrative access restricted',
    master_admin: 'Account frozen - Administrative access restricted'
  };
  
  return messages[this.role] || 'Account frozen - All actions restricted';
};

// Method to add warning
userSchema.methods.addWarning = function(message, issuedBy, issuedByName, severity = 'medium') {
  this.warnings.push({
    message,
    issuedBy,
    issuedByName,
    severity
  });
  this.lastWarningAt = new Date();
  this.totalWarnings = this.warnings.length;
};

// Method to acknowledge warning
userSchema.methods.acknowledgeWarning = function(warningId) {
  const warning = this.warnings.id(warningId);
  if (warning) {
    warning.isAcknowledged = true;
    warning.acknowledgedAt = new Date();
  }
};

// Method to clear all warnings
userSchema.methods.clearWarnings = function() {
  this.warnings = [];
  this.totalWarnings = 0;
  this.lastWarningAt = undefined;
};

// Method to ban user
userSchema.methods.ban = function(reason, bannedBy, bannedByName) {
  this.isBanned = true;
  this.banReason = reason;
  this.bannedBy = bannedBy;
  this.bannedByName = bannedByName;
  this.bannedAt = new Date();
};

// Method to unban user
userSchema.methods.unban = function() {
  this.isBanned = false;
  this.banReason = undefined;
  this.bannedBy = undefined;
  this.bannedByName = undefined;
  this.bannedAt = undefined;
};

// Method to freeze user
userSchema.methods.freeze = function(reason, frozenBy, frozenByName) {
  this.isFrozen = true;
  this.freezeReason = reason;
  this.frozenBy = frozenBy;
  this.frozenByName = frozenByName;
  this.frozenAt = new Date();
};

// Method to unfreeze user
userSchema.methods.unfreeze = function() {
  this.isFrozen = false;
  this.freezeReason = undefined;
  this.frozenBy = undefined;
  this.frozenByName = undefined;
  this.frozenAt = undefined;
};

// Method to check if account is locked due to failed login attempts
userSchema.methods.isLocked = function() {
  return !!(this.lockUntil && this.lockUntil > Date.now());
};

// Method to increment login attempts
userSchema.methods.incrementLoginAttempts = function() {
  // If we have a previous lock that has expired, restart at 1
  if (this.lockUntil && this.lockUntil < Date.now()) {
    return this.updateOne({
      $set: { loginAttempts: 1 },
      $unset: { lockUntil: 1 }
    });
  }
  
  // Otherwise, increment
  const updates = { $inc: { loginAttempts: 1 } };
  
  // Lock the account if we've reached max attempts and it's not already locked
  if (this.loginAttempts + 1 >= 5 && !this.isLocked()) {
    updates.$set = { lockUntil: Date.now() + (2 * 60 * 60 * 1000) }; // 2 hours
  }
  
  return this.updateOne(updates);
};

// Method to reset login attempts after successful login
userSchema.methods.resetLoginAttempts = function() {
  return this.updateOne({
    $set: { loginAttempts: 0 },
    $unset: { lockUntil: 1 }
  });
};

// Method to get user statistics
userSchema.methods.getStats = async function() {
  const Order = mongoose.model('Order');
  const Product = mongoose.model('Product');
  
  const stats = {
    totalOrders: 0,
    totalProducts: 0,
    totalRevenue: 0,
    totalEarnings: 0
  };

  if (this.role === 'customer') {
    stats.totalOrders = await Order.countDocuments({ customer: this._id });
    const revenueData = await Order.aggregate([
      { $match: { customer: this._id, status: 'delivered' } },
      { $group: { _id: null, total: { $sum: '$totalAmount' } } }
    ]);
    stats.totalSpent = revenueData[0]?.total || 0;
  } else if (this.role === 'vendor') {
    stats.totalProducts = await Product.countDocuments({ vendor: this._id });
    
    const vendorProducts = await Product.find({ vendor: this._id });
    const productIds = vendorProducts.map(p => p._id);
    
    stats.totalOrders = await Order.countDocuments({ 
      'items.product': { $in: productIds } 
    });
    
    const earningsData = await Order.aggregate([
      { 
        $match: { 
          status: 'delivered',
          'items.product': { $in: productIds } 
        } 
      },
      { $group: { _id: null, total: { $sum: '$vendorEarnings' } } }
    ]);
    stats.totalEarnings = earningsData[0]?.total || 0;
  }

  return stats;
};

// Method to get user summary for dashboard
userSchema.methods.getDashboardSummary = async function() {
  const summary = {
    user: {
      name: this.name,
      email: this.email,
      role: this.role,
      status: this.status,
      isVerified: this.isVerified,
      createdAt: this.createdAt
    },
    stats: await this.getStats(),
    restrictions: this.restrictions,
    restrictionsMessage: this.getRestrictionsMessage(),
    freezeMessage: this.getFreezeMessage(),
    warnings: {
      total: this.totalWarnings,
      lastWarning: this.lastWarningAt
    }
  };

  // Add role-specific information
  if (this.role === 'vendor') {
    summary.vendorInfo = this.vendorInfo;
    summary.businessInfo = {
      businessName: this.vendorInfo.businessName,
      businessType: this.vendorInfo.businessType,
      verificationStatus: this.vendorInfo.verificationStatus
    };
  } else if (this.role === 'admin') {
    summary.adminInfo = {
      commissionRate: this.commissionRate,
      createdBy: this.creatorInfo
    };
  }

  // Add creator information for admins and vendors
  if (this.role === 'admin' || this.role === 'vendor') {
    summary.creatorInfo = this.creatorInfo;
  }

  return summary;
};

// Static method to find active users
userSchema.statics.findActiveUsers = function() {
  return this.find({ 
    isActive: true, 
    isBanned: false, 
    isFrozen: false 
  });
};

// Static method to find users by role
userSchema.statics.findByRole = function(role) {
  return this.find({ role });
};

// Static method to find users created by specific user
userSchema.statics.findByCreator = function(creatorId) {
  return this.find({ createdBy: creatorId });
};

// Static method to find vendors created by specific admin
userSchema.statics.findVendorsByAdmin = function(adminId) {
  return this.find({ 
    role: 'vendor', 
    createdBy: adminId 
  });
};

// Static method to get user count by status
userSchema.statics.getUserCounts = async function() {
  const counts = await this.aggregate([
    {
      $group: {
        _id: null,
        total: { $sum: 1 },
        active: {
          $sum: {
            $cond: [
              { $and: [{ $eq: ['$isActive', true] }, { $eq: ['$isBanned', false] }, { $eq: ['$isFrozen', false] }] },
              1,
              0
            ]
          }
        },
        banned: { $sum: { $cond: [{ $eq: ['$isBanned', true] }, 1, 0] } },
        frozen: { $sum: { $cond: [{ $eq: ['$isFrozen', true] }, 1, 0] } },
        inactive: { $sum: { $cond: [{ $eq: ['$isActive', false] }, 1, 0] } },
        superAdmins: { $sum: { $cond: [{ $eq: ['$role', 'super_admin'] }, 1, 0] } },
        admins: { $sum: { $cond: [{ $eq: ['$role', 'admin'] }, 1, 0] } },
        vendors: { $sum: { $cond: [{ $eq: ['$role', 'vendor'] }, 1, 0] } },
        customers: { $sum: { $cond: [{ $eq: ['$role', 'customer'] }, 1, 0] } }
      }
    }
  ]);

  return counts[0] || {
    total: 0,
    active: 0,
    banned: 0,
    frozen: 0,
    inactive: 0,
    superAdmins: 0,
    admins: 0,
    vendors: 0,
    customers: 0
  };
};

// Static method to get creation statistics
userSchema.statics.getCreationStats = async function() {
  const stats = await this.aggregate([
    {
      $match: {
        role: { $in: ['admin', 'vendor'] }
      }
    },
    {
      $group: {
        _id: {
          createdBy: '$createdBy',
          createdByName: '$createdByName',
          createdByRole: '$createdByRole'
        },
        totalCreated: { $sum: 1 },
        adminsCreated: {
          $sum: { $cond: [{ $eq: ['$role', 'admin'] }, 1, 0] }
        },
        vendorsCreated: {
          $sum: { $cond: [{ $eq: ['$role', 'vendor'] }, 1, 0] }
        },
        activeUsers: {
          $sum: {
            $cond: [
              { $and: [{ $eq: ['$isActive', true] }, { $eq: ['$isBanned', false] }, { $eq: ['$isFrozen', false] }] },
              1,
              0
            ]
          }
        },
        bannedUsers: {
          $sum: { $cond: [{ $eq: ['$isBanned', true] }, 1, 0] }
        },
        frozenUsers: {
          $sum: { $cond: [{ $eq: ['$isFrozen', true] }, 1, 0] }
        }
      }
    },
    {
      $sort: { totalCreated: -1 }
    }
  ]);

  return stats;
};

// Static method to get admin creation stats
userSchema.statics.getAdminCreationStats = async function(adminId) {
  const stats = await this.aggregate([
    {
      $match: {
        createdBy: mongoose.Types.ObjectId(adminId),
        role: 'vendor'
      }
    },
    {
      $group: {
        _id: null,
        totalVendors: { $sum: 1 },
        activeVendors: {
          $sum: {
            $cond: [
              { $and: [{ $eq: ['$isActive', true] }, { $eq: ['$isBanned', false] }, { $eq: ['$isFrozen', false] }] },
              1,
              0
            ]
          }
        },
        bannedVendors: {
          $sum: { $cond: [{ $eq: ['$isBanned', true] }, 1, 0] }
        },
        frozenVendors: {
          $sum: { $cond: [{ $eq: ['$isFrozen', true] }, 1, 0] }
        },
        vendorsWithWarnings: {
          $sum: { $cond: [{ $gt: ['$totalWarnings', 0] }, 1, 0] }
        }
      }
    }
  ]);

  return stats[0] || {
    totalVendors: 0,
    activeVendors: 0,
    bannedVendors: 0,
    frozenVendors: 0,
    vendorsWithWarnings: 0
  };
};

// Static method to get recent users
userSchema.statics.getRecentUsers = function(days = 7, limit = 10) {
  const date = new Date();
  date.setDate(date.getDate() - days);

  return this.find({
    createdAt: { $gte: date }
  })
  .sort({ createdAt: -1 })
  .limit(limit)
  .select('name email role createdAt createdByName createdByRole');
};

// Static method to search users with filters
userSchema.statics.searchUsers = function(filters = {}) {
  const {
    role = '',
    search = '',
    status = '',
    createdBy = '',
    page = 1,
    limit = 50
  } = filters;

  let query = {};

  // Filter by role
  if (role) {
    query.role = role;
  }

  // Filter by creator
  if (createdBy) {
    query.createdBy = createdBy;
  }

  // Search by name, email, or business name
  if (search) {
    query.$or = [
      { name: { $regex: search, $options: 'i' } },
      { email: { $regex: search, $options: 'i' } },
      { 'vendorInfo.businessName': { $regex: search, $options: 'i' } }
    ];
  }

  // Filter by status
  if (status) {
    switch (status) {
      case 'active':
        query.isActive = true;
        query.isBanned = false;
        query.isFrozen = false;
        break;
      case 'inactive':
        query.isActive = false;
        break;
      case 'banned':
        query.isBanned = true;
        break;
      case 'frozen':
        query.isFrozen = true;
        break;
    }
  }

  const skip = (page - 1) * limit;

  return this.find(query)
    .select('-password -resetPasswordToken -emailVerificationToken')
    .populate('createdBy', 'name email role')
    .sort({ createdAt: -1 })
    .limit(limit)
    .skip(skip);
};

// Method to get user activity summary
userSchema.methods.getActivitySummary = async function() {
  const summary = {
    lastLogin: this.lastLogin,
    totalWarnings: this.totalWarnings,
    restrictions: this.restrictions,
    restrictionsMessage: this.getRestrictionsMessage(),
    freezeMessage: this.getFreezeMessage()
  };

  // Add role-specific stats
  if (this.role === 'vendor') {
    const vendorStats = await this.getStats();
    summary.vendorStats = vendorStats;
    summary.isVerified = this.vendorInfo.verificationStatus === 'verified';
  } else if (this.role === 'customer') {
    const customerStats = await this.getStats();
    summary.customerStats = customerStats;
  }

  return summary;
};

// Remove sensitive information from JSON output
userSchema.methods.toJSON = function() {
  const user = this.toObject();
  
  // Remove sensitive fields
  delete user.password;
  delete user.resetPasswordToken;
  delete user.resetPasswordExpires;
  delete user.emailVerificationToken;
  delete user.emailVerificationExpires;
  delete user.loginAttempts;
  delete user.lockUntil;
  delete user.ipAddress;
  delete user.userAgent;
  
  return user;
};

// Transform for API responses
userSchema.set('toJSON', {
  virtuals: true,
  transform: function(doc, ret) {
    ret.id = ret._id;
    delete ret._id;
    delete ret.__v;
    
    // Ensure virtuals are included
    if (ret.status) {
      ret.status = ret.status;
    }
    if (ret.isVerified !== undefined) {
      ret.isVerified = ret.isVerified;
    }
    if (ret.creatorInfo) {
      ret.creatorInfo = ret.creatorInfo;
    }
    if (ret.restrictions) {
      ret.restrictions = ret.restrictions;
    }
    
    return ret;
  }
});

export default mongoose.model("User", userSchema);