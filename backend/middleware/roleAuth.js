import User from '../models/User.js';

export const requireRole = (roles) => {
  return async (req, res, next) => {
    try {
      const user = await User.findById(req.user.userId);
      
      if (!user) {
        return res.status(404).json({ message: 'User not found' });
      }
      
      if (!roles.includes(user.role)) {
        return res.status(403).json({ message: 'Insufficient permissions' });
      }
      
      req.user.role = user.role;
      next();
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  };
};