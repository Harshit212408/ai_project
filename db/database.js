'use strict';

/**
 * db/database.js
 * Pure-JavaScript SQLite via sql.js.
 * We persist the database to disk manually (readFileSync / writeFileSync)
 * after every write so the file survives restarts.
 */

const initSqlJs = require('sql.js');
const fs = require('fs');
const path = require('path');
const cfg = require('../config');

const DB_FILE = path.resolve(cfg.dbPath);

let _db = null;  // sql.js Database instance

/** Initialise (or open) the database and create tables if needed. */
async function init() {
  const SQL = await initSqlJs();

  // Load from disk if it exists, otherwise create fresh
  if (fs.existsSync(DB_FILE)) {
    const data = fs.readFileSync(DB_FILE);
    _db = new SQL.Database(data);
  } else {
    fs.mkdirSync(path.dirname(DB_FILE), { recursive: true });
    _db = new SQL.Database();
  }

  // Create tables
  _db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      full_name   TEXT    NOT NULL,
      email       TEXT    NOT NULL UNIQUE,
      password_hash TEXT  NOT NULL,
      date_of_birth TEXT,
      created_at  TEXT    DEFAULT (datetime('now'))
    );
  `);

  _db.run(`
    CREATE TABLE IF NOT EXISTS diseases (
      id              INTEGER PRIMARY KEY AUTOINCREMENT,
      name            TEXT    NOT NULL UNIQUE,
      description     TEXT    NOT NULL,
      general_advice  TEXT    NOT NULL,
      severity_level  TEXT    DEFAULT 'Moderate'
    );
  `);

  _db.run(`
    CREATE TABLE IF NOT EXISTS predictions (
      id                INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id           INTEGER NOT NULL,
      disease_id        INTEGER,
      symptoms_json     TEXT    NOT NULL,
      predicted_disease TEXT    NOT NULL,
      confidence_score  REAL    NOT NULL,
      created_at        TEXT    DEFAULT (datetime('now')),
      FOREIGN KEY (user_id)    REFERENCES users(id),
      FOREIGN KEY (disease_id) REFERENCES diseases(id)
    );
  `);

  persist();
  return _db;
}

/** Save the current in-memory database back to disk. */
function persist() {
  if (!_db) return;
  const data = _db.export();
  fs.writeFileSync(DB_FILE, Buffer.from(data));
}

/** Return the active database instance (throws if not initialised). */
function getDb() {
  if (!_db) throw new Error('Database not initialised. Call init() first.');
  return _db;
}

/**
 * Run a write statement (INSERT / UPDATE / DELETE).
 * Automatically persists to disk.
 */
function run(sql, params = []) {
  const db = getDb();
  db.run(sql, params);
  persist();
}

/** Return the first matching row as a plain object, or null. */
function get(sql, params = []) {
  const db = getDb();
  const stmt = db.prepare(sql);
  stmt.bind(params);
  if (stmt.step()) {
    const row = stmt.getAsObject();
    stmt.free();
    return row;
  }
  stmt.free();
  return null;
}

/** Return all matching rows as an array of plain objects. */
function all(sql, params = []) {
  const db = getDb();
  const result = db.exec(sql, params);
  if (!result.length) return [];
  const { columns, values } = result[0];
  return values.map(row => {
    const obj = {};
    columns.forEach((col, i) => { obj[col] = row[i]; });
    return obj;
  });
}

/** Return the last inserted row id. */
function lastInsertId() {
  const row = get('SELECT last_insert_rowid() as id');
  return row ? row.id : null;
}

module.exports = { init, getDb, run, get, all, lastInsertId, persist };
