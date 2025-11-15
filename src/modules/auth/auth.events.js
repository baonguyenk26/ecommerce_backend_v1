import { EventEmitter } from 'events';
import { logger } from '../../core/config/logger.js';

class AuthEventEmitter extends EventEmitter { }

export const AuthEvent = new AuthEventEmitter();

// ============================================
// Event Listeners
// ============================================

/**
 * User registered event
 * - Send verification email
 * - Send welcome email
 * - Create default preferences
 * - Track analytics
 * - Create shopping cart
 */
AuthEvent.on('user:registered', async ({ userId, email, username, clientInfo }) => {
    try {
        logger.info('Processing user registration event', { userId, email });

        // TODO: Implement these services
        // await emailService.sendVerificationEmail(email, verificationToken);
        // await emailService.sendWelcomeEmail(email, username);
        // await userPreferenceService.createDefaults(userId);
        // await analyticsService.track('User Registered', { userId, email, ...clientInfo });
        // await cartService.createCart(userId);

        console.log('✅ User registration event processed:', { userId, email });
    } catch (error) {
        logger.error('Failed to process user registration event', {
            userId,
            email,
            error: error.message,
            stack: error.stack,
        });
        // Don't throw - let other listeners continue
    }
});

/**
 * User logged in event
 * - Track analytics
 * - Update user activity
 * - Check for suspicious activity
 * - Send notification if new device
 */
AuthEvent.on('user:logged_in', async ({ userId, email, clientInfo }) => {
    try {
        logger.info('Processing user login event', { userId, email });

        // TODO: Implement these services
        // await analyticsService.track('User Logged In', { userId, email, ...clientInfo });
        // await userActivityService.updateLastActive(userId);
        // await securityService.checkSuspiciousActivity(userId, clientInfo);

        console.log('✅ User login event processed:', { userId, email });
    } catch (error) {
        logger.error('Failed to process user login event', {
            userId,
            email,
            error: error.message,
            stack: error.stack,
        });
    }
});

/**
 * User logged out event
 * - Track analytics
 * - Update user activity
 */
AuthEvent.on('user:logged_out', async ({ userId, timestamp }) => {
    try {
        logger.info('Processing user logout event', { userId });

        // TODO: Implement these services
        // await analyticsService.track('User Logged Out', { userId, timestamp });
        // await userActivityService.updateLastActive(userId);

        console.log('✅ User logout event processed:', { userId });
    } catch (error) {
        logger.error('Failed to process user logout event', {
            userId,
            error: error.message,
            stack: error.stack,
        });
    }
});

/**
 * Email verified event
 * - Send congratulations email
 * - Grant welcome bonus/points
 * - Track analytics
 */
AuthEvent.on('email:verified', async ({ userId, email }) => {
    try {
        logger.info('Processing email verification event', { userId, email });

        // TODO: Implement these services
        // await emailService.sendCongratulationsEmail(email);
        // await loyaltyService.grantWelcomePoints(userId);
        // await analyticsService.track('Email Verified', { userId, email });

        console.log('✅ Email verification event processed:', { userId, email });
    } catch (error) {
        logger.error('Failed to process email verification event', {
            userId,
            email,
            error: error.message,
            stack: error.stack,
        });
    }
});

/**
 * Suspicious activity detected event
 * - Send security alert email
 * - Notify admin via Slack
 * - Log to security logs
 * - Consider requiring 2FA
 */
AuthEvent.on('security:suspicious_activity', async ({ userId, email, reason, clientInfo }) => {
    try {
        logger.warn('Suspicious activity detected', { userId, email, reason, clientInfo });

        // TODO: Implement these services
        // await emailService.sendSecurityAlert(email, reason, clientInfo);
        // await notificationService.sendSlackAlert('security-alerts', { userId, email, reason });
        // await securityService.incrementRiskScore(userId);

        console.log('⚠️ Suspicious activity event processed:', { userId, email, reason });
    } catch (error) {
        logger.error('Failed to process suspicious activity event', {
            userId,
            email,
            reason,
            error: error.message,
            stack: error.stack,
        });
    }
});

// Error handling for event emitter
AuthEvent.on('error', (error) => {
    logger.error('AuthEvent error', {
        error: error.message,
        stack: error.stack,
    });
});

export default AuthEvent;