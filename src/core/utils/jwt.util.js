import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';

/**
 * Generate access token (short-lived)
 * @param {Object} payload - User data to encode
 * @returns {string} - JWT token
 */
export const generateAccessToken = (payload) => {
    return jwt.sign(
        {
            ...payload,
            type: 'access',
        },
        config.JWT_SECRET,
        {
            expiresIn: config.JWT_ACCESS_EXPIRES_IN || '1h', // 1 hour
            issuer: config.JWT_ISSUER || 'ecommerce-api',
            audience: config.JWT_AUDIENCE || 'ecommerce-client',
        }
    );
};

/**
 * Generate refresh token (long-lived)
 * @param {Object} payload - User data to encode (minimal data)
 * @returns {string} - JWT token
 */
export const generateRefreshToken = (payload) => {
    return jwt.sign(
        {
            userId: payload.userId,
            type: 'refresh',
        },
        config.JWT_REFRESH_SECRET,
        {
            expiresIn: config.JWT_REFRESH_EXPIRES_IN || '7d', // 7 days
            issuer: config.JWT_ISSUER || 'ecommerce-api',
            audience: config.JWT_AUDIENCE || 'ecommerce-client',
        }
    );
};

/**
 * Verify JWT token
 * @param {string} token - JWT token to verify
 * @param {string} type - 'access' or 'refresh'
 * @returns {Object} - Decoded payload
 */
export const verifyToken = (token, type = 'access') => {
    const secret = type === 'access' ? config.JWT_SECRET : config.JWT_REFRESH_SECRET;

    try {
        const decoded = jwt.verify(token, secret, {
            issuer: config.JWT_ISSUER || 'ecommerce-api',
            audience: config.JWT_AUDIENCE || 'ecommerce-client',
        });

        // Verify token type matches
        if (decoded.type !== type) {
            throw new Error('Invalid token type');
        }

        return decoded;
    } catch (error) {
        throw error; // Let caller handle specific error types
    }
};

/**
 * Decode token without verification (for debugging)
 * @param {string} token - JWT token
 * @returns {Object} - Decoded payload
 */
export const decodeToken = (token) => {
    return jwt.decode(token);
};

/**
 * Generate email verification token
 * @param {string} userId - User ID
 * @returns {string} - JWT token
 */
export const generateEmailVerificationToken = (userId) => {
    return jwt.sign(
        {
            userId,
            type: 'email_verification',
        },
        config.JWT_SECRET,
        {
            expiresIn: '24h', // 24 hours
            issuer: config.JWT_ISSUER || 'ecommerce-api',
        }
    );
};

/**
 * Generate password reset token
 * @param {string} userId - User ID
 * @returns {string} - JWT token
 */
export const generatePasswordResetToken = (userId) => {
    return jwt.sign(
        {
            userId,
            type: 'password_reset',
        },
        config.JWT_SECRET,
        {
            expiresIn: '1h', // 1 hour
            issuer: config.JWT_ISSUER || 'ecommerce-api',
        }
    );
};

/**
 * Verify email verification token
 * @param {string} token - JWT token
 * @returns {Object} - Decoded payload
 */
export const verifyEmailVerificationToken = (token) => {
    try {
        const decoded = jwt.verify(token, config.JWT_SECRET, {
            issuer: config.JWT_ISSUER || 'ecommerce-api',
        });

        if (decoded.type !== 'email_verification') {
            throw new Error('Invalid token type');
        }

        return decoded;
    } catch (error) {
        throw error;
    }
};

/**
 * Verify password reset token
 * @param {string} token - JWT token
 * @returns {Object} - Decoded payload
 */
export const verifyPasswordResetToken = (token) => {
    try {
        const decoded = jwt.verify(token, config.JWT_SECRET, {
            issuer: config.JWT_ISSUER || 'ecommerce-api',
        });

        if (decoded.type !== 'password_reset') {
            throw new Error('Invalid token type');
        }

        return decoded;
    } catch (error) {
        throw error;
    }
};