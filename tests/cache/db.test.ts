import { describe, test, expect, beforeEach, afterEach } from "bun:test";
import { CacheDB, computeCacheKey } from "../../src/cache/db.ts";
import { unlinkSync, existsSync } from "fs";

const TEST_DB = "/tmp/chronicle-test-cache.db";

describe("CacheDB", () => {
  let cache: CacheDB;

  beforeEach(() => {
    if (existsSync(TEST_DB)) unlinkSync(TEST_DB);
    cache = new CacheDB(TEST_DB);
  });

  afterEach(() => {
    cache.close();
    if (existsSync(TEST_DB)) unlinkSync(TEST_DB);
  });

  test("returns null for missing key", () => {
    expect(cache.get("nonexistent")).toBeNull();
  });

  test("stores and retrieves entries", () => {
    cache.set("key1", "content here", "narrative", "abc..def");
    const entry = cache.get("key1");
    expect(entry).not.toBeNull();
    expect(entry!.content).toBe("content here");
    expect(entry!.style).toBe("narrative");
    expect(entry!.commitRange).toBe("abc..def");
  });

  test("has() returns correct results", () => {
    expect(cache.has("key1")).toBe(false);
    cache.set("key1", "content", "narrative", "abc..def");
    expect(cache.has("key1")).toBe(true);
  });

  test("overwrites existing entries", () => {
    cache.set("key1", "old content", "narrative", "abc..def");
    cache.set("key1", "new content", "changelog", "abc..ghi");
    const entry = cache.get("key1");
    expect(entry!.content).toBe("new content");
    expect(entry!.style).toBe("changelog");
  });

  test("clear removes all entries", () => {
    cache.set("key1", "content1", "narrative", "a..b");
    cache.set("key2", "content2", "narrative", "c..d");
    cache.clear();
    expect(cache.has("key1")).toBe(false);
    expect(cache.has("key2")).toBe(false);
  });
});

describe("computeCacheKey", () => {
  test("returns consistent key for same inputs", () => {
    const key1 = computeCacheKey(["abc", "def"], "narrative");
    const key2 = computeCacheKey(["abc", "def"], "narrative");
    expect(key1).toBe(key2);
  });

  test("returns same key regardless of order", () => {
    const key1 = computeCacheKey(["abc", "def"], "narrative");
    const key2 = computeCacheKey(["def", "abc"], "narrative");
    expect(key1).toBe(key2);
  });

  test("returns different key for different styles", () => {
    const key1 = computeCacheKey(["abc"], "narrative");
    const key2 = computeCacheKey(["abc"], "changelog");
    expect(key1).not.toBe(key2);
  });

  test("returns 16-char hex string", () => {
    const key = computeCacheKey(["abc"], "narrative");
    expect(key).toHaveLength(16);
    expect(key).toMatch(/^[0-9a-f]+$/);
  });
});
