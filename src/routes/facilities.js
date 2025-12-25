const express = require('express');
const pool = require('../db');
const auth = require('../middleware/authMiddleware');

const router = express.Router();

// CREATE facility
// POST /api/facilities
router.post('/', auth, async (req, res) => {
  try {
    const { name, category, description, latitude, longitude, photoUrl } = req.body;
    if (!name || !category) {
      return res.status(400).json({ message: 'name dan category wajib diisi' });
    }

    const [result] = await pool.query(
      'INSERT INTO facilities (name, category, description, latitude, longitude, photo_url, created_by) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [name, category, description || null, latitude || null, longitude || null, photoUrl || null, req.user.id]
    );

    res.status(201).json({
      id: result.insertId,
      name,
      category,
      description,
      latitude,
      longitude,
      photoUrl,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
});

// READ facilities list with optional category filter
// GET /api/facilities?category=WC
router.get('/', auth, async (req, res) => {
  try {
    const { category } = req.query;
    let sql = 'SELECT * FROM facilities';
    const params = [];

    if (category) {
      sql += ' WHERE category = ?';
      params.push(category);
    }

    sql += ' ORDER BY created_at DESC';

    const [rows] = await pool.query(sql, params);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
});

// READ single facility detail
// GET /api/facilities/:id
router.get('/:id', auth, async (req, res) => {
  try {
    const { id } = req.params;
    const [rows] = await pool.query('SELECT * FROM facilities WHERE id = ?', [id]);
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Fasilitas tidak ditemukan' });
    }
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
});

// UPDATE facility (only creator)
// PUT /api/facilities/:id
router.put('/:id', auth, async (req, res) => {
  try {
    const { id } = req.params;
    const { name, category, description, latitude, longitude, photoUrl } = req.body;

    // cek kepemilikan
    const [rows] = await pool.query('SELECT created_by FROM facilities WHERE id = ?', [id]);
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Fasilitas tidak ditemukan' });
    }
    if (rows[0].created_by !== req.user.id) {
      return res.status(403).json({ message: 'Kamu tidak boleh mengedit fasilitas ini' });
    }

    await pool.query(
      'UPDATE facilities SET name = COALESCE(?, name), category = COALESCE(?, category), description = COALESCE(?, description), latitude = COALESCE(?, latitude), longitude = COALESCE(?, longitude), photo_url = COALESCE(?, photo_url) WHERE id = ?',
      [name, category, description, latitude, longitude, photoUrl, id]
    );

    res.json({ message: 'Fasilitas berhasil diperbarui' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
});

// DELETE facility (only creator)
// DELETE /api/facilities/:id
router.delete('/:id', auth, async (req, res) => {
  try {
    const { id } = req.params;
    const [rows] = await pool.query('SELECT created_by FROM facilities WHERE id = ?', [id]);
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Fasilitas tidak ditemukan' });
    }
    if (rows[0].created_by !== req.user.id) {
      return res.status(403).json({ message: 'Kamu tidak boleh menghapus fasilitas ini' });
    }

    await pool.query('DELETE FROM facilities WHERE id = ?', [id]);
    res.json({ message: 'Fasilitas berhasil dihapus' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
});

// CREATE review for facility
// POST /api/facilities/:id/reviews
router.post('/:id/reviews', auth, async (req, res) => {
  try {
    const { id } = req.params;
    const { rating, comment } = req.body;
    if (!rating) {
      return res.status(400).json({ message: 'rating wajib diisi' });
    }

    const [facilityRows] = await pool.query('SELECT id FROM facilities WHERE id = ?', [id]);
    if (facilityRows.length === 0) {
      return res.status(404).json({ message: 'Fasilitas tidak ditemukan' });
    }

    const [result] = await pool.query(
      'INSERT INTO facility_reviews (facility_id, user_id, rating, comment) VALUES (?, ?, ?, ?)',
      [id, req.user.id, rating, comment || null]
    );

    res.status(201).json({
      id: result.insertId,
      facilityId: id,
      userId: req.user.id,
      rating,
      comment,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
});

// READ reviews for facility
// GET /api/facilities/:id/reviews
router.get('/:id/reviews', auth, async (req, res) => {
  try {
    const { id } = req.params;
    const [rows] = await pool.query(
      'SELECT r.id, r.rating, r.comment, r.created_at, u.name AS user_name FROM facility_reviews r JOIN users u ON r.user_id = u.id WHERE r.facility_id = ? ORDER BY r.created_at DESC',
      [id]
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
});

module.exports = router;
