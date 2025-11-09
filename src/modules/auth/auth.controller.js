import { asyncHandler } from '../../core/utils/async.handler.js';
import * as authService from './auth.service.js';

export const register = asyncHandler(async (req, res) => {
    const user = await authService.register(req.body);
    res.status(201).json({ success: true, data: user });
});

export const login = asyncHandler(async (req, res) => {
    const tokens = await authService.login(req.body);
    res.json({ success: true, data: tokens });
});

export const refreshToken = asyncHandler(async (req, res) => {
    const tokens = await authService.refreshToken(req.body.refreshToken);
    res.json({ success: true, data: tokens });
});

export const logout = asyncHandler(async (req, res) => {
    await authService.logout(req.body.refreshToken);
    res.json({ success: true });
});