# What Looms Below

A TypeScript browser game in development. The game concept is still to be decided.

## Character creation

Create a level 1 Fighter, Rogue, or Druid using the nine species and four named backgrounds in the SRD. The six-step creator covers general information, species and appearance, class and skills, origin, ability scores, and level-one class choices. The species step includes matching pixel-art overworld and full-art sprites with cosmetic skin, hair and outfit colors, hair style, and beard style controls. Species and class affect the sprite; the class step previews the selected outfit. Navigate back to revise earlier choices. The resulting character is saved in this browser's local storage and can also be downloaded as JSON. Saving a new character replaces the previously saved character on that device.

The creator records starting equipment and class and species features; it does not yet provide an equipment shop, a complete interactive character sheet, custom backgrounds, or level advancement. Rolled ability scores use four dice with the lowest discarded; rolls can be rerolled or swapped between abilities.

Each background shows its feat, eligible ability increases, and proficiencies. When using point buy, the ability step tracks the points spent and remaining and warns when the 27-point budget is exceeded.

A new wizard starts with an editable example character, “The intrepid hero,” and defaults for its choices. Choose species, class, and origin background on General; their detailed options appear in later steps. Changing a choice does not restore the example when moving between steps.

## Art direction

Character art uses original pixel sprites inspired by the compact overworld characters and larger trainer sprites in [Pokémon FireRed / LeafGreen](https://www.spriters-resource.com/game_boy_advance/pokemonfireredleafgreen/). Appearance selections affect both sprite types.

## Rules reference

Character rules are based on the [System Reference Document 5.2.1](https://media.dndbeyond.com/compendium-images/srd/5.2/SRD_CC_v5.2.1.pdf). Consult this document when implementing rules.

This work includes material from the System Reference Document 5.2.1 (“SRD 5.2.1”) by Wizards of the Coast LLC, available at https://www.dndbeyond.com/srd. The SRD 5.2.1 is licensed under the Creative Commons Attribution 4.0 International License, available at https://creativecommons.org/licenses/by/4.0/legalcode.

## Development

Install a current Node.js LTS release, then run:

```sh
npm install
npm run dev
```

Run `npm run check` to type-check and `npm run build` to create the static site in `dist/`. Run `npm run preview` to serve the production build locally.

With Node.js 22.18 or later, run `node --experimental-strip-types --test tests/*.test.ts` to check the character rules and wizard.

## GitHub Pages

The included workflow builds and deploys pushes to `main`. In the repository's **Settings → Pages**, select **GitHub Actions** as the build and deployment source. The build uses relative asset paths so it can be served from a repository subpath. Once deployed, the default address is `https://<organization>.github.io/<repository>/`.

The repository does not yet contain gameplay beyond character creation.
