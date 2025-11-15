import { AppError } from '../utils/app.error.js';
import { logger } from '../config/logger.js';
import { config } from '../config/env.js';

/**
 * Global error handler middleware
 */
export const errorHandler = (err, req, res, next) => {
    let error = { ...err };
    error.message = err.message;
    error.stack = err.stack;

    // Log error
    logger.error('Error:', {
        message: err.message,
        stack: err.stack,
        path: req.path,
        method: req.method,
        ip: req.ip,
        userId: req.user?.userId,
    });

    // Mongoose bad ObjectId
    if (err.name === 'CastError') {
        const message = 'Resource not found';
        error = new AppError(message, 404);
    }

    // Mongoose duplicate key
    if (err.code === 11000) {
        const field = Object.keys(err.keyValue)[0];
        const message = `${field} already exists`;
        error = new AppError(message, 400);
    }

    // Mongoose validation error
    if (err.name === 'ValidationError') {
        const message = Object.values(err.errors).map((val) => val.message).join(', ');
        error = new AppError(message, 400);
    }

    // JWT errors
    if (err.name === 'JsonWebTokenError') {
        const message = 'Invalid token';
        error = new AppError(message, 401);
    }

    if (err.name === 'TokenExpiredError') {
        const message = 'Token expired';
        error = new AppError(message, 401);
    }

    // Joi validation errors
    if (err.isJoi) {
        const message = err.details.map((detail) => detail.message).join(', ');
        error = new AppError(message, 400);
    }

    // Supabase errors
    if (err.code && err.code.startsWith('PGRST')) {
        const message = 'Database error occurred';
        error = new AppError(message, 500);
    }

    // Rate limit errors
    if (err.status === 429) {
        error = new AppError('Too many requests, please try again later', 429);
    }

    // Default to 500 server error
    const statusCode = error.statusCode || 500;
    const message = error.message || 'Internal server error';

    // Response object
    const response = {
        success: false,
        error: {
            message,
            statusCode,
        },
    };

    // Add more details in development
    if (config.NODE_ENV === 'development') {
        response.error.stack = error.stack;
        response.error.path = req.path;
        response.error.method = req.method;
    }

    // Send response
    res.status(statusCode).json(response);
};