import { generateCommand } from "./generate.ts";
import type { GenerateOptions } from "./generate.ts";

const INTERVALS = {
  daily: 24 * 60 * 60 * 1000,
  weekly: 7 * 24 * 60 * 60 * 1000,
  hourly: 60 * 60 * 1000,
};

export async function watchCommand(options: {
  interval: keyof typeof INTERVALS;
  repo?: string;
  noAi?: boolean;
  format?: string;
  output?: string;
}) {
  const intervalMs = INTERVALS[options.interval] ?? INTERVALS.daily;
  const label = options.interval ?? "daily";

  console.log(`Watching for changes (${label} interval)...`);
  console.log("Press Ctrl+C to stop.\n");

  const genOptions: GenerateOptions = {
    repo: options.repo,
    noAi: options.noAi,
    format: options.format as any,
    output: options.output,
  };

  // Generate immediately on start
  await generateCommand(genOptions);

  // Then on interval
  setInterval(async () => {
    console.log(`\n--- ${new Date().toISOString()} ---\n`);
    await generateCommand(genOptions);
  }, intervalMs);
}
