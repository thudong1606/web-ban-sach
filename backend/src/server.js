
require('dotenv').config();

const express = require('express');
const cors = require('cors');
const path = require('path');

const { notFound, errorHandler } = require('./middleware/loi');
const createRateLimit = require('./middleware/gioi_han_tan_suat');
const { validateRequestBody } = require('./middleware/kiem_tra_yeu_cau');

const app = express();

// ==========================================
// MIDDLEWARE
// ==========================================

app.use(cors());
app.use(express.json({ limit: '24mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));
app.use(validateRequestBody);

// ==========================================
// RATE LIMIT
// ==========================================

app.use(
    '/api/auth',
    createRateLimit({
        windowMs: 5 * 60 * 1000,
        max: 500,
        message: 'Bạn đã đăng nhập hoặc đăng ký quá nhiều lần.'
    })
);

app.use(
    '/api',
    createRateLimit({
        windowMs: 60 * 1000,
        max: 2000,
        message: 'Bạn đã gửi quá nhiều yêu cầu trong thời gian ngắn.'
    })
);

// ==========================================
// API ROUTES
// ==========================================

app.get('/api/docs.json', (req, res) => res.json(require('./docs/api-spec')));
app.get('/api/docs', (req, res) => res.sendFile(path.join(__dirname, 'docs', 'api.html')));

app.use('/api', require('./routes'));

// ==========================================
// FRONTEND STATIC FILES
// ==========================================

const viewsPath = path.resolve(__dirname, '../../public');
const uploadsPath = path.resolve(__dirname, '../uploads');

app.use('/uploads', express.static(uploadsPath));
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
