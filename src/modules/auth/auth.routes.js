import { Router } from "express";
import * as authController from "./auth.controller.js";
import { validateSchema } from "../../core/middleware/validate.middleware.js";
import { loginSchema, registerSchema, refreshTokenSchema, logoutSchema, } from "./auth.validation.js";
import { rateLimiter } from "../../core/middleware/rate-limit.middleware.js";
import { xssProtection, } from "../../core/middleware/xss-protection.middleware.js";
import { sanitizeInput, } from "../../core/middleware/sanitize.middleware.js";
import { authenticateToken, authenticateRefreshToken, } from "../../core/middleware/auth.middleware.js";
import { RATE_LIMIT_CONSTRAINT } from "../../constraint/modules.js";

const router = Router();

/**
 * @route   POST /api/auth/register
 * @desc    Register new user
 * @access  Public
 */
router.post(
    "/register",
    rateLimiter('login'),
    sanitizeInput,
    xssProtection,
    validateSchema(registerSchema),
    authController.register
);

// /**
//  * @route   POST /api/auth/login
//  * @desc    Login user & return tokens
//  * @access  Public
//  */
// router.post(
//     "/login",
//     loginLimiter, // Max 5 failed logins per 15 min
//     sanitizeInput,
//     xssProtection,
//     validateSchema(loginSchema),
//     authController.login
// );

// /**
//  * @route   POST /api/auth/refresh
//  * @desc    Refresh access token using refresh token
//  * @access  Public (but requires valid refresh token)
//  */
// router.post(
//     "/refresh",
//     refreshTokenLimiter, // Max 20 refreshes per 15 min
//     authenticateRefreshToken, // Verify refresh token
//     validateSchema(refreshTokenSchema),
//     authController.refreshToken
// );

// /**
//  * @route   POST /api/auth/logout
//  * @desc    Logout user & invalidate tokens
//  * @access  Private
//  */
// router.post(
//     "/logout",
//     logoutLimiter, // Max 10 logouts per 15 min
//     authenticateToken, // Verify access token
//     validateSchema(logoutSchema),
//     authController.logout
// );

// /**
//  * @route   POST /api/auth/logout-all
//  * @desc    Logout from all devices
//  * @access  Private
//  */
// router.post("/logout-all", authenticateToken, authController.logoutAll);

// /**
//  * @route   GET /api/auth/me
//  * @desc    Get current user info
//  * @access  Private
//  */
// router.get("/me", authenticateToken, authController.getCurrentUser);

// /**
//  * @route   POST /api/auth/verify-email
//  * @desc    Verify email with token
//  * @access  Public
//  */
// router.post("/verify-email", sanitizeInput, authController.verifyEmail);

export default router;

