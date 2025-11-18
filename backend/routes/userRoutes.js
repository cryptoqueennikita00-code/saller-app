// routes/userRoutes.js
import express from "express";
import User from "../models/User.js";

// Import middleware with proper error handling
let auth, requireActiveAccount, requireAdmin;

try {
  // Try named imports first
  const authModule = await import("../middleware/auth.js");
  
  if (authModule.auth && authModule.requireActiveAccount && authModule.requireAdmin) {
    // Named exports found
    auth = authModule.auth;
    requireActiveAccount = authModule.requireActiveAccount;
    requireAdmin = authModule.requireAdmin;
    console.log('Auth middleware loaded successfully');
  } else if (authModule.default) {
    // Default export found
    auth = authModule.default.auth;
    requireActiveAccount = authModule.default.requireActiveAccount;
    requireAdmin = authModule.default.requireAdmin;
    console.log('Auth middleware loaded from default export');
  } else {
    throw new Error('Auth middleware exports not found');
  }
} catch (error) {
  console.warn('Auth middleware not found, using basic fallback:', error.message);
  
  // Fallback basic middleware
  auth = (req, res, next) => {
    try {
      const token = req.header("Authorization")?.replace("Bearer ", "");
      if (!token) {
        return res.status(401).json({ 
          status: 'error',
          message: "No token, authorization denied" 
        });
      }
      // For development only - in production, you should verify JWT properly
      req.user = { userId: 'demo-user-id' };
      next();
    } catch (error) {
      res.status(401).json({ 
        status: 'error',
        message: "Token is not valid" 
      });
    }
  };
  
  requireAdmin = (req, res, next) => {
    console.log('Admin check bypassed - using fallback middleware');
    next();
  };
  
  requireActiveAccount = (req, res, next) => {
    console.log('Active account check bypassed - using fallback middleware');
    next();
  };
}

const router = express.Router();

// Health check route
router.get("/health", (req, res) => {
  res.json({
    status: "success",
    message: "User routes are working",
    timestamp: new Date().toISOString()
  });
});

// Get user profile
router.get("/profile", auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId).select("-password");
    if (!user) {
      return res.status(404).json({ 
        status: 'error',
        message: "User not found" 
      });
    }
    
    res.json({
      status: 'success',
      data: { user }
    });
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({ 
      status: 'error',
      message: "Failed to fetch user profile" 
    });
  }
});

// Get all users (admin only)
router.get("/", auth, requireAdmin, async (req, res) => {
  try {
    const users = await User.find().select("-password");
    res.json({
      status: 'success',
      data: { users }
    });
  } catch (error) {
    console.error('Get all users error:', error);
    res.status(500).json({ 
      status: 'error',
      message: "Failed to fetch users" 
    });
  }
});

// Get dashboard stats
router.get("/dashboard", auth, requireAdmin, async (req, res) => {
  try {
    const totalUsers = await User.countDocuments();
    const totalAdmins = await User.countDocuments({ role: "admin" });
    const totalVendors = await User.countDocuments({ role: "vendor" });
    const totalCustomers = await User.countDocuments({ role: "customer" });
    
    res.json({
      status: 'success',
      data: {
        totalUsers,
        totalAdmins,
        totalVendors,
        totalCustomers
      }
    });
  } catch (error) {
    console.error('Dashboard stats error:', error);
    res.status(500).json({ 
      status: 'error',
      message: "Failed to fetch dashboard statistics" 
    });
  }
});

// Enhanced User Routes with Freeze/Ban Protection

// Get current user profile with enhanced security
router.get("/my-profile", auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId)
      .select("-password -resetPasswordToken -emailVerificationToken");

    if (!user) {
      return res.status(404).json({ 
        status: 'error',
        message: 'User not found' 
      });
    }

    // Check if account is frozen or banned
    if (user.isBanned) {
      return res.status(403).json({
        status: 'error',
        message: 'Account banned. Please contact support.'
      });
    }

    if (user.isFrozen) {
      return res.status(403).json({
        status: 'error',
        message: 'Account frozen. Please contact support.'
      });
    }

    res.json({
      status: 'success',
      data: {
        user: user
      }
    });
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({ 
      status: 'error',
      message: 'Failed to fetch user profile' 
    });
  }
});

// Update user profile
router.put("/my-profile", auth, requireActiveAccount, async (req, res) => {
  try {
    const { name, phone, address, avatar } = req.body;
    const userId = req.user.userId;

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        status: 'error',
        message: 'User not found'
      });
    }

    // Check if account is frozen or banned
    if (user.isBanned) {
      return res.status(403).json({
        status: 'error',
        message: 'Cannot update profile: Account is banned'
      });
    }

    if (user.isFrozen) {
      return res.status(403).json({
        status: 'error',
        message: 'Cannot update profile: Account is frozen'
      });
    }

    const updatedUser = await User.findByIdAndUpdate(
      userId,
      {
        name: name || user.name,
        phone: phone || user.phone,
        address: address || user.address,
        avatar: avatar || user.avatar,
        updatedAt: new Date()
      },
      { new: true, runValidators: true }
    ).select("-password -resetPasswordToken -emailVerificationToken");

    res.json({
      status: 'success',
      message: 'Profile updated successfully',
      data: { user: updatedUser }
    });
  } catch (error) {
    console.error('Update profile error:', error);
    
    if (error.name === 'ValidationError') {
      return res.status(400).json({
        status: 'error',
        message: 'Validation error',
        errors: Object.values(error.errors).map(err => err.message)
      });
    }
    
    res.status(500).json({
      status: 'error',
      message: 'Failed to update profile'
    });
  }
});

// Submit appeal for frozen/banned account
router.post("/appeal", auth, async (req, res) => {
  try {
    const userId = req.user.userId;
    const { message, type = 'freeze_appeal' } = req.body;

    if (!message || message.trim().length < 10) {
      return res.status(400).json({
        status: 'error',
        message: 'Appeal message must be at least 10 characters long'
      });
    }

    const user = await User.findById(userId);
    
    if (!user) {
      return res.status(404).json({
        status: 'error',
        message: 'User not found'
      });
    }

    // Only frozen or banned users can submit appeals
    if (!user.isFrozen && !user.isBanned) {
      return res.status(400).json({
        status: 'error',
        message: 'Appeals can only be submitted for frozen or banned accounts'
      });
    }

    // Initialize appeals array if it doesn't exist
    if (!user.appeals) {
      user.appeals = [];
    }

    const appeal = {
      type: user.isBanned ? 'ban_appeal' : 'freeze_appeal',
      message: message.trim(),
      status: 'pending',
      submittedAt: new Date()
    };

    user.appeals.push(appeal);
    await user.save();

    res.json({
      status: 'success',
      message: 'Appeal submitted successfully. Support will review your case soon.',
      data: {
        appealId: user.appeals[user.appeals.length - 1]._id,
        appealType: appeal.type,
        submittedAt: appeal.submittedAt
      }
    });
  } catch (error) {
    console.error('Submit appeal error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to submit appeal'
    });
  }
});

// Get user's appeals
router.get("/my-appeals", auth, async (req, res) => {
  try {
    const userId = req.user.userId;
    const user = await User.findById(userId).select('appeals name email');

    if (!user) {
      return res.status(404).json({
        status: 'error',
        message: 'User not found'
      });
    }

    res.json({
      status: 'success',
      data: {
        appeals: user.appeals ? user.appeals.sort((a, b) => new Date(b.submittedAt) - new Date(a.submittedAt)) : [],
        userStatus: {
          isBanned: user.isBanned,
          isFrozen: user.isFrozen
        }
      }
    });
  } catch (error) {
    console.error('Get appeals error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to fetch appeals'
    });
  }
});

// Check account status
router.get("/account-status", auth, async (req, res) => {
  try {
    const userId = req.user.userId;
    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({
        status: 'error',
        message: 'User not found'
      });
    }

    // Determine account status
    let status = 'active';
    if (user.isBanned) status = 'banned';
    else if (user.isFrozen) status = 'frozen';
    else if (!user.isActive) status = 'inactive';

    let statusMessage = '';
    if (user.isBanned) {
      statusMessage = `Your account has been banned. Reason: ${user.banReason || 'Violation of terms'}`;
    } else if (user.isFrozen) {
      statusMessage = `Your account has been frozen. Reason: ${user.freezeReason || 'Under review'}`;
    } else if (!user.isActive) {
      statusMessage = 'Your account is currently inactive.';
    } else {
      statusMessage = 'Your account is active and in good standing.';
    }

    res.json({
      status: 'success',
      data: {
        accountStatus: {
          isActive: user.isActive,
          isBanned: user.isBanned,
          isFrozen: user.isFrozen,
          status: status,
          statusMessage: statusMessage,
          freezeReason: user.freezeReason,
          banReason: user.banReason,
          frozenAt: user.frozenAt,
          bannedAt: user.bannedAt
        }
      }
    });
  } catch (error) {
    console.error('Get account status error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to fetch account status'
    });
  }
});

// ADMIN ONLY ROUTES

// Get all users with pagination and filters (admin only)
router.get("/admin/all", auth, requireAdmin, async (req, res) => {
  try {
    const { 
      page = 1, 
      limit = 50, 
      search = '', 
      role = '', 
      status = '' 
    } = req.query;
    
    let query = {};
    
    // Filter by role if specified
    if (role) {
      query.role = role;
    }
    
    // Search functionality
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { 'vendorInfo.businessName': { $regex: search, $options: 'i' } }
      ];
    }

    // Status filter
    if (status) {
      switch (status) {
        case 'active':
          query.isActive = true;
          query.isBanned = false;
          query.isFrozen = false;
          break;
        case 'banned':
          query.isBanned = true;
          break;
        case 'frozen':
          query.isFrozen = true;
          break;
        case 'inactive':
          query.isActive = false;
          break;
      }
    }

    const users = await User.find(query)
      .select('-password -resetPasswordToken -emailVerificationToken')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await User.countDocuments(query);

    res.json({
      status: 'success',
      data: { 
        users,
        pagination: {
          current: parseInt(page),
          pages: Math.ceil(total / limit),
          total,
          limit: parseInt(limit)
        }
      }
    });
  } catch (error) {
    console.error('Get all users error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to fetch users'
    });
  }
});

// Freeze user account (admin only)
router.post("/:id/freeze", auth, requireAdmin, async (req, res) => {
  try {
    const currentUser = await User.findById(req.user.userId);
    const user = await User.findById(req.params.id);
    
    if (!user) {
      return res.status(404).json({
        status: 'error',
        message: 'User not found'
      });
    }

    // Prevent self-freeze
    if (user._id.toString() === currentUser._id.toString()) {
      return res.status(400).json({
        status: 'error',
        message: 'Cannot freeze yourself'
      });
    }

    // Check if already frozen
    if (user.isFrozen) {
      return res.status(400).json({
        status: 'error',
        message: 'User account is already frozen'
      });
    }

    // Update user freeze status
    user.isFrozen = true;
    user.freezeReason = req.body.reason || 'Account under review';
    user.frozenAt = new Date();
    user.frozenBy = currentUser._id;
    user.frozenByName = currentUser.name;
    
    await user.save();

    res.json({
      status: 'success',
      message: 'User account frozen successfully',
      data: {
        frozenUser: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          freezeReason: user.freezeReason,
          frozenAt: user.frozenAt,
          frozenBy: user.frozenByName
        }
      }
    });
  } catch (error) {
    console.error('Freeze user error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to freeze user account'
    });
  }
});

// Unfreeze user account (admin only)
router.post("/:id/unfreeze", auth, requireAdmin, async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    
    if (!user) {
      return res.status(404).json({
        status: 'error',
        message: 'User not found'
      });
    }

    // Check if already unfrozen
    if (!user.isFrozen) {
      return res.status(400).json({
        status: 'error',
        message: 'User account is not frozen'
      });
    }

    // Update user freeze status
    user.isFrozen = false;
    user.freezeReason = undefined;
    user.frozenAt = undefined;
    user.frozenBy = undefined;
    user.frozenByName = undefined;
    
    await user.save();

    res.json({
      status: 'success',
      message: 'User account unfrozen successfully',
      data: {
        unfrozenUser: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role
        }
      }
    });
  } catch (error) {
    console.error('Unfreeze user error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to unfreeze user account'
    });
  }
});

// Ban user account (admin only)
router.post("/:id/ban", auth, requireAdmin, async (req, res) => {
  try {
    const currentUser = await User.findById(req.user.userId);
    const user = await User.findById(req.params.id);
    
    if (!user) {
      return res.status(404).json({
        status: 'error',
        message: 'User not found'
      });
    }

    // Prevent self-ban
    if (user._id.toString() === currentUser._id.toString()) {
      return res.status(400).json({
        status: 'error',
        message: 'Cannot ban yourself'
      });
    }

    // Check if already banned
    if (user.isBanned) {
      return res.status(400).json({
        status: 'error',
        message: 'User is already banned'
      });
    }

    // Update user ban status
    user.isBanned = true;
    user.banReason = req.body.reason || 'Violation of terms';
    user.bannedAt = new Date();
    user.bannedBy = currentUser._id;
    user.bannedByName = currentUser.name;
    
    await user.save();

    res.json({
      status: 'success',
      message: 'User banned successfully',
      data: {
        bannedUser: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          banReason: user.banReason,
          bannedAt: user.bannedAt,
          bannedBy: user.bannedByName
        }
      }
    });
  } catch (error) {
    console.error('Ban user error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to ban user'
    });
  }
});

// Unban user account (admin only)
router.post("/:id/unban", auth, requireAdmin, async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    
    if (!user) {
      return res.status(404).json({
        status: 'error',
        message: 'User not found'
      });
    }

    // Check if already unbanned
    if (!user.isBanned) {
      return res.status(400).json({
        status: 'error',
        message: 'User is not banned'
      });
    }

    // Update user ban status
    user.isBanned = false;
    user.banReason = undefined;
    user.bannedAt = undefined;
    user.bannedBy = undefined;
    user.bannedByName = undefined;
    
    await user.save();

    res.json({
      status: 'success',
      message: 'User unbanned successfully',
      data: {
        unbannedUser: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role
        }
      }
    });
  } catch (error) {
    console.error('Unban user error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to unban user'
    });
  }
});

// Get user statistics (admin only)
router.get("/admin/stats", auth, requireAdmin, async (req, res) => {
  try {
    const [
      totalUsers,
      activeUsers,
      bannedUsers,
      frozenUsers,
      newUsersThisMonth,
      totalAdmins,
      totalVendors,
      totalCustomers
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ isActive: true, isBanned: false, isFrozen: false }),
      User.countDocuments({ isBanned: true }),
      User.countDocuments({ isFrozen: true }),
      User.countDocuments({
        createdAt: {
          $gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1)
        }
      }),
      User.countDocuments({ role: 'admin' }),
      User.countDocuments({ role: 'vendor' }),
      User.countDocuments({ role: 'customer' })
    ]);

    const stats = {
      totalUsers,
      activeUsers,
      bannedUsers,
      frozenUsers,
      newUsersThisMonth,
      inactiveUsers: totalUsers - activeUsers,
      totalAdmins,
      totalVendors,
      totalCustomers
    };

    res.json({
      status: 'success',
      data: { stats }
    });
  } catch (error) {
    console.error('User stats error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to fetch user statistics'
    });
  }
});

// Get user by ID (admin only)
router.get("/admin/user/:id", auth, requireAdmin, async (req, res) => {
  try {
    const user = await User.findById(req.params.id)
      .select('-password -resetPasswordToken -emailVerificationToken');

    if (!user) {
      return res.status(404).json({
        status: 'error',
        message: 'User not found'
      });
    }

    res.json({
      status: 'success',
      data: { user }
    });
  } catch (error) {
    console.error('Get user by ID error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to fetch user'
    });
  }
});

export default router;