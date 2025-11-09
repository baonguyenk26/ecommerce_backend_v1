import Joi from 'joi';

export const updateUserSchema = Joi.object({
    full_name: Joi.string().min(2).max(50),
    avatar_url: Joi.string().uri(),
    phone: Joi.string().pattern(/^[0-9+\-\s()]{8,20}$/),
    address: Joi.object({
        street: Joi.string(),
        city: Joi.string(),
        state: Joi.string(),
        country: Joi.string(),
        postal_code: Joi.string()
    }),
    preferences: Joi.object({
        language: Joi.string().valid('en', 'vi'),
        currency: Joi.string().valid('USD', 'VND'),
        notifications: Joi.object({
            email: Joi.boolean(),
            push: Joi.boolean(),
            sms: Joi.boolean()
        })
    })
}).min(1);