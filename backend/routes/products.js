// routes/products.js - COMPLETE FIXED VERSION WITH MULTIPLE IMAGE UPLOAD
import express from 'express';
import { auth, requireRole } from '../middleware/auth.js'; // FIXED: Import named exports
import Product from '../models/Product.js';
import User from '../models/User.js';
import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';

const router = express.Router();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Configure multer for file uploads - FIXED FOR MULTIPLE IMAGES
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'uploads/')
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'product-' + uniqueSuffix + path.extname(file.originalname));
  }
});

// Updated multer configuration for multiple images
const upload = multer({
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit per file
    files: 10 // Maximum 10 files
  },
  fileFilter: (req, file, cb) => {
    // Check if file is an image
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed!'), false);
    }
  }
});

// Create product (admin/vendor only) with free pricing - FIXED MULTIPLE IMAGES
router.post('/', auth, requireRole(['admin', 'vendor', 'super_admin', 'master_admin']), upload.array('images', 10), async (req, res) => {
  try {
    console.log('Received product data:', req.body);
    console.log('Received files:', req.files);
    console.log('Files count:', req.files ? req.files.length : 0);

    // Get form data from FormData
    const { name, description, price, category, stock, isFree, isPublic, variants } = req.body;

    // Validate required fields
    if (!name || !price || !category || !stock) {
      return res.status(400).json({
        status: 'error',
        message: 'Missing required fields: name, price, category, and stock are required'
      });
    }

    const user = await User.findById(req.user.userId);
    if (!user) {
      return res.status(404).json({
        status: 'error',
        message: 'User not found'
      });
    }

    // Process images - FIXED: Properly handle multiple images
    const images = [];
    if (req.files && req.files.length > 0) {
      console.log(`Processing ${req.files.length} image files`);
      req.files.forEach((file, index) => {
        console.log(`File ${index + 1}:`, file.filename);
        images.push(file.filename);
      });
    } else {
      console.log('No files received in request');
    }

    console.log('Processed images array:', images);

    // Parse variants if provided
    let parsedVariants = [];
    if (variants) {
      try {
        parsedVariants = JSON.parse(variants);
      } catch (error) {
        console.error('Error parsing variants:', error);
      }
    }

    // Create product object
    const productData = {
      name: name,
      description: description || '',
      price: parseFloat(price),
      category: category,
      stock: parseInt(stock),
      images: images, // This should now contain multiple image filenames
      vendor: req.user.userId,
      addedBy: req.user.userId,
      isFree: isFree === 'true',
      isPublic: (isPublic === 'true' && isFree === 'true'),
      status: 'active',
      variants: parsedVariants
    };

    // If product is free and public, set price to 0
    if (productData.isFree && productData.isPublic) {
      productData.originalPrice = productData.price;
      productData.price = 0;
    }

    console.log('Creating product with data:', productData);

    const product = new Product(productData);
    await product.save();

    // Populate vendor info before sending response
    const populatedProduct = await Product.findById(product._id)
      .populate('vendor', 'name email')
      .populate('addedBy', 'name email');

    res.status(201).json({
      status: 'success',
      message: 'Product created successfully',
      data: populatedProduct,
      imagesCount: images.length
    });
  } catch (error) {
    console.error('Error creating product:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error while creating product: ' + error.message
    });
  }
});

// Get all products (with free pricing logic)
router.get('/', async (req, res) => { // REMOVED: auth middleware for public access
  try {
    const { category, search, minPrice, maxPrice, showFree = 'true', page = 1, limit = 12 } = req.query;

    let query = { isActive: true };

    // Filter by category
    if (category) {
      query.category = new RegExp(category, 'i');
    }

    // Search in name and description
    if (search) {
      query.$or = [
        { name: new RegExp(search, 'i') },
        { description: new RegExp(search, 'i') },
        { category: new RegExp(search, 'i') }
      ];
    }

    // Price range filter
    if (minPrice || maxPrice) {
      query.price = {};
      if (minPrice) query.price.$gte = parseFloat(minPrice);
      if (maxPrice) query.price.$lte = parseFloat(maxPrice);
    }

    // Handle free products visibility
    const token = req.header('Authorization')?.replace('Bearer ', '');
    let isAdmin = false;

    if (token) {
      try {
        const jwt = await import('jsonwebtoken');
        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'fallback_secret');
        const user = await User.findById(decoded.userId);
        isAdmin = user && ['admin', 'vendor', 'super_admin', 'master_admin'].includes(user.role);
      } catch (error) {
        // Token invalid or expired, treat as regular user
        console.log('Token verification failed:', error.message);
      }
    }

    if (showFree === 'false') {
      query.isFree = false;
    } else if (!isAdmin) {
      // For non-admin users, only show public free products
      query.$or = [
        { isFree: false },
        { isFree: true, isPublic: true }
      ];
    }

    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;

    const products = await Product.find(query)
      .populate('vendor', 'name email')
      .populate('addedBy', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum);

    const total = await Product.countDocuments(query);
    const hasMore = skip + products.length < total;

    res.json({
      status: 'success',
      data: products,
      count: products.length,
      total,
      hasMore,
      currentPage: pageNum,
      totalPages: Math.ceil(total / limitNum)
    });
  } catch (error) {
    console.error('Error fetching products:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error while fetching products'
    });
  }
});

// Get single product by ID
router.get('/:id', async (req, res) => { // REMOVED: auth middleware for public access
  try {
    const productId = req.params.id;
    
    // Validate product ID
    if (!productId || productId.length !== 24) {
      return res.status(400).json({
        status: 'error',
        message: 'Invalid product ID format'
      });
    }

    const product = await Product.findById(productId)
      .populate('vendor', 'name email')
      .populate('addedBy', 'name email');

    if (!product) {
      return res.status(404).json({
        status: 'error',
        message: 'Product not found'
      });
    }

    // Check if product is active
    if (!product.isActive) {
      return res.status(404).json({
        status: 'error',
        message: 'Product is no longer available'
      });
    }

    res.json({
      status: 'success',
      data: product
    });
  } catch (error) {
    console.error('Error fetching product:', error);
    
    if (error.name === 'CastError') {
      return res.status(400).json({
        status: 'error',
        message: 'Invalid product ID'
      });
    }
    
    res.status(500).json({
      status: 'error',
      message: 'Server error while fetching product'
    });
  }
});

// Delete a product
router.delete('/:id', auth, requireRole(['admin', 'vendor', 'super_admin', 'master_admin']), async (req, res) => {
  const id = req.params.id;

  try {
    const isDeleted = await Product.deleteOne({ _id: id });
    if (isDeleted.deletedCount == 0) {
      return res.status(404).json({ 
        status: 'error',
        message: "Product not Found" 
      });
    }

    return res.status(200).json({ 
      status: 'success',
      message: "Deleted Successfully" 
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ 
      status: 'error',
      message: "Error Deleting product" 
    });
  }
});

// Update product with multiple images
router.put('/:id', auth, requireRole(['admin', 'vendor', 'super_admin', 'master_admin']), upload.array('images', 10), async (req, res) => {
  try {
    const { name, description, price, category, stock, isFree, isPublic, variants } = req.body;
    
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({
        status: 'error',
        message: 'Product not found'
      });
    }

    // Check if user has permission to update this product
    if (req.user.role !== 'master_admin' && product.vendor.toString() !== req.user.userId) {
      return res.status(403).json({
        status: 'error',
        message: 'Not authorized to update this product'
      });
    }

    // Update product data
    if (name) product.name = name;
    if (description) product.description = description;
    if (price) product.price = parseFloat(price);
    if (category) product.category = category;
    if (stock !== undefined) product.stock = parseInt(stock);
    if (isFree !== undefined) product.isFree = isFree === 'true';
    if (isPublic !== undefined) product.isPublic = isPublic === 'true';

    // Handle variants
    if (variants) {
      try {
        product.variants = JSON.parse(variants);
      } catch (error) {
        console.error('Error parsing variants:', error);
      }
    }

    // Handle new images - FIXED: Add new images to existing ones
    if (req.files && req.files.length > 0) {
      const newImages = req.files.map(file => file.filename);
      // Add new images to existing images array
      product.images = [...product.images, ...newImages];
      // Limit to maximum 10 images
      if (product.images.length > 10) {
        product.images = product.images.slice(0, 10);
      }
    }

    // Handle free product pricing
    if (product.isFree && product.isPublic) {
      product.originalPrice = product.price;
      product.price = 0;
    } else if (!product.isFree && product.originalPrice) {
      product.price = product.originalPrice;
      product.originalPrice = undefined;
    }

    await product.save();

    const updatedProduct = await Product.findById(product._id)
      .populate('vendor', 'name email')
      .populate('addedBy', 'name email');

    res.json({
      status: 'success',
      message: 'Product updated successfully',
      data: updatedProduct,
      imagesCount: product.images.length
    });
  } catch (error) {
    console.error('Error updating product:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error while updating product'
    });
  }
});

// Delete specific image from product
router.delete('/:productId/images/:imageIndex', auth, requireRole(['admin', 'vendor', 'super_admin', 'master_admin']), async (req, res) => {
  try {
    const { productId, imageIndex } = req.params;
    
    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({
        status: 'error',
        message: 'Product not found'
      });
    }

    // Check if user has permission
    if (req.user.role !== 'master_admin' && product.vendor.toString() !== req.user.userId) {
      return res.status(403).json({
        status: 'error',
        message: 'Not authorized to update this product'
      });
    }

    const index = parseInt(imageIndex);
    if (index < 0 || index >= product.images.length) {
      return res.status(400).json({
        status: 'error',
        message: 'Invalid image index'
      });
    }

    // Remove the image from the array
    product.images.splice(index, 1);
    await product.save();

    res.json({
      status: 'success',
      message: 'Image deleted successfully',
      data: product
    });
  } catch (error) {
    console.error('Error deleting image:', error);
    res.status(500).json({
      status: 'error',
      message: 'Server error while deleting image'
    });
  }
});

export default router;