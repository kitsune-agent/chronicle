import { describe, test, expect } from "bun:test";
import { loadConfig, resolveAuthor, DEFAULT_CONFIG } from "../../src/config.ts";
import { formatJSON } from "../../src/output/json.ts";
import { formatText } from "../../src/output/text.ts";
import type { DevlogEntry } from "../../src/ai/types.ts";

function makeEntry(): DevlogEntry {
  return {
    title: "Devlog: 2026-02-01 to 2026-02-07",
    date: "2026-02-07",
    dateRange: { since: "2026-02-01", until: "2026-02-07" },
    style: "narrative",
    content: "## Authentication\n\nAdded login flows.",
    stats: {
      totalCommits: 5,
      totalFilesChanged: 3,
      totalInsertions: 100,
      totalDeletions: 20,
      authors: ["Alice"],
      topFiles: ["src/auth.ts"],
    },
    groups: [
      {
        heading: "Auth",
        type: "feature",
        body: "Login",
        commits: 5,
        authors: ["Alice"],
      },
    ],
  };
}

describe("config", () => {
  test("loadConfig returns defaults for missing config", () => {
    const config = loadConfig("/nonexistent/path");
    expect(config.style).toBe("narrative");
    expect(config.model).toContain("claude");
    expect(config.maxCommitsPerEntry).toBe(50);
  });

  test("resolveAuthor returns alias when present", () => {
    const config = {
      ...DEFAULT_CONFIG,
      authors: { aliases: { "kitsune-agent": "Kitsune 🦊" } },
    };
    expect(resolveAuthor("kitsune-agent", config)).toBe("Kitsune 🦊");
  });

  test("resolveAuthor returns original name when no alias", () => {
    expect(resolveAuthor("someauthor", DEFAULT_CONFIG)).toBe("someauthor");
  });
});

describe("formatJSON", () => {
  test("produces valid JSON", () => {
    const result = formatJSON(makeEntry());
    const parsed = JSON.parse(result);
    expect(parsed.title).toBe("Devlog: 2026-02-01 to 2026-02-07");
    expect(parsed.stats.totalCommits).toBe(5);
  });
});

describe("formatText", () => {
  test("produces plain text without markdown", () => {
    const result = formatText(makeEntry());
    expect(result).toContain("DEVLOG:");
    expect(result).toContain("Commits: 5");
    expect(result).not.toContain("**");
  });

  test("includes change stats", () => {
    const result = formatText(makeEntry());
    expect(result).toContain("+100");
    expect(result).toContain("-20");
  });
});
