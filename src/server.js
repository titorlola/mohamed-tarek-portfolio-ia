require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const { buildSessionMiddleware } = require('./auth');
const authRoutes = require('./routes/authRoutes');
const apiRoutes = require('./routes/apiRoutes');

const app = express();

app.set('trust proxy', 1); // needed on Render/Railway/etc. behind a reverse proxy, for secure cookies to work

if (process.env.PUBLIC_ORIGIN) {
  app.use(cors({ origin: process.env.PUBLIC_ORIGIN, credentials: true }));
}

app.use(express.json({ limit: '2mb' }));
app.use(buildSessionMiddleware());

app.use('/api/auth', authRoutes);
app.use('/api', apiRoutes);

// Public static assets: the portfolio frontend + uploaded images/CVs
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));
app.use(express.static(path.join(__dirname, '..', 'public')));

// Basic error handler — never leak internals to the client
app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({ error: err.message || 'Server error' });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Portfolio server running on port ${PORT}`));
