import { AppError } from '../../core/utils/app.error.js';
import * as userRepository from './user.repository.js';
import { getRedisClient } from '../../core/config/redis.js';

const CACHE_TTL = 3600; // 1 hour

export const getUserById = async (userId) => {
    // Try to get from cache first
    const cachedUser = await getRedisClient.get(`user:${userId}`);
    if (cachedUser) {
        return JSON.parse(cachedUser);
    }

    const user = await userRepository.findById(userId);
    if (!user) {
        throw new AppError('User not found', 404);
    }

    // Cache the user data
    await getRedisClient.setex(`user:${userId}`, CACHE_TTL, JSON.stringify(user));

    return user;
};

export const updateUser = async (userId, updateData) => {
    const user = await userRepository.findById(userId);
    if (!user) {
        throw new AppError('User not found', 404);
    }

    // Update user
    const updatedUser = await userRepository.update(userId, updateData);

    // Invalidate cache
    await redisClient.del(`user:${userId}`);

    return updatedUser;
};

export const getAllUsers = async ({ page = 1, limit = 10, search, sortBy }) => {
    const offset = (page - 1) * limit;
    
    const cacheKey = `users:${page}:${limit}:${search}:${sortBy}`;
    const cachedResult = await redisClient.get(cacheKey);
    
    if (cachedResult) {
        return JSON.parse(cachedResult);
    }

    const { users, total } = await userRepository.findAll({
        offset,
        limit,
        search,
        sortBy
    });

    const result = {
        users,
        pagination: {
            page: parseInt(page),
            limit: parseInt(limit),
            total,
            totalPages: Math.ceil(total / limit)
        }
    };

    // Cache the results
    await redisClient.setex(cacheKey, CACHE_TTL, JSON.stringify(result));

    return result;
};