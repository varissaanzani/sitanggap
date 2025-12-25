const express = require('express');
const pool = require('../db');
const auth = require('../middleware/authMiddleware');

const router = express.Router();

// GET /api/reports/my
router.get('/my', auth, async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT id, title, status, created_at FROM reports WHERE user_id = ? ORDER BY created_at DESC',
      [req.user.id]
    );
    return res.json(rows);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
});

// (Opsional) POST /api/reports untuk membuat laporan baru
router.post('/', auth, async (req, res) => {
  try {
    const { title, description } = req.body;
    if (!title || !description) {
      return res.status(400).json({ message: 'title dan description wajib diisi' });
    }

    const [result] = await pool.query(
      'INSERT INTO reports (user_id, title, description, status) VALUES (?, ?, ?, ?)',
      [req.user.id, title, description, 'MENUNGGU']
    );

    return res.status(201).json({ id: result.insertId, title, description, status: 'MENUNGGU' });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
});

module.exports = router;
