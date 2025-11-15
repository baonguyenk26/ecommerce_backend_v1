import { config } from './core/config/env.js';
import { logger } from './core/config/logger.js';
import { connectRedis, disconnectRedis } from './core/config/redis.js';
import { connectSupabase } from './core/config/supabase.js';

const startServer = async () => {
    try {
        logger.info('🚀 Initializing server...');
        await connectRedis();
        const { default: app } = await import('./app.js');
        await connectSupabase();

        const PORT = config.PORT || 3000;
        const server = app.listen(PORT, () => {
            logger.info(`
╔════════════════════════════════════════╗
║   🚀 Server Started Successfully       ║
╠════════════════════════════════════════╣
║   Environment: ${config.NODE_ENV.padEnd(20)}    ║
║   Port: ${String(PORT).padEnd(27)}    ║
║   URL: http://localhost:${PORT}           ║
╚════════════════════════════════════════╝
      `);
        });

        const shutdown = async (signal) => {
            logger.warn(`${signal} received. Closing server...`);
            server.close(async () => {
                await disconnectRedis();
                logger.info('🧹 Server and Redis closed gracefully.');

                process.exit(0);
            });
        };

        process.on('SIGINT', () => shutdown('SIGINT'));
        process.on('SIGTERM', () => shutdown('SIGTERM'));
        process.on('unhandledRejection', (reason) => {
            logger.error('Unhandled Rejection:', reason);
            shutdown('unhandledRejection');
        });
        process.on('uncaughtException', (error) => {
            logger.error('Uncaught Exception:', error);
            shutdown('uncaughtException');
        });
    } catch (err) {
        logger.error('❌ Failed to start server:', err);
        process.exit(1);
    }
};

startServer();

