import type { DevlogEntry } from "../ai/types.ts";

export function formatText(entry: DevlogEntry): string {
  const lines: string[] = [];

  lines.push(entry.title.toUpperCase());
  lines.push("=".repeat(entry.title.length));
  lines.push("");
  lines.push(`Generated: ${entry.date} | Style: ${entry.style}`);
  lines.push(`Commits: ${entry.stats.totalCommits} | Authors: ${entry.stats.authors.join(", ")}`);
  lines.push(`Changes: +${entry.stats.totalInsertions} / -${entry.stats.totalDeletions} across ${entry.stats.totalFilesChanged} files`);
  lines.push("");
  lines.push("-".repeat(60));
  lines.push("");

  // Strip markdown formatting for plain text
  const plainContent = entry.content
    .replace(/^#{1,6}\s+/gm, "")      // Remove headings
    .replace(/\*\*(.+?)\*\*/g, "$1")   // Remove bold
    .replace(/\*(.+?)\*/g, "$1")       // Remove italic
    .replace(/`(.+?)`/g, "$1")         // Remove code
    .replace(/^\s*[-*]\s+/gm, "  - "); // Normalize list items

  lines.push(plainContent);
  lines.push("");

  return lines.join("\n");
}
