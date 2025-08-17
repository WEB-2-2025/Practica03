// src/middlewares/auth.js
function requireAuth(req, res, next) {
  try {
    if (!req.session || !req.session.user) {
      return res.status(401).json({ error: 'No autenticado' });
    }
    next();
  } catch (err) {
    return res.status(401).json({ error: 'No autenticado' });
  }
}

function requireRole(...allowedRoles) {
  return (req, res, next) => {
    try {
      if (!req.session || !req.session.user) {
        return res.status(401).json({ error: 'No autenticado' });
      }
      const role = req.session.user.role;
      if (!allowedRoles.includes(role)) {
        return res.status(403).json({ error: 'No autorizado', required: allowedRoles, got: role });
      }
      next();
    } catch (err) {
      return res.status(403).json({ error: 'No autorizado' });
    }
  };
}

module.exports = { requireAuth, requireRole };
