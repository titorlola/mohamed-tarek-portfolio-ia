const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const { pool } = require('../db');
const { requireAdmin } = require('../auth');

const router = express.Router();

// Any collection name is allowed — the CMS is fully dynamic, no source-code
// changes needed to add a new content type. This whitelist just keeps stray
// typos from silently creating a new, unintended collection.
const KNOWN_COLLECTIONS = new Set([
  'experience', 'companies', 'positions', 'skills', 'certifications', 'licenses',
  'projects', 'analytics_projects', 'dashboards', 'dashboard_aspects',
  'dashboard_kpis', 'dashboard_insights', 'datasets', 'education',
  'achievements', 'contact_links'
]);

function assertCollection(name) {
  if (!KNOWN_COLLECTIONS.has(name)) {
    const err = new Error(`Unknown collection "${name}"`);
    err.status = 400;
    throw err;
  }
}

async function logActivity(req, action, collection, itemId) {
  try {
    await pool.query(
      'INSERT INTO activity_log (admin_username, action, collection, item_id) VALUES ($1,$2,$3,$4)',
      [req.session.username, action, collection || null, itemId || null]
    );
  } catch (e) { console.error('activity log failed', e); }
}

/* ---------------- PUBLIC READ-ONLY ROUTES (no login required) ---------------- */

// GET /api/public/:collection?parent_id=123 — only published items, ordered
// Collections that must NEVER be reachable through the public API, regardless
// of their published flag. Datasets may reference confidential/PII-adjacent
// information, so they are admin-only by design, not merely "draft by default".
const PRIVATE_COLLECTIONS = new Set(['datasets']);

router.get('/public/:collection', async (req, res, next) => {
  try {
    assertCollection(req.params.collection);
    if (PRIVATE_COLLECTIONS.has(req.params.collection)) {
      return res.status(404).json({ error: 'Not found' });
    }
    const params = [req.params.collection];
    let sql = 'SELECT id, parent_id, data, featured, display_order, created_at, updated_at FROM content_items WHERE collection = $1 AND published = true';
    if (req.query.parent_id) {
      params.push(req.query.parent_id);
      sql += ` AND parent_id = $${params.length}`;
    }
    sql += ' ORDER BY display_order ASC, id ASC';
    const { rows } = await pool.query(sql, params);
    res.json(rows);
  } catch (e) { next(e); }
});

// GET /api/public/settings — merged public site settings (profile, CV link, etc.)
router.get('/public/settings/all', async (req, res, next) => {
  try {
    const { rows } = await pool.query('SELECT key, value FROM website_settings');
    const obj = {};
    rows.forEach(r => { obj[r.key] = r.value; });
    res.json(obj);
  } catch (e) { next(e); }
});

/* ---------------- ADMIN ROUTES (server-side session required) ---------------- */
/* NOTE ON ORDER: routes with fixed path segments (upload, activity,
   settings/:key) are registered BEFORE the generic /admin/:collection
   routes. Express matches routes in registration order, so if the
   generic :collection routes came first, a request like POST
   /admin/upload would incorrectly match /admin/:collection with
   collection="upload" instead of reaching the real upload handler. */

/* ---- SETTINGS (admin write) ---- */
router.put('/admin/settings/:key', requireAdmin, async (req, res, next) => {
  try {
    const { value } = req.body || {};
    await pool.query(
      `INSERT INTO website_settings (key, value) VALUES ($1,$2)
       ON CONFLICT (key) DO UPDATE SET value = $2, updated_at = now()`,
      [req.params.key, value]
    );
    await logActivity(req, 'updated_settings', 'settings', null);
    res.json({ ok: true });
  } catch (e) { next(e); }
});

/* ---- FILE UPLOAD (profile photo, cert images, CV, project screenshots) ---- */
const uploadDir = path.join(__dirname, '..', '..', 'uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const safeExt = path.extname(file.originalname).toLowerCase().replace(/[^a-z0-9.]/g, '');
    cb(null, `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${safeExt}`);
  }
});
const ALLOWED_MIME = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'application/pdf']);
const upload = multer({
  storage,
  limits: { fileSize: 8 * 1024 * 1024 }, // 8MB
  fileFilter: (req, file, cb) => {
    if (!ALLOWED_MIME.has(file.mimetype)) return cb(new Error('Unsupported file type.'));
    cb(null, true);
  }
});

// POST /api/admin/upload  (multipart/form-data, field name "file")
router.post('/admin/upload', requireAdmin, upload.single('file'), async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded.' });
    await logActivity(req, 'uploaded_file', null, null);
    res.json({ url: `/uploads/${req.file.filename}` });
  } catch (e) { next(e); }
});

// GET /api/admin/activity — recent admin actions
router.get('/admin/activity', requireAdmin, async (req, res, next) => {
  try {
    const { rows } = await pool.query('SELECT * FROM activity_log ORDER BY created_at DESC LIMIT 200');
    res.json(rows);
  } catch (e) { next(e); }
});

/* ---- GENERIC COLLECTION CRUD (registered last on purpose — see note above) ---- */

// GET /api/admin/:collection — everything, including drafts
router.get('/admin/:collection', requireAdmin, async (req, res, next) => {
  try {
    assertCollection(req.params.collection);
    const params = [req.params.collection];
    let sql = 'SELECT * FROM content_items WHERE collection = $1';
    if (req.query.parent_id) {
      params.push(req.query.parent_id);
      sql += ` AND parent_id = $${params.length}`;
    }
    sql += ' ORDER BY display_order ASC, id ASC';
    const { rows } = await pool.query(sql, params);
    res.json(rows);
  } catch (e) { next(e); }
});

// POST /api/admin/:collection  { data, published, featured, display_order, parent_id }
router.post('/admin/:collection', requireAdmin, async (req, res, next) => {
  try {
    assertCollection(req.params.collection);
    let { data = {}, published = true, featured = false, display_order = 0, parent_id = null } = req.body || {};
    if (PRIVATE_COLLECTIONS.has(req.params.collection)) published = false; // datasets: private by design, never client-controlled
    const { rows } = await pool.query(
      `INSERT INTO content_items (collection, parent_id, data, published, featured, display_order)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
      [req.params.collection, parent_id, data, published, featured, display_order]
    );
    await logActivity(req, 'created', req.params.collection, rows[0].id);
    res.status(201).json(rows[0]);
  } catch (e) { next(e); }
});

// PUT /api/admin/:collection/:id  — partial update
router.put('/admin/:collection/:id', requireAdmin, async (req, res, next) => {
  try {
    assertCollection(req.params.collection);
    const { data, published, featured, display_order, parent_id } = req.body || {};
    const { rows: existingRows } = await pool.query(
      'SELECT * FROM content_items WHERE id = $1 AND collection = $2', [req.params.id, req.params.collection]
    );
    if (existingRows.length === 0) return res.status(404).json({ error: 'Not found' });
    const current = existingRows[0];
    const merged = {
      data: data !== undefined ? data : current.data,
      published: published !== undefined ? published : current.published,
      featured: featured !== undefined ? featured : current.featured,
      display_order: display_order !== undefined ? display_order : current.display_order,
      parent_id: parent_id !== undefined ? parent_id : current.parent_id
    };
    const { rows } = await pool.query(
      `UPDATE content_items SET data=$1, published=$2, featured=$3, display_order=$4, parent_id=$5
       WHERE id=$6 RETURNING *`,
      [merged.data, merged.published, merged.featured, merged.display_order, merged.parent_id, req.params.id]
    );
    await logActivity(req, published !== undefined && published !== current.published
      ? (published ? 'published' : 'unpublished') : 'updated', req.params.collection, req.params.id);
    res.json(rows[0]);
  } catch (e) { next(e); }
});

// DELETE /api/admin/:collection/:id
router.delete('/admin/:collection/:id', requireAdmin, async (req, res, next) => {
  try {
    assertCollection(req.params.collection);
    await pool.query('DELETE FROM content_items WHERE id = $1 AND collection = $2', [req.params.id, req.params.collection]);
    await logActivity(req, 'deleted', req.params.collection, req.params.id);
    res.json({ ok: true });
  } catch (e) { next(e); }
});

// PUT /api/admin/:collection/reorder  { order: [id1, id2, id3, ...] }
router.put('/admin/:collection/reorder/apply', requireAdmin, async (req, res, next) => {
  try {
    assertCollection(req.params.collection);
    const { order } = req.body || {};
    if (!Array.isArray(order)) return res.status(400).json({ error: 'order must be an array of ids' });
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      for (let i = 0; i < order.length; i++) {
        await client.query('UPDATE content_items SET display_order=$1 WHERE id=$2 AND collection=$3', [i, order[i], req.params.collection]);
      }
      await client.query('COMMIT');
    } catch (e) { await client.query('ROLLBACK'); throw e; } finally { client.release(); }
    await logActivity(req, 'reordered', req.params.collection, null);
    res.json({ ok: true });
  } catch (e) { next(e); }
});

module.exports = router;
