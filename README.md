# What Looms Below

A starting point for a TypeScript browser game. The game concept and mechanics are still to be decided.

## Development

Install a current Node.js LTS release, then run:

```sh
npm install
npm run dev
```

Run `npm run check` to type-check and `npm run build` to create the static site in `dist/`. Run `npm run preview` to serve the production build locally.

## GitHub Pages

The included workflow builds and deploys pushes to `main`. In the repository's **Settings → Pages**, select **GitHub Actions** as the build and deployment source. The build uses relative asset paths so it can be served from a repository subpath. Once deployed, the default address is `https://<organization>.github.io/<repository>/`.

The repository is a starter; it does not yet contain a playable game.
