// routes/payments.js
import express from 'express';
import { auth } from '../middleware/auth.js';
import Order from '../models/Order.js';
import User from '../models/User.js';
import Product from '../models/Product.js';

const router = express.Router();

/* ============================================================
   GET PAYMENT METHODS  (FIX FOR 404)
   ============================================================ */
router.get('/methods', (req, res) => {
  res.json({
    status: 'success',
    data: [
      { id: 'paystack', name: 'Paystack' },
      { id: 'flutterwave', name: 'Flutterwave' },
      { id: 'wallet', name: 'Wallet Balance' },
      { id: 'cash', name: 'Pay on Delivery' }
    ]
  });
});

/* ============================================================
   PROCESS PAYMENT & CREATE ORDER
   ============================================================ */
router.post('/process', auth, async (req, res) => {
  try {
    const { items, totalAmount, paymentMethod, shippingAddress } = req.body;
    const customerId = req.user.userId;

    // Validate items
    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        status: 'error',
        message: 'Items are required and must be a non-empty array'
      });
    }

    // Validate totalAmount
    if (totalAmount == null || totalAmount === "") {
      return res.status(400).json({
        status: 'error',
        message: 'Valid total amount is required'
      });
    }

    // Validate each item
    for (let item of items) {
      if (!item.product || !item.quantity || !item.price) {
        return res.status(400).json({
          status: 'error',
          message: 'Each item must have product, quantity, and price'
        });
      }
    }

    // Calculate commission
    const commission = totalAmount * 0.1; // 10% to Master Admin
    const vendorEarnings = totalAmount - commission;

    // Create order
    const order = new Order({
      customer: customerId,
      items,
      totalAmount,
      commission,
      vendorEarnings,
      paymentMethod: paymentMethod || 'cash',
      shippingAddress: shippingAddress || {},
      status: 'pending'
    });

    await order.save();

    // Pay vendors
    for (let item of items) {
      const product = await Product.findById(item.product);
      if (product && product.vendor) {
        await User.findByIdAndUpdate(
          product.vendor,
          { $inc: { balance: item.quantity * (item.price * 0.9) } } // vendor gets 90%
        );
      }
    }

    // Add commission to Super Admin
    const superAdmin = await User.findOne({ role: 'super_admin' });
    if (superAdmin) {
      await User.findByIdAndUpdate(
        superAdmin._id,
        { $inc: { balance: commission } }
      );
    }

    // Populate order
    const populatedOrder = await Order.findById(order._id)
      .populate('items.product')
      .populate('customer', 'name email');

    res.status(201).json({
      status: 'success',
      message: 'Payment processed and order created successfully',
      data: populatedOrder
    });

  } catch (error) {
    console.error('Payment processing error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error while processing payment'
    });
  }
});

/* ============================================================
   USER BALANCE
   ============================================================ */
router.get('/balance', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId);
    if (!user) {
      return res.status(404).json({
        status: 'error',
        message: 'User not found'
      });
    }

    res.json({
      status: 'success',
      data: {
        balance: user.balance || 0,
        currency: 'NGN'
      }
    });

  } catch (error) {
    console.error('Balance fetch error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error while fetching balance'
    });
  }
});

/* ============================================================
   ADD FUNDS (DEMO / TESTING)
   ============================================================ */
router.post('/add-funds', auth, async (req, res) => {
  try {
    const { amount } = req.body;

    if (!amount || amount <= 0) {
      return res.status(400).json({
        status: 'error',
        message: 'Valid amount is required'
      });
    }

    const user = await User.findById(req.user.userId);
    if (!user) {
      return res.status(404).json({
        status: 'error',
        message: 'User not found'
      });
    }

    user.balance = (user.balance || 0) + parseFloat(amount);
    await user.save();

    res.json({
      status: 'success',
      message: 'Funds added successfully',
      data: {
        newBalance: user.balance,
        addedAmount: parseFloat(amount)
      }
    });

  } catch (error) {
    console.error('Add funds error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error while adding funds'
    });
  }
});

/* ============================================================
   PAYMENT HISTORY
   ============================================================ */
router.get('/history', auth, async (req, res) => {
  try {
    const orders = await Order.find({ customer: req.user.userId })
      .populate('items.product')
      .sort({ createdAt: -1 });

    res.json({
      status: 'success',
      data: orders
    });

  } catch (error) {
    console.error('Payment history error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error while fetching payment history'
    });
  }
});

export default router;
