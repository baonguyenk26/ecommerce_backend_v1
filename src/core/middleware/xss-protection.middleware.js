// src/core/middleware/xss-protection.middleware.js
import createDOMPurify from 'isomorphic-dompurify';
import { JSDOM } from 'jsdom';
import { logger } from '../config/logger.js';

const window = new JSDOM('').window;
const DOMPurify = createDOMPurify(window);

/**
 * XSS Protection - Clean HTML content
 */
export const xssProtection = (req, res, next) => {
    try {
        if (req.body && typeof req.body === 'object') {
            req.body = cleanXSS(req.body);
        }

        if (req.query && typeof req.query === 'object') {
            Object.keys(req.query).forEach(key => {
                req.query[key] = cleanXSS(req.query[key]);
            });
        }

        if (req.params && typeof req.params === 'object') {
            Object.keys(req.params).forEach(key => {
                req.params[key] = cleanXSS(req.params[key]);
            });
        }

        next();
    } catch (error) {
        logger.error('XSS protection error:', error);
        next(error);
    }
};

/**
 * Recursively clean XSS from object
 */
const cleanXSS = (obj) => {
    if (obj === null || obj === undefined) return obj;

    if (Array.isArray(obj)) return obj.map(item => cleanXSS(item));

    if (typeof obj === 'object') {
        const cleaned = {};
        for (const [key, value] of Object.entries(obj)) {
            cleaned[key] = cleanXSS(value);
        }
        return cleaned;
    }

    if (typeof obj === 'string') return cleanString(obj);

    return obj;
};

/**
 * Clean XSS from string
 */
const cleanString = (str) => {
    if (typeof str !== 'string') return str;

    const config = {
        ALLOWED_TAGS: ['b', 'i', 'em', 'strong', 'p', 'br', 'ul', 'ol', 'li', 'a'],
        ALLOWED_ATTR: ['href', 'target', 'rel'],
        ALLOW_DATA_ATTR: false,
        SAFE_FOR_TEMPLATES: true,
    };

    return DOMPurify.sanitize(str, config);
};

/**
 * Strict XSS - Remove ALL HTML (cho username, email, etc)
 */
export const xssProtectionStrict = (req, res, next) => {
    try {
        if (req.body && typeof req.body === 'object') {
            req.body = stripAllHTML(req.body);
        }
        next();
    } catch (error) {
        logger.error('Strict XSS protection error:', error);
        next(error);
    }
};

const stripAllHTML = (obj) => {
    if (obj === null || obj === undefined) return obj;
    if (Array.isArray(obj)) return obj.map(item => stripAllHTML(item));

    if (typeof obj === 'object') {
        const cleaned = {};
        for (const [key, value] of Object.entries(obj)) {
            cleaned[key] = stripAllHTML(value);
        }
        return cleaned;
    }

    if (typeof obj === 'string') return obj.replace(/<[^>]*>/g, '').trim();

    return obj;
};
