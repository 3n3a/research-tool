# ResearchTool

> Do Research Online. Simply.

Frontend for [research-tool-api](https://github.com/3n3a/research-tool-api). Vite and plain
TypeScript on two in-house packages, no framework:

- **[frame-js](https://github.com/3n3a/frame-js)**: DOM helpers, the `HistoryRouter` and `Page`s,
  and the `http`, `store`, `form`/`field`, `table` and `dialog` building blocks.
- **[frame-css](https://github.com/3n3a/frame-css)**: tokens, app shell, layout, component styles
  (buttons, forms, tables, tags, drawer) and the OpenMono font.

App-specific styles are the few lines in `src/styles.css`. Light and dark mode follow the OS.

## Researching a domain

Every page is deep-linkable and reruns its query straight from the url, so results can be shared and
one lookup leads into the next:

| Page | Query parameters |
|---|---|
| `/app/subdomains` | `domain`, `source` |
| `/app/dns` | `domain`, `dns_type`, `dns_source`, `dns_proto` |
| `/app/ip` | `query` |
| `/app/whois` | `domain` |

Submitting a form navigates to the page's own url with the new parameters, so the url always holds the
query, and back and forward step through earlier lookups.

The drill-down paths:

- **Subdomains → DNS.** Expand any row in the subdomains table to load that hostname's records
  inline. The record type select above the table controls which type is fetched (`A` by default) and
  reloads any row that is already open.
- **DNS → IP.** `A` and `AAAA` values open an ip-information drawer in place. Everything that ends in
  a hostname (`CNAME`, `DNAME`, `NS`, `PTR`, `MX`, `SRV`) links on to a dns lookup or a subdomain
  search for that target.
- **Subdomain liveness.** The DNS column tags each result as resolving (has an `A`/`AAAA` answer) or
  not. Only the page being shown is resolved, through the api's `/dns/resolve`, which caches answers
  per resolver; the All / Resolving / Not resolving toggle filters the rows of that page.
- **Whois.** Registration data (registrar, dates, status, nameservers, contacts and the raw answer),
  looked up by the api over RDAP, or classic whois for tlds without RDAP. A subdomain is looked up
  as its registered domain.
- **Between pages.** Subdomains, dns and whois each link to the other two views of the current domain,
  and the ip page links to the dns records and whois of the reverse-dns name.

The backend drives every dropdown from its option endpoints, so new subdomain sources appear here
without a frontend change. Subdomain searches default to the `all` preset. The ip page looks up your
own address when no `query` is given.

The version in the top bar is `version` from `package.json`.

## Code

```
src/main.ts         app shell, api status, router (pages under /app/)
src/links.ts        deep links between the pages
src/menu.ts         navigation
src/api/            one module per api area, on a shared http client
src/components/     dns and subdomain tables, ip and whois info, ip drawer, form helpers
src/pages/          one Page per route; the url params are the query
```

Generic pieces (a table feature, a form control, an http option) belong in frame-js and frame-css,
not here: see `.claude/skills/frame-js` and `.claude/skills/frame-css`.

## Development server

The api base url is `VITE_API_URL` in `.env.development` and defaults to `http://localhost:8000`,
which is where `uv run fastapi dev` serves the backend. Start it first, then:

```bash
npm install
npm run dev
```

Open `http://localhost:4200/`. The app reloads on every source change.

To work on frame-js or frame-css at the same time, link the local checkouts
(`npm install ../frame-js ../frame-css`) and run `npm run dev` in them; point `package.json` back to
the `github:…#vX.Y.Z` refs before committing.

## Building

```bash
npm run build
```

Type-checks, then writes the site to `dist/`, using `VITE_API_URL` from `.env.production`. The host
must answer every path under `/app/` with `index.html`.

## Running unit tests

Tests run on [Vitest](https://vitest.dev) with jsdom:

```bash
npm test
```
