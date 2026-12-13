import { HistoryRouter } from 'frame-js'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../api/dns.ts', () => ({
  queryDns: vi.fn(async () => [{ name: 'example.com', type: 'A', ttl: 60, data: '93.184.216.34', server: 'x' }]),
  resolveNames: vi.fn(async () => []),
  dnsTypes: vi.fn(async () => [{ key: 'A', value: 'A' }, { key: 'MX', value: 'MX' }]),
  dnsSources: vi.fn(async () => [{ key: 'Cloudflare', value: 'cloudflare' }]),
  dnsProtocols: vi.fn(async () => [{ key: 'DoH', value: 'DoH' }, { key: 'DoT', value: 'DoT' }]),
}))
vi.mock('../api/whois.ts', () => ({
  queryWhois: vi.fn(async (domain: string) => ({
    domain: domain.split('.').slice(-2).join('.'), protocol: 'rdap', handle: null, registrar: null, registrar_url: null,
    status: [], created: null, updated: null, expires: null, nameservers: [], dnssec: null, contacts: [], raw: {},
  })),
}))

import { queryDns } from '../api/dns.ts'
import { queryWhois } from '../api/whois.ts'
import { DnsPage } from './dns.ts'
import { HomePage } from './home.ts'
import { WhoisPage } from './whois.ts'

const flush = () => new Promise((resolve) => setTimeout(resolve))

let router: HistoryRouter
function start(url: string) {
  history.replaceState(null, '', url)
  document.body.innerHTML = '<main id="out"></main>'
  router = new HistoryRouter('#out', { base: '/app/', fallback: 'home' })
    .registerRoute('home', HomePage)
    .registerRoute('dns', DnsPage)
    .registerRoute('whois', WhoisPage)
    .start()
}

beforeEach(() => vi.clearAllMocks())
afterEach(() => router.destroy())

describe('dns page', () => {
  it('runs a complete query from the url once, also after the options arrive', async () => {
    start('/app/dns?domain=example.com&dns_type=MX&dns_source=cloudflare&dns_proto=DoH')
    await flush()
    expect(queryDns).toHaveBeenCalledTimes(1)
    expect(vi.mocked(queryDns).mock.calls[0].slice(0, 4)).toEqual(['example.com', 'MX', 'cloudflare', 'DoH'])
    expect(document.querySelector<HTMLSelectElement>('select[name="dns_type"]')!.value).toBe('MX')
    expect(document.querySelector('.table-dns tbody')!.textContent).toContain('93.184.216.34')
  })

  it('waits for a domain', async () => {
    start('/app/dns')
    await flush()
    expect(queryDns).not.toHaveBeenCalled()
    expect(document.querySelector<HTMLButtonElement>('button[type="submit"]')!.disabled).toBe(true)
  })

  it('puts a submitted query into the url', async () => {
    start('/app/dns')
    await flush()
    const input = document.querySelector<HTMLInputElement>('input[name="domain"]')!
    input.value = ' typed.example.com '
    input.dispatchEvent(new Event('input', { bubbles: true }))
    input.form!.requestSubmit()
    await flush()
    expect(location.pathname + location.search).toBe(
      '/app/dns?domain=typed.example.com&dns_type=A&dns_source=cloudflare&dns_proto=DoT',
    )
    expect(queryDns).toHaveBeenCalledTimes(1)
  })
})

describe('whois page', () => {
  it('notes when the answer is about the registered parent domain', async () => {
    start('/app/whois?domain=www.example.com')
    await flush()
    expect(queryWhois).toHaveBeenCalledWith('www.example.com', expect.any(AbortSignal))
    const note = document.querySelector<HTMLElement>('[data-slot="note"]')!
    expect(note.hidden).toBe(false)
    expect(note.textContent).toContain('registered domain example.com')
    expect([...document.querySelectorAll('.related a')].map((a) => a.getAttribute('href'))).toEqual([
      '/app/dns?domain=example.com&dns_type=A&dns_source=cloudflare&dns_proto=DoH',
      '/app/subdomains?domain=example.com&source=all',
    ])
  })
})

describe('routing', () => {
  it('sends unknown paths to home', () => {
    start('/')
    expect(location.pathname).toBe('/app/home')
    expect(document.querySelector('h1')!.textContent).toBe('Research Tool')
  })
})
