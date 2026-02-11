import Anthropic from "@anthropic-ai/sdk";
import type { CommitGroup } from "../git/types.ts";
import type { ChronicleConfig } from "../config.ts";
import type { DevlogEntry, DevlogSection } from "./types.ts";
import { buildPrompt, buildNoAiSummary } from "./prompts.ts";
import { resolveAuthor } from "../config.ts";

export async function generateNarrative(
  groups: CommitGroup[],
  config: ChronicleConfig,
  dateRange: { since: string; until: string },
  apiKey?: string
): Promise<DevlogEntry> {
  const stats = computeStats(groups, config);
  const content = await callLLM(groups, config, dateRange, apiKey);
  const sections = groupsToSections(groups, config);

  return {
    title: `Devlog: ${dateRange.since} to ${dateRange.until}`,
    date: new Date().toISOString().split("T")[0]!,
    dateRange,
    style: config.style,
    content,
    stats,
    groups: sections,
  };
}

export function generateNoAiEntry(
  groups: CommitGroup[],
  config: ChronicleConfig,
  dateRange: { since: string; until: string }
): DevlogEntry {
  const stats = computeStats(groups, config);
  const content = buildNoAiSummary(groups, config, dateRange);
  const sections = groupsToSections(groups, config);

  return {
    title: `Devlog: ${dateRange.since} to ${dateRange.until}`,
    date: new Date().toISOString().split("T")[0]!,
    dateRange,
    style: config.style,
    content,
    stats,
    groups: sections,
  };
}

async function callLLM(
  groups: CommitGroup[],
  config: ChronicleConfig,
  dateRange: { since: string; until: string },
  apiKey?: string
): Promise<string> {
  const key = apiKey ?? process.env.ANTHROPIC_API_KEY;
  if (!key) {
    throw new Error(
      "No Anthropic API key found. Set ANTHROPIC_API_KEY or use --no-ai mode."
    );
  }

  const client = new Anthropic({ apiKey: key });
  const prompt = buildPrompt(groups, config, dateRange);

  const response = await client.messages.create({
    model: config.model,
    max_tokens: 4096,
    messages: [{ role: "user", content: prompt }],
  });

  const block = response.content[0];
  if (block?.type === "text") {
    return block.text;
  }

  throw new Error("Unexpected response from Claude API");
}

function computeStats(groups: CommitGroup[], config: ChronicleConfig) {
  const allAuthors = new Set<string>();
  const allFiles = new Set<string>();
  let totalCommits = 0;
  let totalInsertions = 0;
  let totalDeletions = 0;

  for (const group of groups) {
    totalCommits += group.commits.length;
    totalInsertions += group.totalInsertions;
    totalDeletions += group.totalDeletions;
    for (const a of group.authors) allAuthors.add(resolveAuthor(a, config));
    for (const f of group.filesChanged) allFiles.add(f);
  }

  // Top files by frequency
  const fileCounts = new Map<string, number>();
  for (const group of groups) {
    for (const commit of group.commits) {
      for (const f of commit.files) {
        fileCounts.set(f.file, (fileCounts.get(f.file) ?? 0) + 1);
      }
    }
  }
  const topFiles = [...fileCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([file]) => file);

  return {
    totalCommits,
    totalFilesChanged: allFiles.size,
    totalInsertions,
    totalDeletions,
    authors: [...allAuthors],
    topFiles,
  };
}

function groupsToSections(groups: CommitGroup[], config: ChronicleConfig): DevlogSection[] {
  return groups.map((g) => ({
    heading: g.label,
    type: g.type,
    body: g.commits.map((c) => c.message).join("; "),
    commits: g.commits.length,
    authors: [...g.authors].map((a) => resolveAuthor(a, config)),
  }));
}
