import express from 'express';
import { auth } from '../middleware/auth.js'; // FIXED: Import named export
import { requireRole } from '../middleware/auth.js'; // FIXED: Import from same file
import Transaction from '../models/Transaction.js';
import User from '../models/User.js';

const router = express.Router();

// Request withdrawal
router.post('/withdraw', auth, async (req, res) => {
  try {
    const { amount, bankName, accountNumber, accountName, notes } = req.body;
    const user = await User.findById(req.user.userId);

    // Check if user is banned or frozen
    if (user.isBanned || user.isFrozen || !user.isActive) {
      return res.status(403).json({
        status: 'error',
        message: 'Your account is restricted. Please contact support.'
      });
    }

    // Check balance
    if (!user.balance || user.balance < amount) {
      return res.status(400).json({
        status: 'error',
        message: 'Insufficient balance'
      });
    }

    // Check minimum withdrawal amount
    const minWithdrawal = 1000; // ₦1000
    if (amount < minWithdrawal) {
      return res.status(400).json({
        status: 'error',
        message: `Minimum withdrawal amount is ₦${minWithdrawal.toLocaleString()}`
      });
    }

    // Create withdrawal transaction
    const transaction = new Transaction({
      user: req.user.userId,
      type: 'withdrawal',
      amount: amount,
      currency: 'NGN',
      status: 'pending',
      paymentMethod: 'bank_transfer',
      paymentDetails: {
        bankName,
        accountNumber,
        accountName
      },
      description: notes || 'Withdrawal request',
      metadata: {
        requestedAt: new Date(),
        userEmail: user.email,
        userName: user.name
      }
    });

    await transaction.save();

    // Reserve the amount (deduct from available balance)
    user.balance -= amount;
    await user.save();

    res.status(201).json({
      status: 'success',
      message: 'Withdrawal request submitted successfully',
      data: { transaction }
    });

  } catch (error) {
    console.error('Withdrawal request error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to process withdrawal request'
    });
  }
});

// Get user transactions
router.get('/my-transactions', auth, async (req, res) => {
  try {
    const { page = 1, limit = 20, type, status } = req.query;
    
    let query = { user: req.user.userId };
    if (type) {
      query.type = type;
    }
    if (status) {
      query.status = status;
    }

    const transactions = await Transaction.find(query)
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Transaction.countDocuments(query);

    // Calculate totals
    const totals = await Transaction.aggregate([
      { $match: { user: req.user.userId } },
      {
        $group: {
          _id: '$type',
          totalAmount: { $sum: '$amount' }
        }
      }
    ]);

    res.json({
      status: 'success',
      data: {
        transactions,
        totals,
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

// Get user balance and stats
router.get('/balance', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId);
    if (!user) {
      return res.status(404).json({
        status: 'error',
        message: 'User not found'
      });
    }

    // Calculate transaction stats
    const stats = await Transaction.aggregate([
      { $match: { user: req.user.userId } },
      {
        $group: {
          _id: null,
          totalDeposits: {
            $sum: {
              $cond: [{ $eq: ['$type', 'deposit'] }, '$amount', 0]
            }
          },
          totalWithdrawals: {
            $sum: {
              $cond: [{ $eq: ['$type', 'withdrawal'] }, '$amount', 0]
            }
          },
          totalEarnings: {
            $sum: {
              $cond: [
                { $in: ['$type', ['sale', 'commission']] },
                '$amount',
                0
              ]
            }
          },
          pendingWithdrawals: {
            $sum: {
              $cond: [
                { $and: [
                  { $eq: ['$type', 'withdrawal'] },
                  { $eq: ['$status', 'pending'] }
                ]},
                '$amount',
                0
              ]
            }
          }
        }
      }
    ]);

    const statsData = stats[0] || {
      totalDeposits: 0,
      totalWithdrawals: 0,
      totalEarnings: 0,
      pendingWithdrawals: 0
    };

    res.json({
      status: 'success',
      data: {
        balance: user.balance || 0,
        currency: 'NGN',
        stats: statsData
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

// Get transaction stats
router.get('/stats', auth, async (req, res) => {
  try {
    const stats = await Transaction.aggregate([
      { $match: { user: req.user.userId } },
      {
        $group: {
          _id: null,
          totalEarnings: {
            $sum: {
              $cond: [
                { $in: ['$type', ['sale', 'commission']] },
                '$amount',
                0
              ]
            }
          },
          totalWithdrawn: {
            $sum: {
              $cond: [
                { $and: [
                  { $eq: ['$type', 'withdrawal'] },
                  { $eq: ['$status', 'completed'] }
                ]},
                '$amount',
                0
              ]
            }
          },
          pendingWithdrawals: {
            $sum: {
              $cond: [
                { $and: [
                  { $eq: ['$type', 'withdrawal'] },
                  { $eq: ['$status', 'pending'] }
                ]},
                '$amount',
                0
              ]
            }
          },
          totalTransactions: { $sum: 1 }
        }
      }
    ]);

    const statsData = stats[0] || {
      totalEarnings: 0,
      totalWithdrawn: 0,
      pendingWithdrawals: 0,
      totalTransactions: 0
    };

    res.json({
      status: 'success',
      data: statsData
    });

  } catch (error) {
    console.error('Transaction stats error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to fetch transaction stats'
    });
  }
});

// Admin: Get all withdrawal requests
router.get('/withdrawals', auth, requireRole(['admin', 'super_admin', 'master_admin']), async (req, res) => {
  try {
    const { page = 1, limit = 20, status } = req.query;
    
    let query = { type: 'withdrawal' };
    if (status) {
      query.status = status;
    }

    const transactions = await Transaction.find(query)
      .populate('user', 'name email phone')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Transaction.countDocuments(query);

    // Calculate totals
    const totals = await Transaction.aggregate([
      { $match: { type: 'withdrawal' } },
      {
        $group: {
          _id: '$status',
          totalAmount: { $sum: '$amount' },
          count: { $sum: 1 }
        }
      }
    ]);

    res.json({
      status: 'success',
      data: {
        transactions,
        totals,
        pagination: {
          current: parseInt(page),
          pages: Math.ceil(total / limit),
          total
        }
      }
    });

  } catch (error) {
    console.error('Get withdrawals error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to fetch withdrawal requests'
    });
  }
});

// Admin: Process withdrawal
router.put('/withdrawals/:id/process', auth, requireRole(['admin', 'super_admin', 'master_admin']), async (req, res) => {
  try {
    const { status, adminNotes } = req.body;
    const transaction = await Transaction.findById(req.params.id)
      .populate('user');

    if (!transaction || transaction.type !== 'withdrawal') {
      return res.status(404).json({
        status: 'error',
        message: 'Withdrawal request not found'
      });
    }

    const user = await User.findById(transaction.user._id);

    if (status === 'completed') {
      // Mark as completed - amount was already deducted
      transaction.status = 'completed';
      transaction.processedBy = req.user.userId;
      transaction.processedAt = new Date();
      
      // Add admin notes if provided
      if (adminNotes) {
        transaction.metadata = {
          ...transaction.metadata,
          adminNotes,
          processedBy: req.user.userId,
          processedAt: new Date()
        };
      }
    } else if (status === 'cancelled') {
      // Refund the amount to user's balance
      transaction.status = 'cancelled';
      user.balance += transaction.amount;
      await user.save();

      if (adminNotes) {
        transaction.metadata = {
          ...transaction.metadata,
          adminNotes,
          cancelledBy: req.user.userId,
          cancelledAt: new Date()
        };
      }
    } else {
      transaction.status = status;
    }

    await transaction.save();

    res.json({
      status: 'success',
      message: `Withdrawal ${status} successfully`,
      data: { transaction }
    });

  } catch (error) {
    console.error('Process withdrawal error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to process withdrawal'
    });
  }
});

// Get single transaction
router.get('/:id', auth, async (req, res) => {
  try {
    const transaction = await Transaction.findById(req.params.id)
      .populate('user', 'name email')
      .populate('processedBy', 'name email');

    if (!transaction) {
      return res.status(404).json({
        status: 'error',
        message: 'Transaction not found'
      });
    }

    // Check if user owns the transaction or is admin
    const currentUser = await User.findById(req.user.userId);
    if (transaction.user._id.toString() !== req.user.userId && 
        !['admin', 'super_admin', 'master_admin'].includes(currentUser.role)) {
      return res.status(403).json({
        status: 'error',
        message: 'Access denied'
      });
    }

    res.json({
      status: 'success',
      data: { transaction }
    });

  } catch (error) {
    console.error('Get transaction error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to fetch transaction'
    });
  }
});

export default router;