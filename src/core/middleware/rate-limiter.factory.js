// src/core/middleware/rate-limiter.factory.js
import { getRedisClient } from '../config/redis.js';
import { logger } from '../config/logger.js';

/**
 * Factory: Tạo rate limiter middleware với cấu hình tùy chỉnh
 * @param {Object} config
 * @param {number} config.max - Số request tối đa
 * @param {number} config.windowMs - Cửa sổ thời gian (ms)
 * @param {string} [config.message] - Thông báo khi bị chặn
 * @param {string} [config.keyPrefix] - Phân biệt route (Redis key)
 * @returns {import('express').RequestHandler}
 */
export const createRateLimiter = ({
    max,
    windowMs,
    message = 'Too many requests. Please try again later.',
    keyPrefix = 'rate-limit',
}) => {
    return async (req, res, next) => {
        try {
            const redis = getRedis();
            const ip = req.ip || req.connection.remoteAddress;
            const key = `${keyPrefix}:${ip}`;

            // Atomic operation: tăng + lấy TTL + đặt expire
            const pipeline = redis.pipeline();
            pipeline.incr(key);
            pipeline.pttl(key); // TTL còn lại (ms)
            pipeline.expire(key, Math.ceil(windowMs / 1000));

            const [[, count], [, ttl]] = await pipeline.exec();

            // Nếu key mới tạo → đặt TTL chính xác
            if (ttl <= 0) {
                await redis.expire(key, Math.ceil(windowMs / 1000));
            }

            if (count > max) {
                const retryAfter = Math.ceil(ttl > 0 ? ttl / 1000 : windowMs / 1000);
                logger.warn(`Rate limit exceeded [${keyPrefix}] | IP: ${ip} | Count: ${count}`);
                return res
                    .status(429)
                    .set('Retry-After', retryAfter)
                    .json({
                        success: false,
                        message,
                        retryAfter,
                    });
            }

            res.set('X-RateLimit-Limit', max);
            res.set('X-RateLimit-Remaining', Math.max(0, max - count));
            res.set('X-RateLimit-Reset', Math.floor((Date.now() + (ttl > 0 ? ttl : windowMs)) / 1000));

            next();
        } catch (err) {
            logger.error('Rate limiter factory error:', err);
            return res.status(500).json({
                success: false,
                message: 'Internal server error',
            });
        }
    };
};