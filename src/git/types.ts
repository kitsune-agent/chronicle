export interface CommitInfo {
  hash: string;
  hashShort: string;
  author: string;
  authorEmail: string;
  date: Date;
  message: string;
  body: string;
  filesChanged: number;
  insertions: number;
  deletions: number;
  files: FileChange[];
}

export interface FileChange {
  file: string;
  insertions: number;
  deletions: number;
  binary: boolean;
}

export interface CommitGroup {
  label: string;
  type: GroupType;
  commits: CommitInfo[];
  filesChanged: Set<string>;
  totalInsertions: number;
  totalDeletions: number;
  authors: Set<string>;
  startDate: Date;
  endDate: Date;
}

export type GroupType =
  | "feature"
  | "fix"
  | "refactor"
  | "docs"
  | "test"
  | "chore"
  | "infra"
  | "style"
  | "perf"
  | "unknown";

export interface PRInfo {
  number: number;
  title: string;
  body: string;
  author: string;
  state: string;
  mergedAt: string | null;
  commits: number;
  additions: number;
  deletions: number;
  changedFiles: number;
  labels: string[];
  url: string;
}
