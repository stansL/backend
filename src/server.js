import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import compression from 'compression';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';
import { createServer } from 'http';
import { Server } from 'socket.io';
import path from 'path';
import { fileURLToPath } from 'url';
import db from './config/database.js';
import logger from './config/logger.js';
import { swaggerUi, specs } from './config/swagger.js';
import { errorHandler, notFound } from './middleware/errorMiddleware.js';
import authRoutes from './routes/authRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import userRoutes from './routes/userRoutes.js';
import statsRoutes from './routes/statsRoutes.js';
import beneficiaryRoutes from './routes/beneficiaryRoutes.js';
import transactionRoutes from './routes/transactionRoutes.js';
import kittyRoutes from './routes/kittyRoutes.js';
import loanScheduler from './services/loanScheduler.js';
import { initializeScheduler } from './jobs/scheduler.js';

// ES Module __dirname equivalent
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables
dotenv.config();

const app = express();

// Trust proxy - required when behind a reverse proxy/load balancer
// This allows express-rate-limit to correctly identify users by IP
app.set('trust proxy', true);

const server = createServer(app);
const io = new Server(server, {
  cors: {
    origin: [
      process.env.FRONTEND_URL || 'http://portal.decagonpride.com',
      'http://localhost:3001',
      'http://127.0.0.1:3001',
      'http://localhost:8087',
      'http://127.0.0.1:8087',
      'https://portal.decagonpride.com',
    ],
    methods: ['GET', 'POST'],
  },
});

// Rate limiting
const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS, 10) || 15 * 60 * 1000, // 15 minutes
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS, 10) || 100, // limit each IP
  message: 'Too many requests from this IP, please try again later.',
});

// Middleware
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
  crossOriginEmbedderPolicy: false,
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ['\'self\''],
      styleSrc: ['\'self\'', '\'unsafe-inline\'', 'https://fonts.googleapis.com'],
      scriptSrc: ['\'self\'', '\'unsafe-inline\'', '\'unsafe-eval\''],
      fontSrc: ['\'self\'', 'https://fonts.gstatic.com'],
      imgSrc: ['\'self\'', 'data:', 'https:'],
      connectSrc: ['\'self\'', 'http://localhost:3000', 'http://127.0.0.1:3000', 'http://localhost:3001', 'https://portal.decagonpride.com'],
    },
  },
}));
app.use(compression());
app.use(morgan('combined', { stream: { write: (message) => logger.info(message.trim()) } }));
app.use(cors({
  origin: [
    process.env.FRONTEND_URL || 'http://portal.decagonpride.com',
    'http://localhost:3000', // Allow Swagger UI to make requests
    'http://127.0.0.1:3000',
    'http://localhost:3001', // Frontend application port
    'http://127.0.0.1:3001',
    'http://localhost:8087', 
    'http://127.0.0.1:8087',
    'https://app.decagonpride.com', // Production domain
    'https://portal.decagonpride.com', // Production domain
  ],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'Accept', 'Origin'],
  exposedHeaders: ['Content-Length', 'Content-Type', 'Authorization'],
  preflightContinue: false,
  optionsSuccessStatus: 200,
}));
// app.use(limiter);
// Conditionally apply rate limiting only in production
if (process.env.NODE_ENV !== 'production') {
  // Skip rate limiting in dev
} else {
  app.use(limiter);
}
app.use(express.json({ 
  limit: '10mb',
  verify: (req, res, buf, _encoding) => {
    try {
      JSON.parse(buf);
    } catch (err) {
      logger.error('JSON parsing error:', err);
      throw err;
    }
  },
}));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Serve static files for uploaded avatars with CORS headers
app.use('/uploads', (req, res, next) => {
  const allowedOrigins = [
    process.env.FRONTEND_URL || 'http://members.decagonpride.com',
    'http://members.decagonpride.com', // Production fallback
  ];
  
  const origin = req.headers.origin;
  if (allowedOrigins.includes(origin)) {
    res.header('Access-Control-Allow-Origin', origin);
  }
  
  res.header('Access-Control-Allow-Methods', 'GET');
  res.header('Access-Control-Allow-Headers', 'Content-Type');
  res.header('Access-Control-Allow-Credentials', 'true');
  next();
}, express.static(path.join(__dirname, '../public/uploads')));

// Make Socket.IO available to routes
app.use((req, res, next) => {
  req.io = io;
  next();
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV,
  });
});

// Root route - serves welcome page or API info
app.get('/', (req, res) => {
  // Check if request accepts HTML (browser) or JSON (API client)
  if (req.accepts('html')) {
    res.sendFile(path.join(__dirname, '../public/index.html'));
  } else {
    res.json({
      success: true,
      message: 'Decasoft Backend API Server',
      version: '1.0.0',
      status: 'Running',
      apiEndpoint: `${req.protocol}://${req.get('host')}${API_PREFIX}`,
      documentation: `${req.protocol}://${req.get('host')}${API_PREFIX}/docs`,
      health: `${req.protocol}://${req.get('host')}/health`,
      timestamp: new Date().toISOString(),
    });
  }
});

// API Routes
const API_PREFIX = process.env.API_PREFIX || '/api/v1';

// Swagger API documentation with CORS middleware
app.use(`${API_PREFIX}/docs`, (req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
  if (req.method === 'OPTIONS') {
    res.sendStatus(200);
  } else {
    next();
  }
}, swaggerUi.serve);

app.get(`${API_PREFIX}/docs`, swaggerUi.setup(specs, {
  customCss: '.swagger-ui .topbar { display: none }',
  customSiteTitle: 'Decasoft API Documentation',
  customfavIcon: '/favicon.ico',
  explorer: true,
  swaggerOptions: {
    tryItOutEnabled: true,
    requestInterceptor: (req) => {
      // Add proper headers for API requests
      if (!req.headers['Content-Type']) {
        req.headers['Content-Type'] = 'application/json';
      }
      return req;
    },
    docExpansion: 'list',
    filter: true,
    showRequestHeaders: true,
    showCommonExtensions: true,
    syntaxHighlight: {
      activate: true,
      theme: 'arta',
    },
    url: `${process.env.API_BASE_URL || 'http://127.0.0.1:3000'}${API_PREFIX}/docs/swagger.json`,
  },
}));

// Swagger JSON endpoint
app.get(`${API_PREFIX}/docs/swagger.json`, (req, res) => {
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.send(specs);
});

// Base API route - provides API information
app.get(API_PREFIX, (req, res) => {
  res.json({
    success: true,
    message: 'Decasoft API Server',
    version: '1.0.0',
    endpoints: {
      auth: `${API_PREFIX}/auth`,
      dashboard: `${API_PREFIX}/dashboard`, 
      users: `${API_PREFIX}/users`,
      stats: `${API_PREFIX}/stats`,
      transactions: `${API_PREFIX}/transactions`,
      kitty: `${API_PREFIX}/kitty`,
    },
    documentation: {
      health: '/health',
      swagger: `${API_PREFIX}/docs`,
    },
    environment: process.env.NODE_ENV || 'development',
    timestamp: new Date().toISOString(),
  });
});

// Handle preflight requests for all API routes
app.options(`${API_PREFIX}/*`, (req, res) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS, PATCH');
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
  res.sendStatus(200);
});

app.use(`${API_PREFIX}/auth`, authRoutes);
app.use(`${API_PREFIX}/dashboard`, dashboardRoutes);
app.use(`${API_PREFIX}/users`, userRoutes);
app.use(`${API_PREFIX}/stats`, statsRoutes);
app.use(`${API_PREFIX}`, beneficiaryRoutes);
app.use(`${API_PREFIX}/transactions`, transactionRoutes);
app.use(`${API_PREFIX}/kitty`, kittyRoutes);

// Socket.IO connection handling
io.on('connection', (socket) => {
  logger.info(`User connected: ${socket.id}`);

  socket.on('join-dashboard', (userId) => {
    socket.join(`user-${userId}`);
    logger.info(`User ${userId} joined dashboard room`);
  });

  socket.on('disconnect', () => {
    logger.info(`User disconnected: ${socket.id}`);
  });
});

// Store socket.io instance for use in other modules
app.set('socketio', io);

// Error handling middleware
app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 3000;

// Database connection and server startup
const startServer = async () => {
  try {
    // Database connection
    await db.authenticate();
    logger.info('Database connection established successfully.');

    // Sync database models
    await db.sync({ alter: false });
    logger.info('Database synchronized successfully.');

    // Start loan scheduler
    loanScheduler.start();
    logger.info('✅ Loan scheduler initialized');

    // Initialize hourly loan status update job
    if (process.env.NODE_ENV !== 'test') {
      initializeScheduler();
      logger.info('✅ Hourly status update job scheduled');
    }

    // Start server
    server.listen(PORT, () => {
      logger.info(`Server running in ${process.env.NODE_ENV} mode on port ${PORT}`);
      logger.info(`API endpoints available at http://localhost:${PORT}${API_PREFIX}`);
      logger.info(`Health check available at http://localhost:${PORT}/health`);
    });
  } catch (error) {
    logger.error('Unable to start server:', error);
    process.exit(1);
  }
};

// Global error handlers
process.on('uncaughtException', (error) => {
  logger.error('Uncaught Exception:', error);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled Rejection at:', promise, 'reason:', reason);
  process.exit(1);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  logger.info('SIGTERM received, shutting down gracefully');
  loanScheduler.stop();
  server.close(() => {
    logger.info('Process terminated');
    process.exit(0);
  });
});

startServer();

export default app;
