import mongoose from 'mongoose';

const transactionSchema = new mongoose.Schema({
  user: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true 
  },
  type: { 
    type: String, 
    enum: ['deposit', 'withdrawal', 'purchase', 'sale', 'commission', 'refund'],
    required: true 
  },
  amount: { 
    type: Number, 
    required: true 
  },
  currency: {
    type: String,
    enum: ['NGN', 'USD'],
    default: 'NGN'
  },
  status: { 
    type: String, 
    enum: ['pending', 'completed', 'failed', 'cancelled'],
    default: 'pending'
  },
  reference: { 
    type: String, 
    unique: true 
  },
  paymentMethod: {
    type: String,
    enum: ['bank_transfer', 'card', 'wallet', 'cash', 'flutterwave', 'paystack', 'free'],
    required: true
  },
  paymentDetails: {
    // Flexible field for payment-specific data
    bankName: String,
    accountNumber: String,
    accountName: String,
    cardLast4: String,
    paymentGateway: String,
    transactionId: String,
    orderId: String
  },
  description: String,
  metadata: mongoose.Schema.Types.Mixed,
  
  // For withdrawals
  processedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  processedAt: Date,
  
  // For deposits
  confirmedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  confirmedAt: Date
}, { 
  timestamps: true 
});

// Generate reference before saving
transactionSchema.pre('save', function(next) {
  if (!this.reference) {
    this.reference = 'TXN' + Date.now() + Math.random().toString(36).substr(2, 9).toUpperCase();
  }
  next();
});

export default mongoose.model('Transaction', transactionSchema);