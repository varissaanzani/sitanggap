const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/UserModel');

const JWT_SECRET = process.env.JWT_SECRET || 'rahasia_super_aman';

const register = async (req, res) => {
  try {
    const nama = req.body.nama ?? req.body.name;
    const email = req.body.email ?? req.body.username;
    const password = req.body.password;
    const no_hp = req.body.no_hp ?? req.body.noHp ?? req.body.phone;

    if (!nama || !email || !password || !no_hp) {
      return res.status(400).json({
        error: true,
        message: 'nama, email, dan password wajib diisi',
      });
    }

    const existingUser = await User.findOne({ where: { email } });
    if (existingUser) {
      return res.status(400).json({
        error: true,
        message: 'Email sudah terdaftar',
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser = await User.create({
      nama,
      email,
      password: hashedPassword,
      no_hp
    });

    res.status(201).json({
      error: false,
      message: 'Registrasi berhasil',
      token: null,
      user: {
        id: newUser.id_user,
        nama: newUser.nama,
        email: newUser.email,
      },
    });
  } catch (error) {
    res.status(500).json({
      error: true,
      message: error.message,
    });
  }
};

const login = async (req, res) => {
  try {
    const email = req.body.email ?? req.body.username;
    const password = req.body.password;

    if (!email || !password) {
      return res.status(400).json({
        error: true,
        message: 'Email dan password wajib diisi',
      });
    }

    const user = await User.findOne({ where: { email } });
    if (!user) {
      return res.status(401).json({
        error: true,
        message: 'Email tidak ditemukan',
      });
    }

    const storedPassword = user.password;
    const looksHashed = typeof storedPassword === 'string' && storedPassword.startsWith('$2');
    const isPasswordValid = looksHashed
      ? await bcrypt.compare(password, storedPassword)
      : password === storedPassword;
    if (!isPasswordValid) {
      return res.status(401).json({
        error: true,
        message: 'Password salah',
      });
    }

    const token = jwt.sign(
      { id: user.id_user, email: user.email },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.status(200).json({
      error: false,
      message: 'Login berhasil',
      token: token,
      user: {
        id: user.id_user,
        nama: user.nama,
        email: user.email,
      },
      loginResult: {
        userId: user.id_user,
        nama: user.nama,
        token: token,
      },
    });
  } catch (error) {
    res.status(500).json({
      error: true,
      message: error.message,
    });
  }
};

const checkAuth = async (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader) {
      return res.status(401).json({ error: true, message: 'Token tidak ditemukan' });
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, JWT_SECRET);

    res.status(200).json({
      error: false,
      message: 'Token valid',
      user: decoded,
    });
  } catch (error) {
    res.status(401).json({
      error: true,
      message: 'Token tidak valid',
    });
  }
};

module.exports = { register, login, checkAuth };
