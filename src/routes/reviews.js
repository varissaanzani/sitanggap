const express = require('express');
const pool = require('../db');
const auth = require('../middleware/authMiddleware');
const { notifyReviewCreated } = require('../services/notificationService');

const router = express.Router();

// REVIEW HISTORY (per-user)
// Base path: /api/reviews
// Requires Authorization: Bearer <token>

// GET /api/reviews
// List all reviews created by current user
router.get('/', auth, async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT id, user_id, facility_name, facility_address, rating, comment, created_at, updated_at FROM reviews_history WHERE user_id = ? ORDER BY created_at DESC',
      [req.user.id]
    );
    return res.json(rows);
  } catch (err) {
    console.error('GET /api/reviews error:', {
      message: err?.message,
      code: err?.code,
      errno: err?.errno,
      sqlState: err?.sqlState,
      sqlMessage: err?.sqlMessage,
      stack: err?.stack,
    });
    return res.status(500).json({
      message: 'Terjadi kesalahan server',
      ...(process.env.NODE_ENV !== 'production'
        ? { detail: err?.sqlMessage || err?.message }
        : null),
    });
  }
});

// GET /api/reviews/:id
// Get single review detail (only owner)
router.get('/:id', auth, async (req, res) => {
  try {
    const { id } = req.params;
    const [rows] = await pool.query(
      'SELECT id, user_id, facility_name, facility_address, rating, comment, created_at, updated_at FROM reviews_history WHERE id = ?',
      [id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Review tidak ditemukan' });
    }
    if (rows[0].user_id !== req.user.id) {
      return res.status(403).json({ message: 'Kamu tidak boleh mengakses review ini' });
    }
    return res.json(rows[0]);
  } catch (err) {
    console.error('GET /api/reviews/:id error:', {
      message: err?.message,
      code: err?.code,
      errno: err?.errno,
      sqlState: err?.sqlState,
      sqlMessage: err?.sqlMessage,
      stack: err?.stack,
    });
    return res.status(500).json({
      message: 'Terjadi kesalahan server',
      ...(process.env.NODE_ENV !== 'production'
        ? { detail: err?.sqlMessage || err?.message }
        : null),
    });
  }
});

// POST /api/reviews
// Body: { facilityName, facilityAddress, rating, comment }
router.post('/', auth, async (req, res) => {
  try {
    const { facilityName, facilityAddress, rating, comment } = req.body;

    const rawUserId = req?.user?.id ?? req?.user?.userId ?? req?.user?.id_user;
    const userId = typeof rawUserId === 'string' ? Number(rawUserId) : rawUserId;
    if (!Number.isFinite(userId)) {
      return res.status(401).json({
        message: 'Unauthorized: user id tidak valid',
        ...(process.env.NODE_ENV !== 'production'
          ? {
              debug: {
                tokenUser: req?.user,
                rawUserId,
              },
            }
          : null),
      });
    }

    let [userRows] = await pool.query('SELECT id FROM users WHERE id = ? LIMIT 1', [userId]);
    if (!userRows || userRows.length === 0) {
      const [legacyRows] = await pool.query(
        'SELECT id_user, nama, email, password, img FROM user WHERE id_user = ? LIMIT 1',
        [userId]
      );
      if (!legacyRows || legacyRows.length === 0) {
        return res.status(401).json({
          message: 'Unauthorized: user tidak ditemukan',
          ...(process.env.NODE_ENV !== 'production'
            ? {
                debug: {
                  tokenUser: req?.user,
                  userId,
                },
              }
            : null),
        });
      }

      const legacyUser = legacyRows[0];
      await pool.query(
        'INSERT INTO users (id, name, email, password_hash, photo_url) VALUES (?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE name = VALUES(name), email = VALUES(email), photo_url = VALUES(photo_url)',
        [
          legacyUser.id_user,
          legacyUser.nama || 'User',
          legacyUser.email,
          legacyUser.password || '',
          legacyUser.img || null,
        ]
      );

      ;[userRows] = await pool.query('SELECT id FROM users WHERE id = ? LIMIT 1', [userId]);
      if (!userRows || userRows.length === 0) {
        return res.status(401).json({
          message: 'Unauthorized: user tidak ditemukan',
          ...(process.env.NODE_ENV !== 'production'
            ? {
                debug: {
                  tokenUser: req?.user,
                  userId,
                },
              }
            : null),
        });
      }
    }

    if (!facilityName || String(facilityName).trim() === '') {
      return res.status(400).json({ message: 'facilityName wajib diisi' });
    }
    const ratingNum = Number(rating);
    if (!Number.isFinite(ratingNum) || ratingNum < 1 || ratingNum > 5) {
      return res.status(400).json({ message: 'rating harus 1-5' });
    }

    const [result] = await pool.query(
      'INSERT INTO reviews_history (user_id, facility_name, facility_address, rating, comment) VALUES (?, ?, ?, ?, ?)',
      [
        userId,
        facilityName,
        facilityAddress || null,
        ratingNum,
        comment || null,
      ]
    );

    const [rows] = await pool.query(
      'SELECT id, user_id, facility_name, facility_address, rating, comment, created_at, updated_at FROM reviews_history WHERE id = ?',
      [result.insertId]
    );

    try {
      await notifyReviewCreated(rows[0]);
    } catch (err) {
      console.error('Failed to send review notification:', err);
    }

    return res.status(201).json(rows[0]);
  } catch (err) {
    console.error('POST /api/reviews error:', {
      body: req?.body,
      user: req?.user,
      message: err?.message,
      code: err?.code,
      errno: err?.errno,
      sqlState: err?.sqlState,
      sqlMessage: err?.sqlMessage,
      stack: err?.stack,
    });
    return res.status(500).json({
      message: 'Terjadi kesalahan server',
      ...(process.env.NODE_ENV !== 'production'
        ? { detail: err?.sqlMessage || err?.message }
        : null),
    });
  }
});

// PUT /api/reviews/:id
// Update a review (only owner)
router.put('/:id', auth, async (req, res) => {
  try {
    const { id } = req.params;
    const { facilityName, facilityAddress, rating, comment } = req.body;

    const [existingRows] = await pool.query(
      'SELECT user_id FROM reviews_history WHERE id = ?',
      [id]
    );
    if (existingRows.length === 0) {
      return res.status(404).json({ message: 'Review tidak ditemukan' });
    }
    if (existingRows[0].user_id !== req.user.id) {
      return res.status(403).json({ message: 'Kamu tidak boleh mengedit review ini' });
    }

    const ratingNum = rating === undefined ? undefined : Number(rating);
    if (rating !== undefined) {
      if (!Number.isFinite(ratingNum) || ratingNum < 1 || ratingNum > 5) {
        return res.status(400).json({ message: 'rating harus 1-5' });
      }
    }

    await pool.query(
      'UPDATE reviews_history SET facility_name = COALESCE(?, facility_name), facility_address = COALESCE(?, facility_address), rating = COALESCE(?, rating), comment = COALESCE(?, comment), updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [
        facilityName,
        facilityAddress,
        ratingNum,
        comment,
        id,
      ]
    );

    const [rows] = await pool.query(
      'SELECT id, user_id, facility_name, facility_address, rating, comment, created_at, updated_at FROM reviews_history WHERE id = ?',
      [id]
    );

    return res.json(rows[0]);
  } catch (err) {
    console.error('PUT /api/reviews/:id error:', {
      params: req?.params,
      body: req?.body,
      user: req?.user,
      message: err?.message,
      code: err?.code,
      errno: err?.errno,
      sqlState: err?.sqlState,
      sqlMessage: err?.sqlMessage,
      stack: err?.stack,
    });
    return res.status(500).json({
      message: 'Terjadi kesalahan server',
      ...(process.env.NODE_ENV !== 'production'
        ? { detail: err?.sqlMessage || err?.message }
        : null),
    });
  }
});

// DELETE /api/reviews/:id
// Delete a review (only owner)
router.delete('/:id', auth, async (req, res) => {
  try {
    const { id } = req.params;

    const [existingRows] = await pool.query(
      'SELECT user_id FROM reviews_history WHERE id = ?',
      [id]
    );
    if (existingRows.length === 0) {
      return res.status(404).json({ message: 'Review tidak ditemukan' });
    }
    if (existingRows[0].user_id !== req.user.id) {
      return res.status(403).json({ message: 'Kamu tidak boleh menghapus review ini' });
    }

    await pool.query('DELETE FROM reviews_history WHERE id = ?', [id]);

    return res.json({ message: 'Review berhasil dihapus' });
  } catch (err) {
    console.error('DELETE /api/reviews/:id error:', {
      params: req?.params,
      user: req?.user,
      message: err?.message,
      code: err?.code,
      errno: err?.errno,
      sqlState: err?.sqlState,
      sqlMessage: err?.sqlMessage,
      stack: err?.stack,
    });
    return res.status(500).json({
      message: 'Terjadi kesalahan server',
      ...(process.env.NODE_ENV !== 'production'
        ? { detail: err?.sqlMessage || err?.message }
        : null),
    });
  }
});

module.exports = router;
