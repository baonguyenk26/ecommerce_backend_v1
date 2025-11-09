import app from './app.js';
import { config } from './core/config/env.js';
import { logger } from './core/config/logger.js';
import { connectRedis } from './core/config/redis.js';
import { connectSupabase } from './core/config/supabase.js';
// import { connectElastic } from './core/config/elastic.js';

const PORT = config.PORT || 5000;

async function startServer() {
    try {
        await Promise.all([
            connectSupabase(),
            connectRedis(),
            // connectElastic()
        ]);

        // Start server
        app.listen(PORT, () => {
            logger.info(`✅ Server is running on port ${PORT}`);
            logger.info(`📚 API Documentation: http://localhost:${PORT}/api-docs`);
            logger.info(`🚀 Environment: ${config.NODE_ENV}`);
        });

    } catch (error) {
        logger.error('❌ Failed to start server:', error);
        process.exit(1);
    }
}

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
    logger.error('❌ Uncaught Exception:', error);
    process.exit(1);
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (error) => {
    logger.error('❌ Unhandled Rejection:', error);
    process.exit(1);
});

startServer();