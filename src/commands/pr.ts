import ora from "ora";
import { readPRInfo } from "../git/reader.ts";
import type { PRInfo } from "../git/types.ts";

export async function prCommand(prNumbers: string[]) {
  if (prNumbers.length === 0) {
    console.error("Please provide at least one PR number.");
    process.exit(1);
  }

  for (const num of prNumbers) {
    const prNum = parseInt(num, 10);
    if (isNaN(prNum)) {
      console.error(`Invalid PR number: ${num}`);
      continue;
    }

    const spinner = ora(`Fetching PR #${prNum}...`).start();
    const pr = await readPRInfo(prNum);

    if (!pr) {
      spinner.fail(`Could not fetch PR #${prNum}. Is 'gh' CLI installed and authenticated?`);
      continue;
    }

    spinner.succeed(`PR #${prNum}: ${pr.title}`);
    printPR(pr);
    console.log("");
  }
}

function printPR(pr: PRInfo) {
  console.log(`  Author:  ${pr.author}`);
  console.log(`  State:   ${pr.state}`);
  console.log(`  URL:     ${pr.url}`);
  console.log(`  Commits: ${pr.commits}`);
  console.log(`  Changes: +${pr.additions} / -${pr.deletions} across ${pr.changedFiles} files`);

  if (pr.labels.length > 0) {
    console.log(`  Labels:  ${pr.labels.join(", ")}`);
  }

  if (pr.body) {
    console.log("");
    console.log("  Description:");
    const lines = pr.body.split("\n").slice(0, 10);
    for (const line of lines) {
      console.log(`    ${line}`);
    }
    if (pr.body.split("\n").length > 10) {
      console.log("    ...");
    }
  }
}
