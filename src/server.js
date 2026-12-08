require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const { notFound, errorHandler } = require('./middleware/error');
const createRateLimit = require('./middleware/rateLimit');
const requestLogger = require('./middleware/logger');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

if (process.env.HTTP_LOGGING === 'true') app.use(requestLogger());

app.use('/api/auth', createRateLimit({ windowMs: 15 * 60 * 1000, max: 10, message: 'Bạn đã đăng nhập hoặc đăng ký quá nhiều lần.' }));
app.use('/api', createRateLimit({ windowMs: 60 * 1000, max: 200, message: 'Bạn đã gửi quá nhiều yêu cầu trong thời gian ngắn.' }));
app.use('/api', require('./routes'));

const viewsPath = path.join(__dirname, 'views');
app.use(express.static(viewsPath));
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api')) return next();
  res.sendFile(path.join(viewsPath, 'index.html'));
});
app.use(notFound);
app.use(errorHandler);

const port = process.env.PORT || 3000;
const server = app.listen(port, () => {
  if (process.env.APP_DEBUG === 'true') console.log(`Server: http://localhost:${port}`);
});

server.on('error', (error) => {
  if (error.code === 'EADDRINUSE') console.error(`Cổng ${port} đang được sử dụng.`);
  else console.error(`Không thể khởi động server: ${error.message}`);
  process.exit(1);
});
