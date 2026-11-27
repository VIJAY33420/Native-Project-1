const http = require('http');
const { Server } = require('socket.io');
const app = require('./app');
const config = require('./config/env');
const connectDB = require('./config/db');
const { initSocket } = require('./services/socketService');

const startServer = async () => {
  await connectDB();

  const server = http.createServer(app);
  const io = new Server(server, {
    cors: {
      origin: config.corsOrigin === '*' ? '*' : config.corsOrigin.split(','),
      methods: ['GET', 'POST'],
    },
  });

  initSocket(io);

  server.listen(config.port, '0.0.0.0', () => {
    console.log(`[EventSphere] Server running on port ${config.port} (${config.nodeEnv})`);
  });
};

startServer().catch((err) => {
  console.error('[EventSphere] Failed to start server:', err);
  process.exit(1);
});
