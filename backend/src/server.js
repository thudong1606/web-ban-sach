
require('dotenv').config();

const express = require('express');
const cors = require('cors');
const path = require('path');

const { notFound, errorHandler } = require('./middleware/error');
const createRateLimit = require('./middleware/rateLimit');
const requestLogger = require('./middleware/logger');

const app = express();

// ==========================================
// MIDDLEWARE
// ==========================================

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

if (process.env.HTTP_LOGGING === 'true') {
    app.use(requestLogger());
}

// ==========================================
// RATE LIMIT
// ==========================================

app.use(
    '/api/auth',
    createRateLimit({
        windowMs: 15 * 60 * 1000,
        max: 10,
        message: 'Bạn đã đăng nhập hoặc đăng ký quá nhiều lần.'
    })
);

app.use(
    '/api',
    createRateLimit({
        windowMs: 60 * 1000,
        max: 200,
        message: 'Bạn đã gửi quá nhiều yêu cầu trong thời gian ngắn.'
    })
);

// ==========================================
// API ROUTES
// ==========================================

app.use('/api', require('./routes'));

// ==========================================
// FRONTEND STATIC FILES
// ==========================================

const viewsPath = path.resolve(__dirname, '../../frontend/dist');

app.use(express.static(viewsPath));

app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) {
        return next();
    }

    res.sendFile(path.join(viewsPath, 'index.html'));
});

// ==========================================
// ERROR HANDLING
// ==========================================

app.use(notFound);
app.use(errorHandler);

// ==========================================
// LOCALHOST
// ==========================================

// Chỉ mở port khi chạy trực tiếp bằng node backend/src/server.js
if (require.main === module) {
    const port = process.env.PORT || 3000;

    const server = app.listen(port, () => {
        console.log(`Server running at http://localhost:${port}`);
    });

    server.on('error', (error) => {
        console.error('Server error:', error.message);
        process.exit(1);
    });
}

// ==========================================
// EXPORT EXPRESS APP FOR VERCEL
// ==========================================

module.exports = app;
