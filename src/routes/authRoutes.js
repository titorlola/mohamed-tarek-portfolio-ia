const express = require('express');
const { pool } = require('../db');
const { verifyLogin, hashPassword, requireAdmin } = require('../auth');

const router = express.Router();

async function logActivity(username, action) {
  try {
    await pool.query('INSERT INTO activity_log (admin_username, action) VALUES ($1,$2)', [username, action]);
  } catch (e) { console.error('activity log failed', e); }
}

// POST /api/auth/login  { username, password }
router.post('/login', async (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password) return res.status(400).json({ error: 'Username and password are required.' });
  const user = await verifyLogin(username, password);
  if (!user) return res.status(401).json({ error: 'Invalid username or password.' });
  req.session.isAdmin = true;
  req.session.username = user.username;
  await logActivity(user.username, 'login');
  res.json({ ok: true, username: user.username });
});

// POST /api/auth/logout
router.post('/logout', async (req, res) => {
  const username = req.session && req.session.username;
  req.session.destroy(() => {
    res.clearCookie('portfolio_admin_sid');
    if (username) logActivity(username, 'logout');
    res.json({ ok: true });
  });
});

// GET /api/auth/me — used by the frontend to know if it should show the admin UI
router.get('/me', (req, res) => {
  if (req.session && req.session.isAdmin) return res.json({ isAdmin: true, username: req.session.username });
  res.json({ isAdmin: false });
});

// POST /api/auth/change-password  { currentPassword, newPassword }  (must already be logged in)
router.post('/change-password', requireAdmin, async (req, res) => {
  const { currentPassword, newPassword } = req.body || {};
  if (!currentPassword || !newPassword) return res.status(400).json({ error: 'Both current and new password are required.' });
  if (newPassword.length < 8) return res.status(400).json({ error: 'New password must be at least 8 characters.' });
  const user = await verifyLogin(req.session.username, currentPassword);
  if (!user) return res.status(401).json({ error: 'Current password is incorrect.' });
  const hash = await hashPassword(newPassword);
  await pool.query('UPDATE admin_users SET password_hash = $1 WHERE username = $2', [hash, req.session.username]);
  await logActivity(req.session.username, 'changed_password');
  res.json({ ok: true });
});

module.exports = router;
