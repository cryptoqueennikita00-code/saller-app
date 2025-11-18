import express from 'express';
import auth from '../middleware/auth.js';
import User from '../models/User.js';
import Transaction from '../models/Transaction.js';

const router = express.Router();

// Get wallet balance
router.get('/balance', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId);
    res.json({
      status: 'success',
      data: {
        balance: user.balance,
        currency: 'NGN'
      }
    });
  } catch (error) {
    console.error('Get balance error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to fetch balance'
    });
  }
});

// Request withdrawal
router.post('/withdraw', auth, async (req, res) => {
  try {
    const { amount, bankDetails } = req.body;
    const userId = req.user.userId;

    const user = await User.findById(userId);
    
    if (user.isFrozen) {
      return res.status(400).json({
        status: 'error',
        message: 'Your account is frozen. Cannot process withdrawal.'
      });
    }

    if (user.balance < amount) {
      return res.status(400).json({
        status: 'error',
        message: 'Insufficient balance'
      });
    }

    if (amount < 1000) { // Minimum withdrawal amount
      return res.status(400).json({
        status: 'error',
        message: 'Minimum withdrawal amount is ₦1,000'
      });
    }

    const transaction = new Transaction({
      user: userId,
      type: 'withdrawal',
      amount,
      currency: 'NGN',
      status: 'pending',
      description: 'Withdrawal request',
      method: 'bank_transfer',
      bankDetails
    });

    await transaction.save();

    res.status(201).json({
      status: 'success',
      message: 'Withdrawal request submitted successfully',
      data: { transaction }
    });

  } catch (error) {
    console.error('Withdrawal error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to process withdrawal request'
    });
  }
});

// Deposit (simulate payment)
router.post('/deposit', auth, async (req, res) => {
  try {
    const { amount, paymentMethod } = req.body;
    const userId = req.user.userId;

    const user = await User.findById(userId);
    
    if (user.isFrozen) {
      return res.status(400).json({
        status: 'error',
        message: 'Your account is frozen. Cannot process deposit.'
      });
    }

    if (amount < 500) { // Minimum deposit amount
      return res.status(400).json({
        status: 'error',
        message: 'Minimum deposit amount is ₦500'
      });
    }

    const transaction = new Transaction({
      user: userId,
      type: 'deposit',
      amount,
      currency: 'NGN',
      status: 'completed', // Auto-complete for demo
      description: `Deposit via ${paymentMethod}`,
      method: paymentMethod
    });

    await transaction.save();

    // Update user balance
    await User.findByIdAndUpdate(userId, {
      $inc: { balance: amount }
    });

    res.status(201).json({
      status: 'success',
      message: 'Deposit completed successfully',
      data: { transaction }
    });

  } catch (error) {
    console.error('Deposit error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to process deposit'
    });
  }
});

// Get transaction history
router.get('/transactions', auth, async (req, res) => {
  try {
    const { page = 1, limit = 20, type } = req.query;
    const userId = req.user.userId;

    let query = { user: userId };
    if (type) query.type = type;

    const transactions = await Transaction.find(query)
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Transaction.countDocuments(query);

    res.json({
      status: 'success',
      data: {
        transactions,
        pagination: {
          current: parseInt(page),
          pages: Math.ceil(total / limit),
          total
        }
      }
    });

  } catch (error) {
    console.error('Get transactions error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to fetch transactions'
    });
  }
});

export default router;