import { describe, test, expect } from "bun:test";
import { buildPrompt, buildNoAiSummary } from "../../src/ai/prompts.ts";
import { DEFAULT_CONFIG } from "../../src/config.ts";
import type { CommitGroup } from "../../src/git/types.ts";

function makeGroup(overrides: Partial<CommitGroup> = {}): CommitGroup {
  return {
    label: "Test Feature",
    type: "feature",
    commits: [
      {
        hash: "abc1234567890",
        hashShort: "abc1234",
        author: "testauthor",
        authorEmail: "test@example.com",
        date: new Date("2026-02-01T10:00:00Z"),
        message: "feat: add login",
        body: "",
        filesChanged: 2,
        insertions: 50,
        deletions: 10,
        files: [
          { file: "src/auth.ts", insertions: 30, deletions: 5, binary: false },
          { file: "src/types.ts", insertions: 20, deletions: 5, binary: false },
        ],
      },
    ],
    filesChanged: new Set(["src/auth.ts", "src/types.ts"]),
    totalInsertions: 50,
    totalDeletions: 10,
    authors: new Set(["testauthor"]),
    startDate: new Date("2026-02-01T10:00:00Z"),
    endDate: new Date("2026-02-01T10:00:00Z"),
    ...overrides,
  };
}

describe("buildPrompt", () => {
  const dateRange = { since: "2026-02-01", until: "2026-02-07" };

  test("includes style instructions for narrative", () => {
    const config = { ...DEFAULT_CONFIG, style: "narrative" as const };
    const prompt = buildPrompt([makeGroup()], config, dateRange);
    expect(prompt).toContain("Narrative Devlog");
    expect(prompt).toContain("prose-style");
  });

  test("includes style instructions for changelog", () => {
    const config = { ...DEFAULT_CONFIG, style: "changelog" as const };
    const prompt = buildPrompt([makeGroup()], config, dateRange);
    expect(prompt).toContain("Changelog");
    expect(prompt).toContain("Added, Changed, Fixed");
  });

  test("includes style instructions for standup", () => {
    const config = { ...DEFAULT_CONFIG, style: "standup" as const };
    const prompt = buildPrompt([makeGroup()], config, dateRange);
    expect(prompt).toContain("Standup");
    expect(prompt).toContain("Done");
  });

  test("includes style instructions for executive", () => {
    const config = { ...DEFAULT_CONFIG, style: "executive" as const };
    const prompt = buildPrompt([makeGroup()], config, dateRange);
    expect(prompt).toContain("Executive Summary");
    expect(prompt).toContain("non-technical");
  });

  test("includes commit details in prompt", () => {
    const prompt = buildPrompt([makeGroup()], DEFAULT_CONFIG, dateRange);
    expect(prompt).toContain("abc1234");
    expect(prompt).toContain("feat: add login");
    expect(prompt).toContain("testauthor");
  });

  test("includes date range", () => {
    const prompt = buildPrompt([makeGroup()], DEFAULT_CONFIG, dateRange);
    expect(prompt).toContain("2026-02-01");
    expect(prompt).toContain("2026-02-07");
  });

  test("resolves author aliases", () => {
    const config = {
      ...DEFAULT_CONFIG,
      authors: { aliases: { testauthor: "Test User" } },
    };
    const prompt = buildPrompt([makeGroup()], config, dateRange);
    expect(prompt).toContain("Test User");
  });
});

describe("buildNoAiSummary", () => {
  const dateRange = { since: "2026-02-01", until: "2026-02-07" };

  test("generates valid markdown", () => {
    const summary = buildNoAiSummary([makeGroup()], DEFAULT_CONFIG, dateRange);
    expect(summary).toContain("# Devlog:");
    expect(summary).toContain("## Test Feature");
  });

  test("includes stats when enabled", () => {
    const summary = buildNoAiSummary([makeGroup()], DEFAULT_CONFIG, dateRange);
    expect(summary).toContain("1 commits");
    expect(summary).toContain("+50");
    expect(summary).toContain("-10");
  });

  test("includes commit hashes", () => {
    const summary = buildNoAiSummary([makeGroup()], DEFAULT_CONFIG, dateRange);
    expect(summary).toContain("abc1234");
  });
});
