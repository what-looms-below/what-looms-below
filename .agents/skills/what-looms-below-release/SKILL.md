---
name: what-looms-below-release
description: Commit, push, deploy or verify What Looms Below on GitHub Pages when asked to release this game, including "commit push and deploy".
---

# What Looms Below release

This recovered workflow may refer to tools or asset names that have changed. Check current tool availability and the current build before using its helper; an exact user request to commit, push or deploy supplies authorization for the requested stage.

Perform only the requested stages. A push to main publishes the game automatically through .github/workflows/pages.yml. Check authorization before mutating Git or deploying. A status check is read-only.

1. Inspect git status --short --branch, staged and unstaged diffs, and origin. Expect what-looms-below/what-looms-below on GitHub. Check any outgoing commits. Resolve unexpected branches, unrelated staged work or a divergent remote before publishing. Never force push.
2. Run npm run check, node --experimental-strip-types --test tests/*.test.ts and npm run build from the repository root. If npm is missing, use node vendor/package/bin/npm-cli.js run check and the same command with build. Reuse successful results for identical inputs in this task. Copying the sprite library makes duplicate builds expensive. Stop publication on failed checks.
3. Stage only intended paths, excluding generated output, secrets and dependencies. Review git diff --cached --stat and git diff --cached --check. Commit if needed. Record git rev-parse HEAD and push origin main for an authorized main release. If already pushed, locate the existing deployment first.
4. Use GitHub's fetch_commit_workflow_runs with that full SHA and event push. Follow the Pages run via fetch_workflow_run_jobs every 15-30 seconds. On failure inspect the failed step and logs before considering any retry. Avoid duplicate dispatches.
5. After success run the bundled scripts/verify-live.ps1 with PowerShell from the repository root against the matching local dist. It checks the public subpath, bundle names and sample assets. On a mismatch check for a newer push, build differences or cache delay. Verify relevant changed behavior separately.
6. Report the short SHA, checks, workflow link, live URL and any unresolved issues. Confirm final git status.
