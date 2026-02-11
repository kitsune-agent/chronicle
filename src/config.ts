import { readFileSync, existsSync } from "fs";
import { join } from "path";
import type { NarrativeStyle, Tone } from "./ai/types.ts";

export interface ChronicleConfig {
  model: string;
  style: NarrativeStyle;
  tone: Tone;
  includeStats: boolean;
  includeDiffs: boolean;
  maxCommitsPerEntry: number;
  groupBy: "day" | "week" | "auto";
  ignorePatterns: string[];
  authors: {
    aliases: Record<string, string>;
  };
}

export const DEFAULT_CONFIG: ChronicleConfig = {
  model: "claude-sonnet-4-5-20250514",
  style: "narrative",
  tone: "professional",
  includeStats: true,
  includeDiffs: false,
  maxCommitsPerEntry: 50,
  groupBy: "auto",
  ignorePatterns: ["*.lock", "node_modules/**"],
  authors: {
    aliases: {},
  },
};

export function loadConfig(repoPath: string): ChronicleConfig {
  const configPath = join(repoPath, ".chronicle", "config.json");

  if (!existsSync(configPath)) {
    return { ...DEFAULT_CONFIG };
  }

  try {
    const raw = readFileSync(configPath, "utf-8");
    const userConfig = JSON.parse(raw);
    return { ...DEFAULT_CONFIG, ...userConfig, authors: { ...DEFAULT_CONFIG.authors, ...userConfig.authors } };
  } catch {
    return { ...DEFAULT_CONFIG };
  }
}

export function resolveAuthor(name: string, config: ChronicleConfig): string {
  return config.authors.aliases[name] ?? name;
}
