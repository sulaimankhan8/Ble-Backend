require('dotenv').config();
const express = require('express');
const http = require('http');
const cors = require('cors');
const morgan = require('morgan');
const mongoose = require('mongoose');
const bodyParser = require('body-parser');
const { Server } = require('socket.io');

const devicesRouter = require('./routes/devices.routes');
const eventsRouter = require('./routes/events.routes');

const app = express();
const server = http.createServer(app);

// Socket.IO
const io = new Server(server, {
  cors: { origin: '*' }
});
app.set('io', io);

io.on('connection', (socket) => {
  console.log('Socket connected:', socket.id);
  socket.on('disconnect', () => console.log('Socket disconnected:', socket.id));
});

app.use(morgan('dev'));
app.use(cors());
app.use(bodyParser.json({ limit: '2mb' }));

const MONGO = process.env.MONGO_URI || 'mongodb://localhost:27017/blem';
mongoose.connect(MONGO, { useNewUrlParser: true, useUnifiedTopology: true })
  .then(() => console.log('MongoDB connected'))
  .catch((err) => {
    console.error('MongoDB connection error', err);
    process.exit(1);
  });

app.use('/api/devices', devicesRouter);
app.use('/api/events', eventsRouter);

app.get('/', (req, res) => res.json({ ok: true }));

const PORT = process.env.PORT || 4000;
server.listen(PORT, () => console.log(`Server listening on ${PORT}`));
