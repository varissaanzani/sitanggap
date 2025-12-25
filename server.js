require('dotenv').config();
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const path = require('path');

const authRoutes = require('./src/routes/auth');
const reportRoutes = require('./src/routes/reports'); // legacy
const facilityRoutes = require('./src/routes/facilities');
const notificationRoutes = require('./src/routes/notifications');
const reviewRoutes = require('./src/routes/reviews');
const indexRouter = require('./src/ptb/routes/index');

const ptbRoutes = require('./src/ptb/routes/index');
const { login: ptbLogin, register: ptbRegister } = require('./src/ptb/controllers/Auth.controller');


const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(morgan('dev'));

app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.get('/', (req, res) => {
  res.json({ message: 'SITanggap API running' });
});

app.post('/login', ptbLogin);
app.post('/register', ptbRegister);

app.use('/api/auth', authRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/facilities', facilityRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/ptb', ptbRoutes);
app.use('/', indexRouter);

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
});
