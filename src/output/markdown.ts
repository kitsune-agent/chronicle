import type { DevlogEntry } from "../ai/types.ts";

export function formatMarkdown(entry: DevlogEntry): string {
  const lines: string[] = [];

  lines.push(`# ${entry.title}`);
  lines.push("");
  lines.push(`*Generated on ${entry.date} | Style: ${entry.style}*`);
  lines.push("");

  if (entry.stats.totalCommits > 0) {
    lines.push("---");
    lines.push("");
    lines.push(`**${entry.stats.totalCommits} commits** by ${entry.stats.authors.join(", ")} | **+${entry.stats.totalInsertions}** / **-${entry.stats.totalDeletions}** across **${entry.stats.totalFilesChanged} files**`);
    lines.push("");

    if (entry.stats.topFiles.length > 0) {
      lines.push(`Most active files: ${entry.stats.topFiles.map((f) => `\`${f}\``).join(", ")}`);
      lines.push("");
    }

    lines.push("---");
    lines.push("");
  }

  lines.push(entry.content);
  lines.push("");

  return lines.join("\n");
}
