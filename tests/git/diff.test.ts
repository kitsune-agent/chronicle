import { describe, test, expect } from "bun:test";
import { parseConventionalType, groupCommits } from "../../src/git/diff.ts";
import type { CommitInfo } from "../../src/git/types.ts";

function makeCommit(overrides: Partial<CommitInfo> = {}): CommitInfo {
  return {
    hash: "abc1234567890",
    hashShort: "abc1234",
    author: "testauthor",
    authorEmail: "test@example.com",
    date: new Date("2026-02-01T10:00:00Z"),
    message: "test commit",
    body: "",
    filesChanged: 1,
    insertions: 10,
    deletions: 5,
    files: [{ file: "src/index.ts", insertions: 10, deletions: 5, binary: false }],
    ...overrides,
  };
}

describe("parseConventionalType", () => {
  test("parses feat prefix", () => {
    expect(parseConventionalType("feat: add login")).toBe("feature");
  });

  test("parses fix prefix", () => {
    expect(parseConventionalType("fix: resolve crash")).toBe("fix");
  });

  test("parses scoped conventional commits", () => {
    expect(parseConventionalType("feat(auth): add login")).toBe("feature");
  });

  test("parses refactor prefix", () => {
    expect(parseConventionalType("refactor: reorganize modules")).toBe("refactor");
  });

  test("parses docs prefix", () => {
    expect(parseConventionalType("docs: update README")).toBe("docs");
  });

  test("parses ci prefix as infra", () => {
    expect(parseConventionalType("ci: add GitHub Actions")).toBe("infra");
  });

  test("infers type from message when no prefix", () => {
    expect(parseConventionalType("Fix the login bug")).toBe("fix");
    expect(parseConventionalType("Add new feature")).toBe("feature");
    expect(parseConventionalType("Update documentation")).toBe("docs");
  });

  test("returns unknown for ambiguous messages", () => {
    expect(parseConventionalType("initial commit")).toBe("unknown");
  });
});

describe("groupCommits", () => {
  test("returns empty array for no commits", () => {
    expect(groupCommits([])).toEqual([]);
  });

  test("groups single commit into single group", () => {
    const commits = [makeCommit()];
    const groups = groupCommits(commits);
    expect(groups).toHaveLength(1);
    expect(groups[0]!.commits).toHaveLength(1);
  });

  test("groups commits of same type close in time together", () => {
    const commits = [
      makeCommit({
        hash: "aaa",
        message: "feat: add login",
        date: new Date("2026-02-01T10:00:00Z"),
        files: [{ file: "src/auth.ts", insertions: 10, deletions: 0, binary: false }],
      }),
      makeCommit({
        hash: "bbb",
        message: "feat: add signup",
        date: new Date("2026-02-01T10:15:00Z"),
        files: [{ file: "src/auth.ts", insertions: 20, deletions: 0, binary: false }],
      }),
    ];
    const groups = groupCommits(commits);
    expect(groups).toHaveLength(1);
    expect(groups[0]!.commits).toHaveLength(2);
    expect(groups[0]!.type).toBe("feature");
  });

  test("separates commits of different types", () => {
    const commits = [
      makeCommit({
        hash: "aaa",
        message: "feat: add login",
        date: new Date("2026-02-01T10:00:00Z"),
      }),
      makeCommit({
        hash: "bbb",
        message: "fix: resolve crash",
        date: new Date("2026-02-01T10:05:00Z"),
      }),
    ];
    const groups = groupCommits(commits);
    expect(groups).toHaveLength(2);
  });

  test("separates distant commits of same type", () => {
    const commits = [
      makeCommit({
        hash: "aaa",
        message: "feat: add login",
        date: new Date("2026-02-01T10:00:00Z"),
        files: [{ file: "src/login.ts", insertions: 10, deletions: 0, binary: false }],
      }),
      makeCommit({
        hash: "bbb",
        message: "feat: add signup",
        date: new Date("2026-02-01T14:00:00Z"),
        files: [{ file: "src/signup.ts", insertions: 20, deletions: 0, binary: false }],
      }),
    ];
    const groups = groupCommits(commits);
    expect(groups).toHaveLength(2);
  });

  test("computes correct stats for groups", () => {
    const commits = [
      makeCommit({
        hash: "aaa",
        message: "feat: add login",
        insertions: 50,
        deletions: 10,
        files: [
          { file: "src/auth.ts", insertions: 30, deletions: 5, binary: false },
          { file: "src/types.ts", insertions: 20, deletions: 5, binary: false },
        ],
      }),
    ];
    const groups = groupCommits(commits);
    expect(groups[0]!.totalInsertions).toBe(50);
    expect(groups[0]!.totalDeletions).toBe(10);
    expect(groups[0]!.filesChanged.size).toBe(2);
    expect(groups[0]!.authors.has("testauthor")).toBe(true);
  });
});
