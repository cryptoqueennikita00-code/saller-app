// controllers/userController.js
import User from '../models/User.js';
import Order from '../models/Order.js';
import Product from '../models/Product.js';

export const userController = {
  // Get user profile with enhanced security
  async getProfile(req, res) {
    try {
      const user = await User.findById(req.user.userId)
        .select('-password -resetPasswordToken -emailVerificationToken');

      if (!user) {
        return res.status(404).json({
          status: 'error',
          message: 'User not found'
        });
      }

      res.json({
        status: 'success',
        data: {
          user: {
            ...user.toObject(),
            restrictions: user.restrictions,
            status: user.status,
            isVerified: user.isVerified
          }
        }
      });
    } catch (error) {
      console.error('Get profile error:', error);
      res.status(500).json({
        status: 'error',
        message: 'Failed to fetch user profile'
      });
    }
  },

  // Update user profile
  async updateProfile(req, res) {
    try {
      const { name, phone, address, avatar } = req.body;
      const userId = req.user.userId;

      // Check if user can perform actions
      const user = await User.findById(userId);
      if (!user.canPerformAction()) {
        return res.status(403).json({
          status: 'error',
          message: user.getRestrictionsMessage(),
          code: 'ACCOUNT_RESTRICTED'
        });
      }

      const updatedUser = await User.findByIdAndUpdate(
        userId,
        {
          name: name || user.name,
          phone: phone || user.phone,
          address: address || user.address,
          avatar: avatar || user.avatar
        },
        { new: true, runValidators: true }
      ).select('-password -resetPasswordToken -emailVerificationToken');

      res.json({
        status: 'success',
        message: 'Profile updated successfully',
        data: { user: updatedUser }
      });
    } catch (error) {
      console.error('Update profile error:', error);
      res.status(500).json({
        status: 'error',
        message: 'Failed to update profile'
      });
    }
  },

  // Get user dashboard data
  async getDashboard(req, res) {
    try {
      const userId = req.user.userId;
      const user = await User.findById(userId);

      if (!user) {
        return res.status(404).json({
          status: 'error',
          message: 'User not found'
        });
      }

      let dashboardData = {
        user: {
          name: user.name,
          email: user.email,
          role: user.role,
          status: user.status,
          isVerified: user.isVerified,
          balance: user.balance,
          restrictions: user.restrictions
        },
        stats: {},
        recentActivity: []
      };

      // Role-specific dashboard data
      if (user.role === 'customer') {
        const [totalOrders, recentOrders, totalSpent] = await Promise.all([
          Order.countDocuments({ customer: userId }),
          Order.find({ customer: userId })
            .populate('items.product', 'name price images')
            .sort({ createdAt: -1 })
            .limit(5),
          Order.aggregate([
            { $match: { customer: userId, status: 'delivered' } },
            { $group: { _id: null, total: { $sum: '$totalAmount' } } }
          ])
        ]);

        dashboardData.stats = {
          totalOrders,
          totalSpent: totalSpent[0]?.total || 0,
          pendingOrders: await Order.countDocuments({ 
            customer: userId, 
            status: 'pending' 
          })
        };
        dashboardData.recentActivity = recentOrders;

      } else if (user.role === 'vendor') {
        // Check if vendor can access dashboard
        if (!user.canAccessVendorDashboard()) {
          return res.status(403).json({
            status: 'error',
            message: user.getRestrictionsMessage(),
            code: 'ACCESS_DENIED'
          });
        }

        const vendorProducts = await Product.find({ vendor: userId });
        const productIds = vendorProducts.map(p => p._id);

        const [totalProducts, totalOrders, totalEarnings, recentOrders] = await Promise.all([
          Product.countDocuments({ vendor: userId }),
          Order.countDocuments({ 'items.product': { $in: productIds } }),
          Order.aggregate([
            { 
              $match: { 
                status: 'delivered',
                'items.product': { $in: productIds } 
              } 
            },
            { $group: { _id: null, total: { $sum: '$vendorEarnings' } } }
          ]),
          Order.find({ 'items.product': { $in: productIds } })
            .populate('customer', 'name email')
            .populate('items.product', 'name price')
            .sort({ createdAt: -1 })
            .limit(5)
        ]);

        dashboardData.stats = {
          totalProducts,
          totalOrders,
          totalEarnings: totalEarnings[0]?.total || 0,
          pendingOrders: await Order.countDocuments({ 
            'items.product': { $in: productIds },
            status: 'pending'
          })
        };
        dashboardData.recentActivity = recentOrders;
        dashboardData.vendorInfo = user.vendorInfo;

      } else if (['admin', 'super_admin', 'master_admin'].includes(user.role)) {
        // Admin dashboard data is handled in adminController
        return res.status(400).json({
          status: 'error',
          message: 'Use admin dashboard for admin users'
        });
      }

      res.json({
        status: 'success',
        data: dashboardData
      });

    } catch (error) {
      console.error('Get dashboard error:', error);
      res.status(500).json({
        status: 'error',
        message: 'Failed to load dashboard'
      });
    }
  },

  // Submit appeal for frozen/banned account
  async submitAppeal(req, res) {
    try {
      const userId = req.user.userId;
      const { message, type = 'freeze_appeal' } = req.body;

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

      user.appeals.push({
        type: user.isBanned ? 'ban_appeal' : type,
        message,
        status: 'pending'
      });

      await user.save();

      // TODO: Send notification to admins about new appeal

      res.json({
        status: 'success',
        message: 'Appeal submitted successfully. Support will review your case soon.',
        data: {
          appealId: user.appeals[user.appeals.length - 1]._id
        }
      });
    } catch (error) {
      console.error('Submit appeal error:', error);
      res.status(500).json({
        status: 'error',
        message: 'Failed to submit appeal'
      });
    }
  },

  // Get user's appeals
  async getAppeals(req, res) {
    try {
      const userId = req.user.userId;
      const user = await User.findById(userId).select('appeals');

      if (!user) {
        return res.status(404).json({
          status: 'error',
          message: 'User not found'
        });
      }

      res.json({
        status: 'success',
        data: {
          appeals: user.appeals.sort((a, b) => new Date(b.submittedAt) - new Date(a.submittedAt))
        }
      });
    } catch (error) {
      console.error('Get appeals error:', error);
      res.status(500).json({
        status: 'error',
        message: 'Failed to fetch appeals'
      });
    }
  },

  // Acknowledge warning
  async acknowledgeWarning(req, res) {
    try {
      const userId = req.user.userId;
      const { warningId } = req.body;

      const user = await User.findById(userId);
      
      if (!user) {
        return res.status(404).json({
          status: 'error',
          message: 'User not found'
        });
      }

      user.acknowledgeWarning(warningId);
      await user.save();

      res.json({
        status: 'success',
        message: 'Warning acknowledged successfully'
      });
    } catch (error) {
      console.error('Acknowledge warning error:', error);
      res.status(500).json({
        status: 'error',
        message: 'Failed to acknowledge warning'
      });
    }
  },

  // Get user activity summary
  async getActivitySummary(req, res) {
    try {
      const userId = req.user.userId;
      const user = await User.findById(userId);

      if (!user) {
        return res.status(404).json({
          status: 'error',
          message: 'User not found'
        });
      }

      const activitySummary = await user.getActivitySummary();

      res.json({
        status: 'success',
        data: activitySummary
      });
    } catch (error) {
      console.error('Get activity summary error:', error);
      res.status(500).json({
        status: 'error',
        message: 'Failed to fetch activity summary'
      });
    }
  },

  // Check account status
  async getAccountStatus(req, res) {
    try {
      const userId = req.user.userId;
      const user = await User.findById(userId);

      if (!user) {
        return res.status(404).json({
          status: 'error',
          message: 'User not found'
        });
      }

      res.json({
        status: 'success',
        data: {
          accountStatus: {
            isActive: user.isActive,
            isBanned: user.isBanned,
            isFrozen: user.isFrozen,
            status: user.status,
            restrictions: user.restrictions,
            canPerformActions: user.canPerformAction(),
            canAccessDashboard: user.canAccessDashboard(),
            freezeMessage: user.getFreezeMessage(),
            restrictionsMessage: user.getRestrictionsMessage()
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
  }
};

export default userController;