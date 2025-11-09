import { getSupabase } from '../../core/config/supabase.js';
import { AppError } from '../../core/utils/app.error.js';

const TABLE_NAME = 'users';

export const findById = async (id) => {
    const { data, error } = await supabase
        .from(TABLE_NAME)
        .select('id, email, full_name, avatar_url, role, created_at, updated_at')
        .eq('id', id)
        .single();

    if (error) throw new AppError(error.message, 500);
    return data;
};

export const findByEmail = async (email) => {
    const { data, error } = await supabase
        .from(TABLE_NAME)
        .select('id, email, full_name, avatar_url, role, password_hash')
        .eq('email', email)
        .single();

    if (error && error.code !== 'PGRST116') throw new AppError(error.message, 500);
    return data;
};

export const create = async (userData) => {
    const { data, error } = await supabase
        .from(TABLE_NAME)
        .insert([userData])
        .select()
        .single();

    if (error) throw new AppError(error.message, 500);
    return data;
};

export const update = async (id, updateData) => {
    const { data, error } = await supabase
        .from(TABLE_NAME)
        .update({ ...updateData, updated_at: new Date() })
        .eq('id', id)
        .select()
        .single();

    if (error) throw new AppError(error.message, 500);
    return data;
};

export const findAll = async ({ offset = 0, limit = 10, search, sortBy = 'created_at' }) => {
    let query = supabase
        .from(TABLE_NAME)
        .select('id, email, full_name, avatar_url, role, created_at, updated_at', { count: 'exact' });

    // Add search functionality
    if (search) {
        query = query.or(`full_name.ilike.%${search}%,email.ilike.%${search}%`);
    }

    // Add sorting
    if (sortBy) {
        const [field, order] = sortBy.split(':');
        query = query.order(field, { ascending: order === 'asc' });
    }

    // Add pagination
    query = query.range(offset, offset + limit - 1);

    const { data, error, count } = await query;

    if (error) throw new AppError(error.message, 500);

    return {
        users: data,
        total: count || 0
    };
};