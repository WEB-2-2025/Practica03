// src/app.js
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const cookieSession = require('cookie-session');
const compression = require('compression');
const morgan = require('morgan');
const hpp = require('hpp');
const timeout = require('connect-timeout');
const rateLimit = require('express-rate-limit');

const app = express();

/* ===================== Seguridad y base ===================== */
app.use(helmet({
  // Mantén defaults de Helmet y añade tu CSP
  contentSecurityPolicy: {
    useDefaults: true,
    directives: {
      "default-src": ["'self'"],
      "base-uri": ["'self'"],
      "block-all-mixed-content": [],
      "font-src": ["'self'", "https:", "data:"],
      "frame-ancestors": ["'self'"],
      "img-src": ["'self'", "data:", "blob:"],
      "object-src": ["'none'"],
      "script-src": ["'self'"],
      "script-src-attr": ["'none'"],
      "style-src": ["'self'", "https:", "'unsafe-inline'"],
      "connect-src": ["'self'"]
      // si luego tienes un frontend en otro dominio/puerto, agrégalo aquí, ej:
      // "connect-src": ["'self'", "http://localhost:5173"]
    }
  },
  // Otras protecciones útiles
  referrerPolicy: { policy: "no-referrer" },
  crossOriginResourcePolicy: { policy: "same-origin" },
  crossOriginOpenerPolicy: { policy: "same-origin" },
  crossOriginEmbedderPolicy: false // déjalo en false si sirves imágenes/blob desde API
}));


app.use(cors({
  origin: '*',            // ajusta esto cuando tengas front
  credentials: true,
}));

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// app.use(mongoSanitize()); // ⚠️ Comentado por incompatibilidad con Express 5
app.use(hpp());

app.use(cookieSession({
  name: 'session',
  keys: [process.env.SESSION_SECRET || 'dev-secret'],
  httpOnly: true,
  sameSite: 'lax',
  secure: false, // en producción: true con HTTPS
  maxAge: 24 * 60 * 60 * 1000,
}));

app.use(morgan('dev'));
app.use(compression());

/* ===================== Rate limiting ===================== */
// Límite general: 100 req por IP cada 15 min
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Demasiadas solicitudes desde esta IP, intenta más tarde.' }
});
app.use(apiLimiter);

// Límite estricto solo para escrituras en /categories
const writeLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Límite de operaciones alcanzado, intenta más tarde.' }
});
// Middleware que aplica el limitador SOLO a POST/PUT/PATCH/DELETE en /categories
app.use('/categories', (req, res, next) => {
  const isWrite = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method);
  return isWrite ? writeLimiter(req, res, next) : next();
});

/* ===================== Timeout ===================== */
app.use(timeout('10s'));

/* ===================== Healthcheck ===================== */
app.get('/health', (_req, res) => {
  res.status(200).json({ ok: true, message: 'API viva' });
});

/* ===================== Rutas ===================== */
const authRoutes = require('./routes/authRoutes');
const categoryRoutes = require('./routes/categoryRoutes');

app.use('/auth', authRoutes);
app.use('/categories', categoryRoutes);

/* ===================== Manejo de errores ===================== */
// Error de archivo demasiado grande (Multer)
app.use((err, _req, res, _next) => {
  if (err && err.code === 'LIMIT_FILE_SIZE') {
    return res.status(413).json({ error: 'Imagen demasiado grande (máx 1MB)' });
  }
  if (err) {
    console.error('❌ Error:', err);
    if (!res.headersSent) {
      return res.status(500).json({ error: 'Error interno' });
    }
  }
});

module.exports = app;
