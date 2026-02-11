import { describe, test, expect } from "bun:test";
import { formatMarkdown } from "../../src/output/markdown.ts";
import type { DevlogEntry } from "../../src/ai/types.ts";

function makeEntry(overrides: Partial<DevlogEntry> = {}): DevlogEntry {
  return {
    title: "Devlog: 2026-02-01 to 2026-02-07",
    date: "2026-02-07",
    dateRange: { since: "2026-02-01", until: "2026-02-07" },
    style: "narrative",
    content: "## Authentication\n\nAdded login and signup flows.",
    stats: {
      totalCommits: 5,
      totalFilesChanged: 3,
      totalInsertions: 100,
      totalDeletions: 20,
      authors: ["Alice", "Bob"],
      topFiles: ["src/auth.ts", "src/types.ts"],
    },
    groups: [
      {
        heading: "Authentication",
        type: "feature",
        body: "Added login and signup",
        commits: 3,
        authors: ["Alice"],
      },
    ],
    ...overrides,
  };
}

describe("formatMarkdown", () => {
  test("includes title as h1", () => {
    const result = formatMarkdown(makeEntry());
    expect(result).toContain("# Devlog: 2026-02-01 to 2026-02-07");
  });

  test("includes generation date and style", () => {
    const result = formatMarkdown(makeEntry());
    expect(result).toContain("2026-02-07");
    expect(result).toContain("narrative");
  });

  test("includes stats summary", () => {
    const result = formatMarkdown(makeEntry());
    expect(result).toContain("**5 commits**");
    expect(result).toContain("Alice, Bob");
    expect(result).toContain("+100");
    expect(result).toContain("-20");
    expect(result).toContain("3 files");
  });

  test("includes top files", () => {
    const result = formatMarkdown(makeEntry());
    expect(result).toContain("`src/auth.ts`");
    expect(result).toContain("`src/types.ts`");
  });

  test("includes content body", () => {
    const result = formatMarkdown(makeEntry());
    expect(result).toContain("Added login and signup flows.");
  });
});
