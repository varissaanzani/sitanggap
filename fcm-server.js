require('dotenv').config();
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');

const notificationRoutes = require('./src/routes/notifications');

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(morgan('dev'));

app.get('/', (req, res) => {
  res.json({ message: 'FCM Server running' });
});

app.use('/api/notifications', notificationRoutes);

const PORT = process.env.FCM_PORT || process.env.PORT || 4001;
app.listen(PORT, () => {
  console.log(`FCM server listening on port ${PORT}`);
});
