// src/core/middleware/rate-limiter.middleware.js
import { getRedisClient } from '../config/redis.js';
import { logger } from '../config/logger.js';

/**
 * Config cho các limiter
 */
const limiterConfig = {
    login: { prefix: 'rl:login:', windowMs: 15 * 60 * 1000, max: 5, keyBy: 'ip' },
    order: { prefix: 'rl:order:', windowMs: 15 * 60 * 1000, max: 10, keyBy: 'user' },
    checkout: { prefix: 'rl:checkout:', windowMs: 15 * 60 * 1000, max: 20, keyBy: 'user' },
    shipping: { prefix: 'rl:shipping:', windowMs: 60 * 1000, max: 5, keyBy: 'user' },
    comment: { prefix: 'rl:comment:', windowMs: 60 * 60 * 1000, max: 50, keyBy: 'user' },
    health: { prefix: 'rl:health:', windowMs: 60 * 60 * 1000, max: 50, keyBy: 'health' },
};

/**
 * Helper: Lấy real IP từ request
 */
const getRealIp = (req) => {
    return req.headers['x-forwarded-for']?.split(',')[0]?.trim()
        || req.headers['x-real-ip']
        || req.connection?.remoteAddress
        || req.socket?.remoteAddress
        || req.ip
        || 'unknown';
};

/**
 * Factory tạo middleware rate-limit
 */
export const rateLimiter = (type) => {
    const config = limiterConfig[type];
    if (!config) {
        throw new Error(`Rate limiter config not found for type: ${type}`);
    }

    return async (req, res, next) => {
        try {
            const redis = getRedis();

            // Determine key based on config
            let identifier;
            if (config.keyBy === 'user') {
                if (!req.user?.id) {
                    return res.status(401).json({
                        success: false,
                        message: 'Authentication required',
                    });
                }
                identifier = req.user.id;
            } else {
                identifier = getRealIp(req);
            }

            const key = `${config.prefix}${identifier}`;

            // Atomic increment
            const currentCount = await redis.incr(key);

            // Set TTL only on first request
            if (currentCount === 1) {
                await redis.expire(key, Math.ceil(config.windowMs / 1000));
            }

            // Check limit
            if (currentCount > config.max) {
                const ttl = await redis.ttl(key);

                logger.warn({
                    event: 'rate_limit_exceeded',
                    type,
                    identifier,
                    count: currentCount,
                    max: config.max,
                    route: req.originalUrl,
                });

                return res.status(429).json({
                    success: false,
                    message: 'Too many requests. Please try again later.',
                    retryAfter: ttl > 0 ? ttl : Math.ceil(config.windowMs / 1000),
                });
            }

            // Attach info to request (useful for debugging)
            req.rateLimit = {
                type,
                current: currentCount,
                max: config.max,
                remaining: config.max - currentCount,
            };

            next();
        } catch (err) {
            logger.error({
                event: 'rate_limiter_error',
                type,
                error: err.message,
                stack: err.stack,
            });

            // ✅ Fail-open: Không block user khi Redis fail
            next();
        }
    };
};