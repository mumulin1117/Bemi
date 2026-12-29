import { DatabaseSync } from 'node:sqlite'
import { mkdirSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { createHash, randomBytes } from 'node:crypto'

process.umask(0o077)
export const directory = process.env.BEMI_HOME || join(homedir(), '.bemi')
mkdirSync(directory, { recursive: true, mode: 0o700 })
export const db = new DatabaseSync(join(directory, 'bemi.sqlite'))
db.exec(`
PRAGMA journal_mode=WAL;
PRAGMA foreign_keys=ON;
PRAGMA busy_timeout=5000;
CREATE TABLE IF NOT EXISTS users (
 id TEXT PRIMARY KEY,email TEXT UNIQUE,apple TEXT UNIQUE,name TEXT DEFAULT '',bio TEXT DEFAULT '',avatar TEXT DEFAULT '',
 scope TEXT NOT NULL DEFAULT 'normal',seed INTEGER DEFAULT 0,disabled INTEGER DEFAULT 0,
 prefs TEXT DEFAULT '{}',effect TEXT DEFAULT 'original',until INTEGER DEFAULT 0
);
CREATE TABLE IF NOT EXISTS consent (uid TEXT REFERENCES users ON DELETE CASCADE,version TEXT,at INTEGER, PRIMARY KEY(uid,version));
CREATE TABLE IF NOT EXISTS sessions (hash TEXT PRIMARY KEY,uid TEXT REFERENCES users ON DELETE CASCADE,expires INTEGER);
CREATE TABLE IF NOT EXISTS challenges (email TEXT PRIMARY KEY,mode TEXT,hash TEXT,deadline INTEGER,tries INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS rooms (id TEXT PRIMARY KEY,scope TEXT,owner TEXT REFERENCES users ON DELETE CASCADE,code TEXT UNIQUE,name TEXT,about TEXT,num INTEGER,offline INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS members (room TEXT REFERENCES rooms ON DELETE CASCADE,uid TEXT REFERENCES users ON DELETE CASCADE,PRIMARY KEY(room,uid));
CREATE TABLE IF NOT EXISTS relations (src TEXT REFERENCES users ON DELETE CASCADE,dst TEXT REFERENCES users ON DELETE CASCADE,kind TEXT, PRIMARY KEY(src,dst,kind));
CREATE TABLE IF NOT EXISTS messages (seq INTEGER PRIMARY KEY AUTOINCREMENT,id TEXT,src TEXT REFERENCES users ON DELETE CASCADE,dst TEXT REFERENCES users ON DELETE CASCADE,kind TEXT,body TEXT,at INTEGER,seen INTEGER DEFAULT 0, UNIQUE(src,id));
CREATE INDEX IF NOT EXISTS inbox ON messages(dst,src,seq);
CREATE TABLE IF NOT EXISTS reports (id TEXT PRIMARY KEY,src TEXT,target TEXT,reason TEXT,body TEXT,at INTEGER);
CREATE TABLE IF NOT EXISTS ledger (ref TEXT PRIMARY KEY,uid TEXT,kind TEXT,amount INTEGER,at INTEGER);
CREATE TABLE IF NOT EXISTS passes(uid TEXT REFERENCES users ON DELETE CASCADE,effect TEXT,until INTEGER,PRIMARY KEY(uid,effect));
`)
export const one = (sql, ...args) => db.prepare(sql).get(...args)
export const all = (sql, ...args) => db.prepare(sql).all(...args)
export const run = (sql, ...args) => db.prepare(sql).run(...args)
export const digest = (s) => createHash('sha256').update(s).digest('hex')
export const random = () => randomBytes(32).toString('hex')
export function requireThat(condition, code = 'invalid', status = 400) {
  if (!condition) throw Object.assign(new Error(code), { status })
}
export function field(value, max, min = 1) {
  requireThat(typeof value === 'string' && value.trim().length >= min && value.trim().length <= max)
  return value.trim()
}
export function atomic(fn) {
  db.exec('BEGIN IMMEDIATE')
  try {
    const value = fn()
    db.exec('COMMIT')
    return value
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
}
export function publicRooms(scope) {
  for (let num = 70; num <= 74; num++) {
    run(
      'INSERT OR IGNORE INTO rooms(id,scope,name,num,about) VALUES(?,?,?,?,?)',
      scope + '-' + num,
      scope,
      'Open Air',
      num,
      ''
    )
  }
}
publicRooms('normal')
