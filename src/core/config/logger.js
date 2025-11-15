import winston from 'winston';
import DailyRotateFile from 'winston-daily-rotate-file';
import { config } from './env.js';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Define log format
const logFormat = winston.format.combine(
    winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    winston.format.errors({ stack: true }),
    winston.format.splat(),
    winston.format.json()
);

// Console format (for development)
const consoleFormat = winston.format.combine(
    winston.format.colorize(),
    winston.format.timestamp({ format: 'HH:mm:ss' }),
    winston.format.printf(({ timestamp, level, message, ...meta }) => {
        let msg = `${timestamp} [${level}]: ${message}`;
        if (Object.keys(meta).length > 0) {
            msg += ` ${JSON.stringify(meta)}`;
        }
        return msg;
    })
);

// Create transports
const transports = [];

// Console transport (always)
transports.push(
    new winston.transports.Console({
        format: consoleFormat,
        level: config.LOG_LEVEL || 'info',
    })
);

// File transports (only in production or if LOG_DIR is set)
if (config.NODE_ENV === 'production' || config.LOG_DIR) {
    const logDir = path.join(__dirname, '../../../', config.LOG_DIR || 'logs');

    // All logs
    transports.push(
        new DailyRotateFile({
            filename: path.join(logDir, 'app-%DATE%.log'),
            datePattern: 'YYYY-MM-DD',
            maxSize: '20m',
            maxFiles: '14d',
            format: logFormat,
            level: 'info',
        })
    );

    // Error logs
    transports.push(
        new DailyRotateFile({
            filename: path.join(logDir, 'error-%DATE%.log'),
            datePattern: 'YYYY-MM-DD',
            maxSize: '20m',
            maxFiles: '30d',
            format: logFormat,
            level: 'error',
        })
    );

    // Audit logs (user actions)
    transports.push(
        new DailyRotateFile({
            filename: path.join(logDir, 'audit-%DATE%.log'),
            datePattern: 'YYYY-MM-DD',
            maxSize: '50m',
            maxFiles: '90d',
            format: logFormat,
            level: 'info',
        })
    );

    // Security logs
    transports.push(
        new DailyRotateFile({
            filename: path.join(logDir, 'security-%DATE%.log'),
            datePattern: 'YYYY-MM-DD',
            maxSize: '50m',
            maxFiles: '90d',
            format: logFormat,
            level: 'warn',
        })
    );
}

// Create logger
export const logger = winston.createLogger({
    level: config.LOG_LEVEL || 'info',
    format: logFormat,
    defaultMeta: {
        service: 'ecommerce-api',
        environment: config.NODE_ENV,
    },
    transports,
    exitOnError: false,
});

// Create a stream object for Morgan
logger.stream = {
    write: (message) => {
        logger.info(message.trim());
    },
};

// Handle exceptions
logger.exceptions.handle(
    new winston.transports.File({
        filename: path.join(__dirname, '../../../logs', 'exceptions.log')
    })
);

// Handle rejections
logger.rejections.handle(
    new winston.transports.File({
        filename: path.join(__dirname, '../../../logs', 'rejections.log')
    })
);

export default logger;