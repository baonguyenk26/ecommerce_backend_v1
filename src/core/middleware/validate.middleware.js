import { AppError } from '../../core/utils/app.error.js';

/**
 * Validate request data against Joi schema
 * @param {Object} schema - Joi validation schema
 * @returns {Function} - Express middleware
 */
export const validateSchema = (schema) => {
    return (req, res, next) => {
        const { error, value } = schema.validate(req.body, {
            abortEarly: false, // Return all errors
            stripUnknown: true, // Remove unknown fields
        });

        if (error) {
            // Format error messages
            const errors = error.details.map((detail) => ({
                field: detail.path.join('.'),
                message: detail.message.replace(/"/g, ''),
            }));

            // Create error message
            const message = errors.map((err) => err.message).join(', ');

            return next(new AppError(message, 400));
        }

        // Replace req.body with validated and sanitized value
        req.body = value;

        next();
    };
};

/**
 * Validate query parameters
 * @param {Object} schema - Joi validation schema
 * @returns {Function} - Express middleware
 */
export const validateQuery = (schema) => {
    return (req, res, next) => {
        const { error, value } = schema.validate(req.query, {
            abortEarly: false,
            stripUnknown: true,
        });

        if (error) {
            const errors = error.details.map((detail) => ({
                field: detail.path.join('.'),
                message: detail.message.replace(/"/g, ''),
            }));

            const message = errors.map((err) => err.message).join(', ');

            return next(new AppError(message, 400));
        }

        req.query = value;

        next();
    };
};

/**
 * Validate URL parameters
 * @param {Object} schema - Joi validation schema
 * @returns {Function} - Express middleware
 */
export const validateParams = (schema) => {
    return (req, res, next) => {
        const { error, value } = schema.validate(req.params, {
            abortEarly: false,
            stripUnknown: true,
        });

        if (error) {
            const errors = error.details.map((detail) => ({
                field: detail.path.join('.'),
                message: detail.message.replace(/"/g, ''),
            }));

            const message = errors.map((err) => err.message).join(', ');

            return next(new AppError(message, 400));
        }

        req.params = value;

        next();
    };
};