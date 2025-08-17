const mongoose = require('mongoose');

const CategorySchema = new mongoose.Schema({
  CategoryID: { type: String, required: true, unique: true },
  CategoryName: { type: String, required: true },
  Description: { type: String },
  Image: { type: Buffer },   // almacenamos la imagen en binario
  Mime: { type: String }     // tipo MIME de la imagen (ej: image/png)
}, { timestamps: true });

module.exports = mongoose.model('Category', CategorySchema);
