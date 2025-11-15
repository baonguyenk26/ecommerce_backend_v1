// src/core/middleware/sanitize.middleware.js
import { logger } from '../config/logger.js';

export const sanitizeInput = (req, res, next) => {
  try {
    if (req.body && typeof req.body === 'object') sanitizeObjectInPlace(req.body);
    if (req.query && typeof req.query === 'object') sanitizeObjectInPlace(req.query);
    if (req.params && typeof req.params === 'object') sanitizeObjectInPlace(req.params);

    next();
  } catch (error) {
    logger.error('Sanitize middleware error:', error);
    next(error);
  }
};

/**
 * Recursively sanitize object in-place
 */
const sanitizeObjectInPlace = (obj) => {
  if (!obj || typeof obj !== 'object') return;

  if (Array.isArray(obj)) {
    obj.forEach((item, idx) => {
      if (typeof item === 'object') {
        sanitizeObjectInPlace(item);
      } else if (typeof item === 'string') {
        obj[idx] = sanitizeString(item);
      }
    });
    return;
  }

  for (const key of Object.keys(obj)) {
    if (['__proto__', 'constructor', 'prototype'].includes(key)) {
      logger.warn(`Blocked dangerous key: ${key}`);
      delete obj[key];
      continue;
    }

    const value = obj[key];
    if (typeof value === 'object') {
      sanitizeObjectInPlace(value);
    } else if (typeof value === 'string') {
      obj[key] = sanitizeString(value);
    }
  }
};

/**
 * Sanitize string cơ bản
 */
const sanitizeString = (str) => {
  if (typeof str !== 'string') return str;

  return str
    .trim()
    .replace(/\0/g, '') // remove null bytes
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '') // remove control chars
    .replace(/\s+/g, ' ') // limit consecutive whitespace
    .replace(/(\b(SELECT|INSERT|UPDATE|DELETE|DROP|CREATE|ALTER|EXEC|UNION)\b)/gi, '') // basic SQL filter
    .replace(/<script[^>]*>.*?<\/script>/gi, '') // remove script tags
    .replace(/on\w+\s*=/gi, ''); // remove inline events
};
