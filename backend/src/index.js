import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import mongoose from 'mongoose';
import { env } from './config/env.js';
import { connectDB, disconnectDB } from './config/db.js';
import { autoSeedDatabase } from './services/seedService.js';
import { securityEngine } from './services/securityEngineClient.js';
import routes from './routes/index.js';
import { errorHandler } from './middleware/errorHandler.js';
import { apiLimiter } from './middleware/rateLimiter.js';

const app = express();

// Security headers
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' }
}));

// CORS configuration
const allowedOrigins = env.CORS_ORIGIN.split(',').map(o => o.trim());
app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (like mobile apps, curl, server-to-server)
    if (!origin || allowedOrigins.includes(origin) || allowedOrigins.includes('*')) {
      return callback(null, true);
    }
    return callback(null, true); // Permissive in local dev
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// Request parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Logging
if (env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

// Global API rate limiting
app.use('/api/', apiLimiter);

// Health check endpoint
app.get('/health', async (req, res) => {
  const mongoStatus = mongoose.connection.readyState === 1 ? 'connected' : 'disconnected';
  let securityEngineHealth = { status: 'unreachable' };

  try {
    securityEngineHealth = await securityEngine.checkHealth();
  } catch (err) {
    securityEngineHealth = { status: 'unreachable', error: err.message };
  }

  const isHealthy = mongoStatus === 'connected' && securityEngineHealth.status === 'healthy';

  res.status(isHealthy ? 200 : 503).json({
    status: isHealthy ? 'healthy' : 'degraded',
    service: 'QuantumShield Node.js Application Server',
    version: '3.0.0',
    timestamp: new Date().toISOString(),
    components: {
      mongodb: { status: mongoStatus },
      securityEngine: securityEngineHealth
    }
  });
});

// Mount master API routes
app.use('/api/v1', routes);

// Centralized error handler
app.use(errorHandler);

// Server startup
let server = null;

async function startServer() {
  try {
    await connectDB();
    await autoSeedDatabase();

    server = app.listen(env.PORT, () => {
      console.log(`=======================================================`);
      console.log(`  QuantumShield Application Server v3.0.0 running`);
      console.log(`  Port:             ${env.PORT}`);
      console.log(`  Environment:      ${env.NODE_ENV}`);
      console.log(`  API Base:         http://localhost:${env.PORT}/api/v1`);
      console.log(`  Health Check:     http://localhost:${env.PORT}/health`);
      console.log(`  Security Engine:  ${env.SECURITY_ENGINE_URL}`);
      console.log(`=======================================================`);
    });
  } catch (err) {
    console.error('Fatal: Failed to start QuantumShield backend server:', err);
    process.exit(1);
  }
}

// Graceful shutdown
async function gracefulShutdown(signal) {
  console.log(`[Process] Received ${signal}. Shutting down gracefully...`);
  if (server) {
    server.close(async () => {
      await disconnectDB();
      console.log('[Process] Closed all connections. Exiting process.');
      process.exit(0);
    });
  } else {
    process.exit(0);
  }
}

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

if (process.env.NODE_ENV !== 'test') {
  startServer();
}

export default app;
