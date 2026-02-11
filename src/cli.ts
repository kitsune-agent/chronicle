#!/usr/bin/env bun

import { Command } from "commander";
import { generateCommand } from "./commands/generate.ts";
import { initCommand } from "./commands/init.ts";
import { watchCommand } from "./commands/watch.ts";
import { prCommand } from "./commands/pr.ts";
import { timelineCommand } from "./commands/timeline.ts";

const program = new Command();

program
  .name("chronicle")
  .description("Turn git history into human-readable devlogs")
  .version("0.1.0");

program
  .command("generate")
  .description("Generate a devlog entry from git history")
  .option("--since <date>", "Start date (YYYY-MM-DD)")
  .option("--until <date>", "End date (YYYY-MM-DD)")
  .option("--commits <n>", "Analyze last N commits", parseInt)
  .option("--branch <name>", "Analyze specific branch")
  .option("--no-ai", "Generate without AI (structured but not narrative)")
  .option("--format <fmt>", "Output format: markdown, json, text", "markdown")
  .option("--output <file>", "Write output to file")
  .option("--repo <path>", "Path to git repo (defaults to cwd)")
  .option("--no-cache", "Skip cache and regenerate")
  .option("--style <style>", "Narrative style: narrative, changelog, standup, executive")
  .action(generateCommand);

program
  .command("init")
  .description("Initialize chronicle in a repo")
  .option("--repo <path>", "Path to git repo (defaults to cwd)")
  .action(initCommand);

program
  .command("watch")
  .description("Watch a repo and auto-generate entries on a schedule")
  .option("--interval <interval>", "Interval: hourly, daily, weekly", "daily")
  .option("--repo <path>", "Path to git repo (defaults to cwd)")
  .option("--no-ai", "Generate without AI")
  .option("--format <fmt>", "Output format", "markdown")
  .option("--output <file>", "Write output to file")
  .action(watchCommand);

program
  .command("pr <numbers...>")
  .description("Analyze specific PRs by number")
  .action(prCommand);

program
  .command("timeline")
  .description("Show a visual timeline of project development")
  .option("--since <date>", "Start date (YYYY-MM-DD)")
  .option("--until <date>", "End date (YYYY-MM-DD)")
  .option("--repo <path>", "Path to git repo (defaults to cwd)")
  .option("--width <n>", "Timeline bar width", parseInt)
  .action(timelineCommand);

program.parse();
