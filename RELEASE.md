# Releasing What Looms Below

Follow this workflow for `what-looms-below/what-looms-below`. Perform only the stages the user requested. A request to commit, push and deploy authorizes all three stages. A status check is read-only. A local commit request alone does not authorize publishing to GitHub.

## Check the release base

1. Inspect `git status --short --branch`, staged and unstaged diffs, untracked files, the current branch, outgoing commits and `git remote -v`. Confirm the intended paths and destination. Preserve unrelated work, including staged changes. Exclude secrets, dependencies, build output and local release bundles.
2. Obtain the current remote branch SHA from GitHub using `git fetch origin` or the connector's `fetch_commit` with the branch name. A cached `origin/main` can be stale. Record the remote commit and its tree SHA separately.
3. Compare local HEAD, the working files and the actual remote tree. A previous connector release can leave local HEAD behind with already published files showing as modified or untracked. Compare file contents, modes and deletions against GitHub. Skip already published changes. If the intended release is already live on the branch, locate its workflow run and verify it without creating another commit.
4. If the remote has advanced, preserve its changes. Reconcile intended edits on the latest remote base in a separate writable checkout or temporary repository when needed. Use a three-way comparison for overlapping changes. Never replace a newer remote file with a stale local copy, discard local edits, reset a dirty checkout or force-push. Ask only about conflicts that cannot be resolved safely.

## Prepare and test

- Review the exact release diff and run `git diff --cached --stat` and `git diff --cached --check` when staged. Stage only intended paths. If the checkout's Git metadata is read-only, use a temporary Git repository in a writable location. Local Git objects can be read through `GIT_ALTERNATE_OBJECT_DIRECTORIES`. Leave the original index and refs alone.
- Run `npm run check`, `node --experimental-strip-types --test tests/*.test.ts` and `npm run build` on the intended release contents. If npm is missing, use `node vendor/package/bin/npm-cli.js run check` and `node vendor/package/bin/npm-cli.js run build`. Reuse passing results for identical inputs in this task. Stop on failed checks. Preserve relative asset paths.
- Record the expected Git tree SHA with `git write-tree` on the prepared index or `git rev-parse 'HEAD^{tree}'` on the prepared commit. If local Git cannot construct the tree, prepare an equivalent manifest of paths, modes and Git blob IDs against the verified remote base.

## Publish using the available route

Prefer the Git CLI. Commit the reviewed changes if needed, record the full commit SHA and push the intended branch with a normal fast-forward push. Push a dedicated branch and open a pull request against `main`; present the branch and PR to the user. Merge and deploy only when requested and after required reviews and checks. Verify the remote head after pushing.

If Git cannot write its index or refs, resolve GitHub's hostname, authenticate or reach GitHub, **automatically try the GitHub connector** within the authorized scope. Do not stop at the CLI error, ask the user to run commands or request the same release authorization again. Respect explicit tool restrictions, branch protection and required reviews. Check the remote head before retrying an ambiguous push.

### GitHub connector

1. Confirm the linked account and repository. Use `list_installations` and `list_repositories_by_installation` to diagnose access. The organization installation must cover this repository. A public read or the user's own push permission alone does not establish app write access. If a write returns 403, check the exact error, installation scope and branch rules before asking for the minimum missing access.
2. Use `create_blob` with Base64 for binary files. Read large files in bounded chunks and concatenate the complete encoding before upload. Verify each returned Git blob SHA against the prepared file. Retry truncated transfers in smaller chunks. Never publish a mismatched blob.
3. Use `create_tree` with the **current remote tree SHA** as `base_tree_sha`. Include only reviewed changes. Supply exact UTF-8 text or verified blob SHAs, preserve file modes and use a null SHA for intended deletions. Compare the returned tree SHA with the tested tree. If using a manifest, verify the complete resulting diff against it before publication. Stop and investigate any mismatch.
4. Use `create_commit` with the verified tree, the reviewed message and the current remote commit as parent. GitHub may assign a different commit SHA from a local commit with the same tree. Preserve intentional outgoing history. If the requested history cannot be preserved, resolve that before updating the branch.
5. Use `update_ref` with the intended branch, new commit SHA, `expected_sha` equal to the inspected remote head and `force: false`. On a changed head, recheck the base, reconcile changes and repeat verification. Confirm the published SHA with `fetch_commit`. Use that SHA for deployment tracking.

## Verify deployment

1. Check [the Pages workflow](.github/workflows/pages.yml). A push to `main` triggers deployment automatically. Avoid duplicate dispatches. Use `fetch_commit_workflow_runs` with the full published SHA and event `push`. Follow `fetch_workflow_run_jobs` every 15–30 seconds until completion. Inspect failed steps and logs before retrying.
2. After success, run `.agents/skills/what-looms-below-release/scripts/verify-live.ps1` from the repository root with the matching local build when available. If the helper is absent or shell networking is blocked, use the browser to check [the live game](https://what-looms-below.github.io/what-looms-below/), relevant direct routes, relative assets and changed behavior. Report any checks that remain unverified.
3. Check final Git status and compare local and remote HEAD again. Fast-forward the local branch only if safe and writable. If they differ, report both SHAs and the reason. Keep the published SHA as the comparison base for subsequent work. Do not push an older temporary bundle over the connector commit.
4. Report the published commit, checks, workflow link, deployment status and live URL. If blocked, identify the exact failed operation and what remains unpublished or unverified.
