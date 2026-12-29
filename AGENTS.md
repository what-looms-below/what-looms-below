# Agent guidance

## Project

What Looms Below is a TypeScript browser game, built as static files for GitHub Pages. Game design is not yet defined: ask before inventing major mechanics, story, or dependencies.

## Releases

For releases, follow [RELEASE.md](RELEASE.md) first. Prefer the Git CLI and automatically fall back to the GitHub connector if the CLI is blocked. Check the actual remote branch before publishing, verify the release tree, then monitor and verify GitHub Pages. This workflow takes precedence over conflicting release guidance.

## Code style

- Write readable, strict TypeScript with descriptive names and small, focused modules.
- Use objects and classes when they encapsulate state or behavior; prefer composition and clear interfaces over deep inheritance or unnecessary abstraction.
- Separate game rules and state from rendering, input, and browser APIs so they can be tested independently.
- Avoid `any`, hidden mutable global state, magic numbers, and premature optimization. Explain non-obvious decisions in comments.
- Keep accessibility, keyboard input, responsive layout, and reduced motion in mind as features are added.
- Do not commit secrets, generated output, or dependencies. Keep third-party assets licensed and document attribution.

## Working practices

- Read the existing code and preserve established conventions before changing it.
- Make focused changes, update the README when setup or behavior changes, and add meaningful tests for game rules and regressions.
- Run `npm run check` and `npm run build` for code changes. Report checks that could not be run.
- GitHub Pages serves this project under a repository subpath. Preserve relative asset paths and test deployment when changing build or routing configuration.
- Never assume a server, secret environment variables, or persistent backend is available in the deployed game.
