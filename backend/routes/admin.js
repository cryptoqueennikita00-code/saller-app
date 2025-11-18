import express from 'express';
import { auth } from '../middleware/auth.js'; // FIXED: Import named export
import User from '../models/User.js';
import Product from '../models/Product.js';
import Order from '../models/Order.js';

const router = express.Router();

// Middleware to check super admin/master admin
const isSuperAdmin = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.userId);
    if (user.role !== 'super_admin' && user.role !== 'master_admin') {
      return res.status(403).json({ 
        status: 'error',
        message: 'Access denied. Super admin required.' 
      });
    }
    next();
  } catch (error) {
    res.status(500).json({ 
      status: 'error',
      message: error.message 
    });
  }
};

// Middleware to check admin or higher
const isAdmin = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.userId);
    if (!['admin', 'super_admin', 'master_admin'].includes(user.role)) {
      return res.status(403).json({ 
        status: 'error',
        message: 'Access denied. Admin required.' 
      });
    }
    next();
  } catch (error) {
    res.status(500).json({ 
      status: 'error',
      message: error.message 
    });
  }
};

// Get comprehensive dashboard data
router.get('/dashboard', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId);
    
    let stats = {};
    
    if (user.role === 'super_admin' || user.role === 'master_admin') {
      // Super Admin/Master Admin - See everything
      const [
        totalAdmins,
        totalVendors,
        totalCustomers,
        totalProducts,
        totalOrders,
        totalRevenue,
        totalCommission,
        pendingOrders,
        deliveredOrders,
        myAdmins,
        myVendors
      ] = await Promise.all([
        User.countDocuments({ role: 'admin' }),
        User.countDocuments({ role: 'vendor' }),
        User.countDocuments({ role: 'customer' }),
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
        Order.countDocuments({ status: 'delivered' }),
        User.countDocuments({ createdBy: user._id, role: 'admin' }),
        User.countDocuments({ createdBy: user._id, role: 'vendor' })
      ]);

      stats = {
        totalAdmins,
        totalVendors,
        totalCustomers,
        totalProducts,
        totalOrders,
        totalRevenue: totalRevenue[0]?.total || 0,
        totalCommission: totalCommission[0]?.total || 0,
        pendingOrders,
        deliveredOrders,
        myAdmins,
        myVendors
      };
    } else if (user.role === 'admin') {
      // Admin - See only their created vendors and related data
      const myVendors = await User.find({ createdBy: user._id, role: 'vendor' });
      const vendorIds = myVendors.map(v => v._id);
      
      const [
        totalVendors,
        totalProducts,
        totalOrders,
        totalRevenue,
        totalCommission,
        pendingOrders,
        deliveredOrders
      ] = await Promise.all([
        User.countDocuments({ createdBy: user._id, role: 'vendor' }),
        Product.countDocuments({ vendor: { $in: vendorIds } }),
        Order.countDocuments({ 
          'items.product': { 
            $in: await Product.find({ vendor: { $in: vendorIds } }).distinct('_id') 
          } 
        }),
        Order.aggregate([
          { 
            $match: { 
              status: 'delivered',
              'items.product': { 
                $in: await Product.find({ vendor: { $in: vendorIds } }).distinct('_id') 
              } 
            } 
          },
          { $group: { _id: null, total: { $sum: '$totalAmount' } } }
        ]),
        Order.aggregate([
          { 
            $match: { 
              status: 'delivered',
              'items.product': { 
                $in: await Product.find({ vendor: { $in: vendorIds } }).distinct('_id') 
              } 
            } 
          },
          { $group: { _id: null, total: { $sum: '$commission' } } }
        ]),
        Order.countDocuments({ 
          status: 'pending',
          'items.product': { 
            $in: await Product.find({ vendor: { $in: vendorIds } }).distinct('_id') 
          } 
        }),
        Order.countDocuments({ 
          status: 'delivered',
          'items.product': { 
            $in: await Product.find({ vendor: { $in: vendorIds } }).distinct('_id') 
          } 
        })
      ]);

      stats = {
        totalVendors,
        totalProducts,
        totalOrders,
        totalRevenue: totalRevenue[0]?.total || 0,
        totalCommission: totalCommission[0]?.total || 0,
        pendingOrders,
        deliveredOrders
      };
    } else if (user.role === 'vendor') {
      const vendorProducts = await Product.find({ vendor: req.user.userId });
      const productIds = vendorProducts.map(p => p._id);
      
      const [
        totalProducts,
        totalOrders,
        totalEarnings,
        pendingOrders,
        deliveredOrders,
        recentOrders
      ] = await Promise.all([
        Product.countDocuments({ vendor: req.user.userId }),
        Order.countDocuments({ 
          'items.product': { $in: productIds } 
        }),
        Order.aggregate([
          { 
            $match: { 
              status: 'delivered',
              'items.product': { $in: productIds } 
            } 
          },
          { $group: { _id: null, total: { $sum: '$vendorEarnings' } } }
        ]),
        Order.countDocuments({ 
          status: 'pending',
          'items.product': { $in: productIds } 
        }),
        Order.countDocuments({ 
          status: 'delivered',
          'items.product': { $in: productIds } 
        }),
        Order.find({ 
          'items.product': { $in: productIds } 
        })
          .populate('customer', 'name email')
          .populate('items.product', 'name price')
          .sort({ createdAt: -1 })
          .limit(5)
      ]);

      stats = {
        totalProducts,
        totalOrders,
        totalEarnings: totalEarnings[0]?.total || 0,
        pendingOrders,
        deliveredOrders,
        recentOrders
      };
    }
    
    res.json({
      status: 'success',
      data: { stats }
    });
  } catch (error) {
    console.error('Dashboard stats error:', error);
    res.status(500).json({ 
      status: 'error',
      message: 'Server error while fetching dashboard statistics' 
    });
  }
});

// Get master admin dashboard stats
router.get('/dashboard-stats', auth, isSuperAdmin, async (req, res) => {
  try {
    const [
      totalAdmins,
      totalProducts,
      totalRevenue,
      totalCommission
    ] = await Promise.all([
      User.countDocuments({ 
        role: { $in: ['admin', 'super_admin'] } 
      }),
      Product.countDocuments(),
      Order.aggregate([
        { $match: { status: 'delivered' } },
        { $group: { _id: null, total: { $sum: '$totalAmount' } } }
      ]),
      Order.aggregate([
        { $match: { status: 'delivered' } },
        { $group: { _id: null, total: { $sum: '$commission' } } }
      ])
    ]);

    const stats = {
      totalAdmins,
      totalProducts,
      totalRevenue: totalRevenue[0]?.total || 0,
      totalCommission: totalCommission[0]?.total || 0
    };

    res.json({
      status: 'success',
      data: { stats }
    });
  } catch (error) {
    console.log('Dashboard stats error:', error);
    res.status(500).json({ 
      status: 'error',
      message: 'Server error while fetching dashboard statistics' 
    });
  }
});

// Get all users with creator tracking
router.get('/all-users', auth, async (req, res) => {
  try {
    const currentUser = await User.findById(req.user.userId);
    const { role = '', page = 1, limit = 50, search = '' } = req.query;
    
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

    // Admin can only see vendors they created
    if (currentUser.role === 'admin') {
      if (role === 'vendor') {
        query.createdBy = currentUser._id;
      } else {
        // Admin can only see vendors, not other admins or super admins
        query.role = 'vendor';
        query.createdBy = currentUser._id;
      }
    }

    const users = await User.find(query)
      .select('-password')
      .populate('createdBy', 'name email role')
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
    console.error('Get all users error:', error);
    res.status(500).json({ 
      status: 'error',
      message: 'Server error while fetching users' 
    });
  }
});

// Create admin (only for super admin/master admin)
router.post('/create-admin', auth, isSuperAdmin, async (req, res) => {
  try {
    const { name, email, password, commissionRate, phone } = req.body;
    const currentUser = await User.findById(req.user.userId);
    
    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ 
        status: 'error',
        message: 'User with this email already exists' 
      });
    }

    const admin = new User({
      name,
      email,
      password,
      phone,
      role: 'admin',
      createdBy: currentUser._id,
      createdByName: currentUser.name,
      createdByRole: currentUser.role,
      commissionRate: commissionRate || 10,
      isActive: true
    });
    
    await admin.save();
    
    res.status(201).json({ 
      status: 'success',
      message: 'Admin created successfully', 
      data: {
        admin: {
          id: admin._id,
          name: admin.name,
          email: admin.email,
          role: admin.role,
          phone: admin.phone,
          commissionRate: admin.commissionRate,
          createdBy: admin.createdByName,
          createdByRole: admin.createdByRole
        }
      }
    });
  } catch (error) {
    console.error('Create admin error:', error);
    res.status(500).json({ 
      status: 'error',
      message: 'Server error while creating admin' 
    });
  }
});

// Create vendor (for admin and super admin/master admin)
router.post('/create-vendor', auth, isAdmin, async (req, res) => {
  try {
    const { name, email, password, phone, businessName, businessType, address } = req.body;
    const currentUser = await User.findById(req.user.userId);
    
    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ 
        status: 'error',
        message: 'User with this email already exists' 
      });
    }

    const vendor = new User({
      name,
      email,
      password,
      phone,
      role: 'vendor',
      createdBy: currentUser._id,
      createdByName: currentUser.name,
      createdByRole: currentUser.role,
      vendorInfo: {
        businessName,
        businessType,
        address,
        verificationStatus: 'pending'
      },
      isActive: true
    });
    
    await vendor.save();
    
    res.status(201).json({ 
      status: 'success',
      message: 'Vendor created successfully', 
      data: {
        vendor: {
          id: vendor._id,
          name: vendor.name,
          email: vendor.email,
          role: vendor.role,
          phone: vendor.phone,
          businessName: vendor.vendorInfo.businessName,
          businessType: vendor.vendorInfo.businessType,
          createdBy: vendor.createdByName,
          createdByRole: vendor.createdByRole
        }
      }
    });
  } catch (error) {
    console.error('Create vendor error:', error);
    res.status(500).json({ 
      status: 'error',
      message: 'Server error while creating vendor' 
    });
  }
});

// Get my created users (for admin dashboard)
router.get('/my-users', auth, isAdmin, async (req, res) => {
  try {
    const currentUser = await User.findById(req.user.userId);
    const { role = '', page = 1, limit = 20 } = req.query;
    
    let query = { createdBy: currentUser._id };
    
    if (role) {
      query.role = role;
    }

    const users = await User.find(query)
      .select('-password')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await User.countDocuments(query);

    // Get stats for my users
    const stats = {
      totalVendors: await User.countDocuments({ createdBy: currentUser._id, role: 'vendor' }),
      totalAdmins: await User.countDocuments({ createdBy: currentUser._id, role: 'admin' }),
      activeUsers: await User.countDocuments({ 
        createdBy: currentUser._id, 
        isActive: true, 
        isBanned: false, 
        isFrozen: false 
      }),
      bannedUsers: await User.countDocuments({ createdBy: currentUser._id, isBanned: true }),
      frozenUsers: await User.countDocuments({ createdBy: currentUser._id, isFrozen: true })
    };

    res.json({
      status: 'success',
      data: { 
        users,
        stats,
        pagination: {
          current: parseInt(page),
          pages: Math.ceil(total / limit),
          total
        }
      }
    });
  } catch (error) {
    console.error('Get my users error:', error);
    res.status(500).json({ 
      status: 'error',
      message: 'Server error while fetching your users' 
    });
  }
});

// Get all admins (only for super admin/master admin)
router.get('/admins', auth, isSuperAdmin, async (req, res) => {
  try {
    const { page = 1, limit = 10, search = '' } = req.query;
    
    let query = { role: 'admin' };
    
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } }
      ];
    }

    const admins = await User.find(query)
      .select('-password')
      .populate('createdBy', 'name email role')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await User.countDocuments(query);

    res.json({
      status: 'success',
      data: {
        admins,
        pagination: {
          current: parseInt(page),
          pages: Math.ceil(total / limit),
          total
        }
      }
    });
  } catch (error) {
    console.error('Get admins error:', error);
    res.status(500).json({ 
      status: 'error',
      message: 'Server error while fetching admins' 
    });
  }
});

// Get admin by ID
router.get('/admins/:id', auth, isSuperAdmin, async (req, res) => {
  try {
    const admin = await User.findById(req.params.id)
      .select('-password')
      .populate('createdBy', 'name email role');

    if (!admin || admin.role !== 'admin') {
      return res.status(404).json({ 
        status: 'error',
        message: 'Admin not found' 
      });
    }

    res.json({
      status: 'success',
      data: { admin }
    });
  } catch (error) {
    console.error('Get admin error:', error);
    res.status(500).json({ 
      status: 'error',
      message: 'Server error while fetching admin' 
    });
  }
});

// Update admin
router.put('/admins/:id', auth, isSuperAdmin, async (req, res) => {
  try {
    const { name, email, phone, commissionRate, isActive } = req.body;
    
    const admin = await User.findById(req.params.id);
    if (!admin || admin.role !== 'admin') {
      return res.status(404).json({ 
        status: 'error',
        message: 'Admin not found' 
      });
    }

    // Check if email is being changed and if it's already taken
    if (email && email !== admin.email) {
      const existingUser = await User.findOne({ email });
      if (existingUser) {
        return res.status(400).json({ 
          status: 'error',
          message: 'Email already taken' 
        });
      }
    }

    const updatedAdmin = await User.findByIdAndUpdate(
      req.params.id,
      {
        name: name || admin.name,
        email: email || admin.email,
        phone: phone || admin.phone,
        commissionRate: commissionRate !== undefined ? commissionRate : admin.commissionRate,
        isActive: isActive !== undefined ? isActive : admin.isActive
      },
      { new: true }
    ).select('-password');

    res.json({ 
      status: 'success',
      message: 'Admin updated successfully', 
      data: { admin: updatedAdmin }
    });
  } catch (error) {
    console.error('Update admin error:', error);
    res.status(500).json({ 
      status: 'error',
      message: 'Server error while updating admin' 
    });
  }
});

// Delete admin (soft delete)
router.delete('/admins/:id', auth, isSuperAdmin, async (req, res) => {
  try {
    const admin = await User.findById(req.params.id);
    
    if (!admin || admin.role !== 'admin') {
      return res.status(404).json({ 
        status: 'error',
        message: 'Admin not found' 
      });
    }

    // Prevent self-deletion
    if (admin._id.toString() === req.user.userId) {
      return res.status(400).json({ 
        status: 'error',
        message: 'Cannot delete yourself' 
      });
    }

    // Soft delete by deactivating
    const updatedAdmin = await User.findByIdAndUpdate(
      req.params.id,
      { isActive: false },
      { new: true }
    ).select('-password');

    res.json({ 
      status: 'success',
      message: 'Admin deactivated successfully', 
      data: { admin: updatedAdmin }
    });
  } catch (error) {
    console.error('Delete admin error:', error);
    res.status(500).json({ 
      status: 'error',
      message: 'Server error while deactivating admin' 
    });
  }
});

// Activate admin
router.put('/admins/:id/activate', auth, isSuperAdmin, async (req, res) => {
  try {
    const admin = await User.findByIdAndUpdate(
      req.params.id,
      { isActive: true },
      { new: true }
    ).select('-password');

    if (!admin || admin.role !== 'admin') {
      return res.status(404).json({ 
        status: 'error',
        message: 'Admin not found' 
      });
    }

    res.json({ 
      status: 'success',
      message: 'Admin activated successfully', 
      data: { admin }
    });
  } catch (error) {
    console.error('Activate admin error:', error);
    res.status(500).json({ 
      status: 'error',
      message: 'Server error while activating admin' 
    });
  }
});

// Ban user (with creator tracking)
router.put('/users/:id/ban', auth, isAdmin, async (req, res) => {
  try {
    const currentUser = await User.findById(req.user.userId);
    const user = await User.findById(req.params.id);
    
    if (!user) {
      return res.status(404).json({ 
        status: 'error',
        message: 'User not found' 
      });
    }

    // Check permissions
    if (currentUser.role === 'admin') {
      // Admin can only ban vendors they created
      if (user.role !== 'vendor' || user.createdBy.toString() !== currentUser._id.toString()) {
        return res.status(403).json({ 
          status: 'error',
          message: 'You can only ban vendors you created' 
        });
      }
    }

    // Prevent self-ban
    if (user._id.toString() === currentUser._id.toString()) {
      return res.status(400).json({ 
        status: 'error',
        message: 'Cannot ban yourself' 
      });
    }

    user.isBanned = true;
    user.banReason = req.body.reason || 'Violation of terms';
    user.bannedAt = new Date();
    user.bannedBy = currentUser._id;
    user.bannedByName = currentUser.name;
    await user.save();

    res.json({ 
      status: 'success',
      message: 'User banned successfully' 
    });
  } catch (error) {
    console.error('Ban user error:', error);
    res.status(500).json({ 
      status: 'error',
      message: 'Server error while banning user' 
    });
  }
});

// Unban user
router.put('/users/:id/unban', auth, isAdmin, async (req, res) => {
  try {
    const currentUser = await User.findById(req.user.userId);
    const user = await User.findById(req.params.id);
    
    if (!user) {
      return res.status(404).json({ 
        status: 'error',
        message: 'User not found' 
      });
    }

    // Check permissions
    if (currentUser.role === 'admin') {
      // Admin can only unban vendors they created
      if (user.role !== 'vendor' || user.createdBy.toString() !== currentUser._id.toString()) {
        return res.status(403).json({ 
          status: 'error',
          message: 'You can only unban vendors you created' 
        });
      }
    }

    user.isBanned = false;
    user.banReason = undefined;
    user.bannedAt = undefined;
    user.bannedBy = undefined;
    user.bannedByName = undefined;
    await user.save();

    res.json({ 
      status: 'success',
      message: 'User unbanned successfully' 
    });
  } catch (error) {
    console.error('Unban user error:', error);
    res.status(500).json({ 
      status: 'error',
      message: 'Server error while unbanning user' 
    });
  }
});

// Freeze user account
router.put('/users/:id/freeze', auth, isAdmin, async (req, res) => {
  try {
    const currentUser = await User.findById(req.user.userId);
    const user = await User.findById(req.params.id);
    
    if (!user) {
      return res.status(404).json({ 
        status: 'error',
        message: 'User not found' 
      });
    }

    // Check permissions
    if (currentUser.role === 'admin') {
      // Admin can only freeze vendors they created
      if (user.role !== 'vendor' || user.createdBy.toString() !== currentUser._id.toString()) {
        return res.status(403).json({ 
          status: 'error',
          message: 'You can only freeze vendors you created' 
        });
      }
    }

    // Prevent self-freeze
    if (user._id.toString() === currentUser._id.toString()) {
      return res.status(400).json({ 
        status: 'error',
        message: 'Cannot freeze yourself' 
      });
    }

    user.isFrozen = true;
    user.freezeReason = req.body.reason || 'Account under review';
    user.frozenAt = new Date();
    user.frozenBy = currentUser._id;
    user.frozenByName = currentUser.name;
    await user.save();

    res.json({ 
      status: 'success',
      message: 'User account frozen successfully' 
    });
  } catch (error) {
    console.error('Freeze user error:', error);
    res.status(500).json({ 
      status: 'error',
      message: 'Server error while freezing user account' 
    });
  }
});

// Unfreeze user account
router.put('/users/:id/unfreeze', auth, isAdmin, async (req, res) => {
  try {
    const currentUser = await User.findById(req.user.userId);
    const user = await User.findById(req.params.id);
    
    if (!user) {
      return res.status(404).json({ 
        status: 'error',
        message: 'User not found' 
      });
    }

    // Check permissions
    if (currentUser.role === 'admin') {
      // Admin can only unfreeze vendors they created
      if (user.role !== 'vendor' || user.createdBy.toString() !== currentUser._id.toString()) {
        return res.status(403).json({ 
          status: 'error',
          message: 'You can only unfreeze vendors you created' 
        });
      }
    }

    user.isFrozen = false;
    user.freezeReason = undefined;
    user.frozenAt = undefined;
    user.frozenBy = undefined;
    user.frozenByName = undefined;
    await user.save();

    res.json({ 
      status: 'success',
      message: 'User account unfrozen successfully' 
    });
  } catch (error) {
    console.error('Unfreeze user error:', error);
    res.status(500).json({ 
      status: 'error',
      message: 'Server error while unfreezing user account' 
    });
  }
});

// Add warning to user
router.post('/users/:id/warning', auth, isAdmin, async (req, res) => {
  try {
    const currentUser = await User.findById(req.user.userId);
    const { message, severity } = req.body;
    const user = await User.findById(req.params.id);
    
    if (!user) {
      return res.status(404).json({ 
        status: 'error',
        message: 'User not found' 
      });
    }

    // Check permissions
    if (currentUser.role === 'admin') {
      // Admin can only warn vendors they created
      if (user.role !== 'vendor' || user.createdBy.toString() !== currentUser._id.toString()) {
        return res.status(403).json({ 
          status: 'error',
          message: 'You can only warn vendors you created' 
        });
      }
    }

    user.warnings.push({
      message,
      severity: severity || 'medium',
      issuedBy: currentUser._id,
      issuedByName: currentUser.name
    });
    
    user.lastWarningAt = new Date();
    await user.save();

    res.json({ 
      status: 'success',
      message: 'Warning added successfully' 
    });
  } catch (error) {
    console.error('Add warning error:', error);
    res.status(500).json({ 
      status: 'error',
      message: 'Server error while adding warning' 
    });
  }
});

// Delete user permanently
router.delete('/users/:id', auth, isAdmin, async (req, res) => {
  try {
    const currentUser = await User.findById(req.user.userId);
    const user = await User.findById(req.params.id);
    
    if (!user) {
      return res.status(404).json({ 
        status: 'error',
        message: 'User not found' 
      });
    }

    // Check permissions
    if (currentUser.role === 'admin') {
      // Admin can only delete vendors they created
      if (user.role !== 'vendor' || user.createdBy.toString() !== currentUser._id.toString()) {
        return res.status(403).json({ 
          status: 'error',
          message: 'You can only delete vendors you created' 
        });
      }
    }

    // Prevent self-deletion
    if (user._id.toString() === currentUser._id.toString()) {
      return res.status(400).json({ 
        status: 'error',
        message: 'Cannot delete yourself' 
      });
    }

    await User.findByIdAndDelete(req.params.id);

    res.json({ 
      status: 'success',
      message: 'User deleted successfully' 
    });
  } catch (error) {
    console.error('Delete user error:', error);
    res.status(500).json({ 
      status: 'error',
      message: 'Server error while deleting user' 
    });
  }
});

// Get user warnings
router.get('/users/:id/warnings', auth, isAdmin, async (req, res) => {
  try {
    const currentUser = await User.findById(req.user.userId);
    const user = await User.findById(req.params.id)
      .select('warnings name email role createdBy')
      .populate('warnings.issuedBy', 'name email');

    if (!user) {
      return res.status(404).json({ 
        status: 'error',
        message: 'User not found' 
      });
    }

    // Check permissions
    if (currentUser.role === 'admin') {
      // Admin can only see warnings for vendors they created
      if (user.role !== 'vendor' || user.createdBy.toString() !== currentUser._id.toString()) {
        return res.status(403).json({ 
          status: 'error',
          message: 'Access denied' 
        });
      }
    }

    res.json({
      status: 'success',
      data: {
        user: {
          name: user.name,
          email: user.email,
          role: user.role
        },
        warnings: user.warnings
      }
    });
  } catch (error) {
    console.error('Get user warnings error:', error);
    res.status(500).json({ 
      status: 'error',
      message: 'Server error while fetching warnings' 
    });
  }
});

// Clear user warnings
router.delete('/users/:id/warnings', auth, isAdmin, async (req, res) => {
  try {
    const currentUser = await User.findById(req.user.userId);
    const user = await User.findById(req.params.id);
    
    if (!user) {
      return res.status(404).json({ 
        status: 'error',
        message: 'User not found' 
      });
    }

    // Check permissions
    if (currentUser.role === 'admin') {
      // Admin can only clear warnings for vendors they created
      if (user.role !== 'vendor' || user.createdBy.toString() !== currentUser._id.toString()) {
        return res.status(403).json({ 
          status: 'error',
          message: 'Access denied' 
        });
      }
    }

    user.warnings = [];
    user.lastWarningAt = undefined;
    await user.save();

    res.json({ 
      status: 'success',
      message: 'All warnings cleared successfully' 
    });
  } catch (error) {
    console.error('Clear warnings error:', error);
    res.status(500).json({ 
      status: 'error',
      message: 'Server error while clearing warnings' 
    });
  }
});

// Get user statistics
router.get('/user-stats', auth, isSuperAdmin, async (req, res) => {
  try {
    const [
      totalUsers,
      activeUsers,
      bannedUsers,
      frozenUsers,
      usersWithWarnings,
      newUsersThisMonth
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ isActive: true, isBanned: false, isFrozen: false }),
      User.countDocuments({ isBanned: true }),
      User.countDocuments({ isFrozen: true }),
      User.countDocuments({ 'warnings.0': { $exists: true } }),
      User.countDocuments({
        createdAt: {
          $gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1)
        }
      })
    ]);

    const stats = {
      totalUsers,
      activeUsers,
      bannedUsers,
      frozenUsers,
      usersWithWarnings,
      newUsersThisMonth,
      inactiveUsers: totalUsers - activeUsers
    };

    res.json({
      status: 'success',
      data: { stats }
    });
  } catch (error) {
    console.error('User stats error:', error);
    res.status(500).json({ 
      status: 'error',
      message: 'Server error while fetching user statistics' 
    });
  }
});

// Get user creation statistics
router.get('/creation-stats', auth, isSuperAdmin, async (req, res) => {
  try {
    const stats = await User.aggregate([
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

    res.json({
      status: 'success',
      data: { stats }
    });
  } catch (error) {
    console.error('Creation stats error:', error);
    res.status(500).json({ 
      status: 'error',
      message: 'Server error while fetching creation statistics' 
    });
  }
});

export default router;