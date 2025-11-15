import Joi from 'joi';

/**
 * Register validation schema
 */
export const registerSchema = Joi.object({
  email: Joi.string()
    .email()
    .lowercase()
    .trim()
    .required()
    .messages({
      'string.email': 'Email must be a valid email address',
      'string.empty': 'Email is required',
      'any.required': 'Email is required',
    }),

  password: Joi.string()
    .min(8)
    .max(128)
    .pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)
    .required()
    .messages({
      'string.min': 'Password must be at least 8 characters long',
      'string.max': 'Password must not exceed 128 characters',
      'string.pattern.base': 'Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character (@$!%*?&)',
      'string.empty': 'Password is required',
      'any.required': 'Password is required',
    }),

  username: Joi.string()
    .min(3)
    .max(30)
    .alphanum()
    .lowercase()
    .trim()
    .required()
    .messages({
      'string.min': 'Username must be at least 3 characters long',
      'string.max': 'Username must not exceed 30 characters',
      'string.alphanum': 'Username can only contain alphanumeric characters',
      'string.empty': 'Username is required',
      'any.required': 'Username is required',
    }),

  firstName: Joi.string()
    .max(50)
    .trim()
    .optional()
    .messages({
      'string.max': 'First name must not exceed 50 characters',
    }),

  lastName: Joi.string()
    .max(50)
    .trim()
    .optional()
    .messages({
      'string.max': 'Last name must not exceed 50 characters',
    }),

  phone: Joi.string()
    .pattern(/^[0-9]{10,11}$/)
    .optional()
    .messages({
      'string.pattern.base': 'Phone number must be 10-11 digits',
    }),
}).options({
  abortEarly: false, // Return all errors, not just the first one
  stripUnknown: true, // Remove unknown fields
});

/**
 * Login validation schema
 */
export const loginSchema = Joi.object({
  email: Joi.string()
    .email()
    .lowercase()
    .trim()
    .required()
    .messages({
      'string.email': 'Email must be a valid email address',
      'string.empty': 'Email is required',
      'any.required': 'Email is required',
    }),

  password: Joi.string()
    .required()
    .messages({
      'string.empty': 'Password is required',
      'any.required': 'Password is required',
    }),
}).options({
  abortEarly: false,
  stripUnknown: true,
});

/**
 * Refresh token validation schema
 */
export const refreshTokenSchema = Joi.object({
  refreshToken: Joi.string()
    .optional() // Can come from cookie
    .messages({
      'string.empty': 'Refresh token is required',
    }),
}).options({
  abortEarly: false,
  stripUnknown: true,
});

/**
 * Logout validation schema
 */
export const logoutSchema = Joi.object({
  refreshToken: Joi.string()
    .optional() // Can come from cookie
    .messages({
      'string.empty': 'Refresh token is required',
    }),
}).options({
  abortEarly: false,
  stripUnknown: true,
});

/**
 * Verify email validation schema
 */
export const verifyEmailSchema = Joi.object({
  token: Joi.string()
    .required()
    .messages({
      'string.empty': 'Verification token is required',
      'any.required': 'Verification token is required',
    }),
}).options({
  abortEarly: false,
  stripUnknown: true,
});