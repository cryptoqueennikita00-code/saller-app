import express from 'express';
import axios from 'axios';
import { auth } from '../middleware/auth.js'; // Must export a function
import Transaction from '../models/Transaction.js';
import User from '../models/User.js';
import Order from '../models/Order.js';
import Product from '../models/Product.js';

const router = express.Router();

/**
 * Flutterwave payment initialization
 */
router.post('/flutterwave/initialize', auth, async (req, res) => {
  try {
    const { amount, currency = 'NGN', email, phone, orderId } = req.body;
    const user = await User.findById(req.user.userId);

    if (!user.canPerformAction()) {
      return res.status(403).json({
        status: 'error',
        message: 'Your account is restricted. Please contact support.'
      });
    }

    const tx_ref = 'FLW_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);

    const payload = {
      tx_ref,
      amount,
      currency,
      redirect_url: `${process.env.CLIENT_URL}/payment/verify?gateway=flutterwave`,
      customer: {
        email: email || user.email,
        phonenumber: phone || user.phone,
        name: user.name
      },
      customizations: {
        title: 'ShopNow Payment',
        description: 'Product purchase payment',
        logo: `${process.env.CLIENT_URL}/logo.png`
      },
      meta: {
        user_id: user._id.toString(),
        order_id: orderId
      }
    };

    const response = await axios.post(
      'https://api.flutterwave.com/v3/payments',
      payload,
      {
        headers: {
          Authorization: `Bearer ${process.env.FLUTTERWAVE_SECRET_KEY}`,
          'Content-Type': 'application/json'
        }
      }
    );

    const transaction = new Transaction({
      user: req.user.userId,
      type: 'deposit',
      amount,
      currency,
      status: 'pending',
      reference: tx_ref,
      paymentMethod: 'flutterwave',
      paymentDetails: {
        paymentGateway: 'flutterwave',
        transactionId: response.data.data.id,
        orderId
      },
      description: `Payment for order ${orderId}`
    });

    await transaction.save();

    res.json({
      status: 'success',
      data: {
        paymentLink: response.data.data.link,
        transaction,
        reference: tx_ref
      }
    });

  } catch (error) {
    console.error('Flutterwave initialization error:', error.response?.data || error.message);
    res.status(500).json({
      status: 'error',
      message: 'Failed to initialize payment with Flutterwave'
    });
  }
});

/**
 * Verify Flutterwave payment
 */
router.get('/flutterwave/verify', auth, async (req, res) => {
  try {
    const { transaction_id } = req.query;

    const response = await axios.get(
      `https://api.flutterwave.com/v3/transactions/${transaction_id}/verify`,
      {
        headers: {
          Authorization: `Bearer ${process.env.FLUTTERWAVE_SECRET_KEY}`
        }
      }
    );

    const paymentData = response.data.data;

    const transaction = await Transaction.findOne({ reference: paymentData.tx_ref });

    if (transaction) {
      if (paymentData.status === 'successful') {
        transaction.status = 'completed';

        await User.findByIdAndUpdate(transaction.user, {
          $inc: { balance: transaction.amount }
        });

        if (transaction.paymentDetails.orderId) {
          await Order.findByIdAndUpdate(transaction.paymentDetails.orderId, {
            status: 'confirmed',
            paymentStatus: 'paid'
          });
        }
      } else {
        transaction.status = 'failed';
      }

      await transaction.save();
    }

    res.json({
      status: 'success',
      data: {
        transaction,
        payment: paymentData
      }
    });

  } catch (error) {
    console.error('Flutterwave verification error:', error.response?.data || error.message);
    res.status(500).json({
      status: 'error',
      message: 'Failed to verify payment'
    });
  }
});

/**
 * Paystack payment initialization
 */
router.post('/paystack/initialize', auth, async (req, res) => {
  try {
    const { amount, email, currency = 'NGN', orderId } = req.body;
    const user = await User.findById(req.user.userId);

    if (!user.canPerformAction()) {
      return res.status(403).json({
        status: 'error',
        message: 'Your account is restricted. Please contact support.'
      });
    }

    const reference = 'PSK_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);

    const payload = {
      email: email || user.email,
      amount: amount * 100, // Paystack expects kobo
      currency,
      reference,
      callback_url: `${process.env.CLIENT_URL}/payment/verify?gateway=paystack`,
      metadata: {
        user_id: user._id.toString(),
        order_id: orderId
      }
    };

    const response = await axios.post(
      'https://api.paystack.co/transaction/initialize',
      payload,
      {
        headers: {
          Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
          'Content-Type': 'application/json'
        }
      }
    );

    const transaction = new Transaction({
      user: req.user.userId,
      type: 'deposit',
      amount,
      currency,
      status: 'pending',
      reference,
      paymentMethod: 'paystack',
      paymentDetails: {
        paymentGateway: 'paystack',
        transactionId: response.data.data.reference,
        orderId
      },
      description: `Payment for order ${orderId}`
    });

    await transaction.save();

    res.json({
      status: 'success',
      data: {
        authorizationUrl: response.data.data.authorization_url,
        transaction,
        reference
      }
    });

  } catch (error) {
    console.error('Paystack initialization error:', error.response?.data || error.message);
    res.status(500).json({
      status: 'error',
      message: 'Failed to initialize payment with Paystack'
    });
  }
});

/**
 * Verify Paystack payment
 */
router.get('/paystack/verify', auth, async (req, res) => {
  try {
    const { reference } = req.query;

    const response = await axios.get(
      `https://api.paystack.co/transaction/verify/${reference}`,
      {
        headers: {
          Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`
        }
      }
    );

    const paymentData = response.data.data;

    const transaction = await Transaction.findOne({ reference: paymentData.reference });

    if (transaction) {
      if (paymentData.status === 'success') {
        transaction.status = 'completed';

        await User.findByIdAndUpdate(transaction.user, {
          $inc: { balance: transaction.amount }
        });

        if (transaction.paymentDetails.orderId) {
          await Order.findByIdAndUpdate(transaction.paymentDetails.orderId, {
            status: 'confirmed'
          });
        }
      } else {
        transaction.status = 'failed';
      }

      await transaction.save();
    }

    res.json({
      status: 'success',
      data: {
        transaction,
        payment: paymentData
      }
    });

  } catch (error) {
    console.error('Paystack verification error:', error.response?.data || error.message);
    res.status(500).json({
      status: 'error',
      message: 'Failed to verify payment'
    });
  }
});

/**
 * Test payment (for free products)
 */
router.post('/test-payment', auth, async (req, res) => {
  try {
    const { amount = 0, orderId, items } = req.body;
    const user = await User.findById(req.user.userId);

    if (!user.canPerformAction()) {
      return res.status(403).json({
        status: 'error',
        message: 'Your account is restricted. Please contact support.'
      });
    }

    const transaction = new Transaction({
      user: req.user.userId,
      type: 'purchase',
      amount,
      currency: 'NGN',
      status: 'completed',
      reference: 'FREE_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9),
      paymentMethod: 'free',
      paymentDetails: { orderId },
      description: `Free product purchase - Order ${orderId}`
    });

    await transaction.save();

    if (items && Array.isArray(items)) {
      for (let item of items) {
        await Product.findByIdAndUpdate(item.product, {
          $inc: { stock: -item.quantity, salesCount: item.quantity }
        });
      }
    }

    if (orderId) {
      await Order.findByIdAndUpdate(orderId, {
        status: 'confirmed',
        paymentStatus: 'paid'
      });
    }

    res.json({
      status: 'success',
      message: 'Free payment processed successfully',
      data: { transaction }
    });

  } catch (error) {
    console.error('Test payment error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to process test payment'
    });
  }
});

/**
 * Get available payment methods
 */
router.get('/methods', auth, async (req, res) => {
  try {
    const methods = [
      {
        id: 'flutterwave',
        name: 'Flutterwave',
        description: 'Pay with card, bank transfer, or mobile money',
        currencies: ['NGN', 'USD', 'GBP', 'EUR'],
        supportedMethods: ['card', 'bank_transfer', 'mobile_money'],
        icon: '🌐'
      },
      {
        id: 'paystack',
        name: 'Paystack',
        description: 'Secure payments with card or bank transfer',
        currencies: ['NGN'],
        supportedMethods: ['card', 'bank_transfer'],
        icon: '💳'
      },
      {
        id: 'free',
        name: 'Free Purchase',
        description: 'For free products only',
        currencies: ['NGN'],
        supportedMethods: ['free'],
        icon: '🎁'
      }
    ];

    res.json({ status: 'success', data: { methods } });

  } catch (error) {
    console.error('Get payment methods error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to get payment methods'
    });
  }
});

export default router;
