import * as jwt from 'jsonwebtoken';
import User from '../models/User.js';

export const refresh = async (req, res, next) => {
    try {
        // Get token from Authorization header
        const token = req.header('Authorization')?.replace('Bearer ', '');

        if (!token) {
            return res.status(403).json({
                status: 'error',
                message: 'No token provided, authorization denied'
            });
        }

        // Verify token with secret key
        const decoded = jwt.verify(token, process.env.JWT_REFRESH_SECRET)

        // Find user by ID in token
        const user = await User.findById(decoded.userId);

        if (!user) {
            return res.status(401).json({
                status: 'error',
                message: 'Invalid token: user not found'
            });
        }

        // Attach user info to request
        req.user = {
            userId: user._id,
            role: user.role
        };

        next();
    } catch (error) {
        console.error('JWT Auth Error:', error.message);
        return res.status(401).json({
            status: 'error',
            message: 'Token is invalid or expired'
        });
    }
};