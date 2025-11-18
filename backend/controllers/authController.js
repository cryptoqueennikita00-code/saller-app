// controllers/authController.js
import User from '../models/User.js';
import jwt from 'jsonwebtoken'; // Make sure this import is correct

export const authController = {
  // Enhanced login with security checks
  async login(req, res) {
    try {
      const { email, password } = req.body;

      // Input validation
      if (!email || !password) {
        return res.status(400).json({
          status: 'error',
          message: 'Email and password are required'
        });
      }

      const user = await User.findOne({ email: email.toLowerCase() });
      
      if (!user) {
        return res.status(401).json({
          status: 'error',
          message: 'Invalid email or password'
        });
      }

      // Check if user is banned
      if (user.isBanned) {
        return res.status(403).json({
          status: 'error',
          message: 'Account banned. Please contact support.',
          code: 'ACCOUNT_BANNED',
          banReason: user.banReason
        });
      }

      // Check if user is inactive
      if (!user.isActive) {
        return res.status(403).json({
          status: 'error',
          message: 'Account deactivated. Please contact administrator.'
        });
      }

      const isPasswordValid = await user.comparePassword(password);
      
      if (!isPasswordValid) {
        return res.status(401).json({
          status: 'error',
          message: 'Invalid email or password'
        });
      }

      // Generate tokens - CORRECTED: using jwt directly
      const token = jwt.sign(
        { userId: user._id }, 
        process.env.JWT_SECRET || 'fallback_secret',
        { expiresIn: '24h' }
      );
      
      const refreshToken = jwt.sign(
        { userId: user._id },
        process.env.JWT_REFRESH_SECRET || 'fallback_refresh_secret',
        { expiresIn: '7d' }
      );

      // Prepare user data for response
      const userData = {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        balance: user.balance,
        isActive: user.isActive,
        isBanned: user.isBanned,
        isFrozen: user.isFrozen,
        avatar: user.avatar
      };

      // Add role-specific data
      if (user.role === 'vendor') {
        userData.vendorInfo = user.vendorInfo;
      }

      res.json({
        status: 'success',
        message: 'Login successful',
        data: {
          token,
          refreshToken,
          user: userData
        }
      });

    } catch (error) {
      console.error('Login error:', error);
      res.status(500).json({
        status: 'error',
        message: 'Login failed. Please try again.'
      });
    }
  },

  // Enhanced registration
  async register(req, res) {
    try {
      const { name, email, password, role = 'customer', phone } = req.body;

      // Input validation
      if (!name || !email || !password) {
        return res.status(400).json({
          status: 'error',
          message: 'Name, email, and password are required'
        });
      }

      // Check if user already exists
      const existingUser = await User.findOne({ email: email.toLowerCase() });
      if (existingUser) {
        return res.status(400).json({
          status: 'error',
          message: 'User with this email already exists'
        });
      }

      // Validate role
      const allowedRoles = ['customer', 'vendor'];
      if (!allowedRoles.includes(role)) {
        return res.status(400).json({
          status: 'error',
          message: 'Invalid role specified'
        });
      }

      // Create user
      const user = new User({
        name: name.trim(),
        email: email.toLowerCase().trim(),
        password,
        role,
        phone: phone?.trim()
      });

      await user.save();

      // Generate tokens - CORRECTED: using jwt directly
      const token = jwt.sign(
        { userId: user._id }, 
        process.env.JWT_SECRET || 'fallback_secret',
        { expiresIn: '24h' }
      );
      
      const refreshToken = jwt.sign(
        { userId: user._id },
        process.env.JWT_REFRESH_SECRET || 'fallback_refresh_secret',
        { expiresIn: '7d' }
      );

      // Prepare response data
      const userData = {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        balance: user.balance,
        isActive: user.isActive,
        isBanned: user.isBanned,
        isFrozen: user.isFrozen
      };

      res.status(201).json({
        status: 'success',
        message: 'Registration successful',
        data: {
          token,
          refreshToken,
          user: userData
        }
      });

    } catch (error) {
      console.error('Registration error:', error);
      
      if (error.name === 'ValidationError') {
        const errors = Object.values(error.errors).map(err => err.message);
        return res.status(400).json({
          status: 'error',
          message: 'Validation failed',
          errors
        });
      }

      res.status(500).json({
        status: 'error',
        message: 'Registration failed. Please try again.'
      });
    }
  },

  // Get current user profile
  async getCurrentUser(req, res) {
    try {
      const user = await User.findById(req.user.userId)
        .select('-password -resetPasswordToken -emailVerificationToken');

      if (!user) {
        return res.status(404).json({
          status: 'error',
          message: 'User not found'
        });
      }

      const userData = {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        balance: user.balance,
        isActive: user.isActive,
        isBanned: user.isBanned,
        isFrozen: user.isFrozen,
        avatar: user.avatar,
        phone: user.phone,
        address: user.address,
        lastLogin: user.lastLogin
      };

      // Add role-specific data
      if (user.role === 'vendor') {
        userData.vendorInfo = user.vendorInfo;
      } else if (user.role === 'customer') {
        userData.customerInfo = user.customerInfo;
      }

      res.json({
        status: 'success',
        data: { user: userData }
      });

    } catch (error) {
      console.error('Get current user error:', error);
      res.status(500).json({
        status: 'error',
        message: 'Failed to fetch user data'
      });
    }
  }
};

export default authController;