import type { IpAddr } from '../types.ts'
import { factsTable, yesNo, type Fact } from './facts.ts'

export type IpFact = {
  label: string
  value: string
  /** Rendered as a yes/no tag instead of text when set. */
  flag?: boolean
}

/** What the ip card lists, leaving out empty values. */
export function ipFacts(ip: IpAddr | undefined): IpFact[] {
  if (!ip) {
    return []
  }

  const place = [ip.city, ip.district, ip.region_name, ip.country].filter((part) => !!part).join(', ')

  const facts: IpFact[] = [
    { label: 'IP', value: ip.query },
    { label: 'Reverse DNS', value: ip.reverse_dns },
    { label: 'Location', value: place },
    { label: 'Postal code', value: ip.zip_code },
    { label: 'Continent', value: ip.continent ? `${ip.continent} (${ip.continent_code})` : '' },
    { label: 'Coordinates', value: `${ip.lat}, ${ip.lon}` },
    { label: 'Timezone', value: ip.timezone ? `${ip.timezone} (UTC${ip.offset >= 0 ? '+' : ''}${ip.offset})` : '' },
    { label: 'ISP', value: ip.isp },
    { label: 'Organization', value: ip.organization },
    { label: 'AS', value: [ip.as_number, ip.as_name].filter((part) => !!part).join(' ') },
    { label: 'Mobile network', value: '', flag: ip.is_mobile },
    { label: 'Proxy or VPN', value: '', flag: ip.is_proxy },
    { label: 'Hosting provider', value: '', flag: ip.is_hosting },
  ]
  return facts.filter((fact) => fact.flag !== undefined || !!fact.value)
}

export function ipInfo() {
  const t = factsTable('No ip information.')
  return {
    element: t.element,
    setLoading: t.setLoading,
    set(ip: IpAddr | undefined) {
      t.set(
        ipFacts(ip).map((f): Fact => ({ label: f.label, value: f.flag === undefined ? f.value : yesNo(f.flag) })),
      )
    },
  }
}
