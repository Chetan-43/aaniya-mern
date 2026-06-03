const express    = require('express');
const cors       = require('cors');
const helmet     = require('helmet');
const morgan     = require('morgan');
const rateLimit  = require('express-rate-limit');
const path       = require('path');
require('dotenv').config();

const app = express();

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));

app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true,
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

if (process.env.NODE_ENV !== 'production') {
  app.use(morgan('dev'));
}

app.use('/api/', rateLimit({
  windowMs: 15 * 60 * 1000, max: 500,
  message: { success: false, message: 'Too many requests. Please slow down.' },
}));

app.use(['/api/auth/login', '/api/auth/register'], rateLimit({
  windowMs: 15 * 60 * 1000, max: 25,
  message: { success: false, message: 'Too many auth attempts. Try again in 15 minutes.' },
}));

// Rate-limit forgot-password to prevent abuse
app.use('/api/auth/forgot-password', rateLimit({
  windowMs: 15 * 60 * 1000, max: 5,
  message: { success: false, message: 'Too many reset requests. Please wait 15 minutes.' },
}));

app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.get('/health', (_req, res) => res.json({ status: 'ok', project: 'ANIYA ADHAR CENTER API', version: '3.0.0' }));

/* ── ROUTES ── */
app.use('/api/auth',              require('./routes/authRoutes'));
app.use('/api/users',             require('./routes/userRoutes'));
app.use('/api/admin',             require('./routes/adminRoutes'));
app.use('/api/admin/payments',    require('./routes/paymentAdminRoutes'));   // NEW
app.use('/api/payment/qr',        require('./routes/qrPaymentRoutes'));      // NEW
app.use('/api/wallet',            require('./routes/walletRoutes'));
app.use('/api/services',          require('./routes/serviceRoutes'));
app.use('/api/payment/imb',       require('./routes/imbPaymentRoutes'));
app.use('/api/payment',           require('./routes/paymentRoutes'));
app.use('/api/notifications',     require('./routes/notificationRoutes'));
app.use('/api/settings',          require('./routes/settingsRoutes'));
app.use('/api/pricing',           require('./routes/pricingRoutes'));
app.use('/api/referral',          require('./routes/referralRoutes'));
app.use('/api/reports',           require('./routes/reportRoutes'));
app.use('/api/upi',               require('./routes/upiRoutes'));
app.use('/api/aadhar',           require('./routes/aadharRoutes'));


/* ── SERVE REACT BUILD ── */

app.use(express.static(path.join(__dirname, 'public')));

app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api') || req.path.startsWith('/uploads') || req.path === '/health') {
    return next();
  }

  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.use((_req, res) => res.status(404).json({ success: false, message: 'Route not found' }));

app.use((err, _req, res, _next) => {
  console.error('[ERROR]', err.stack || err.message);
  res.status(err.statusCode || 500).json({
    success: false,
    message: process.env.NODE_ENV === 'production' ? 'Internal server error' : err.message,
  });
});

module.exports = app;
