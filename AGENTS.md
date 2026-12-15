# UI Design Languages

Each top-level language folder is a self-contained design system. See `packs.json` for registered languages, entry files, fonts, and variants.

## Building UI With a Language
- Read `<pack>/DESIGN.md` and `<pack>/AGENTS.md` before building. Link `<pack>/css/<pack>.css` (and `<pack>/js/<pack>.js` when using interactive widgets); compose with `.<pack>-*` classes.
- Page CSS sets layout only; all visual values come from `var(--<pack>-*)`. **Never mix two design languages on one page.**
## Maintaining the Collection
- Work through implementation and visual verification autonomously. For new packs follow `docs/WORKFLOW.md`, separating reference facts from inferences before coding.
- **Tokens**: edit `<pack>/tokens/tokens*.json` only and run `node scripts/build-tokens.mjs [pack]` — **never hand-edit `<pack>/tokens/tokens.css`**.
- Register packs in `packs.json`, add the comparison page and update the shelf, viewer and `#same`. Keep live `section[data-component]`, `.demo[data-demo]` and `.demo__stage` markup with dedicated component pages. `#styles` uses stills from `scripts/snap.mjs` (both `--thumbs=lg` and `--thumbs=home`). `#live` and `#same` hydrate via `site/wall.js`. No homepage iframes. Keep site themes on `data-site-theme` and pack themes on `data-theme`.
- **`site/` isolation & live parser contract**: never style a pack with `site/` or put pack tokens in `site/` (packs may load `site/*.js` only as optional progressive enhancement). **Keep a `## ...rules` heading in every `<pack>/AGENTS.md`** — `site/source.js` live-parses `/^## [^\n]*rules/i` for the Component Wall AI Prompt tab.
- **Quality & boundaries**: every interactive component needs `:hover`, `:active`, `:focus-visible`, and `:disabled` states. Plain HTML/CSS/JS only (no build step, no runtime deps). Never commit or republish reference images in `UI参考图/`.
- **Before committing**: run `node scripts/check.mjs [pack]` and visually compare `.snapshots/` against the reference.
