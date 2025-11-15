// src/core/config/redis.js
import Redis from 'ioredis';
import { config } from './env.js';
import { logger } from './logger.js';

let redisClient;

/**
 * Connect to Redis Cloud
 */
export const connectRedis = async () => {
  if (redisClient) return redisClient;

  try {
    logger.info('🔌 Connecting to Redis...');


    redisClient = new Redis({
      host: config.REDIS_URL,
      port: Number(config.REDIS_PORT),
      password: config.REDIS_PASSWORD,
      connectTimeout: 10000,
      maxRetriesPerRequest: 5,
      retryStrategy: (times) => {
        const delay = Math.min(times * 500, 5000);
        logger.warn(`Redis reconnecting in ${delay}ms (attempt ${times})`);
        return delay;
      },
      reconnectOnError: (err) => {
        logger.error('Redis reconnectOnError:', err.message);
        return true;
      },
    });

    redisClient.on('connect', () => logger.info('✅ Redis connected'));
    redisClient.on('ready', () => logger.info('⚡ Redis ready'));
    redisClient.on('error', (err) => logger.error('❌ Redis error:', err));
    redisClient.on('close', () => logger.warn('⚠️ Redis connection closed'));

    await redisClient.ping();
    logger.info('✅ Redis ping successful');

    return redisClient;
  } catch (err) {
    logger.error('❌ Failed to connect Redis:', err);
    throw err;
  }
};

export const getRedisClient = () => {
  if (!redisClient) throw new Error('Redis not initialized. Call connectRedis() first.');
  return redisClient;
};

export const disconnectRedis = async () => {
  if (redisClient) {
    try {
      await redisClient.quit();
      logger.info('🔌 Redis disconnected');
    } catch (err) {
      logger.error('❌ Error while disconnecting Redis:', err);
    }
  }
};
