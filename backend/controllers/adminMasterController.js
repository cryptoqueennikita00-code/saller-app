import User from '../models/User.js';
import Product from '../models/Product.js';
import Order from '../models/Order.js';
import Transaction from '../models/Transaction.js';

export const getMasterDashboardStats = async (req, res) => {
  try {
    console.log('🔄 Fetching master dashboard stats...');

    const [
      totalAdmins,
      totalVendors,
      totalCustomers,
      totalProducts,
      totalRevenueResult,
      totalCommissionResult,
      pendingOrders,
      confirmedOrders,
      shippedOrders,
      deliveredOrders,
      cancelledOrders,
      recentOrders
    ] = await Promise.all([
      // Total Admins
      User.countDocuments({ 
        role: { $in: ['admin', 'super_admin', 'master_admin'] } 
      }),
      
      // Total Vendors
      User.countDocuments({ role: 'vendor' }),
      
      // Total Customers
      User.countDocuments({ role: 'customer' }),
      
      // Total Products
      Product.countDocuments(),
      
      // Total Revenue (sum of all delivered orders)
      Order.aggregate([
        { $match: { status: 'delivered' } },
        { $group: { _id: null, total: { $sum: '$totalAmount' } } }
      ]),
      
      // Total Commission (sum of all commissions from delivered orders)
      Order.aggregate([
        { $match: { status: 'delivered' } },
        { $group: { _id: null, total: { $sum: '$commission' } } }
      ]),
      
      // Order counts by status
      Order.countDocuments({ status: 'pending' }),
      Order.countDocuments({ status: 'confirmed' }),
      Order.countDocuments({ status: 'shipped' }),
      Order.countDocuments({ status: 'delivered' }),
      Order.countDocuments({ status: 'cancelled' }),
      
      // Recent orders (last 10)
      Order.find()
        .populate('customer', 'name email')
        .populate('items.product', 'name price images')
        .sort({ createdAt: -1 })
        .limit(10)
    ]);

    // Extract values from aggregation results
    const totalRevenue = totalRevenueResult[0]?.total || 0;
    const totalCommission = totalCommissionResult[0]?.total || 0;
    const totalOrders = pendingOrders + confirmedOrders + shippedOrders + deliveredOrders + cancelledOrders;

    const stats = {
      // User Stats
      totalAdmins,
      totalVendors,
      totalCustomers,
      totalUsers: totalAdmins + totalVendors + totalCustomers,
      
      // Product Stats
      totalProducts,
      
      // Order Stats
      totalOrders,
      pendingOrders,
      confirmedOrders,
      shippedOrders,
      deliveredOrders,
      cancelledOrders,
      
      // Financial Stats
      totalRevenue,
      totalCommission,
      netRevenue: totalRevenue - totalCommission,
      
      // Recent Data
      recentOrders
    };

    console.log('✅ Dashboard stats fetched successfully');

    res.json({
      status: 'success',
      data: { stats }
    });

  } catch (error) {
    console.error('❌ Master dashboard stats error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to load master dashboard statistics',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

export const getPlatformAnalytics = async (req, res) => {
  try {
    console.log('🔄 Fetching platform analytics...');

    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    const [
      usersByRole,
      revenueByMonth,
      topProducts,
      orderStatusDistribution,
      dailyRevenue
    ] = await Promise.all([
      // Users by role
      User.aggregate([
        {
          $group: {
            _id: '$role',
            count: { $sum: 1 }
          }
        }
      ]),
      
      // Revenue by month (last 6 months)
      Order.aggregate([
        {
          $match: {
            status: 'delivered',
            createdAt: { $gte: sixMonthsAgo }
          }
        },
        {
          $group: {
            _id: {
              year: { $year: '$createdAt' },
              month: { $month: '$createdAt' }
            },
            revenue: { $sum: '$totalAmount' },
            commission: { $sum: '$commission' },
            orders: { $sum: 1 }
          }
        },
        { 
          $sort: { 
            '_id.year': 1, 
            '_id.month': 1 
          } 
        }
      ]),
      
      // Top selling products
      Order.aggregate([
        { 
          $match: { 
            status: 'delivered'
          } 
        },
        { $unwind: '$items' },
        {
          $group: {
            _id: '$items.product',
            totalSold: { $sum: '$items.quantity' },
            totalRevenue: { 
              $sum: { 
                $multiply: ['$items.quantity', '$items.price'] 
              } 
            }
          }
        },
        { $sort: { totalSold: -1 } },
        { $limit: 10 },
        {
          $lookup: {
            from: 'products',
            localField: '_id',
            foreignField: '_id',
            as: 'productDetails'
          }
        },
        {
          $project: {
            totalSold: 1,
            totalRevenue: 1,
            product: { $arrayElemAt: ['$productDetails', 0] }
          }
        }
      ]),
      
      // Order status distribution
      Order.aggregate([
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 }
          }
        }
      ]),
      
      // Daily revenue (last 30 days)
      Order.aggregate([
        {
          $match: {
            status: 'delivered',
            createdAt: {
              $gte: new Date(new Date().setDate(new Date().getDate() - 30))
            }
          }
        },
        {
          $group: {
            _id: {
              year: { $year: '$createdAt' },
              month: { $month: '$createdAt' },
              day: { $dayOfMonth: '$createdAt' }
            },
            revenue: { $sum: '$totalAmount' },
            orders: { $sum: 1 }
          }
        },
        { $sort: { '_id.year': 1, '_id.month': 1, '_id.day': 1 } },
        { $limit: 30 }
      ])
    ]);

    // Format data for frontend
    const formattedRevenueByMonth = revenueByMonth.map(item => ({
      year: item._id.year,
      month: item._id.month,
      revenue: item.revenue,
      commission: item.commission,
      orders: item.orders,
      label: `${new Date(item._id.year, item._id.month - 1).toLocaleString('default', { month: 'short' })} ${item._id.year}`
    }));

    const formattedDailyRevenue = dailyRevenue.map(item => ({
      date: new Date(item._id.year, item._id.month - 1, item._id.day),
      revenue: item.revenue,
      orders: item.orders,
      label: `${item._id.day}/${item._id.month}/${item._id.year}`
    }));

    // Filter out products that couldn't be populated
    const filteredTopProducts = topProducts.filter(item => item.product && item.product.name);

    console.log('✅ Platform analytics fetched successfully');

    res.json({
      status: 'success',
      data: {
        usersByRole,
        revenueByMonth: formattedRevenueByMonth,
        topProducts: filteredTopProducts,
        orderStatusDistribution,
        dailyRevenue: formattedDailyRevenue
      }
    });

  } catch (error) {
    console.error('❌ Platform analytics error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to load platform analytics',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

export const getDashboardOverview = async (req, res) => {
  try {
    console.log('🔄 Fetching dashboard overview...');

    const today = new Date();
    const startOfToday = new Date(today.setHours(0, 0, 0, 0));
    const startOfWeek = new Date(today.setDate(today.getDate() - today.getDay()));
    const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);

    const [
      totalUsers,
      totalProducts,
      totalOrders,
      todayOrders,
      todayRevenue,
      weekRevenue,
      monthRevenue,
      totalEarnings
    ] = await Promise.all([
      User.countDocuments(),
      Product.countDocuments(),
      Order.countDocuments(),
      Order.countDocuments({
        createdAt: { $gte: startOfToday }
      }),
      Order.aggregate([
        { 
          $match: { 
            status: 'delivered',
            createdAt: { $gte: startOfToday }
          } 
        },
        { $group: { _id: null, total: { $sum: '$totalAmount' } } }
      ]),
      Order.aggregate([
        { 
          $match: { 
            status: 'delivered',
            createdAt: { $gte: startOfWeek }
          } 
        },
        { $group: { _id: null, total: { $sum: '$totalAmount' } } }
      ]),
      Order.aggregate([
        { 
          $match: { 
            status: 'delivered',
            createdAt: { $gte: startOfMonth }
          } 
        },
        { $group: { _id: null, total: { $sum: '$totalAmount' } } }
      ]),
      Order.aggregate([
        { $match: { status: 'delivered' } },
        { $group: { _id: null, total: { $sum: '$totalAmount' } } }
      ])
    ]);

    const overview = {
      totalUsers,
      totalProducts,
      totalOrders,
      todayOrders,
      todayRevenue: todayRevenue[0]?.total || 0,
      weekRevenue: weekRevenue[0]?.total || 0,
      monthRevenue: monthRevenue[0]?.total || 0,
      totalEarnings: totalEarnings[0]?.total || 0
    };

    console.log('✅ Dashboard overview fetched:', overview);

    res.json({
      status: 'success',
      data: { overview }
    });

  } catch (error) {
    console.error('❌ Dashboard overview error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to load dashboard overview',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

export const getSystemHealth = async (req, res) => {
  try {
    console.log('🔄 Checking system health...');

    const [
      databaseStatus,
      recentErrors,
      activeUsers,
      systemLoad
    ] = await Promise.all([
      // Database status check
      Order.countDocuments().then(() => 'healthy').catch(() => 'unhealthy'),
      
      // Recent errors (last 24 hours)
      Order.countDocuments({
        status: 'cancelled',
        createdAt: {
          $gte: new Date(new Date().setHours(new Date().getHours() - 24))
        }
      }),
      
      // Active users (users with activity in last 7 days)
      User.countDocuments({
        lastLogin: {
          $gte: new Date(new Date().setDate(new Date().getDate() - 7))
        }
      }),
      
      // System load (recent orders per hour)
      Order.aggregate([
        {
          $match: {
            createdAt: {
              $gte: new Date(new Date().setHours(new Date().getHours() - 1))
            }
          }
        },
        {
          $group: {
            _id: null,
            count: { $sum: 1 }
          }
        }
      ])
    ]);

    const health = {
      database: databaseStatus,
      recentErrors,
      activeUsers,
      systemLoad: systemLoad[0]?.count || 0,
      uptime: process.uptime(),
      timestamp: new Date().toISOString()
    };

    console.log('✅ System health checked:', health);

    res.json({
      status: 'success',
      data: { health }
    });

  } catch (error) {
    console.error('❌ System health check error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to check system health',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

export default {
  getMasterDashboardStats,
  getPlatformAnalytics,
  getDashboardOverview,
  getSystemHealth
};