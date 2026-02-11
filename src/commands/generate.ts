import { writeFileSync } from "fs";
import { join } from "path";
import { format, subDays } from "date-fns";
import ora from "ora";
import { createGitReader, readCommits } from "../git/reader.ts";
import { groupCommits } from "../git/diff.ts";
import { generateNarrative, generateNoAiEntry } from "../ai/narrator.ts";
import { loadConfig } from "../config.ts";
import { CacheDB, computeCacheKey } from "../cache/db.ts";
import { formatMarkdown } from "../output/markdown.ts";
import { formatJSON } from "../output/json.ts";
import { formatText } from "../output/text.ts";
import type { OutputFormat } from "../ai/types.ts";

export interface GenerateOptions {
  since?: string;
  until?: string;
  commits?: number;
  branch?: string;
  noAi?: boolean;
  format?: OutputFormat;
  output?: string;
  repo?: string;
  noCache?: boolean;
  style?: string;
}

export async function generateCommand(options: GenerateOptions) {
  const repoPath = options.repo ?? process.cwd();
  const config = loadConfig(repoPath);

  if (options.style) {
    config.style = options.style as any;
  }

  const spinner = ora("Reading git history...").start();

  try {
    const git = createGitReader(repoPath);

    // Verify it's a git repo
    const isRepo = await git.checkIsRepo();
    if (!isRepo) {
      spinner.fail("Not a git repository. Run this command inside a git repo.");
      process.exit(1);
    }

    const since = options.since ?? format(subDays(new Date(), 7), "yyyy-MM-dd");
    const until = options.until ?? format(new Date(), "yyyy-MM-dd");
    const dateRange = { since, until };

    const commits = await readCommits(git, {
      since: options.commits ? undefined : since,
      until: options.commits ? undefined : until,
      maxCount: options.commits ?? config.maxCommitsPerEntry,
      branch: options.branch,
    });

    if (commits.length === 0) {
      spinner.warn("No commits found in the specified range.");
      return;
    }

    spinner.text = `Found ${commits.length} commits. Grouping...`;
    const groups = groupCommits(commits);

    // Check cache
    if (!options.noCache && !options.noAi) {
      try {
        const cacheDbPath = join(repoPath, ".chronicle", "cache.db");
        const cache = new CacheDB(cacheDbPath);
        const cacheKey = computeCacheKey(
          commits.map((c) => c.hash),
          config.style
        );

        const cached = cache.get(cacheKey);
        if (cached) {
          spinner.succeed("Using cached entry.");
          outputResult(cached.content, options);
          cache.close();
          return;
        }
        cache.close();
      } catch {
        // Cache unavailable, continue without it
      }
    }

    let entry;
    if (options.noAi) {
      spinner.text = "Generating structured summary...";
      entry = generateNoAiEntry(groups, config, dateRange);
    } else {
      spinner.text = "Generating narrative with AI...";
      entry = await generateNarrative(groups, config, dateRange);
    }

    spinner.succeed(`Generated devlog entry (${commits.length} commits, ${groups.length} groups)`);

    // Format output
    const outputFormat = options.format ?? "markdown";
    let result: string;
    switch (outputFormat) {
      case "json":
        result = formatJSON(entry);
        break;
      case "text":
        result = formatText(entry);
        break;
      default:
        result = formatMarkdown(entry);
    }

    // Cache the result
    if (!options.noCache && !options.noAi) {
      try {
        const cacheDbPath = join(repoPath, ".chronicle", "cache.db");
        const cache = new CacheDB(cacheDbPath);
        const cacheKey = computeCacheKey(
          commits.map((c) => c.hash),
          config.style
        );
        cache.set(cacheKey, result, config.style, `${commits[0]!.hashShort}..${commits[commits.length - 1]!.hashShort}`);
        cache.close();
      } catch {
        // Cache write failed, non-fatal
      }
    }

    outputResult(result, options);
  } catch (error: any) {
    spinner.fail(error.message);
    process.exit(1);
  }
}

function outputResult(result: string, options: GenerateOptions) {
  if (options.output) {
    writeFileSync(options.output, result);
    console.log(`Written to ${options.output}`);
  } else {
    console.log(result);
  }
}
