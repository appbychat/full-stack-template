// SQLite-backed Store. This is the DEFAULT implementation: it needs no external
// services and no env vars, so the app runs the moment you `npm run dev`.
//
// Data lives in a single file (env.sqlitePath, default ./data/app.db). The dir
// is created on init. The file is gitignored — it's runtime state, not source.
//
// better-sqlite3 is synchronous; we wrap returns in resolved Promises to satisfy
// the async Store interface (so swapping to the async Supabase driver needs no
// changes at the call sites).
import Database from "better-sqlite3";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { randomUUID } from "node:crypto";
import type { Item, NewItem, Store } from "./types.js";

export function createSqliteStore(path: string): Store {
  // Ensure the parent directory exists before opening the file.
  mkdirSync(dirname(path), { recursive: true });
  const db = new Database(path);
  // WAL = better concurrency + durability for a small server. Fine to keep.
  db.pragma("journal_mode = WAL");

  return {
    driver: "sqlite",

    async init() {
      // Idempotent schema. Add columns/tables here as the app grows; for bigger
      // schema changes prefer a real migration step.
      db.exec(`
        CREATE TABLE IF NOT EXISTS items (
          id         TEXT PRIMARY KEY,
          title      TEXT NOT NULL,
          done       INTEGER NOT NULL DEFAULT 0,
          created_at TEXT NOT NULL
        );
      `);
    },

    async listItems(): Promise<Item[]> {
      const rows = db
        .prepare(`SELECT id, title, done, created_at FROM items ORDER BY created_at DESC`)
        .all() as Array<{ id: string; title: string; done: number; created_at: string }>;
      return rows.map((r) => ({ ...r, done: Boolean(r.done) }));
    },

    async createItem(input: NewItem): Promise<Item> {
      const item: Item = {
        id: randomUUID(),
        title: input.title,
        done: input.done ?? false,
        created_at: new Date().toISOString(),
      };
      db.prepare(
        `INSERT INTO items (id, title, done, created_at) VALUES (?, ?, ?, ?)`
      ).run(item.id, item.title, item.done ? 1 : 0, item.created_at);
      return item;
    },

    async toggleItem(id: string): Promise<Item | null> {
      const row = db
        .prepare(`SELECT id, title, done, created_at FROM items WHERE id = ?`)
        .get(id) as { id: string; title: string; done: number; created_at: string } | undefined;
      if (!row) return null;
      const next = row.done ? 0 : 1;
      db.prepare(`UPDATE items SET done = ? WHERE id = ?`).run(next, id);
      return { ...row, done: Boolean(next) };
    },

    async deleteItem(id: string): Promise<boolean> {
      const info = db.prepare(`DELETE FROM items WHERE id = ?`).run(id);
      return info.changes > 0;
    },
  };
}
