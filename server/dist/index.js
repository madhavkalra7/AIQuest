"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const http_1 = __importDefault(require("http"));
const ws_1 = __importDefault(require("ws"));
const cors_1 = __importDefault(require("cors"));
const cookie_parser_1 = __importDefault(require("cookie-parser"));
const dotenv_1 = __importDefault(require("dotenv"));
// Load environmental variables
dotenv_1.default.config();
const auth_1 = __importDefault(require("./routes/auth"));
const projects_1 = __importDefault(require("./routes/projects"));
const compiler_1 = require("./ws/compiler");
const db_1 = require("./db");
const app = (0, express_1.default)();
const PORT = process.env.PORT || 5001;
// Establish database connection with MongoDB
(0, db_1.connectDB)();
// Set up CORS with support for cookie sessions
app.use((0, cors_1.default)({
    origin: ['http://localhost:5173', 'http://127.0.0.1:5173'],
    credentials: true
}));
app.use(express_1.default.json());
app.use((0, cookie_parser_1.default)());
// REST API endpoints
app.use('/api/auth', auth_1.default);
app.use('/api/projects', projects_1.default);
// Simple diagnostic route
app.get('/health', (req, res) => {
    res.json({ status: 'ARCADE SERVER ONLINE' });
});
// Create server instance
const server = http_1.default.createServer(app);
// Attach WebSocket listener
const wss = new ws_1.default.Server({ noServer: true });
// Handle upgrade requests manually to support custom path routing
server.on('upgrade', (request, socket, head) => {
    const pathname = new URL(request.url || '', `http://${request.headers.host}`).pathname;
    if (pathname === '/ws/execute') {
        wss.handleUpgrade(request, socket, head, (ws) => {
            wss.emit('connection', ws, request);
        });
    }
    else {
        socket.destroy();
    }
});
// Register WebSocket compiler logic
wss.on('connection', (ws) => {
    (0, compiler_1.handleCompilerConnection)(ws);
});
// Start listening
server.listen(PORT, () => {
    console.log(`=========================================`);
    console.log(` AIQUEST RETRO ARCADE SERVER ONLINE      `);
    console.log(` LISTENING ON PORT: ${PORT}              `);
    console.log(`=========================================`);
});
