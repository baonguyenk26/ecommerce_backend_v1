import * as userService from './user.service.js';
import { asyncHandler } from '../../core/utils/async.handler.js';
import { AppError } from '../../core/utils/app.error.js';

export const getCurrentUser = asyncHandler(async (req, res) => {
    const user = await userService.getUserById(req.user.id);
    res.json({
        success: true,
        data: user
    });
});

export const updateCurrentUser = asyncHandler(async (req, res) => {
    const updatedUser = await userService.updateUser(req.user.id, req.body);
    res.json({
        success: true,
        data: updatedUser
    });
});

export const getUserById = asyncHandler(async (req, res) => {
    const user = await userService.getUserById(req.params.id);
    if (!user) {
        throw new AppError('User not found', 404);
    }
    res.json({
        success: true,
        data: user
    });
});

export const getAllUsers = asyncHandler(async (req, res) => {
    const { page = 1, limit = 10, search, sortBy } = req.query;
    const users = await userService.getAllUsers({ page, limit, search, sortBy });
    res.json({
        success: true,
        data: users
    });
});