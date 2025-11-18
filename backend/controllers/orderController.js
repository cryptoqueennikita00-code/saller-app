import Order from '../models/Order.js';
import Product from '../models/Product.js';
import User from '../models/User.js';
import Notification from '../models/Notification.js';

// Get orders for admin (only orders containing their products)
export const getAdminOrders = async (req, res) => {
  try {
    const adminId = req.user.userId;
    
    // Get all products added by this admin
    const adminProducts = await Product.find({ addedBy: adminId });
    const productIds = adminProducts.map(p => p._id);

    // Find orders that contain these products
    const orders = await Order.find({
      'items.product': { $in: productIds },
      status: { $in: ['pending', 'confirmed', 'shipped'] } // Only active orders
    })
    .populate('customer', 'name email phone')
    .populate('items.product')
    .sort({ createdAt: -1 });

    res.json({
      status: 'success',
      data: orders
    });
  } catch (error) {
    console.error('Get admin orders error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to fetch admin orders'
    });
  }
};

// Confirm order (by product admin)
export const confirmOrder = async (req, res) => {
  try {
    const { orderId } = req.params;
    const adminId = req.user.userId;

    const order = await Order.findById(orderId)
      .populate('items.product');

    if (!order) {
      return res.status(404).json({
        status: 'error',
        message: 'Order not found'
      });
    }

    // Check if admin has permission (added any product in this order)
    const hasPermission = order.items.some(item => 
      item.product.addedBy.toString() === adminId
    );

    if (!hasPermission) {
      return res.status(403).json({
        status: 'error',
        message: 'Access denied. You can only confirm orders containing your products'
      });
    }

    // Update order status
    order.status = 'confirmed';
    await order.save();

    // Create notification for customer
    await Notification.create({
      user: order.customer,
      type: 'order_update',
      title: 'Order Confirmed',
      message: `Your order #${order.orderId} has been confirmed by the seller`,
      relatedId: order._id,
      relatedType: 'order'
    });

    res.json({
      status: 'success',
      message: 'Order confirmed successfully',
      data: order
    });
  } catch (error) {
    console.error('Confirm order error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to confirm order'
    });
  }
};

// Mark as shipped (by product admin)
export const shipOrder = async (req, res) => {
  try {
    const { orderId } = req.params;
    const adminId = req.user.userId;

    const order = await Order.findById(orderId)
      .populate('items.product');

    if (!order) {
      return res.status(404).json({
        status: 'error',
        message: 'Order not found'
      });
    }

    // Check if admin has permission and order is confirmed
    const hasPermission = order.items.some(item => 
      item.product.addedBy.toString() === adminId
    );

    if (!hasPermission) {
      return res.status(403).json({
        status: 'error',
        message: 'Access denied. You can only ship orders containing your products'
      });
    }

    if (order.status !== 'confirmed') {
      return res.status(400).json({
        status: 'error',
        message: 'Order must be confirmed before shipping'
      });
    }

    // Update order status
    order.status = 'shipped';
    order.shippedAt = new Date();
    await order.save();

    // Create notification for customer
    await Notification.create({
      user: order.customer,
      type: 'order_update',
      title: 'Order Shipped',
      message: `Your order #${order.orderId} has been shipped`,
      relatedId: order._id,
      relatedType: 'order'
    });

    res.json({
      status: 'success',
      message: 'Order marked as shipped successfully',
      data: order
    });
  } catch (error) {
    console.error('Ship order error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to mark order as shipped'
    });
  }
};

// Mark as delivered (by product admin)
export const deliverOrder = async (req, res) => {
  try {
    const { orderId } = req.params;
    const adminId = req.user.userId;

    const order = await Order.findById(orderId)
      .populate('items.product');

    if (!order) {
      return res.status(404).json({
        status: 'error',
        message: 'Order not found'
      });
    }

    // Check if admin has permission and order is shipped
    const hasPermission = order.items.some(item => 
      item.product.addedBy.toString() === adminId
    );

    if (!hasPermission) {
      return res.status(403).json({
        status: 'error',
        message: 'Access denied. You can only deliver orders containing your products'
      });
    }

    if (order.status !== 'shipped') {
      return res.status(400).json({
        status: 'error',
        message: 'Order must be shipped before delivery'
      });
    }

    // Update order status
    order.status = 'delivered';
    order.deliveredAt = new Date();
    await order.save();

    // Create notification for customer
    await Notification.create({
      user: order.customer,
      type: 'order_update',
      title: 'Order Delivered',
      message: `Your order #${order.orderId} has been delivered successfully`,
      relatedId: order._id,
      relatedType: 'order'
    });

    res.json({
      status: 'success',
      message: 'Order marked as delivered successfully',
      data: order
    });
  } catch (error) {
    console.error('Deliver order error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to mark order as delivered'
    });
  }
};

// Get admin notifications (orders needing attention)
export const getAdminNotifications = async (req, res) => {
  try {
    const adminId = req.user.userId;
    
    // Get pending orders with this admin's products
    const adminProducts = await Product.find({ addedBy: adminId });
    const productIds = adminProducts.map(p => p._id);

    const pendingOrders = await Order.find({
      'items.product': { $in: productIds },
      status: 'pending'
    })
    .populate('customer', 'name email')
    .populate('items.product')
    .sort({ createdAt: -1 });

    res.json({
      status: 'success',
      data: {
        pendingOrders,
        pendingCount: pendingOrders.length
      }
    });
  } catch (error) {
    console.error('Get admin notifications error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to fetch admin notifications'
    });
  }
};

export default {
  getAdminOrders,
  confirmOrder,
  shipOrder,
  deliverOrder,
  getAdminNotifications
};