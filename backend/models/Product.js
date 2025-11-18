// models/Product.js - COMPLETE UPDATED VERSION
import mongoose from 'mongoose';

const productSchema = new mongoose.Schema({
  name: { 
    type: String, 
    required: true,
    trim: true
  },
  description: { 
    type: String,
    required: true
  },
  price: { 
    type: Number, 
    required: true,
    min: 0
  },
  category: { 
    type: String, 
    required: true,
    trim: true
  },
  stock: { 
    type: Number, 
    default: 0,
    min: 0
  },
  images: [{
    type: String
  }],
  vendor: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true 
  },
  addedBy: {
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true 
  },
  isFree: { 
    type: Boolean, 
    default: false 
  },
  isPublic: { 
    type: Boolean, 
    default: false 
  },
  originalPrice: { 
    type: Number 
  },
  status: {
    type: String,
    enum: ['active', 'inactive', 'out_of_stock'],
    default: 'active'
  },
  salesCount: {
    type: Number,
    default: 0
  },
  isActive: {
    type: Boolean,
    default: true
  },
  // ADDED VARIANTS
  variants: [{
    color: String,
    size: String,
    stock: { type: Number, default: 0 },
    price: Number, // Optional: different price for variant
    sku: String // Stock Keeping Unit
  }]
}, { 
  timestamps: true 
});

export default mongoose.model('Product', productSchema);