import { toQuery, type Params } from 'frame-js'

/** Every page lives under this path; the router is started with the same base. */
export const BASE = '/app/'

export type PageName = 'home' | 'dns' | 'subdomains' | 'whois' | 'ip'

export function pageHref(page: PageName, params?: Params): string {
  return BASE + page + toQuery(params)
}

/** Resolver and protocol drill-down links use unless told otherwise. */
export const DEFAULT_SOURCE = 'cloudflare'
export const DEFAULT_PROTOCOL = 'DoH'

export function dnsHref(domain: string, type = 'A', source = DEFAULT_SOURCE, protocol = DEFAULT_PROTOCOL): string {
  return pageHref('dns', { domain, dns_type: type, dns_source: source, dns_proto: protocol })
}

export function subdomainsHref(domain: string): string {
  return pageHref('subdomains', { domain, source: 'all' })
}

export function whoisHref(domain: string): string {
  return pageHref('whois', { domain })
}

export function ipHref(query: string): string {
  return pageHref('ip', { query })
}
