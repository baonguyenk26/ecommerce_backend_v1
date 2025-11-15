import { asyncHandler } from '../../core/utils/async.handler.js';
import { authService } from './auth.service.js';
import { logger } from '../../core/config/logger.js';
import { AuthEvent } from './auth.events.js';
import { AppError } from '../../core/utils/app.error.js';

/**
 * @desc    Register new user
 * @route   POST /api/auth/register
 * @access  Public
 */
export const register = asyncHandler(async (req, res) => {
  const { email, password, username, firstName, lastName, phone } = req.body;

  // Collect client info for security tracking
  const clientInfo = {
    ip: req.ip || req.connection.remoteAddress,
    userAgent: req.get('user-agent') || 'Unknown',
    timestamp: new Date(),
  };

  // Register user
  const result = await authService.register({
    email,
    password,
    username,
    firstName,
    lastName,
    phone,
    clientInfo,
  });

  // Emit event for async tasks (email, analytics, etc.)
  AuthEvent.emit('user:registered', {
    userId: result.user.id,
    email: result.user.email,
    username: result.user.username,
    clientInfo,
  });

  // Log for audit trail
  logger.info('User registered successfully', {
    userId: result.user.id,
    email: result.user.email,
    username: result.user.username,
    ip: clientInfo.ip,
    userAgent: clientInfo.userAgent,
  });

  // Return response
  res.status(201).json({
    success: true,
    message: 'Registration successful. Please check your email for verification.',
    data: {
      user: {
        id: result.user.id,
        email: result.user.email,
        username: result.user.username,
        emailVerified: result.user.email_verified,
        createdAt: result.user.created_at,
      },
      requiresEmailVerification: true,
    },
  });
});

/**
 * @desc    Login user
 * @route   POST /api/auth/login
 * @access  Public
 */
export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  // Collect client info
  const clientInfo = {
    ip: req.ip || req.connection.remoteAddress,
    userAgent: req.get('user-agent') || 'Unknown',
    timestamp: new Date(),
  };

  // Login user
  const result = await authService.login({
    email,
    password,
    clientInfo,
  });

  // Set httpOnly cookie for refresh token (more secure)
  res.cookie('refreshToken', result.refreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production', // HTTPS only in production
    sameSite: 'strict',
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  });

  // Emit event
  AuthEvent.emit('user:logged_in', {
    userId: result.user.id,
    email: result.user.email,
    clientInfo,
  });

  // Log for audit
  logger.info('User logged in successfully', {
    userId: result.user.id,
    email: result.user.email,
    ip: clientInfo.ip,
    userAgent: clientInfo.userAgent,
  });

  res.json({
    success: true,
    message: 'Login successful',
    data: {
      user: {
        id: result.user.id,
        email: result.user.email,
        username: result.user.username,
        emailVerified: result.user.email_verified,
        lastLoginAt: result.user.last_login_at,
      },
      accessToken: result.accessToken,
      expiresIn: 3600, // 1 hour in seconds
    },
  });
});

/**
 * @desc    Refresh access token
 * @route   POST /api/auth/refresh
 * @access  Public (requires valid refresh token)
 */
export const refreshToken = asyncHandler(async (req, res) => {
  // Get refresh token from cookie or body
  const refreshToken = req.cookies.refreshToken || req.body.refreshToken;

  if (!refreshToken) {
    throw new AppError('Refresh token is required', 401);
  }

  // Refresh tokens
  const result = await authService.refreshToken(refreshToken);

  // Update refresh token cookie
  res.cookie('refreshToken', result.refreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  logger.info('Token refreshed', {
    userId: result.user.id,
  });

  res.json({
    success: true,
    message: 'Token refreshed successfully',
    data: {
      accessToken: result.accessToken,
      expiresIn: 3600,
    },
  });
});

/**
 * @desc    Logout user
 * @route   POST /api/auth/logout
 * @access  Private
 */
export const logout = asyncHandler(async (req, res) => {
  const userId = req.user.userId; // From auth middleware
  const refreshToken = req.cookies.refreshToken || req.body.refreshToken;

  // Logout user (invalidate refresh token)
  await authService.logout(userId, refreshToken);

  // Clear cookie
  res.clearCookie('refreshToken');

  // Emit event
  AuthEvent.emit('user:logged_out', {
    userId,
    timestamp: new Date(),
  });

  logger.info('User logged out', {
    userId,
    ip: req.ip,
  });

  res.json({
    success: true,
    message: 'Logout successful',
  });
});

/**
 * @desc    Logout from all devices
 * @route   POST /api/auth/logout-all
 * @access  Private
 */
export const logoutAll = asyncHandler(async (req, res) => {
  const userId = req.user.userId;

  // Invalidate all refresh tokens
  await authService.logoutAll(userId);

  // Clear cookie
  res.clearCookie('refreshToken');

  logger.info('User logged out from all devices', {
    userId,
    ip: req.ip,
  });

  res.json({
    success: true,
    message: 'Logged out from all devices successfully',
  });
});

/**
 * @desc    Get current user
 * @route   GET /api/auth/me
 * @access  Private
 */
export const getCurrentUser = asyncHandler(async (req, res) => {
  const userId = req.user.userId;

  const user = await authService.getUserById(userId);

  res.json({
    success: true,
    data: {
      user,
    },
  });
});

/**
 * @desc    Verify email
 * @route   POST /api/auth/verify-email
 * @access  Public
 */
export const verifyEmail = asyncHandler(async (req, res) => {
  const { token } = req.body;

  if (!token) {
    throw new AppError('Verification token is required', 400);
  }

  const result = await authService.verifyEmail(token);

  // Emit event
  AuthEvent.emit('email:verified', {
    userId: result.user.id,
    email: result.user.email,
  });

  logger.info('Email verified', {
    userId: result.user.id,
    email: result.user.email,
  });

  res.json({
    success: true,
    message: 'Email verified successfully',
    data: {
      user: result.user,
    },
  });
});