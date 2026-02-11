import { format, subDays } from "date-fns";
import ora from "ora";
import { createGitReader, readCommits } from "../git/reader.ts";
import { renderTimeline } from "../output/timeline.ts";

export async function timelineCommand(options: {
  since?: string;
  until?: string;
  repo?: string;
  width?: number;
}) {
  const repoPath = options.repo ?? process.cwd();
  const spinner = ora("Reading git history...").start();

  try {
    const git = createGitReader(repoPath);
    const isRepo = await git.checkIsRepo();
    if (!isRepo) {
      spinner.fail("Not a git repository.");
      process.exit(1);
    }

    const since = options.since ?? format(subDays(new Date(), 30), "yyyy-MM-dd");
    const until = options.until ?? format(new Date(), "yyyy-MM-dd");

    const commits = await readCommits(git, { since, until });

    if (commits.length === 0) {
      spinner.warn("No commits found in the specified range.");
      return;
    }

    spinner.succeed(`Found ${commits.length} commits.`);
    console.log("");
    console.log(renderTimeline(commits, { width: options.width }));
  } catch (error: any) {
    spinner.fail(error.message);
    process.exit(1);
  }
}
