import 'frame-css'
import './styles.css'

import { $, html, HistoryRouter, sidebar, store } from 'frame-js'

import { ping } from './api/ping.ts'
import { BASE, pageHref } from './links.ts'
import { menu } from './menu.ts'
import { DnsPage } from './pages/dns.ts'
import { HomePage } from './pages/home.ts'
import { IpPage } from './pages/ip.ts'
import { SubdomainsPage } from './pages/subdomains.ts'
import { WhoisPage } from './pages/whois.ts'

const apiHost = new URL(import.meta.env.VITE_API_URL).host

$('#app')!.html(html`
  <div class="app-shell">
    <header class="app-header">
      <button class="app-sidebar-toggle" type="button" aria-controls="sidebar" aria-expanded="false">[menu]</button>
      <a class="brand" href="${pageHref('home')}">research-tool</a>
      <div class="spacer"></div>
      <span class="api-status" data-state="checking" role="status" title="Checking the backend…">
        <span class="api-status-dot" aria-hidden="true"></span><span class="api-status-text">api</span>
      </span>
      <span class="muted hide-mobile tabular-nums">v${__APP_VERSION__}</span>
    </header>

    <aside class="app-sidebar" id="sidebar">
      <nav class="app-nav" aria-label="Main">
        <p class="app-nav-label">// lookups</p>
        ${menu.map((item) => html`<a href="${pageHref(item.page)}">${item.label}</a>`)}
      </nav>
    </aside>
    <div class="app-backdrop"></div>

    <main class="app-main" id="output"></main>
    <footer class="app-footer cluster">
      <span>research-tool v${__APP_VERSION__}</span>
      <span class="spacer"></span>
      <span>api: ${apiHost}</span>
    </footer>
  </div>`)

sidebar('.app-shell', { labels: { open: '[menu]', close: '[close]' } })

// Backend status in the header
type ApiState = 'checking' | 'up' | 'down'
const apiState = store<ApiState>('checking')
const titles: Record<ApiState, string> = {
  checking: 'Checking the backend…',
  up: 'Backend is running.',
  down: 'Backend did not respond.',
}
apiState.subscribe((state) => {
  $('.api-status')?.attr('data-state', state).attr('title', titles[state])
  $('.api-status-text')?.setText(state === 'down' ? 'api down' : 'api')
})
ping()
  .then(() => apiState.set('up'))
  .catch(() => apiState.set('down'))

const titleOf = (page: string) => menu.find((item) => item.page === page)?.label ?? page

new HistoryRouter('#output', {
  base: BASE,
  fallback: 'home',
  onChange: (page, params) => {
    const subject = params.get('domain') ?? params.get('query')
    document.title = [subject, page === 'home' ? null : titleOf(page), 'Research Tool'].filter(Boolean).join(' · ')
    scrollTo({ top: 0 })
  },
})
  .registerRoute('home', HomePage)
  .registerRoute('dns', DnsPage)
  .registerRoute('subdomains', SubdomainsPage)
  .registerRoute('whois', WhoisPage)
  .registerRoute('ip', IpPage)
  .start()
