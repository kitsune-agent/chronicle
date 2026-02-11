import type { CommitInfo } from "../git/types.ts";
import { format, eachDayOfInterval, startOfDay } from "date-fns";

export interface TimelineOptions {
  width?: number;
}

export function renderTimeline(
  commits: CommitInfo[],
  options: TimelineOptions = {}
): string {
  if (commits.length === 0) return "No commits found.\n";

  const width = options.width ?? 50;
  const sorted = [...commits].sort((a, b) => a.date.getTime() - b.date.getTime());
  const startDate = startOfDay(sorted[0]!.date);
  const endDate = startOfDay(sorted[sorted.length - 1]!.date);
  const days = eachDayOfInterval({ start: startDate, end: endDate });

  // Count commits per day
  const dayCounts = new Map<string, { count: number; authors: Set<string> }>();
  for (const commit of sorted) {
    const dayKey = format(startOfDay(commit.date), "yyyy-MM-dd");
    if (!dayCounts.has(dayKey)) {
      dayCounts.set(dayKey, { count: 0, authors: new Set() });
    }
    const entry = dayCounts.get(dayKey)!;
    entry.count++;
    entry.authors.add(commit.author);
  }

  const maxCount = Math.max(...[...dayCounts.values()].map((d) => d.count));
  const lines: string[] = [];

  lines.push("┌" + "─".repeat(width + 20) + "┐");
  lines.push("│  PROJECT TIMELINE" + " ".repeat(width + 2) + "│");
  lines.push("│  " + `${sorted.length} commits over ${days.length} days` + " ".repeat(Math.max(0, width - sorted.length.toString().length - days.length.toString().length - 14)) + "│");
  lines.push("├" + "─".repeat(width + 20) + "┤");

  for (const day of days) {
    const dayKey = format(day, "yyyy-MM-dd");
    const dateLabel = format(day, "MMM dd");
    const entry = dayCounts.get(dayKey);

    if (entry) {
      const barLen = Math.max(1, Math.round((entry.count / maxCount) * width));
      const bar = "█".repeat(barLen);
      const countStr = `(${entry.count})`;
      const pad = " ".repeat(Math.max(0, width - barLen - countStr.length + 10));
      lines.push(`│ ${dateLabel}  ${bar}${pad}${countStr} │`);
    } else {
      const pad = " ".repeat(width + 12);
      lines.push(`│ ${dateLabel}  ${pad}│`);
    }
  }

  lines.push("└" + "─".repeat(width + 20) + "┘");

  // Author summary
  const authorCounts = new Map<string, number>();
  for (const commit of sorted) {
    authorCounts.set(commit.author, (authorCounts.get(commit.author) ?? 0) + 1);
  }

  lines.push("");
  lines.push("Contributors:");
  for (const [author, count] of [...authorCounts.entries()].sort((a, b) => b[1] - a[1])) {
    lines.push(`  ${author}: ${count} commits`);
  }

  return lines.join("\n") + "\n";
}
