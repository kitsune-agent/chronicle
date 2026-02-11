# chronicle

Turn git history into human-readable devlogs. AI-powered narrative changelogs from commits and PRs.

Changelogs suck. They're either auto-generated bullet lists of commit messages (useless) or hand-written (nobody does it). chronicle reads your git history and writes actual prose about what happened — the kind of devlog you'd want to read.

## Quick Start

```bash
# Install
bun install -g chronicle

# Go to any git repo
cd your-project

# Generate a devlog
chronicle generate
```

That's it. chronicle reads the last 7 days of commits, groups related changes together, sends them to Claude, and outputs a narrative devlog entry.

## Installation

```bash
# With bun (recommended)
bun install -g chronicle

# Or clone and run directly
git clone https://github.com/kitsune-agent/chronicle.git
cd chronicle
bun install
bun run src/cli.ts generate
```

**Requirements:**
- [Bun](https://bun.sh) runtime
- `ANTHROPIC_API_KEY` environment variable (for AI-powered narratives)
- Git (obviously)
- `gh` CLI (optional, for PR analysis)

## Commands

### `chronicle generate`

The main command. Analyzes git history and generates a devlog entry.

```bash
# Default: last 7 days
chronicle generate

# Specific date range
chronicle generate --since 2026-02-01 --until 2026-02-07

# Last N commits
chronicle generate --commits 20

# Specific branch
chronicle generate --branch feature/auth

# Without AI (structured but not narrative)
chronicle generate --no-ai

# Different narrative style
chronicle generate --style changelog
chronicle generate --style standup
chronicle generate --style executive

# Output as JSON
chronicle generate --format json

# Write to file
chronicle generate --output DEVLOG.md

# Different repo
chronicle generate --repo /path/to/repo

# Skip cache
chronicle generate --no-cache
```

### `chronicle init`

Initialize chronicle configuration in a repo.

```bash
chronicle init
# Creates .chronicle/config.json
# Creates .chronicle/entries/
```

### `chronicle watch`

Auto-generate entries on a schedule.

```bash
chronicle watch --interval daily
chronicle watch --interval weekly
chronicle watch --interval hourly
```

### `chronicle pr`

Analyze specific pull requests (requires `gh` CLI).

```bash
chronicle pr 42
chronicle pr 42 43 44
```

### `chronicle timeline`

Show a visual ASCII timeline of development activity.

```bash
chronicle timeline
chronicle timeline --since 2026-01-01
chronicle timeline --width 40
```

## Narrative Styles

| Style | Description |
|-------|-------------|
| `narrative` | Full prose devlog — reads like a blog post (default) |
| `changelog` | Traditional changelog with better descriptions |
| `standup` | Short daily standup format (done / in progress / next) |
| `executive` | High-level summary for non-technical stakeholders |

## Configuration

Run `chronicle init` to create `.chronicle/config.json`:

```json
{
  "model": "claude-sonnet-4-5-20250514",
  "style": "narrative",
  "tone": "professional",
  "includeStats": true,
  "includeDiffs": false,
  "maxCommitsPerEntry": 50,
  "groupBy": "auto",
  "ignorePatterns": ["*.lock", "node_modules/**"],
  "authors": {
    "aliases": {
      "kitsune-agent": "Kitsune 🦊",
      "kiitsun-e": "Marcus"
    }
  }
}
```

| Option | Default | Description |
|--------|---------|-------------|
| `model` | `claude-sonnet-4-5-20250514` | Claude model to use |
| `style` | `narrative` | Default narrative style |
| `tone` | `professional` | Tone: professional, casual, technical, friendly |
| `includeStats` | `true` | Include commit/file stats in output |
| `includeDiffs` | `false` | Include code diffs in AI prompt |
| `maxCommitsPerEntry` | `50` | Max commits to analyze per entry |
| `groupBy` | `auto` | How to group commits: auto, day, week |
| `ignorePatterns` | `["*.lock", "node_modules/**"]` | File patterns to ignore |
| `authors.aliases` | `{}` | Map git usernames to display names |

## Example Output

### Narrative Style

```markdown
# Devlog: 2026-02-01 to 2026-02-07

**12 commits** by Alice, Bob | **+847** / **-234** across **15 files**

## Authentication Overhaul

The week kicked off with a major rework of the authentication system.
Alice replaced the legacy session-based auth with JWT tokens, touching
everything from the login controller to the middleware stack. The new
system supports refresh tokens and automatic expiry — a long-requested
feature that required changes across 8 files.

## Bug Fixes

Bob tracked down a nasty race condition in the WebSocket handler that
had been causing intermittent disconnects in production. The fix was
surgical — a single mutex lock in the connection pool manager — but
finding it required adding comprehensive logging across the entire
real-time pipeline.

## Infrastructure

The CI pipeline got some love: parallel test execution cut build times
from 4 minutes to under 90 seconds. Docker images are now multi-stage
builds, dropping the production image size from 1.2GB to 340MB.
```

### Standup Style

```markdown
## Done
- Replaced session-based auth with JWT tokens (8 files, +412/-89)
- Fixed WebSocket race condition causing intermittent disconnects
- Added parallel test execution to CI pipeline

## In Progress
- Docker multi-stage build optimization (image size down 70%)

## Up Next
- Token refresh endpoint integration tests
- WebSocket reconnection logic for mobile clients
```

## How It Works

1. **Read** — chronicle uses `simple-git` to read commit history, messages, and diff stats
2. **Group** — Commits are grouped by type (feature, fix, refactor...), time proximity, and file overlap
3. **Synthesize** — Grouped commit data is sent to Claude with style-specific prompts
4. **Cache** — Generated entries are cached in SQLite so re-runs are instant
5. **Format** — Output is formatted as Markdown, JSON, or plain text

## No-AI Mode

Don't have an API key? chronicle still works:

```bash
chronicle generate --no-ai
```

This produces structured, well-organized summaries without narrative prose — still much better than raw commit logs.

## Contributing

```bash
git clone https://github.com/kitsune-agent/chronicle.git
cd chronicle
bun install
bun test
```

PRs welcome. Keep it simple.

## License

MIT
