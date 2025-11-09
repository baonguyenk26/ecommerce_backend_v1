import redis from 'redis';
import { config } from './env.js';
import { logger } from './logger.js';

let redisClient;

export const connectRedis = async () => {
    try {
        redisClient = redis.createClient({
            socket: {
                host: config.REDIS_HOST,
                port: config.REDIS_PORT
            },
            password: config.REDIS_PASSWORD
        });

        redisClient.on('connect', () => {
            logger.info('✅ Connected to Redis');
        });

        redisClient.on('error', (err) => {
            logger.error('❌ Redis Client Error', err);
        });

        await redisClient.connect();

    } catch (error) {
        logger.error('❌ Failed to connect to Redis:', error);
        process.exit(1);
    }
};

export const getRedisClient = () => {
    if (!redisClient) {
        throw new Error('Redis client not initialized. Call connectRedis() first.');
    }
    return redisClient;
};
