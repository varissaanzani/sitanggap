const express = require('express');
const { initFirebaseAdmin } = require('../firebaseAdmin');

const router = express.Router();

// POST /api/notifications/push
// Body: { token: string, title?: string, body?: string }
router.post('/push', async (req, res) => {
  try {
    const { token, title, body } = req.body;
    if (!token) {
      return res.status(400).json({ message: 'token wajib diisi' });
    }

    const admin = initFirebaseAdmin();

    const message = {
      token,
      notification: {
        title: title || 'Review terkirim',
        body: body || 'Review kamu sudah diterima.',
      },
      data: {
        title: title || 'Review terkirim',
        body: body || 'Review kamu sudah diterima.',
      },
    };

    const messageId = await admin.messaging().send(message);
    return res.json({ message: 'Push sent', messageId });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: err.message || 'Terjadi kesalahan server' });
  }
});

module.exports = router;
