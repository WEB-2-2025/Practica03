// src/routes/categoryRoutes.js
const express = require('express');
const router = express.Router();
const multer = require('multer');
const mongoose = require('mongoose');
const Category = require('../models/Category');
const { body, validationResult } = require('express-validator');
const { requireAuth, requireRole } = require('../middlewares/auth');



// --- Multer: memoria + límite de 1MB ---
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 1 * 1024 * 1024 }, // 1 MB
});

// GET /categories - listar (sin el buffer de imagen)
router.get('/', async (_req, res) => {
  try {
    const categories = await Category.find().select('-Image');
    res.json(categories);
  } catch (err) {
    console.error('❌ Error en GET /categories:', err.message);
    res.status(500).json({ error: 'Error al obtener categorías', details: err.message });
  }
});

// POST /categories - crear (con o sin imagen)
// Acepta multipart/form-data con campo de archivo: image
router.post(
  '/',
  requireAuth,
  requireRole('Admin', 'Root'),
  upload.single('image'),
  async (req, res) => {
    // (deja el contenido que ya tienes adentro tal cual)

  try {
    const { CategoryID, CategoryName, Description, Mime } = req.body;

    const data = { CategoryID, CategoryName, Description, Mime };

    // Si vino archivo, guardarlo en Buffer y detectar Mime
    if (req.file) {
      data.Image = req.file.buffer;
      if (!data.Mime) data.Mime = req.file.mimetype; // ej: image/png
    }

    const category = new Category(data);
    await category.save();

    // No devolver el buffer para evitar respuestas pesadas
    const obj = category.toObject();
    delete obj.Image;
    obj.hasImage = !!data.Image;

    res.status(201).json(obj);
  } catch (err) {
    console.error('❌ Error en POST /categories:', err.message);
    res.status(400).json({ error: 'Error al crear categoría', details: err.message });
  }
});

// PUT /categories/:CategoryID  -> actualiza nombre/descr/mime y opcionalmente la imagen
router.put(
  '/:CategoryID',
  requireAuth,
  requireRole('Admin', 'Root'),
  upload.single('image'),
  async (req, res) => {

    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ error: 'Validación falló', details: errors.array() });
      }

      const { CategoryID } = req.params;
      const { CategoryName, Description, Mime } = req.body;

      const cat = await Category.findOne({ CategoryID });
      if (!cat) {
        return res.status(404).json({ error: 'Categoría no encontrada' });
      }

      // Actualizar campos si vinieron
      if (CategoryName !== undefined) cat.CategoryName = CategoryName;
      if (Description !== undefined) cat.Description = Description;
      if (Mime !== undefined)        cat.Mime = Mime;

      // Reemplazo de imagen si se envió archivo
      if (req.file) {
        cat.Image = req.file.buffer;
        // Si no envían Mime, usar el del archivo
        if (!Mime) cat.Mime = req.file.mimetype;
      }

      await cat.save();

      const obj = cat.toObject();
      delete obj.Image;
      obj.hasImage = !!cat.Image;

      return res.status(200).json(obj);
    } catch (err) {
      console.error('❌ Error en PUT /categories/:CategoryID:', err.message);
      return res.status(400).json({ error: 'Error al actualizar categoría', details: err.message });
    }
  }
);


// GET /categories/:CategoryID  -> devuelve JSON por CategoryID (no _id de Mongo)
router.get('/:CategoryID', async (req, res) => {
  try {
    const { CategoryID } = req.params;
    const cat = await Category.findOne({ CategoryID }).select('-Image');
    if (!cat) {
      return res.status(404).json({ error: 'Categoría no encontrada' });
    }
    return res.json(cat);
  } catch (err) {
    console.error('❌ Error en GET /categories/:CategoryID:', err.message);
    res.status(500).json({ error: 'Error al obtener la categoría', details: err.message });
  }
});

// GET /categories/:id/image  -> acepta ObjectId o CategoryID y devuelve la imagen binaria
router.get('/:id/image', async (req, res) => {
  try {
    const { id } = req.params;

    let cat;
    if (mongoose.Types.ObjectId.isValid(id)) {
      cat = await Category.findById(id).select('Image Mime');
    } else {
      cat = await Category.findOne({ CategoryID: id }).select('Image Mime');
    }

    if (!cat) {
      return res.status(404).json({ error: 'Categoría no encontrada' });
    }
    if (!cat.Image || !cat.Image.buffer || cat.Image.length === 0) {
      return res.status(404).json({ error: 'Esta categoría no tiene imagen' });
    }

    res.set('Content-Type', cat.Mime || 'application/octet-stream');
    res.set('Cache-Control', 'public, max-age=3600');
    return res.status(200).send(cat.Image);
  } catch (err) {
    console.error('❌ Error en GET /categories/:id/image:', err.message);
    res.status(500).json({ error: 'Error al obtener la imagen', details: err.message });
  }
});

// DELETE categoría
router.delete(
  '/:CategoryID',
  requireAuth,
  requireRole('Admin', 'Root'),
  async (req, res) => {
    // (deja el contenido que ya tienes adentro tal cual)

  try {
    const { CategoryID } = req.params;

    const category = await Category.findOneAndDelete({ CategoryID });

    if (!category) {
      return res.status(404).json({ error: 'Categoría no encontrada' });
    }

    res.json({ message: 'Categoría eliminada correctamente', category });
  } catch (error) {
    res.status(500).json({ error: 'Error al eliminar la categoría', details: error.message });
  }
});

module.exports = router;
