import { AppError } from '../../core/utils/app.error.js';
import { verifyToken } from '../../core/utils/jwt.util.js';
import { asyncHandler } from '../utils/async.handler.js';

/**
 * Authenticate access token
 * Used for protected routes
 */
export const authenticateToken = asyncHandler(async (req, res, next) => {
  // Get token from header
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.startsWith('Bearer ')
    ? authHeader.substring(7)
    : null;

  if (!token) {
    throw new AppError('Access token is required', 401);
  }

  try {
    // Verify token
    const decoded = verifyToken(token, 'access');

    // Attach user info to request
    req.user = {
      userId: decoded.userId,
      email: decoded.email,
      username: decoded.username,
    };

    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      throw new AppError('Access token has expired', 401);
    }
    if (error.name === 'JsonWebTokenError') {
      throw new AppError('Invalid access token', 401);
    }
    throw new AppError('Authentication failed', 401);
  }
});

/**
 * Authenticate refresh token
 * Used for token refresh endpoint
 */
export const authenticateRefreshToken = asyncHandler(async (req, res, next) => {
  // Get token from cookie or body
  const token = req.cookies.refreshToken || req.body.refreshToken;

  if (!token) {
    throw new AppError('Refresh token is required', 401);
  }

  try {
    const decoded = verifyToken(token, 'refresh');

    req.user = {
      userId: decoded.userId,
    };

    req.refreshToken = token;

    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      throw new AppError('Refresh token has expired', 401);
    }
    if (error.name === 'JsonWe bTokenError') {
      throw new AppError('Invalid refresh token', 401);
    }
    throw new AppError('Authentication failed', 401);
  }
});

/**
 * Optional authentication
 * Doesn't throw error if no token, but attaches user if valid token present
 */
export const optionalAuth = asyncHandler(async (req, res, next) => {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.startsWith('Bearer ')
    ? authHeader.substring(7)
    : null;

  if (!token) {
    // No token, continue without user
    return next();
  }

  try {
    const decoded = verifyToken(token, 'access');
    req.user = {
      userId: decoded.userId,
      email: decoded.email,
      username: decoded.username,
    };
  } catch (error) {
    // Invalid token, continue without user (don't throw error)
    console.warn('Invalid token in optional auth:', error.message);
  }

  next();
});

/**
 * Check if user has specific role
 * Use after authenticateToken
 */
export const requireRole = (...allowedRoles) => {
  return asyncHandler(async (req, res, next) => {
    if (!req.user) {
      throw new AppError('Authentication required', 401);
    }

    // In real app, fetch user role from database
    // For now, assume role is in token or fetch from DB
    const userRole = req.user.role || 'user';

    if (!allowedRoles.includes(userRole)) {
      throw new AppError('Insufficient permissions', 403);
    }

    next();
  });
};

/**
 * Check if user owns the resource
 * Use after authenticateToken
 */
export const requireOwnership = (resourceIdParam = 'userId') => {
  return asyncHandler(async (req, res, next) => {
    if (!req.user) {
      throw new AppError('Authentication required', 401);
    }

    const resourceUserId = req.params[resourceIdParam] || req.body[resourceIdParam];

    if (req.user.userId !== resourceUserId) {
      throw new AppError('You do not have permission to access this resource', 403);
    }

    next();
  });
};