---
name: github-pages
description: Commit, push, deploy or verify What Looms Below on GitHub Pages when publication is requested.
---

# GitHub Pages

1. Confirm the requested scope and inspect `git status`, current branch, remote and existing user changes. Preserve unrelated work and never stage it implicitly. Publishing, pushing or committing requires user authorization; creating this skill is not authorization for a future deployment.
2. Run appropriate tests, `npm run check` and `npm run build`. The build uses `vite build --base=./`; preserve subpath-safe asset URLs. A fresh checkout may need Node 22.19+, Git and network access to prepare the pinned LPC generator; see README.
3. Inspect `.github/workflows/pages.yml`: pushes to `main` and manual dispatch deploy the built `dist` artifact through GitHub Actions. If requested, commit only intended changes and push to the intended branch using available authorized Git or GitHub tools. Never force-push or overwrite unrelated remote changes.
4. Check the Actions run for the specific pushed commit and verify the deployed site and relevant feature at the Pages URL, including direct routes and relative assets when applicable. Distinguish a successful push from a completed deployment.
5. If credentials, network, branch protection or sandbox permissions block the operation, report the exact failed step and preserve the work. The previous shared arena chat reported a successful connector deployment, but availability can differ between sessions; verify current access.
