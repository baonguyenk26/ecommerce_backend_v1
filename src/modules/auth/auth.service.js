import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { getSupabase } from '../../core/config/supabase.js';
import { getRedisClient } from '../../core/config/redis.js';
import { AppError } from '../../core/utils/app.error.js';
import { generateAccessToken, generateRefreshToken, verifyToken } from '../../core/utils/jwt.util.js';
import { parseUserAgent } from '../../core/utils/device-parser.util.js';

const TABLE = 'users';
const SALT_ROUNDS = 12;
const MAX_FAILED_ATTEMPTS = 5;
const LOCK_DURATION = 30 * 60 * 1000; // 30 minutes
const redis = getRedisClient();
class AuthService {
  /**
   * Register new user
   */
  async register({ email, password, username, firstName, lastName, phone, clientInfo }) {
    const supabase = getSupabase();

    // Check if email already exists
    const { data: existingEmail } = await supabase
      .from(TABLE)
      .select('id')
      .eq('email', email.toLowerCase())
      .maybeSingle();

    if (existingEmail) {
      throw new AppError('Email already in use', 400);
    }

    // Check if username already exists
    const { data: existingUsername } = await supabase
      .from(TABLE)
      .select('id')
      .eq('username', username.toLowerCase())
      .maybeSingle();

    if (existingUsername) {
      throw new AppError('Username already in use', 400);
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

    // Generate email verification token
    const verificationToken = crypto.randomBytes(32).toString('hex');
    const verificationTokenExpiry = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

    // Parse device info
    const deviceInfo = parseUserAgent(clientInfo.userAgent);

    // Create user
    const { data: user, error } = await supabase
      .from(TABLE)
      .insert([{
        email: email.toLowerCase(),
        password_hash: passwordHash,
        username: username.toLowerCase(),
        first_name: firstName,
        last_name: lastName,
        phone,
        email_verification_token: verificationToken,
        email_verification_token_expiry: verificationTokenExpiry,
        email_verified: false,
        status: 'pending_verification',
        registration_ip: clientInfo.ip,
        registration_user_agent: clientInfo.userAgent,
        registration_device: deviceInfo.device,
        registration_browser: deviceInfo.browser,
        registration_os: deviceInfo.os,
        failed_login_attempts: 0,
        created_at: new Date(),
        updated_at: new Date(),
      }])
      .select('id, email, username, email_verified, status, created_at')
      .single();

    if (error) {
      throw new AppError(`Failed to create user: ${error.message}`, 500);
    }

    // Store verification token in Redis with expiry
    await redis.setex(
      `email_verification:${verificationToken}`,
      24 * 60 * 60, // 24 hours
      user.id
    );

    return { user };
  }

  /**
   * Login user
   */
  async login({ email, password, clientInfo }) {
    const supabase = getSupabase();

    // Find user
    const { data: user, error } = await supabase
      .from(TABLE)
      .select('*')
      .eq('email', email.toLowerCase())
      .maybeSingle();

    if (!user) {
      throw new AppError('Invalid email or password', 401);
    }

    // Check if account is locked
    if (user.locked_until && new Date(user.locked_until) > new Date()) {
      const minutesLeft = Math.ceil((new Date(user.locked_until) - new Date()) / 60000);
      throw new AppError(
        `Account is locked due to too many failed login attempts. Please try again in ${minutesLeft} minutes.`,
        423
      );
    }

    // Check if account is active
    if (user.status === 'banned') {
      throw new AppError('Account has been banned', 403);
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(password, user.password_hash);

    if (!isPasswordValid) {
      // Increment failed login attempts
      const failedAttempts = (user.failed_login_attempts || 0) + 1;
      const updateData = {
        failed_login_attempts: failedAttempts,
        last_failed_login_at: new Date(),
        last_failed_login_ip: clientInfo.ip,
      };

      // Lock account after MAX_FAILED_ATTEMPTS
      if (failedAttempts >= MAX_FAILED_ATTEMPTS) {
        updateData.locked_until = new Date(Date.now() + LOCK_DURATION);
        updateData.status = 'locked';
      }

      await supabase.from(TABLE).update(updateData).eq('id', user.id);

      throw new AppError('Invalid email or password', 401);
    }

    // Check if email verification is required
    if (!user.email_verified && process.env.REQUIRE_EMAIL_VERIFICATION === 'true') {
      throw new AppError('Please verify your email before logging in', 403);
    }

    // Check for suspicious login
    await this.checkSuspiciousLogin(user, clientInfo);

    // Parse device info
    const deviceInfo = parseUserAgent(clientInfo.userAgent);

    // Reset failed attempts and update last login
    await supabase
      .from(TABLE)
      .update({
        failed_login_attempts: 0,
        locked_until: null,
        status: user.status === 'locked' ? 'active' : user.status,
        last_login_at: new Date(),
        last_login_ip: clientInfo.ip,
        last_login_user_agent: clientInfo.userAgent,
        last_login_device: deviceInfo.device,
        last_login_browser: deviceInfo.browser,
        last_login_os: deviceInfo.os,
      })
      .eq('id', user.id);

    // Generate tokens
    const accessToken = generateAccessToken({
      userId: user.id,
      email: user.email,
      username: user.username,
    });

    const refreshToken = generateRefreshToken({
      userId: user.id,
    });

    // Store refresh token in Redis (for token rotation & revocation)
    const refreshTokenKey = `refresh_token:${user.id}:${refreshToken}`;
    await redis.setex(
      refreshTokenKey,
      7 * 24 * 60 * 60, // 7 days
      JSON.stringify({
        userId: user.id,
        createdAt: new Date(),
        ip: clientInfo.ip,
        userAgent: clientInfo.userAgent,
      })
    );

    // Store login session
    await this.createLoginSession(user.id, clientInfo);

    return {
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        email_verified: user.email_verified,
        status: user.status,
        last_login_at: user.last_login_at,
      },
      accessToken,
      refreshToken,
    };
  }

  /**
   * Refresh access token
   */
  async refreshToken(refreshToken) {
    try {
      // Verify refresh token
      const decoded = verifyToken(refreshToken, 'refresh');

      // Check if token exists in Redis
      const pattern = `refresh_token:${decoded.userId}:*`;
      const keys = await redis.keys(pattern);

      let isValid = false;
      for (const key of keys) {
        if (key.includes(refreshToken)) {
          isValid = true;
          break;
        }
      }

      if (!isValid) {
        throw new AppError('Invalid or expired refresh token', 401);
      }

      const supabase = getSupabase();

      // Get user
      const { data: user, error } = await supabase
        .from(TABLE)
        .select('id, email, username, status')
        .eq('id', decoded.userId)
        .single();

      if (error || !user) {
        throw new AppError('User not found', 404);
      }

      if (user.status !== 'active') {
        throw new AppError('Account is not active', 403);
      }

      // Generate new tokens
      const newAccessToken = generateAccessToken({
        userId: user.id,
        email: user.email,
        username: user.username,
      });

      const newRefreshToken = generateRefreshToken({
        userId: user.id,
      });

      // Delete old refresh token
      const oldTokenKey = `refresh_token:${user.id}:${refreshToken}`;
      await redis.del(oldTokenKey);

      // Store new refresh token
      const newTokenKey = `refresh_token:${user.id}:${newRefreshToken}`;
      await redis.setex(
        newTokenKey,
        7 * 24 * 60 * 60,
        JSON.stringify({
          userId: user.id,
          createdAt: new Date(),
        })
      );

      return {
        user: {
          id: user.id,
          email: user.email,
          username: user.username,
        },
        accessToken: newAccessToken,
        refreshToken: newRefreshToken,
      };
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }
      throw new AppError('Invalid or expired refresh token', 401);
    }
  }

  /**
   * Logout user
   */
  async logout(userId, refreshToken) {
    if (refreshToken) {
      // Delete specific refresh token
      const tokenKey = `refresh_token:${userId}:${refreshToken}`;
      await redis.del(tokenKey);
    }

    // Update last logout
    const supabase = getSupabase();
    await supabase
      .from(TABLE)
      .update({ last_logout_at: new Date() })
      .eq('id', userId);

    return { success: true };
  }

  /**
   * Logout from all devices
   */
  async logoutAll(userId) {
    // Delete all refresh tokens for this user
    const pattern = `refresh_token:${userId}:*`;
    const keys = await redis.keys(pattern);

    if (keys.length > 0) {
      await redis.del(...keys);
    }

    // Update last logout
    const supabase = getSupabase();
    await supabase
      .from(TABLE)
      .update({ last_logout_at: new Date() })
      .eq('id', userId);

    return { success: true };
  }

  /**
   * Get user by ID
   */
  async getUserById(userId) {
    const supabase = getSupabase();

    const { data: user, error } = await supabase
      .from(TABLE)
      .select('id, email, username, first_name, last_name, phone, email_verified, status, created_at, last_login_at')
      .eq('id', userId)
      .single();

    if (error || !user) {
      throw new AppError('User not found', 404);
    }

    return user;
  }

  /**
   * Verify email
   */
  async verifyEmail(token) {
    // Get user ID from Redis
    const userId = await redis.get(`email_verification:${token}`);

    if (!userId) {
      throw new AppError('Invalid or expired verification token', 400);
    }

    const supabase = getSupabase();

    // Update user
    const { data: user, error } = await supabase
      .from(TABLE)
      .update({
        email_verified: true,
        email_verified_at: new Date(),
        status: 'active',
        email_verification_token: null,
        email_verification_token_expiry: null,
      })
      .eq('id', userId)
      .select('id, email, username, email_verified')
      .single();

    if (error) {
      throw new AppError('Failed to verify email', 500);
    }

    // Delete token from Redis
    await redis.del(`email_verification:${token}`);

    return { user };
  }

  /**
   * Check for suspicious login activity
   */
  async checkSuspiciousLogin(user, clientInfo) {
    const deviceInfo = parseUserAgent(clientInfo.userAgent);

    // Check 1: Detect bots/scripts
    const botPatterns = [
      /bot/i, /crawler/i, /spider/i, /python-requests/i,
      /curl/i, /wget/i, /postman/i, /insomnia/i
    ];

    const isBot = botPatterns.some(pattern => pattern.test(clientInfo.userAgent));

    if (isBot && process.env.NODE_ENV === 'production') {
      throw new AppError('Automated access detected. Please use a web browser.', 403);
    }

    // Check 2: Device changed drastically
    if (user.last_login_device && user.last_login_browser) {
      const deviceChanged = user.last_login_device !== deviceInfo.device;
      const browserChanged = user.last_login_browser !== deviceInfo.browser;

      if (deviceChanged && browserChanged) {
        // Log suspicious activity (in real app, send email notification)
        console.warn('Suspicious login detected:', {
          userId: user.id,
          previousDevice: user.last_login_device,
          newDevice: deviceInfo.device,
          previousBrowser: user.last_login_browser,
          newBrowser: deviceInfo.browser,
          ip: clientInfo.ip,
        });
      }
    }

    return { isSuspicious: false };
  }

  /**
   * Create login session for tracking
   */
  async createLoginSession(userId, clientInfo) {
    const sessionId = crypto.randomBytes(16).toString('hex');
    const deviceInfo = parseUserAgent(clientInfo.userAgent);

    await redis.setex(
      `login_session:${userId}:${sessionId}`,
      7 * 24 * 60 * 60, // 7 days
      JSON.stringify({
        userId,
        sessionId,
        ip: clientInfo.ip,
        userAgent: clientInfo.userAgent,
        device: deviceInfo.device,
        browser: deviceInfo.browser,
        os: deviceInfo.os,
        createdAt: new Date(),
      })
    );

    return sessionId;
  }
}

export const authService = new AuthService();