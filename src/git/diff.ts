import type { CommitInfo, CommitGroup, GroupType } from "./types.ts";

const CONVENTIONAL_TYPES: Record<string, GroupType> = {
  feat: "feature",
  feature: "feature",
  fix: "fix",
  bugfix: "fix",
  refactor: "refactor",
  docs: "docs",
  doc: "docs",
  test: "test",
  tests: "test",
  chore: "chore",
  ci: "infra",
  build: "infra",
  infra: "infra",
  style: "style",
  perf: "perf",
};

const TIME_PROXIMITY_MS = 30 * 60 * 1000; // 30 minutes

export function parseConventionalType(message: string): GroupType {
  const match = message.match(/^(\w+)(?:\(.+?\))?[!:]?\s*:/);
  if (match) {
    const type = match[1]!.toLowerCase();
    if (type in CONVENTIONAL_TYPES) {
      return CONVENTIONAL_TYPES[type]!;
    }
  }
  return inferTypeFromMessage(message);
}

function inferTypeFromMessage(message: string): GroupType {
  const lower = message.toLowerCase();
  if (lower.includes("fix") || lower.includes("bug") || lower.includes("patch")) return "fix";
  if (lower.includes("add") || lower.includes("feat") || lower.includes("new") || lower.includes("implement")) return "feature";
  if (lower.includes("refactor") || lower.includes("restructure") || lower.includes("reorganize")) return "refactor";
  if (lower.includes("doc") || lower.includes("readme")) return "docs";
  if (lower.includes("test")) return "test";
  if (lower.includes("ci") || lower.includes("deploy") || lower.includes("docker") || lower.includes("pipeline")) return "infra";
  if (lower.includes("style") || lower.includes("format") || lower.includes("lint")) return "style";
  if (lower.includes("perf") || lower.includes("optim") || lower.includes("speed")) return "perf";
  return "unknown";
}

export function groupCommits(commits: CommitInfo[]): CommitGroup[] {
  if (commits.length === 0) return [];

  // Sort by date ascending
  const sorted = [...commits].sort((a, b) => a.date.getTime() - b.date.getTime());

  // First pass: group by conventional type
  const typeGroups = new Map<GroupType, CommitInfo[]>();
  for (const commit of sorted) {
    const type = parseConventionalType(commit.message);
    if (!typeGroups.has(type)) typeGroups.set(type, []);
    typeGroups.get(type)!.push(commit);
  }

  // Second pass: within each type, sub-group by time proximity and file overlap
  const groups: CommitGroup[] = [];

  for (const [type, typeCommits] of typeGroups) {
    const subgroups = groupByProximity(typeCommits);
    for (const sub of subgroups) {
      groups.push(buildGroup(sub, type));
    }
  }

  // Sort groups by start date
  groups.sort((a, b) => a.startDate.getTime() - b.startDate.getTime());
  return groups;
}

function groupByProximity(commits: CommitInfo[]): CommitInfo[][] {
  if (commits.length === 0) return [];

  const result: CommitInfo[][] = [];
  let current: CommitInfo[] = [commits[0]!];

  for (let i = 1; i < commits.length; i++) {
    const prev = commits[i - 1]!;
    const curr = commits[i]!;
    const timeDiff = curr.date.getTime() - prev.date.getTime();
    const hasFileOverlap = getFileOverlap(prev, curr) > 0;

    if (timeDiff <= TIME_PROXIMITY_MS || hasFileOverlap) {
      current.push(curr);
    } else {
      result.push(current);
      current = [curr];
    }
  }
  result.push(current);
  return result;
}

function getFileOverlap(a: CommitInfo, b: CommitInfo): number {
  const filesA = new Set(a.files.map((f) => f.file));
  return b.files.filter((f) => filesA.has(f.file)).length;
}

function buildGroup(commits: CommitInfo[], type: GroupType): CommitGroup {
  const filesChanged = new Set<string>();
  const authors = new Set<string>();
  let totalInsertions = 0;
  let totalDeletions = 0;

  for (const c of commits) {
    for (const f of c.files) filesChanged.add(f.file);
    authors.add(c.author);
    totalInsertions += c.insertions;
    totalDeletions += c.deletions;
  }

  const label = generateLabel(commits, type);

  return {
    label,
    type,
    commits,
    filesChanged,
    totalInsertions,
    totalDeletions,
    authors,
    startDate: commits[0]!.date,
    endDate: commits[commits.length - 1]!.date,
  };
}

function generateLabel(commits: CommitInfo[], type: GroupType): string {
  if (commits.length === 1) {
    return cleanMessage(commits[0]!.message);
  }

  // Try to find a common directory
  const allFiles = commits.flatMap((c) => c.files.map((f) => f.file));
  const commonDir = findCommonDirectory(allFiles);

  const typeLabel = {
    feature: "New Feature",
    fix: "Bug Fix",
    refactor: "Refactoring",
    docs: "Documentation",
    test: "Testing",
    chore: "Maintenance",
    infra: "Infrastructure",
    style: "Styling",
    perf: "Performance",
    unknown: "Changes",
  }[type];

  if (commonDir && commonDir !== ".") {
    return `${typeLabel} in ${commonDir}`;
  }

  return `${typeLabel}: ${cleanMessage(commits[0]!.message)}`;
}

function cleanMessage(message: string): string {
  // Strip conventional commit prefix
  return message.replace(/^\w+(?:\(.+?\))?[!:]?\s*:\s*/, "").trim();
}

function findCommonDirectory(files: string[]): string | null {
  if (files.length === 0) return null;

  const dirs = files.map((f) => {
    const parts = f.split("/");
    return parts.length > 1 ? parts.slice(0, -1).join("/") : ".";
  });

  if (dirs.length === 0) return null;

  let common = dirs[0]!;
  for (const dir of dirs) {
    while (!dir.startsWith(common)) {
      const parts = common.split("/");
      parts.pop();
      common = parts.join("/") || ".";
    }
  }

  return common || null;
}
