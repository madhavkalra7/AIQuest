import express from 'express';
import http from 'http';
import WebSocket from 'ws';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import dotenv from 'dotenv';
import path from 'path';

// Load environmental variables
dotenv.config({ path: path.resolve(__dirname, '../.env.local') });
dotenv.config();

import authRoutes from './routes/auth';
import projectRoutes from './routes/projects';
import genetixRoutes from './routes/genetix';
import { handleCompilerConnection } from './ws/compiler';
import { connectDB } from './db';

const app = express();
const PORT = process.env.PORT || 5001;

// Establish database connection with MongoDB
connectDB();

// Set up CORS with support for cookie sessions
app.use(cors({
  origin: ['http://localhost:5173', 'http://127.0.0.1:5173', 'https://ai-quest7.vercel.app', ...(process.env.FRONTEND_ORIGIN ? [process.env.FRONTEND_ORIGIN] : [])],
  credentials: true
}));

app.use(express.json());
app.use(cookieParser());

// REST API endpoints
app.use('/api/auth', authRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/genetix', genetixRoutes);

// Simple diagnostic route
app.get('/health', (req, res) => {
  res.json({ status: 'ARCADE SERVER ONLINE' });
});

// Create server instance
const server = http.createServer(app);

// Attach WebSocket listener
const wss = new WebSocket.Server({ noServer: true });

// Handle upgrade requests manually to support custom path routing
server.on('upgrade', (request, socket, head) => {
  const pathname = new URL(request.url || '', `http://${request.headers.host}`).pathname;

  if (pathname === '/ws/execute') {
    wss.handleUpgrade(request, socket, head, (ws) => {
      wss.emit('connection', ws, request);
    });
  } else {
    socket.destroy();
  }
});

// Register WebSocket compiler logic
wss.on('connection', (ws) => {
  handleCompilerConnection(ws);
});

// Start listening
server.listen(PORT, () => {
  console.log(`=========================================`);
  console.log(` AIQUEST RETRO ARCADE SERVER ONLINE      `);
  console.log(` LISTENING ON PORT: ${PORT}              `);
  console.log(`=========================================`);
});
