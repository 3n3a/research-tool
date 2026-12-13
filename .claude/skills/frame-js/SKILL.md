---
name: frame-js
description: How to use and extend frame-js (github.com/3n3a/frame-js), the DOM helper and router package this app imports as 'frame-js'. Use when writing UI code with $, $$, el, html, ready, chainable Element methods (addClass, attr, on, setText, setStyle…), sidebar(), HistoryRouter, HashRouter or Page, http, store, form/field, table or dialog; when adding a page or route; or when a generic helper or component should be added to or released from frame-js.
---

# frame-js

Tiny, dependency-free TypeScript layer over the DOM. Repo: https://github.com/3n3a/frame-js,
local checkout at `../frame-js`. The full API is in its `README.md`: read it before guessing a signature.

## Using it

```ts
import 'frame-css'                       // styles first (see the frame-css skill)
import { $, $$, el, html, ready, sidebar, HistoryRouter, Page, http, store, form, field, table, dialog } from 'frame-js'
```

- Importing `frame-js` patches `Element.prototype` (`addClass`, `removeClass`, `toggleClass`, `hasClass`,
  `addChild`, `empty`, `setText`, `html`, `attr`, `css`, `setStyle`, `on`, `off`, `$`, `$$`).
  Every setter returns the element, so chain.
- `$()` returns `undefined` when nothing matches: use `?.` or `!` deliberately.
- `$$()` returns a real array.
- `el(tag, attrs, ...children)` builds typed elements; `attr(name, true)` sets an empty attribute,
  `false`/`null` removes it.
- **XSS:** `html()` and `Page.render()` use `innerHTML`. Build markup with the `` html`…` `` tag, which
  escapes every interpolation (arrays join, `null`/`false` render nothing, `raw()` opts out for trusted
  markup only), or with `el()` / `setText()`. Table cells rendered as strings are text, never HTML.
- Text setter is `setText` (not `text`), style setter is `setStyle` (not `style`): they avoid built-in DOM names.

### Pages and routing

```ts
class DnsPage extends Page {
  private controller = new AbortController()
  render() {
    return html`<section class="stack"><h1>${this.params.get('domain') ?? 'DNS'}</h1><div id="slot"></div></section>`
  }
  postRender() {
    // this.params, this.outlet and this.router are set before preRender()
    $('#go', this.outlet)?.on('click', () => this.router.go('dns', { domain: 'x.com' }))
  }
  destroy() { this.controller.abort() } // runs when another page replaces this one
}
new HistoryRouter('#output', { base: '/app/', fallback: 'home', onChange: (page, params) => {} })
  .registerRoute('home', HomePage)
  .registerRoute('dns', DnsPage) // /app/dns?domain=example.com
  .start()
```

- A new instance per visit: `preRender()` → `render()` (defaults to `html`) into the outlet → `postRender()`;
  `destroy()` on the old page first. `go(page, params)` re-renders even the current page, so a form can
  submit by navigating to its own URL: the URL is the query state, and back/forward just work.
- `HistoryRouter` uses real paths under `base` (needs the host's SPA fallback); `HashRouter` uses
  `#name?a=b`. Both: `href(page, params)`, `params()`, `current()`, `toQuery(params)`.
- Same-origin links to registered pages are intercepted (no reload) and get `aria-current="page"`
  (links with params only when they match), which `.app-nav` styles.

### App building blocks

- `http({ baseUrl, timeout })` → `get/post/put/patch/delete/text`; json in and out; throws `HttpError`
  (`status`, `body`; 0 for network/timeout). Pass `signal`; check cancellations with `isAbort(e)`.
- `store(v)` → `get/set/update/subscribe` (subscribe fires immediately; `set` skips equal values, so
  `update` must return new objects). `derived([a, b], fn)`.
- `field({ name, label, kind, required, value, options, hint })` builds a `.field`; `form(el, { onSubmit })`
  adds native-validation behaviour, `setOptions` (keeps the wanted select value), `setValues`, `setBusy`.
- `table({ columns, pageSize, filter, expand, rowFilter, onView, … })` → `element`, `setRows`, `setLoading`,
  `refresh`, `toggle`. `onView(rows, hidden)` lets you load data for the visible page only.
- `dialog('<dialog class="drawer">', { onClose })` → `open/close`; `[data-close]` elements close it.

The README has every option.

### Mobile sidebar

`sidebar('.app-shell', { labels: { open: '[menu]', close: '[close]' } })` after the shell is in the DOM.
Returns `{ open, close, toggle, isOpen, destroy }`. Breakpoint default `768px` must match frame-css.

## Where new code goes

- **In frame-js:** only what is generic and reusable in any project: a clear helper or component with a
  small, documented API, no app-specific text, data, routes or styling decisions. Examples that fit:
  a new chainable `Element` method, a `dialog()`/`tabs()` behaviour for markup frame-css styles,
  a small event or store helper.
- **In the app (`src/`):** pages, app data, copy, one-off widgets and glue code.
- If you write the same thing a second time, or it is clearly generic, promote it into frame-js.
  Add the functionality when it is actually needed, not speculatively.
- A component that needs both behaviour and styles: JS in frame-js, CSS in frame-css, with class names
  that match. Release both.

## Developing frame-js

```sh
cd ../frame-js
npm install
npm run dev      # rebuild dist/frame-js.js on change (no .d.ts)
npm run build    # JS + .d.ts: run after any signature change
```

- `src/lib.ts`: `$`, `$$`, `el`, `ready`, and the `Element` methods.
  New method: declare it in `declare global { interface Element { … } }` **and** assign it on
  `Element.prototype` in the same file. Return `this` from setters. Don't shadow existing DOM members.
- `src/sidebar.ts`, `src/router.ts`, `src/history-router.ts`, `src/http.ts`, `src/store.ts`, `src/form.ts`,
  `src/table.ts`, `src/dialog.ts`: one feature per file. New features get their own file.
- Tests: `test/*.test.ts` (vitest + jsdom), run with `npm test`. Add a test for every new feature.
- `src/index.ts`: export every public function, class and type from here.
- Strict TypeScript, no runtime dependencies. Keep it small.
- Update `README.md` (tables and examples) in the same commit as the code.

Test inside this app: `npm install ../frame-js` here, keep `npm run dev` running in `../frame-js`,
run `npm run dev` here and check in the browser.

## Releasing

1. In `../frame-js`: bump `version` in `package.json` (semver: new feature → minor, breaking → major),
   commit, `git tag vX.Y.Z`, `git push --follow-tags`.
2. Here: set `"frame-js": "github:3n3a/frame-js#vX.Y.Z"` in `package.json` (replacing any local
   `../frame-js` link), `npm install`, `npm run build`, commit.
