---
name: frame-css
description: How to use and extend frame-css (github.com/3n3a/frame-css), the CSS package this app imports as 'frame-css': reset, design tokens, app shell, layout primitives, OpenMono typography and utilities. Use when writing markup or styles in this app (app-shell, app-nav, stack, cluster, grid, card, font-*, --color-*/--space-* tokens), or when a generic class, token or component style should be added to or released from frame-css.
---

# frame-css

CSS-only package. Repo: https://github.com/3n3a/frame-css, local checkout at `../frame-css`.
The full class and token reference is in its `README.md`: read it before inventing a class.

## Using it

```ts
import 'frame-css'   // once, in the entry file
```

- **Tokens** on `:root`: `--color-bg|surface|text|muted|border|accent|success|warn|danger`, `--space-1…8`,
  `--radius`, `--control-height`, `--font-sans|mono|ui`, `--header-height`, `--sidebar-width`, `--content-max`. Override them instead of
  hard-coding values. Dark mode swaps only `--color-*`.
- **App shell:** `.app-shell` > `.app-header` (with `.app-sidebar-toggle`), `.app-sidebar` (with `.app-nav`,
  `.app-nav-label`), `.app-backdrop`, `.app-main`, `.app-footer`. `is-sidebar-open` on the shell opens the
  mobile sidebar: let frame-js's `sidebar()` manage it. `.app-nav a[aria-current="page"]` is the current page.
- **Layout:** `.container`, `.stack`, `.cluster`, `.row`, `.grid`, `.center`, `.spacer`, `.scroll`, `.card`.
  Tune per element with custom properties: `style="--gap: var(--space-8)"`, `style="--min: 12rem"` on `.grid`.
- **Components:** `.button` (+ `-primary`, `-text`, `-sm`, `aria-busy`), `.spinner`; `.form`, `.field`
  (`label`, control, `.field-hint`, `.field-error` shown on `:user-invalid`), `.input`, `.segmented`;
  `.tag` (+ `-success|-warn|-danger|-accent`), `.error`; `.table-block`, `.table-toolbar`, `.table-filter`,
  `.table-wrap`, `.table` (+ `.table-kv`), `.table-sort`/`aria-sort`, `.table-expanded`, `.pagination`;
  `dialog.drawer` / `dialog.modal` with `.dialog-header`, `.dialog-body`; `details.disclosure`.
  frame-js's `form`, `field`, `table` and `dialog` emit these classes.
- **Type:** OpenMono is the UI font. `.font-thin` … `.font-black`, `.italic`, `.font-sans`, `.font-mono`,
  `.no-ligatures`, `.tabular-nums`.
- **Utilities:** `.visually-hidden`, `.truncate`, `.muted`, `.break-all`, `.pre-line`, `.hide-mobile`, `.hide-desktop`.
- One breakpoint: **768px**.

Compose these classes in markup first. App-specific styles go in the app, using the tokens.

## Where new code goes

- **In frame-css:** generic, reusable styling only: a new layout primitive, utility, token, or the styles
  for a generic component (button, form field, table, dialog, tabs…) that any project could use. Built on
  the tokens, no app-specific colours, copy or selectors.
- **In the app:** page-specific layout and one-off looks, ideally only token overrides and class composition.
- If the same styles show up twice, or are clearly generic, promote them into frame-css.
  Add them when they are actually needed, not speculatively.
- Component with behaviour: styles here, JS in frame-js, matching class names. Release both.

## Developing frame-css

```sh
cd ../frame-css
npm install
npm run dev      # rebuild dist/ on change
npm run build
```

- All styles are in `src/style.css`, grouped: tokens, reset, app shell, layout, components, typography, utilities.
  Put new rules in the matching group. Use tokens (`var(--space-3)`, `var(--color-border)`), never raw values
  that a token covers. New tokens go in `:root` (and in the dark-mode block if they are colours).
- Gapped primitives read `--gap` with a fallback; follow that pattern for anything tunable.
- Breakpoint changes: search `768px` / `767px` in `style.css`, and update frame-js's `sidebar()` default.
- Fonts: `src/fonts.css` + `src/fonts/openmono/`. They are copied, not bundled (see `vite.config.ts`).
- Respect the reset's accessibility rules: visible `:focus-visible`, `prefers-reduced-motion`.
- Update `README.md` (tables and examples) in the same commit as the CSS.

Test inside this app: `npm install ../frame-css` here, keep `npm run dev` running in `../frame-css`,
run `npm run dev` here and check light and dark mode, below and above 768px.

## Releasing

1. In `../frame-css`: bump `version` in `package.json` (semver: new class/token → minor, renamed or
   removed class → major), commit, `git tag vX.Y.Z`, `git push --follow-tags`.
2. Here: set `"frame-css": "github:3n3a/frame-css#vX.Y.Z"` in `package.json` (replacing any local
   `../frame-css` link), `npm install`, `npm run build`, commit.
