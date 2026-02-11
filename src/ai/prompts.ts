import type { CommitGroup } from "../git/types.ts";
import type { NarrativeStyle, Tone } from "./types.ts";
import type { ChronicleConfig } from "../config.ts";
import { resolveAuthor } from "../config.ts";

export function buildPrompt(
  groups: CommitGroup[],
  config: ChronicleConfig,
  dateRange: { since: string; until: string }
): string {
  const styleInstructions = getStyleInstructions(config.style);
  const toneInstructions = getToneInstructions(config.tone);
  const groupSummaries = groups.map((g) => formatGroupForPrompt(g, config)).join("\n\n");

  return `You are a developer writing a devlog entry. Generate a ${config.style}-style entry for the work done between ${dateRange.since} and ${dateRange.until}.

${styleInstructions}

${toneInstructions}

## Commit Groups

${groupSummaries}

## Instructions

1. Group related work into coherent sections with descriptive headings
2. Use active voice ("Added authentication" not "Authentication was added")
3. Include specific technical details but explain them accessibly
4. Note interesting patterns (multi-day refactors, large changes, etc.)
5. Attribute work to authors when there are multiple contributors
6. Do NOT wrap the output in markdown code fences — just write the content directly

Respond with ONLY the devlog content — no preamble, no explanation.`;
}

function getStyleInstructions(style: NarrativeStyle): string {
  switch (style) {
    case "narrative":
      return `## Style: Narrative Devlog
Write a prose-style devlog that reads like a blog post. Use section headings (##) for major areas of work. Tell the story of what happened — why changes were made, what problems they solved, and how things connect. Make it engaging and informative.`;

    case "changelog":
      return `## Style: Changelog
Write a traditional changelog with better descriptions than typical auto-generated ones. Use categories like Added, Changed, Fixed, Removed. Each entry should be a clear, descriptive bullet point that explains not just what changed but why.`;

    case "standup":
      return `## Style: Standup Update
Write a concise standup-format update. Three sections:
- **Done**: What was completed
- **In Progress**: What's actively being worked on (infer from incomplete work)
- **Up Next**: What logically comes next (infer from the trajectory)
Keep it brief — this should be readable in 30 seconds.`;

    case "executive":
      return `## Style: Executive Summary
Write a high-level summary for non-technical stakeholders. Focus on outcomes and impact, not implementation details. What features were added? What problems were fixed? What's the overall trajectory of the project? Keep technical jargon to a minimum.`;
  }
}

function getToneInstructions(tone: Tone): string {
  switch (tone) {
    case "professional":
      return "## Tone: Professional\nWrite in a clear, professional tone. Informative but not dry.";
    case "casual":
      return "## Tone: Casual\nWrite in a relaxed, casual tone. Like you're telling a friend about what you worked on.";
    case "technical":
      return "## Tone: Technical\nWrite in a precise, technical tone. Include implementation details, architecture decisions, and specific technologies.";
    case "friendly":
      return "## Tone: Friendly\nWrite in a warm, approachable tone. Celebrate wins, acknowledge challenges, and make the reader feel connected to the work.";
  }
}

function formatGroupForPrompt(group: CommitGroup, config: ChronicleConfig): string {
  const authors = [...group.authors].map((a) => resolveAuthor(a, config)).join(", ");
  const files = [...group.filesChanged].slice(0, 10).join(", ");
  const commitList = group.commits
    .map((c) => `  - ${c.hashShort} ${c.message} (${resolveAuthor(c.author, config)})`)
    .join("\n");

  return `### ${group.label}
- **Type:** ${group.type}
- **Authors:** ${authors}
- **Commits:** ${group.commits.length}
- **Files changed:** ${group.filesChanged.size} (${files}${group.filesChanged.size > 10 ? ", ..." : ""})
- **Changes:** +${group.totalInsertions} / -${group.totalDeletions}
- **Time span:** ${group.startDate.toISOString()} to ${group.endDate.toISOString()}
- **Commits:**
${commitList}`;
}

export function buildNoAiSummary(
  groups: CommitGroup[],
  config: ChronicleConfig,
  dateRange: { since: string; until: string }
): string {
  const lines: string[] = [];
  lines.push(`# Devlog: ${dateRange.since} to ${dateRange.until}`);
  lines.push("");

  const allAuthors = new Set<string>();
  let totalCommits = 0;
  let totalInsertions = 0;
  let totalDeletions = 0;
  const allFiles = new Set<string>();

  for (const group of groups) {
    for (const a of group.authors) allAuthors.add(resolveAuthor(a, config));
    totalCommits += group.commits.length;
    totalInsertions += group.totalInsertions;
    totalDeletions += group.totalDeletions;
    for (const f of group.filesChanged) allFiles.add(f);
  }

  if (config.includeStats) {
    lines.push(`**${totalCommits} commits** by ${[...allAuthors].join(", ")} | +${totalInsertions} / -${totalDeletions} across ${allFiles.size} files`);
    lines.push("");
  }

  for (const group of groups) {
    const authors = [...group.authors].map((a) => resolveAuthor(a, config)).join(", ");
    lines.push(`## ${group.label}`);
    lines.push("");
    lines.push(`*${group.commits.length} commits by ${authors} | +${group.totalInsertions} / -${group.totalDeletions}*`);
    lines.push("");

    for (const commit of group.commits) {
      lines.push(`- ${commit.message} (\`${commit.hashShort}\`)`);
    }
    lines.push("");
  }

  return lines.join("\n");
}
