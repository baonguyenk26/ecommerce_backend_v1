// src/core/modules/rate-limit.js
import rateLimit from 'express-rate-limit';
import Redis from 'ioredis';
import { config } from '../config/env.js';
import { logger } from '../config/logger.js';

// Singleton pattern for Redis client
let redisClient;

const getRedisClient = () => {
    if (!redisClient) {
        redisClient = new Redis({
            host: config.REDIS_HOST,
            port: config.REDIS_PORT,
            password: config.REDIS_PASSWORD,
        });

        redisClient.on('connect', () => {
            logger.info('Connected to Redis for rate limiting');
        });

        redisClient.on('error', (err) => {
            logger.error('Redis error:', err);
        });
    }
    return redisClient;
};

// Function to generate a unique key for each request
const getKey = (req) => {
    return `${req.ip}-${req.originalUrl}`;
};

// Create a rate limiter
const createRateLimit = (options) => {
    return rateLimit({
        ...options,
        store: {
            incr: async (key) => {
                const client = getRedisClient();
                try {
                    const count = await client.incr(key);
                    if (options.expiration) {
                        await client.expire(key, options.expiration);
                    }
                    return count;
                } catch (err) {
                    logger.error('Failed to increment key:', err);
                    return null;
                }
            },
            decrement: async (key) => {
                const client = getRedisClient();
                try {
                    await client.decr(key);
                } catch (err) {
                    logger.error('Failed to decrement key:', err);
                }
            },
            resetKey: async (key) => {
                const client = getRedisClient();
                try {
                    await client.del(key);
                } catch (err) {
                    logger.error('Failed to reset key:', err);
                }
            },
        },
        keyGenerator: getKey,
    });
};

export default createRateLimit;

