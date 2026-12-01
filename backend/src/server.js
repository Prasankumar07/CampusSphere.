import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import mongoose from 'mongoose';
import { Server as SocketServer } from 'socket.io';
import authRoutes from './routes/authRoutes.js';
import studentWorkspaceRoutes from './routes/studentWorkspaceRoutes.js';
import { proxyFrontend } from './middleware/frontendProxy.js';
import 'dotenv/config';
function requireEnvironmentVariable(name, message) {
    const value = process.env[name];
    if (!value)
        throw new Error(message);
    return value;
}
const mongoUri = requireEnvironmentVariable('MONGODB_URI', 'MONGODB_URI is required. Copy backend/.env.example to backend/.env and configure it.');
const jwtSecret = requireEnvironmentVariable('JWT_SECRET', 'JWT_SECRET must be configured with at least 32 characters.');
if (jwtSecret.length < 32) {
    throw new Error('JWT_SECRET must be configured with at least 32 characters.');
}
const app = express();
const server = http.createServer(app);
const productionOrigins = [
    'https://campussphere-live.vercel.app',
    'https://campussphere-6jhc.onrender.com',
];
const defaultOrigins = process.env.NODE_ENV === 'production'
    ? productionOrigins
    : ['http://localhost:5173', 'http://127.0.0.1:5173'];
const configuredOrigins = (process.env.FRONTEND_URL || defaultOrigins.join(','))
    .split(',')
    .map((origin) => origin.trim());
const allowedOrigins = process.env.NODE_ENV === 'production'
    ? [...new Set([...productionOrigins, ...configuredOrigins])]
    : configuredOrigins;
const io = new SocketServer(server, {
    cors: {
        origin: allowedOrigins,
        credentials: true,
    },
});
app.use(helmet());
app.use(cors({
    origin(origin, callback) {
        if (!origin || allowedOrigins.includes(origin))
            return callback(null, true);
        return callback(new Error('Origin not allowed by CORS'));
    },
    credentials: true,
}));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
app.use(cookieParser());
app.use(rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 100,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
}));
app.get(['/api/health', '/healthz'], (_request, response) => {
    response.json({
        status: mongoose.connection.readyState === 1 ? 'ok' : 'unavailable',
        database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
        service: 'CampusSphere API',
        timestamp: new Date().toISOString(),
    });
});
app.use('/api/auth', authRoutes);
app.use('/api', studentWorkspaceRoutes);
app.use('/uploads', express.static(path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'uploads'), {
    dotfiles: 'deny',
}));
app.use('/api', (_request, response) => {
    response.status(404).json({ success: false, message: 'API route not found' });
});
app.use(proxyFrontend);
const errorHandler = (error, _request, response, _next) => {
    console.error(error);
    const status = typeof error === 'object'
        && error !== null
        && 'status' in error
        && typeof error.status === 'number'
        ? error.status
        : 500;
    response.status(status).json({
        success: false,
        message: process.env.NODE_ENV === 'production'
            ? 'An unexpected server error occurred'
            : error instanceof Error ? error.message : 'An unexpected server error occurred',
    });
};
app.use(errorHandler);
io.on('connection', (socket) => {
    socket.on('disconnect', () => { });
});
const port = Number(process.env.PORT) || 5000;
async function startServer() {
    await mongoose.connect(mongoUri);
    console.log('Connected to MongoDB');
    server.listen(port, () => {
        console.log(`CampusSphere API listening on http://localhost:${port}`);
    });
}
startServer().catch((error) => {
    console.error('Unable to start CampusSphere API:', error instanceof Error ? error.message : error);
    process.exitCode = 1;
});
