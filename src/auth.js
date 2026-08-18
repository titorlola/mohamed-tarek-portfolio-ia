const bcrypt = require('bcrypt');
const session = require('express-session');
const pgSession = require('connect-pg-simple')(session);
const { pool } = require('./db');

/** express-session configuration:
 *  - session data lives in PostgreSQL (table auto-created by connect-pg-simple)
 *  - the browser only ever holds an opaque, signed, HTTP-only session cookie
 *  - the cookie itself carries no username/password/hash — those never leave the server
 */
function buildSessionMiddleware() {
  return session({
    store: new pgSession({ pool, tableName: 'session', createTableIfMissing: true }),
    name: 'portfolio_admin_sid',
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,                                   // never readable from client-side JS
      sameSite: 'lax',                                   // basic CSRF mitigation
      secure: process.env.NODE_ENV === 'production',      // HTTPS-only cookie in production
      maxAge: 1000 * 60 * 60 * 8                          // 8 hour admin session
    }
  });
}

async function verifyLogin(username, password) {
  const { rows } = await pool.query('SELECT id, username, password_hash FROM admin_users WHERE username = $1', [username]);
  if (rows.length === 0) return null;
  const user = rows[0];
  const ok = await bcrypt.compare(password, user.password_hash);
  return ok ? { id: user.id, username: user.username } : null;
}

async function hashPassword(plain) {
  return bcrypt.hash(plain, 12); // 12 rounds — strong default for bcrypt
}

/** Every state-changing route (POST/PUT/DELETE/upload) must pass through this.
 *  It checks the SERVER-SIDE session, never a client-supplied flag. */
function requireAdmin(req, res, next) {
  if (req.session && req.session.isAdmin) return next();
  return res.status(401).json({ error: 'Not authenticated' });
}

module.exports = { buildSessionMiddleware, verifyLogin, hashPassword, requireAdmin };
