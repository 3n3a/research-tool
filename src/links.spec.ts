import { describe, expect, it } from 'vitest'

import { dnsHref, ipHref, subdomainsHref, whoisHref } from './links.ts'

describe('links', () => {
  it('builds the deep links the pages read', () => {
    expect(dnsHref('example.com')).toBe('/app/dns?domain=example.com&dns_type=A&dns_source=cloudflare&dns_proto=DoH')
    expect(dnsHref('example.com', 'MX', 'google', 'DoT')).toBe(
      '/app/dns?domain=example.com&dns_type=MX&dns_source=google&dns_proto=DoT',
    )
    expect(subdomainsHref('example.com')).toBe('/app/subdomains?domain=example.com&source=all')
    expect(whoisHref('example.com')).toBe('/app/whois?domain=example.com')
    expect(ipHref('2001:db8::1')).toBe('/app/ip?query=2001%3Adb8%3A%3A1')
  })
})
