const express = require('express');
const { login, register, checkAuth } = require('../ptb/controllers/Auth.controller');

const router = express.Router();

// POST /api/auth/register
router.post('/register', register);

// POST /api/auth/login
router.post('/login', login);

// GET /api/auth/check (opsional)
router.get('/check', checkAuth);

module.exports = router;
