-- Mohamed Tarek Salem portfolio — PostgreSQL schema
-- Run once against your database: psql "$DATABASE_URL" -f schema.sql

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Admin account(s). Password is ALWAYS stored hashed (bcrypt), never plaintext.
CREATE TABLE IF NOT EXISTS admin_users (
  id SERIAL PRIMARY KEY,
  username TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- One generic, flexible table holds every content type in the portfolio:
-- experience, companies/positions, certifications, licenses, skills,
-- projects, analytics_projects, dashboards, dashboard_aspects,
-- dashboard_kpis, dashboard_insights, datasets, education, achievements,
-- contact_links. The "collection" column is the type; "data" holds that
-- record's actual fields as JSON so new fields never require a migration.
-- "parent_id" links child records (e.g. a KPI to its dashboard, or a
-- position to its company) without needing a separate table per relation.
CREATE TABLE IF NOT EXISTS content_items (
  id SERIAL PRIMARY KEY,
  collection TEXT NOT NULL,
  parent_id INTEGER REFERENCES content_items(id) ON DELETE CASCADE,
  data JSONB NOT NULL DEFAULT '{}'::jsonb,
  published BOOLEAN NOT NULL DEFAULT true,
  featured BOOLEAN NOT NULL DEFAULT false,
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_content_items_collection ON content_items(collection);
CREATE INDEX IF NOT EXISTS idx_content_items_parent ON content_items(parent_id);

-- Single-row-per-key site-wide settings: website title, meta description,
-- profile info, CV URL, section visibility, etc.
CREATE TABLE IF NOT EXISTS website_settings (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Every admin write is recorded here for accountability.
CREATE TABLE IF NOT EXISTS activity_log (
  id SERIAL PRIMARY KEY,
  admin_username TEXT NOT NULL,
  action TEXT NOT NULL,           -- created / updated / deleted / published / unpublished / login / logout
  collection TEXT,
  item_id INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Session table is created automatically by connect-pg-simple on first run,
-- but it can also be created up front — see node_modules/connect-pg-simple/table.sql.

CREATE OR REPLACE FUNCTION set_updated_at() RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_content_items_updated_at ON content_items;
CREATE TRIGGER trg_content_items_updated_at
BEFORE UPDATE ON content_items
FOR EACH ROW EXECUTE FUNCTION set_updated_at();
