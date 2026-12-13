import { describe, expect, it } from 'vitest'

import type { IpAddr, WhoisInfo } from '../types.ts'
import { ipFacts } from './ip-info.ts'
import { formatDate, rawText, whoisContacts, whoisFacts } from './whois-info.ts'

const ip: IpAddr = {
  query: '1.1.1.1', status: 'success', continent: 'Oceania', continent_code: 'OC', country: 'Australia',
  country_code: 'AU', region: 'QLD', region_name: 'Queensland', city: 'South Brisbane', district: '',
  zip_code: '4101', lat: -27.4766, lon: 153.0166, timezone: 'Australia/Brisbane', offset: 36000,
  isp: 'Cloudflare, Inc', organization: 'APNIC and Cloudflare DNS Resolver project', as_number: 'AS13335',
  as_name: 'CLOUDFLARENET', reverse_dns: 'one.one.one.one', is_mobile: false, is_proxy: false, is_hosting: true,
}

const whois: WhoisInfo = {
  domain: 'example.com', protocol: 'rdap', handle: null, registrar: 'RESERVED-Internet Assigned Numbers Authority',
  registrar_url: null, status: ['client delete prohibited'], created: '1995-08-14T04:00:00Z', updated: null,
  expires: 'not a date', nameservers: ['a.iana-servers.net'], dnssec: true,
  contacts: [
    { roles: ['registrant'], name: null, organization: null, email: null, phone: '+1', address: null, url: null },
    { roles: ['abuse'], name: 'Abuse', organization: null, email: 'abuse@example.com', phone: null, address: null, url: null },
  ],
  raw: { objectClassName: 'domain' },
}

describe('ipFacts', () => {
  it('lists the filled values and every flag', () => {
    const facts = ipFacts(ip)
    expect(facts.find((f) => f.label === 'Location')!.value).toBe('South Brisbane, Queensland, Australia')
    expect(facts.find((f) => f.label === 'Timezone')!.value).toBe('Australia/Brisbane (UTC+36000)')
    expect(facts.find((f) => f.label === 'AS')!.value).toBe('AS13335 CLOUDFLARENET')
    expect(facts.filter((f) => f.flag !== undefined).map((f) => f.flag)).toEqual([false, false, true])
  })

  it('is empty without an answer', () => {
    expect(ipFacts(undefined)).toEqual([])
  })
})

describe('whoisFacts', () => {
  it('leaves out empty facts', () => {
    expect(whoisFacts(whois).map((f) => f.label)).toEqual([
      'Domain', 'Source', 'Registrar', 'Registered', 'Expires', 'Status', 'DNSSEC',
    ])
  })

  it('keeps contacts that can be reached or named', () => {
    expect(whoisContacts(whois).map((c) => c.roles[0])).toEqual(['abuse'])
  })

  it('shows unparseable dates as they are', () => {
    expect(formatDate('not a date')).toBe('not a date')
    expect(formatDate('1995-08-14T04:00:00Z')).toMatch(/1995/)
  })

  it('pretty-prints rdap json and keeps whois text', () => {
    expect(rawText('Domain Name: X')).toBe('Domain Name: X')
    expect(rawText({ a: 1 })).toBe('{\n  "a": 1\n}')
  })
})
