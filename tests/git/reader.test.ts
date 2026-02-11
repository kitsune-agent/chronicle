import { describe, test, expect } from "bun:test";
import { createGitReader } from "../../src/git/reader.ts";

describe("createGitReader", () => {
  test("creates a git instance for a path", () => {
    const git = createGitReader("/tmp");
    expect(git).toBeDefined();
  });

  test("checkIsRepo returns false for non-repo", async () => {
    const git = createGitReader("/tmp");
    const isRepo = await git.checkIsRepo();
    expect(isRepo).toBe(false);
  });
});
