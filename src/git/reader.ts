import simpleGit, { type SimpleGit, type LogResult } from "simple-git";
import type { CommitInfo, FileChange, PRInfo } from "./types.ts";

export interface ReadOptions {
  since?: string;
  until?: string;
  branch?: string;
  maxCount?: number;
  repo?: string;
}

export function createGitReader(repoPath: string): SimpleGit {
  return simpleGit(repoPath);
}

export async function readCommits(
  git: SimpleGit,
  options: ReadOptions = {}
): Promise<CommitInfo[]> {
  const logOptions: Record<string, string | number | undefined> = {
    "--stat": undefined as undefined,
    "--stat-width": 1000,
  };

  if (options.since) logOptions["--since"] = options.since;
  if (options.until) logOptions["--until"] = options.until;
  if (options.maxCount) logOptions["--max-count"] = options.maxCount;

  if (options.branch) {
    const log: LogResult = await git.log({ ...logOptions, from: options.branch });
    return log.all.map(parseLogEntry);
  }

  const log: LogResult = await git.log(logOptions);
  return log.all.map(parseLogEntry);
}

function parseLogEntry(entry: any): CommitInfo {
  const files = parseStatLine(entry.diff?.files ?? []);
  const insertions = entry.diff?.insertions ?? files.reduce((sum: number, f: FileChange) => sum + f.insertions, 0);
  const deletions = entry.diff?.deletions ?? files.reduce((sum: number, f: FileChange) => sum + f.deletions, 0);

  return {
    hash: entry.hash,
    hashShort: entry.hash.substring(0, 7),
    author: entry.author_name,
    authorEmail: entry.author_email,
    date: new Date(entry.date),
    message: entry.message,
    body: entry.body ?? "",
    filesChanged: files.length,
    insertions,
    deletions,
    files,
  };
}

function parseStatLine(files: any[]): FileChange[] {
  return files.map((f: any) => ({
    file: f.file,
    insertions: f.insertions ? Number(f.insertions) : 0,
    deletions: f.deletions ? Number(f.deletions) : 0,
    binary: f.binary ?? false,
  }));
}

export async function readPRInfo(prNumber: number): Promise<PRInfo | null> {
  try {
    const proc = Bun.spawn(
      ["gh", "pr", "view", String(prNumber), "--json", "number,title,body,author,state,mergedAt,commits,additions,deletions,changedFiles,labels,url"],
      { stdout: "pipe", stderr: "pipe" }
    );
    const text = await new Response(proc.stdout).text();
    await proc.exited;

    if (proc.exitCode !== 0) return null;

    const data = JSON.parse(text);
    return {
      number: data.number,
      title: data.title,
      body: data.body ?? "",
      author: data.author?.login ?? "unknown",
      state: data.state,
      mergedAt: data.mergedAt,
      commits: data.commits,
      additions: data.additions,
      deletions: data.deletions,
      changedFiles: data.changedFiles,
      labels: (data.labels ?? []).map((l: any) => l.name),
      url: data.url,
    };
  } catch {
    return null;
  }
}
