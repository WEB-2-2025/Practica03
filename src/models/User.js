const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const ROLES = ['Root', 'Admin', 'User', 'Guest'];

const UserSchema = new mongoose.Schema({
  email:      { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true, select: false },
  role:       { type: String, enum: ROLES, default: 'User' },
  displayName:{ type: String, trim: true },
  locked:     { type: Boolean, default: false }, // Root bloqueado para no borrar/editar
}, { timestamps: true });

UserSchema.methods.comparePassword = function (plain) {
  return bcrypt.compare(plain, this.passwordHash);
};

module.exports = mongoose.model('User', UserSchema);
module.exports.ROLES = ROLES;
