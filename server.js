const path = require('path');
const fs = require('fs');
const express = require('express');
const cors = require('cors');
const http = require('http');
const config = require('./config');
const connectDB = require('./config/db');
const realtime = require('./socket');
const { notFound, errorHandler } = require('./middleware/error');

const app = express();
const server = http.createServer(app);
realtime.init(server);

// Middleware
app.use(cors({ origin: config.clientUrl === '*' ? true : config.clientUrl }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Uploaded ID proofs (admins open these from the admin panel)
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Routes
app.get('/api/health', (req, res) => res.json({ ok: true, time: new Date(), realtime: realtime.outboxEnabled ? 'polling' : 'socket' }));
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/users', require('./routes/users'));
app.use('/api/requests', require('./routes/requests'));
app.use('/api/admin', require('./routes/admin'));
app.use('/api/payments', require('./routes/payments'));
app.use('/api/professionals', require('./routes/professionals'));
app.use('/api/realtime', require('./routes/realtime'));
app.use('/api/files', require('./routes/files'));
app.use('/api/bookings', require('./routes/bookings'));
app.use('/api', notFound);

// In production, serve the built React app from the same port.
const dist = path.join(__dirname, 'frontend', 'dist');
if (fs.existsSync(dist)) {
  app.use(express.static(dist));
  app.get('*', (req, res) => res.sendFile(path.join(dist, 'index.html')));
}

app.use(errorHandler);

if (require.main === module) {
  connectDB()
    .then(() => server.listen(config.port, () => console.log(`Server running on port ${config.port}`)))
    .catch(err => {
      console.error('MongoDB connection error:', err.message);
      process.exit(1);
    });
}

module.exports = { app, server };
