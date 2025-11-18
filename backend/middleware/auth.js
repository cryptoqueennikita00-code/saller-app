// middleware/auth.js
import jwt from "jsonwebtoken";
import User from "../models/User.js";

// Main authentication middleware
export const auth = async (req, res, next) => {
  try {
    // Get token from header
    const authHeader = req.header("Authorization");
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ 
        status: 'error',
        message: "Access denied. No token provided.",
        code: "NO_TOKEN"
      });
    }

    const token = authHeader.replace("Bearer ", "");
    
    if (!token) {
      return res.status(401).json({ 
        status: 'error',
        message: "Access denied. No token provided.",
        code: "NO_TOKEN"
      });
    }

    // Verify token using the same secret as your authController
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'fallback_secret');
    
    // Check if user still exists and get full user data
    const user = await User.findById(decoded.userId);
    if (!user) {
      return res.status(401).json({ 
        status: 'error',
        message: "Token is valid but user no longer exists",
        code: "USER_NOT_FOUND"
      });
    }

    // Check if user is banned (matches your authController check)
    if (user.isBanned) {
      return res.status(403).json({ 
        status: 'error',
        message: "Account banned. Please contact support.",
        code: "ACCOUNT_BANNED",
        banReason: user.banReason
      });
    }

    // Check if user is inactive (matches your authController check)
    if (!user.isActive) {
      return res.status(403).json({ 
        status: 'error',
        message: "Account deactivated. Please contact administrator.",
        code: "ACCOUNT_INACTIVE"
      });
    }

    // Check if user is frozen (additional security)
    if (user.isFrozen) {
      return res.status(403).json({ 
        status: 'error',
        message: "Account frozen. Please contact support.",
        code: "ACCOUNT_FROZEN",
        freezeReason: user.freezeReason
      });
    }

    // Attach user to request (matches what your authController expects)
    req.user = {
      userId: user._id.toString(),
      email: user.email,
      role: user.role,
      isActive: user.isActive,
      isBanned: user.isBanned,
      isFrozen: user.isFrozen
    };

    next();
  } catch (error) {
    console.error('Auth middleware error:', error);
    
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({ 
        status: 'error',
        message: "Invalid token",
        code: "INVALID_TOKEN"
      });
    }
    
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ 
        status: 'error',
        message: "Token expired",
        code: "TOKEN_EXPIRED"
      });
    }

    res.status(500).json({ 
      status: 'error',
      message: "Authentication failed",
      code: "AUTH_FAILED"
    });
  }
};

// Admin role middleware
export const requireAdmin = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.userId);
    
    if (!user) {
      return res.status(404).json({ 
        status: 'error',
        message: "User not found",
        code: "USER_NOT_FOUND"
      });
    }

    if (user.role !== "admin") {
      return res.status(403).json({ 
        status: 'error',
        message: "Admin access required",
        code: "ADMIN_ACCESS_REQUIRED"
      });
    }

    next();
  } catch (error) {
    console.error('Require admin error:', error);
    res.status(500).json({ 
      status: 'error',
      message: "Server error in admin check",
      code: "SERVER_ERROR"
    });
  }
};

// Vendor role middleware
export const requireVendor = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.userId);
    
    if (!user) {
      return res.status(404).json({ 
        status: 'error',
        message: "User not found",
        code: "USER_NOT_FOUND"
      });
    }

    if (user.role !== "vendor" && user.role !== "admin") {
      return res.status(403).json({ 
        status: 'error',
        message: "Vendor access required",
        code: "VENDOR_ACCESS_REQUIRED"
      });
    }

    next();
  } catch (error) {
    console.error('Require vendor error:', error);
    res.status(500).json({ 
      status: 'error',
      message: "Server error in vendor check",
      code: "SERVER_ERROR"
    });
  }
};

// Active account middleware (not banned, frozen, or inactive)
export const requireActiveAccount = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.userId);
    
    if (!user) {
      return res.status(404).json({ 
        status: 'error',
        message: "User not found",
        code: "USER_NOT_FOUND"
      });
    }
    
    // Check banned status (matches your authController)
    if (user.isBanned) {
      return res.status(403).json({ 
        status: 'error',
        message: "Account banned. Please contact support.",
        code: "ACCOUNT_BANNED",
        banReason: user.banReason
      });
    }
    
    // Check frozen status
    if (user.isFrozen) {
      return res.status(403).json({ 
        status: 'error',
        message: "Account frozen. Please contact support.",
        code: "ACCOUNT_FROZEN",
        freezeReason: user.freezeReason
      });
    }
    
    // Check active status (matches your authController)
    if (!user.isActive) {
      return res.status(403).json({ 
        status: 'error',
        message: "Account inactive. Please contact support.",
        code: "ACCOUNT_INACTIVE"
      });
    }
    
    next();
  } catch (error) {
    console.error('Require active account error:', error);
    res.status(500).json({ 
      status: 'error',
      message: "Server error in active account check",
      code: "SERVER_ERROR"
    });
  }
};

// Optional auth middleware (doesn't fail if no token, but attaches user if available)
export const optionalAuth = async (req, res, next) => {
  try {
    const authHeader = req.header("Authorization");
    
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.replace("Bearer ", "");
      
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'fallback_secret');
      const user = await User.findById(decoded.userId);
      
      if (user && user.isActive && !user.isBanned && !user.isFrozen) {
        req.user = {
          userId: user._id.toString(),
          email: user.email,
          role: user.role,
          isActive: user.isActive,
          isBanned: user.isBanned,
          isFrozen: user.isFrozen
        };
      }
    }
    
    next();
  } catch (error) {
    // Continue without user for optional auth (don't throw error)
    next();
  }
};

// Role-based access control middleware
export const requireRole = (allowedRoles) => {
  return async (req, res, next) => {
    try {
      const user = await User.findById(req.user.userId);
      
      if (!user) {
        return res.status(404).json({ 
          status: 'error',
          message: "User not found",
          code: "USER_NOT_FOUND"
        });
      }

      if (!allowedRoles.includes(user.role)) {
        return res.status(403).json({ 
          status: 'error',
          message: `Access denied. Required roles: ${allowedRoles.join(', ')}`,
          code: "ROLE_ACCESS_DENIED",
          requiredRoles: allowedRoles,
          userRole: user.role
        });
      }

      next();
    } catch (error) {
      console.error('Require role error:', error);
      res.status(500).json({ 
        status: 'error',
        message: "Server error in role check",
        code: "SERVER_ERROR"
      });
    }
  };
};

// Self or admin middleware (user can access their own data or admin can access any)
export const requireSelfOrAdmin = async (req, res, next) => {
  try {
    const requestedUserId = req.params.userId || req.params.id;
    const currentUser = await User.findById(req.user.userId);
    
    if (!currentUser) {
      return res.status(404).json({ 
        status: 'error',
        message: "User not found",
        code: "USER_NOT_FOUND"
      });
    }

    // Allow if admin
    if (currentUser.role === 'admin') {
      return next();
    }

    // Allow if accessing own data
    if (requestedUserId && requestedUserId === req.user.userId) {
      return next();
    }

    // Deny access
    return res.status(403).json({ 
      status: 'error',
      message: "Access denied. You can only access your own data.",
      code: "SELF_ACCESS_REQUIRED"
    });
  } catch (error) {
    console.error('Require self or admin error:', error);
    res.status(500).json({ 
      status: 'error',
      message: "Server error in access check",
      code: "SERVER_ERROR"
    });
  }
};

// Export all middlewares as default as well
export default {
  auth,
  requireAdmin,
  requireVendor,
  requireActiveAccount,
  optionalAuth,
  requireRole,
  requireSelfOrAdmin
};