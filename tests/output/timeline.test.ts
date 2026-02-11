import { describe, test, expect } from "bun:test";
import { renderTimeline } from "../../src/output/timeline.ts";
import type { CommitInfo } from "../../src/git/types.ts";

function makeCommit(date: string, author = "testauthor"): CommitInfo {
  return {
    hash: "abc1234567890",
    hashShort: "abc1234",
    author,
    authorEmail: "test@example.com",
    date: new Date(date),
    message: "test commit",
    body: "",
    filesChanged: 1,
    insertions: 10,
    deletions: 5,
    files: [{ file: "src/index.ts", insertions: 10, deletions: 5, binary: false }],
  };
}

describe("renderTimeline", () => {
  test("returns message for empty commits", () => {
    const result = renderTimeline([]);
    expect(result).toContain("No commits found");
  });

  test("renders single commit", () => {
    const result = renderTimeline([makeCommit("2026-02-01T10:00:00Z")]);
    expect(result).toContain("Feb 01");
    expect(result).toContain("█");
    expect(result).toContain("1 commits");
  });

  test("renders multiple days", () => {
    const commits = [
      makeCommit("2026-02-01T10:00:00Z"),
      makeCommit("2026-02-02T10:00:00Z"),
      makeCommit("2026-02-02T11:00:00Z"),
    ];
    const result = renderTimeline(commits);
    expect(result).toContain("Feb 01");
    expect(result).toContain("Feb 02");
    expect(result).toContain("3 commits");
  });

  test("shows contributor summary", () => {
    const commits = [
      makeCommit("2026-02-01T10:00:00Z", "alice"),
      makeCommit("2026-02-01T11:00:00Z", "bob"),
      makeCommit("2026-02-01T12:00:00Z", "alice"),
    ];
    const result = renderTimeline(commits);
    expect(result).toContain("Contributors:");
    expect(result).toContain("alice: 2 commits");
    expect(result).toContain("bob: 1 commits");
  });

  test("respects custom width", () => {
    const result = renderTimeline([makeCommit("2026-02-01T10:00:00Z")], { width: 30 });
    expect(result).toContain("█");
  });
});
