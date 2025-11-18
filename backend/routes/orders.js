import express from 'express';
import {
  getAdminOrders,
  confirmOrder,
  shipOrder,
  deliverOrder,
  getAdminNotifications
} from '../controllers/orderController.js';
import { auth } from '../middleware/auth.js'; // FIXED: Import named export
import { requireRole } from '../middleware/auth.js'; // FIXED: Import from same file
import Order from '../models/Order.js';
import Product from '../models/Product.js';
import User from '../models/User.js';

const router = express.Router();

// ===============================
// ADMIN ROUTES
// ===============================
router.get('/admin/orders', auth, requireRole(['admin', 'vendor']), getAdminOrders);
router.get('/admin/notifications', auth, requireRole(['admin', 'vendor']), getAdminNotifications);
router.put('/admin/orders/:orderId/confirm', auth, requireRole(['admin', 'vendor']), confirmOrder);
router.put('/admin/orders/:orderId/ship', auth, requireRole(['admin', 'vendor']), shipOrder);
router.put('/admin/orders/:orderId/deliver', auth, requireRole(['admin', 'vendor']), deliverOrder);

// ===============================
// GET ALL ORDERS (role-based)
// ===============================
router.get('/', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId);
    let orders;

    if (user.role === 'super_admin') {
      orders = await Order.find()
        .populate('customer', 'name email')
        .populate('items.product')
        .sort({ createdAt: -1 });

    } else if (user.role === 'admin' || user.role === 'vendor') {
      const vendorProducts = await Product.find({ vendor: user._id });
      const productIds = vendorProducts.map(p => p._id);

      orders = await Order.find({
        'items.product': { $in: productIds }
      })
        .populate('customer', 'name email')
        .populate('items.product')
        .sort({ createdAt: -1 });

    } else {
      orders = await Order.find({ customer: user._id })
        .populate('items.product')
        .sort({ createdAt: -1 });
    }

    res.json({
      status: 'success',
      data: orders
    });

  } catch (error) {
    console.error('Error fetching orders:', error);
    res.status(500).json({ 
      status: 'error',
      message: 'Server error while fetching orders' 
    });
  }
});

// ===============================
// GET SINGLE ORDER
// ===============================
router.get('/:id', auth, async (req, res) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate('customer', 'name email')
      .populate('items.product');

    if (!order) return res.status(404).json({ 
      status: 'error',
      message: 'Order not found' 
    });

    const user = await User.findById(req.user.userId);

    // Customer access check
    if (user.role === 'customer' && order.customer._id.toString() !== req.user.userId) {
      return res.status(403).json({ 
        status: 'error',
        message: 'Access denied' 
      });
    }

    // Admin/Vendor access check
    if (user.role === 'admin' || user.role === 'vendor') {
      const vendorProducts = await Product.find({ vendor: user._id });
      const productIds = vendorProducts.map(p => p._id.toString());

      const hasItem = order.items.some(item =>
        productIds.includes(item.product._id.toString())
      );

      if (!hasItem) return res.status(403).json({ 
        status: 'error',
        message: 'Access denied' 
      });
    }

    res.json({
      status: 'success',
      data: order
    });

  } catch (error) {
    console.error('Error fetching order:', error);
    res.status(500).json({ 
      status: 'error',
      message: 'Server error while fetching order' 
    });
  }
});

// ===============================
// CREATE NEW ORDER
// ===============================
router.post('/', auth, async (req, res) => {
  try {
    const { items, totalAmount, shippingAddress, paymentMethod } = req.body;

    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ 
        status: 'error',
        message: 'Order must contain at least one item' 
      });
    }

    let calculatedTotal = 0;
    const commissionRate = 0.1;

    for (let item of items) {
      const product = await Product.findById(item.product);
      if (!product) {
        return res.status(400).json({ 
          status: 'error',
          message: `Product ${item.product} not found` 
        });
      }
      if (product.stock < item.quantity) {
        return res.status(400).json({
          status: 'error',
          message: `Insufficient stock for ${product.name}. Available: ${product.stock}, Requested: ${item.quantity}`
        });
      }

      calculatedTotal += product.price * item.quantity;
    }

    const commission = calculatedTotal * commissionRate;
    const grandTotal = calculatedTotal + commission;

    if (Math.abs(grandTotal - totalAmount) > 0.01) {
      return res.status(400).json({
        status: 'error',
        message: `Total amount mismatch. Calculated: ${grandTotal}, Provided: ${totalAmount}`
      });
    }

    const vendorEarnings = totalAmount - commission;

    const order = new Order({
      customer: req.user.userId,
      items: items.map(item => ({
        product: item.product,
        quantity: item.quantity,
        price: item.price
      })),
      totalAmount,
      commission,
      vendorEarnings,
      shippingAddress: shippingAddress || {},
      paymentMethod: paymentMethod || 'cash'
    });

    await order.save();

    // Update stock & sales count
    for (let item of items) {
      await Product.findByIdAndUpdate(item.product, {
        $inc: { stock: -item.quantity, salesCount: item.quantity }
      });
    }

    // Vendor earnings and admin commission
    for (let item of items) {
      const product = await Product.findById(item.product).populate('vendor');
      if (product && product.vendor) {
        const earning = item.quantity * (item.price * 0.9);
        await User.findByIdAndUpdate(product.vendor._id, { $inc: { balance: earning } });
      }
    }

    const superAdmin = await User.findOne({ role: 'super_admin' });
    if (superAdmin) {
      await User.findByIdAndUpdate(superAdmin._id, { $inc: { balance: commission } });
    }

    const populatedOrder = await Order.findById(order._id)
      .populate('items.product')
      .populate('customer', 'name email');

    res.status(201).json({
      status: 'success',
      message: 'Order created successfully',
      data: populatedOrder
    });

  } catch (error) {
    console.error('Error creating order:', error);
    res.status(500).json({ 
      status: 'error',
      message: 'Server error while creating order' 
    });
  }
});

// ===============================
// UPDATE ORDER STATUS  (FIXED)
// ===============================
router.put('/:id/status', auth, async (req, res) => {
  try {
    const { status } = req.body;

    const validStatuses = [
      'pending',
      'confirmed',
      'shipped',
      'delivered',
      'cancelled'
    ];

    if (!status || !validStatuses.includes(status)) {
      return res.status(400).json({
        status: 'error',
        message: `Invalid status. Must be one of: ${validStatuses.join(', ')}`
      });
    }

    const order = await Order.findById(req.params.id)
      .populate('customer', 'name email')
      .populate('items.product');

    if (!order) return res.status(404).json({ 
      status: 'error',
      message: 'Order not found' 
    });

    const user = await User.findById(req.user.userId);

    // CUSTOMER PERMISSION
    if (user.role === 'customer') {
      if (order.customer._id.toString() !== req.user.userId) {
        return res.status(403).json({ 
          status: 'error',
          message: 'Access denied' 
        });
      }
      if (status !== 'cancelled') {
        return res.status(403).json({ 
          status: 'error',
          message: 'Customers can only cancel orders' 
        });
      }
    }

    // ADMIN/VENDOR PERMISSION
    if (user.role === 'admin' || user.role === 'vendor') {
      const vendorProducts = await Product.find({ vendor: user._id });
      const productIds = vendorProducts.map(p => p._id.toString());

      const hasItem = order.items.some(item =>
        productIds.includes(item.product._id.toString())
      );

      if (!hasItem) {
        return res.status(403).json({
          status: 'error',
          message: 'Access denied. No products in this order belong to you.'
        });
      }
    }

    order.status = status;
    await order.save();

    res.json({
      status: 'success',
      message: 'Order status updated successfully',
      data: order
    });

  } catch (error) {
    console.error('Error updating order status:', error);
    res.status(500).json({ 
      status: 'error',
      message: 'Server error while updating order status' 
    });
  }
});

// ===============================
// CANCEL ORDER
// ===============================
router.put('/:id/cancel', auth, async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);

    if (!order) return res.status(404).json({ 
      status: 'error',
      message: 'Order not found' 
    });

    const user = await User.findById(req.user.userId);

    if (user.role === 'customer' && order.customer.toString() !== user._id.toString()) {
      return res.status(403).json({ 
        status: 'error',
        message: 'Access denied' 
      });
    }

    if (!['pending', 'confirmed'].includes(order.status)) {
      return res.status(400).json({
        status: 'error',
        message: `Cannot cancel order with status: ${order.status}`
      });
    }

    // Restore stock
    for (let item of order.items) {
      await Product.findByIdAndUpdate(item.product, {
        $inc: { stock: item.quantity }
      });
    }

    // Reverse vendor earnings
    for (let item of order.items) {
      const product = await Product.findById(item.product).populate('vendor');
      if (product && product.vendor) {
        const earning = item.quantity * (item.price * 0.9);
        await User.findByIdAndUpdate(product.vendor._id, {
          $inc: { balance: -earning }
        });
      }
    }

    // Reverse admin commission
    const superAdmin = await User.findOne({ role: 'super_admin' });
    if (superAdmin && order.commission > 0) {
      await User.findByIdAndUpdate(superAdmin._id, {
        $inc: { balance: -order.commission }
      });
    }

    const updatedOrder = await Order.findByIdAndUpdate(
      req.params.id,
      { status: 'cancelled' },
      { new: true }
    )
      .populate('items.product')
      .populate('customer', 'name email');

    res.json({
      status: 'success',
      message: 'Order cancelled successfully',
      data: updatedOrder
    });

  } catch (error) {
    console.error('Error cancelling order:', error);
    res.status(500).json({ 
      status: 'error',
      message: 'Server error while cancelling order' 
    });
  }
});

// ===============================
// DELETE ORDER (Super Admin)
// ===============================
router.delete('/:id', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId);
    if (user.role !== 'super_admin') {
      return res.status(403).json({ 
        status: 'error',
        message: 'Access denied. Super admin only.' 
      });
    }

    const order = await Order.findByIdAndDelete(req.params.id);

    if (!order) return res.status(404).json({ 
      status: 'error',
      message: 'Order not found' 
    });

    res.json({ 
      status: 'success',
      message: 'Order deleted successfully' 
    });

  } catch (error) {
    console.error('Error deleting order:', error);
    res.status(500).json({ 
      status: 'error',
      message: 'Server error while deleting order' 
    });
  }
});

// ===============================
// ORDER STATISTICS
// ===============================
router.get('/stats/overview', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId);
    let stats = {};

    if (user.role === 'super_admin') {
      stats = await Order.aggregate([
        {
          $group: {
            _id: null,
            totalOrders: { $sum: 1 },
            totalRevenue: { $sum: '$totalAmount' },
            totalCommission: { $sum: '$commission' },
            pendingOrders: { $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] } },
            deliveredOrders: { $sum: { $cond: [{ $eq: ['$status', 'delivered'] }, 1, 0] } }
          }
        }
      ]);

    } else if (user.role === 'admin' || user.role === 'vendor') {
      const vendorProducts = await Product.find({ vendor: user._id });
      const productIds = vendorProducts.map(p => p._id);

      stats = await Order.aggregate([
        { $match: { 'items.product': { $in: productIds } } },
        {
          $group: {
            _id: null,
            totalOrders: { $sum: 1 },
            totalEarnings: { $sum: '$vendorEarnings' },
            pendingOrders: { $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] } },
            deliveredOrders: { $sum: { $cond: [{ $eq: ['$status', 'delivered'] }, 1, 0] } }
          }
        }
      ]);

    } else {
      stats = await Order.aggregate([
        { $match: { customer: user._id } },
        {
          $group: {
            _id: null,
            totalOrders: { $sum: 1 },
            totalSpent: { $sum: '$totalAmount' },
            pendingOrders: { $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] } },
            deliveredOrders: { $sum: { $cond: [{ $eq: ['$status', 'delivered'] }, 1, 0] } }
          }
        }
      ]);
    }

    res.json({
      status: 'success',
      data: stats[0] || {
        totalOrders: 0,
        totalRevenue: 0,
        totalCommission: 0,
        totalEarnings: 0,
        totalSpent: 0,
        pendingOrders: 0,
        deliveredOrders: 0
      }
    });

  } catch (error) {
    console.error('Error fetching order stats:', error);
    res.status(500).json({ 
      status: 'error',
      message: 'Server error while fetching statistics' 
    });
  }
});

export default router;