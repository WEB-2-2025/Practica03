// src/routes/authRoutes.js
const express = require('express');
const bcrypt = require('bcryptjs');
const { body, validationResult } = require('express-validator');
const User = require('../models/User');

const router = express.Router();

// POST /auth/login  -> email + password
router.post(
  '/login',
  [
    body('email').isEmail().withMessage('Email inválido'),
    body('password').notEmpty().withMessage('Password requerido')
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ error: 'Validación falló', details: errors.array() });
      }

      const { email, password } = req.body;

      const user = await User.findOne({ email }).select('+passwordHash');
      if (!user) return res.status(401).json({ error: 'Credenciales inválidas' });

      const ok = await bcrypt.compare(password, user.passwordHash);
      if (!ok) return res.status(401).json({ error: 'Credenciales inválidas' });

      if (user.locked && user.role === 'Root') {
        // Root bloqueado para seguridad, pero puede iniciar sesión
        // (si quisieras bloquearlo, aquí retornas 403)
      }

      // Guardar sesión en cookie
      req.session.user = {
        id: user._id.toString(),
        email: user.email,
        role: user.role
      };

      return res.json({ message: 'Login exitoso', user: { email: user.email, role: user.role } });
    } catch (err) {
      console.error('❌ Error en POST /auth/login:', err.message);
      return res.status(500).json({ error: 'Error al iniciar sesión' });
    }
  }
);

// POST /auth/logout
router.post('/logout', (req, res) => {
  req.session = null;
  return res.json({ message: 'Logout ok' });
});

// GET /auth/me -> info de sesión actual
router.get('/me', (req, res) => {
  if (!req.session || !req.session.user) {
    return res.status(200).json({ authenticated: false });
  }
  return res.json({ authenticated: true, user: req.session.user });
});

module.exports = router;
