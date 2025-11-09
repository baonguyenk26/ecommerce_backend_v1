// src/core/middleware/auth.middleware.js
import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';
import { AppError } from '../utils/app.error.js';
import * as userService from '../../modules/user/user.service.js'; // Import userService

export const authenticate = async (req, res, next) => {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return next(new AppError('Unauthorized: Missing or invalid token format', 401));
    }

    const token = authHeader.split(' ')[1];

    try {
        const decoded = jwt.verify(token, config.JWT_SECRET);

        // Fetch user from DB to ensure the user exists and is not disabled/deleted
        const user = await userService.getUserById(decoded.id);

        if (!user) {
            return next(new AppError('Unauthorized: User not found', 401));
        }

        req.user = user; // Attach the complete user object
        next();

    } catch (error) {
        if (error instanceof jwt.TokenExpiredError) {
            return next(new AppError('Unauthorized: Token expired', 401));
        } else if (error instanceof jwt.JsonWebTokenError) {
            return next(new AppError('Unauthorized: Invalid token', 401));
        }
        return next(new AppError('Unauthorized', 401)); // Generic unauthorized error
    }
};