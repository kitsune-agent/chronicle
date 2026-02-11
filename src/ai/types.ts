export type NarrativeStyle = "narrative" | "changelog" | "standup" | "executive";
export type Tone = "professional" | "casual" | "technical" | "friendly";
export type OutputFormat = "markdown" | "json" | "text";

export interface DevlogEntry {
  title: string;
  date: string;
  dateRange: { since: string; until: string };
  style: NarrativeStyle;
  content: string;
  stats: {
    totalCommits: number;
    totalFilesChanged: number;
    totalInsertions: number;
    totalDeletions: number;
    authors: string[];
    topFiles: string[];
  };
  groups: DevlogSection[];
}

export interface DevlogSection {
  heading: string;
  type: string;
  body: string;
  commits: number;
  authors: string[];
}
