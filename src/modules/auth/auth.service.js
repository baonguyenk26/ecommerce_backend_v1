import bcrypt from 'bcrypt';
import { getSupabase } from '../../core/config/supabase.js';
import jwt from 'jsonwebtoken';
import { config } from '../../core/config/env.js';
import { AppError } from '../../core/utils/app.error.js';
const TABLE = 'users';

export const register = async ({ email, password, full_name }) => {
    const supabase = getSupabase();
    const { data: existing } = await supabase.from(TABLE).select('id').eq('email', email).single();
    if (existing) throw new AppError('Email already in use', 400);

    const password_hash = await bcrypt.hash(password, 10);
    const { data, error } = await supabase.from(TABLE).insert([{ email, password_hash, full_name }]).select().single();

    if (error) throw new AppError(error.message, 500);
    return data;
};

export const login = async ({ email, password }) => {
    const supabase = getSupabase();
    const { data: user, error } = await supabase.from(TABLE).select('id, email, password_hash').eq('email', email).single();
    if (error || !user) throw new AppError('Invalid credentials', 401);

    const match = await bcrypt.compare(password, user.password_hash);
    if (!match) throw new AppError('Invalid credentials', 401);

    const accessToken = jwt.sign({ id: user.id }, config.JWT_SECRET, { expiresIn: config.JWT_EXPIRES_IN });
    const refreshToken = jwt.sign({ id: user.id }, config.JWT_REFRESH_SECRET, { expiresIn: config.JWT_REFRESH_EXPIRES_IN });

    return { accessToken, refreshToken };
};

export const refreshToken = async (token) => {
    try {
        const payload = jwt.verify(token, config.JWT_REFRESH_SECRET);
        const accessToken = jwt.sign({ id: payload.id }, config.JWT_SECRET, { expiresIn: config.JWT_EXPIRES_IN });
        return { accessToken };
    } catch (err) {
        throw new AppError('Invalid refresh token', 401);
    }
};

export const logout = async (token) => {
    // For now, we'll not store blacklisted tokens; implement in Redis if needed
    return true;
};