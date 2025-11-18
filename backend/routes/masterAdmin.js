import express from 'express';
import { body, validationResult } from 'express-validator';
import { auth } from '../middleware/auth.js'; // FIXED: Import named export
import { requireRole } from '../middleware/auth.js'; // FIXED: Import from same file
import User from '../models/User.js';
import Product from '../models/Product.js';
import Order from '../models/Order.js';
import Transaction from '../models/Transaction.js';

const router = express.Router();

// All routes require master admin privileges - FIXED: Added path parameter
router.use('/', auth, requireRole(['super_admin', 'master_admin']));

// ==================== DASHBOARD ROUTES ====================
// Master dashboard stats
router.get('/dashboard/stats', async (req, res) => {
  try {
    const [
      totalUsers,
      totalProducts,
      totalOrders,
      totalRevenue,
      totalCommission,
      pendingOrders,
      activeVendors,
      activeAdmins
    ] = await Promise.all([
      User.countDocuments(),
      Product.countDocuments(),
      Order.countDocuments(),
      Order.aggregate([
        { $match: { status: 'delivered' } },
        { $group: { _id: null, total: { $sum: '$totalAmount' } } }
      ]),
      Order.aggregate([
        { $match: { status: 'delivered' } },
        { $group: { _id: null, total: { $sum: '$commission' } } }
      ]),
      Order.countDocuments({ status: 'pending' }),
      User.countDocuments({ role: 'vendor', isActive: true, isBanned: false }),
      User.countDocuments({ role: { $in: ['admin', 'super_admin', 'master_admin'] }, isActive: true })
    ]);

    const stats = {
      totalUsers,
      totalProducts,
      totalOrders,
      totalRevenue: totalRevenue[0]?.total || 0,
      totalCommission: totalCommission[0]?.total || 0,
      pendingOrders,
      activeVendors,
      activeAdmins
    };

    res.json({
      status: 'success',
      data: { stats }
    });

  } catch (error) {
    console.error('Master dashboard stats error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to fetch dashboard statistics'
    });
  }
});

// Platform analytics
router.get('/dashboard/analytics', async (req, res) => {
  try {
    // Get analytics for the last 30 days
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const [
      newUsers,
      newOrders,
      revenueData,
      userGrowth
    ] = await Promise.all([
      User.countDocuments({ createdAt: { $gte: thirtyDaysAgo } }),
      Order.countDocuments({ createdAt: { $gte: thirtyDaysAgo } }),
      Order.aggregate([
        { $match: { status: 'delivered', createdAt: { $gte: thirtyDaysAgo } } },
        { $group: { _id: null, total: { $sum: '$totalAmount' } } }
      ]),
      User.aggregate([
        { $match: { createdAt: { $gte: thirtyDaysAgo } } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
            count: { $sum: 1 }
          }
        },
        { $sort: { _id: 1 } }
      ])
    ]);

    const analytics = {
      period: 'last_30_days',
      newUsers,
      newOrders,
      revenue: revenueData[0]?.total || 0,
      userGrowth
    };

    res.json({
      status: 'success',
      data: { analytics }
    });

  } catch (error) {
    console.error('Platform analytics error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to fetch platform analytics'
    });
  }
});

// Dashboard overview
router.get('/dashboard/overview', async (req, res) => {
  try {
    const [
      recentOrders,
      recentUsers,
      topProducts,
      systemHealth
    ] = await Promise.all([
      Order.find()
        .populate('customer', 'name email')
        .populate('items.product', 'name price')
        .sort({ createdAt: -1 })
        .limit(10),
      User.find()
        .select('name email role createdAt')
        .sort({ createdAt: -1 })
        .limit(10),
      Product.find()
        .populate('vendor', 'name email')
        .sort({ salesCount: -1 })
        .limit(10),
      // Basic system health check
      Promise.resolve({
        database: 'connected',
        server: 'running',
        uptime: process.uptime(),
        memory: process.memoryUsage()
      })
    ]);

    const overview = {
      recentOrders,
      recentUsers,
      topProducts,
      systemHealth
    };

    res.json({
      status: 'success',
      data: { overview }
    });

  } catch (error) {
    console.error('Dashboard overview error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to fetch dashboard overview'
    });
  }
});

// System health
router.get('/dashboard/health', async (req, res) => {
  try {
    const health = {
      timestamp: new Date().toISOString(),
      system: {
        nodeVersion: process.version,
        platform: process.platform,
        uptime: process.uptime(),
        memory: process.memoryUsage()
      },
      database: {
        users: await User.countDocuments(),
        products: await Product.countDocuments(),
        orders: await Order.countDocuments(),
        transactions: await Transaction.countDocuments()
      },
      services: {
        authentication: 'active',
        database: 'connected',
        fileStorage: 'active'
      }
    };

    res.json({
      status: 'success',
      data: { health }
    });

  } catch (error) {
    console.error('System health error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to fetch system health'
    });
  }
});

// ==================== USER MANAGEMENT ROUTES ====================
// Get all users with filtering
router.get('/users', async (req, res) => {
  try {
    const { page = 1, limit = 20, role, search, status } = req.query;
    
    let query = {};
    
    if (role) {
      query.role = role;
    }
    
    if (status) {
      if (status === 'banned') query.isBanned = true;
      if (status === 'frozen') query.isFrozen = true;
      if (status === 'active') {
        query.isActive = true;
        query.isBanned = false;
        query.isFrozen = false;
      }
    }
    
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } }
      ];
    }

    const users = await User.find(query)
      .select('-password')
      .populate('createdBy', 'name email')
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
          total
        }
      }
    });

  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to fetch users'
    });
  }
});

// Get user details
router.get('/users/:id', async (req, res) => {
  try {
    const user = await User.findById(req.params.id)
      .select('-password')
      .populate('createdBy', 'name email');

    if (!user) {
      return res.status(404).json({
        status: 'error',
        message: 'User not found'
      });
    }

    // Get user's products, orders, and transactions
    const [products, orders, transactions] = await Promise.all([
      Product.find({ vendor: user._id }),
      Order.find({ customer: user._id })
        .populate('items.product')
        .sort({ createdAt: -1 })
        .limit(10),
      Transaction.find({ user: user._id })
        .sort({ createdAt: -1 })
        .limit(10)
    ]);

    res.json({
      status: 'success',
      data: {
        user,
        products,
        orders,
        transactions
      }
    });

  } catch (error) {
    console.error('Get user details error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to fetch user details'
    });
  }
});

// Ban user
router.post('/users/:id/ban', [
  body('reason').notEmpty().withMessage('Ban reason is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        status: 'error',
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { reason } = req.body;
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({
        status: 'error',
        message: 'User not found'
      });
    }

    // Cannot ban master admin
    if (user.role === 'master_admin') {
      return res.status(403).json({
        status: 'error',
        message: 'Cannot ban master admin'
      });
    }

    user.isBanned = true;
    user.banReason = reason;
    user.bannedAt = new Date();
    await user.save();

    res.json({
      status: 'success',
      message: 'User banned successfully',
      data: { user }
    });

  } catch (error) {
    console.error('Ban user error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to ban user'
    });
  }
});

// Unban user
router.post('/users/:id/unban', async (req, res) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({
        status: 'error',
        message: 'User not found'
      });
    }

    user.isBanned = false;
    user.banReason = undefined;
    user.bannedAt = undefined;
    await user.save();

    res.json({
      status: 'success',
      message: 'User unbanned successfully',
      data: { user }
    });

  } catch (error) {
    console.error('Unban user error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to unban user'
    });
  }
});

// Freeze user account
router.post('/users/:id/freeze', [
  body('reason').notEmpty().withMessage('Freeze reason is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        status: 'error',
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { reason } = req.body;
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({
        status: 'error',
        message: 'User not found'
      });
    }

    user.isFrozen = true;
    user.freezeReason = reason;
    user.frozenAt = new Date();
    await user.save();

    res.json({
      status: 'success',
      message: 'User account frozen successfully',
      data: { user }
    });

  } catch (error) {
    console.error('Freeze user error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to freeze user account'
    });
  }
});

// Unfreeze user account
router.post('/users/:id/unfreeze', async (req, res) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({
        status: 'error',
        message: 'User not found'
      });
    }

    user.isFrozen = false;
    user.freezeReason = undefined;
    user.frozenAt = undefined;
    await user.save();

    res.json({
      status: 'success',
      message: 'User account unfrozen successfully',
      data: { user }
    });

  } catch (error) {
    console.error('Unfreeze user error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to unfreeze user account'
    });
  }
});

// ==================== PRODUCT MANAGEMENT ROUTES ====================
router.get('/products', async (req, res) => {
  try {
    const { page = 1, limit = 20, search, status, category } = req.query;
    
    let query = {};
    
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }
    
    if (status) {
      query.status = status;
    }
    
    if (category) {
      query.category = { $regex: category, $options: 'i' };
    }

    const products = await Product.find(query)
      .populate('vendor', 'name email')
      .populate('addedBy', 'name email')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Product.countDocuments(query);

    res.json({
      status: 'success',
      data: {
        products,
        pagination: {
          current: parseInt(page),
          pages: Math.ceil(total / limit),
          total
        }
      }
    });

  } catch (error) {
    console.error('Get products error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to fetch products'
    });
  }
});

// ==================== ORDER MANAGEMENT ROUTES ====================
router.get('/orders', async (req, res) => {
  try {
    const { page = 1, limit = 20, status, search } = req.query;
    
    let query = {};
    
    if (status) {
      query.status = status;
    }
    
    if (search) {
      query.$or = [
        { orderId: { $regex: search, $options: 'i' } }
      ];
    }

    const orders = await Order.find(query)
      .populate('customer', 'name email')
      .populate('items.product', 'name price')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Order.countDocuments(query);

    res.json({
      status: 'success',
      data: {
        orders,
        pagination: {
          current: parseInt(page),
          pages: Math.ceil(total / limit),
          total
        }
      }
    });

  } catch (error) {
    console.error('Get orders error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to fetch orders'
    });
  }
});

export default router;