const bcrypt = require('bcryptjs');
const User = require('../models/User');

async function ensureRoot() {
  const email = process.env.ROOT_EMAIL;
  const password = process.env.ROOT_PASSWORD;

  if (!email || !password) {
    console.warn('⚠️  ROOT_EMAIL/ROOT_PASSWORD no definidos; no se crea Root automáticamente');
    return;
  }

  let user = await User.findOne({ email }).select('+passwordHash');

  if (!user) {
    const passwordHash = await bcrypt.hash(password, 12);
    await User.create({
      email,
      passwordHash,
      role: 'Root',
      displayName: 'Root',
      locked: true
    });
    console.log(`🔑 Usuario Root creado: ${email}`);
  } else {
    // Mantenerlo como Root, bloqueado, y sincronizar contraseña si cambió en .env
    let changed = false;
    if (user.role !== 'Root') { user.role = 'Root'; changed = true; }
    if (!user.locked) { user.locked = true; changed = true; }

    const same = await bcrypt.compare(password, user.passwordHash);
    if (!same) {
      user.passwordHash = await bcrypt.hash(password, 12);
      console.log('🔒 Contraseña Root actualizada desde .env');
      changed = true;
    }
    if (changed) await user.save();
    console.log('✅ Usuario Root verificado');
  }
}

module.exports = { ensureRoot };
