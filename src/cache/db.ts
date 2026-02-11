import { Database } from "bun:sqlite";
import { createHash } from "crypto";
import type { CacheEntry } from "./types.ts";

export class CacheDB {
  private db: Database;

  constructor(dbPath: string) {
    this.db = new Database(dbPath, { create: true });
    this.init();
  }

  private init() {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS entries (
        key TEXT PRIMARY KEY,
        content TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        style TEXT NOT NULL,
        commit_range TEXT NOT NULL
      )
    `);
  }

  get(key: string): CacheEntry | null {
    const row = this.db
      .prepare("SELECT key, content, created_at as createdAt, style, commit_range as commitRange FROM entries WHERE key = ?")
      .get(key) as CacheEntry | undefined;
    return row ?? null;
  }

  set(key: string, content: string, style: string, commitRange: string): void {
    this.db
      .prepare(
        "INSERT OR REPLACE INTO entries (key, content, style, commit_range) VALUES (?, ?, ?, ?)"
      )
      .run(key, content, style, commitRange);
  }

  has(key: string): boolean {
    const row = this.db.prepare("SELECT 1 FROM entries WHERE key = ?").get(key);
    return row !== undefined && row !== null;
  }

  clear(): void {
    this.db.exec("DELETE FROM entries");
  }

  close(): void {
    this.db.close();
  }
}

export function computeCacheKey(
  commitHashes: string[],
  style: string
): string {
  const sorted = [...commitHashes].sort();
  const data = `${sorted.join(",")}:${style}`;
  return createHash("sha256").update(data).digest("hex").substring(0, 16);
}
