import { mkdirSync, writeFileSync, existsSync } from "fs";
import { join } from "path";
import { DEFAULT_CONFIG } from "../config.ts";

export async function initCommand(options: { repo?: string }) {
  const repoPath = options.repo ?? process.cwd();
  const chronicleDir = join(repoPath, ".chronicle");
  const configPath = join(chronicleDir, "config.json");
  const entriesDir = join(chronicleDir, "entries");

  if (existsSync(configPath)) {
    console.log("chronicle is already initialized in this directory.");
    return;
  }

  mkdirSync(chronicleDir, { recursive: true });
  mkdirSync(entriesDir, { recursive: true });
  writeFileSync(configPath, JSON.stringify(DEFAULT_CONFIG, null, 2) + "\n");

  console.log("Initialized chronicle in .chronicle/");
  console.log("  Created .chronicle/config.json");
  console.log("  Created .chronicle/entries/");
  console.log("");
  console.log("Edit .chronicle/config.json to customize your settings.");
  console.log("Run `chronicle generate` to create your first devlog entry.");
}
