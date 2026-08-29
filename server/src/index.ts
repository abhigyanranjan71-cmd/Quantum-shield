import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import authRoutes from './routes/auth.js';
import dashboardRoutes from './routes/dashboard.js';
import assetsRoutes from './routes/assets.js';
import riskAnalysisRoutes from './routes/riskAnalysis.js';
import simulatorRoutes from './routes/simulator.js';
import recommendationsRoutes from './routes/recommendations.js';
import historyRoutes from './routes/history.js';
import settingsRoutes from './routes/settings.js';
import { errorHandler } from './middleware/errorHandler.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';

// CORS configuration
app.use(cors({
  origin: [FRONTEND_URL, 'http://localhost:5173', 'http://127.0.0.1:5173', 'http://localhost:3000'],
  credentials: true,
  methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(express.json({ limit: '10mb' }));

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    service: 'QuantumShield-Backend',
    version: '1.0.0'
  });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/assets', assetsRoutes);
app.use('/api/risk-analysis', riskAnalysisRoutes);
app.use('/api/simulator', simulatorRoutes);
app.use('/api/recommendations', recommendationsRoutes);
app.use('/api/migration-categories', recommendationsRoutes);
app.use('/api/history', historyRoutes);
app.use('/api/settings', settingsRoutes);

// Centralized error handling
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`🛡️  QuantumShield Backend Server running on http://localhost:${PORT}`);
  console.log(`🔗 API Base URL: http://localhost:${PORT}/api`);
});

export default app;
