/** Every api answer wraps its payload in `data`. */
export type BaseResponse<T> = {
  message: string
  data: T
}

/** A choice from one of the api's option endpoints (`/dns/types`, `/subdomains/sources`, …). */
export type QuestionOption = {
  key: string
  value: string
}

export type DnsAnswer = {
  name: string
  type: string
  ttl: number
  data: string
  /** Resolver that answered, e.g. `https://cloudflare-dns.com/dns-query`. */
  server: string
}

/** Liveness of one hostname, as answered by `POST /dns/resolve`. */
export type ResolveStatus = 'active' | 'inactive' | 'error'

export type ResolveResult = {
  name: string
  status: ResolveStatus
  addresses: string[]
}

/** One hostname. The api answers with a `list[str]`. */
export type SubdomainAnswer = string

export type IpAddr = {
  query: string
  status: string
  continent: string
  continent_code: string
  country: string
  country_code: string
  region: string
  region_name: string
  city: string
  district: string
  zip_code: string
  lat: number
  lon: number
  timezone: string
  offset: number
  isp: string
  organization: string
  as_number: string
  as_name: string
  reverse_dns: string
  is_mobile: boolean
  is_proxy: boolean
  is_hosting: boolean
}

export type WhoisContact = {
  roles: string[]
  name: string | null
  organization: string | null
  email: string | null
  phone: string | null
  address: string | null
  url: string | null
}

/** `POST /whois/`. Only rdap answers are parsed, legacy whois comes back in `raw`. */
export type WhoisInfo = {
  domain: string
  protocol: 'rdap' | 'whois'
  handle: string | null
  registrar: string | null
  registrar_url: string | null
  status: string[]
  created: string | null
  updated: string | null
  expires: string | null
  nameservers: string[]
  dnssec: boolean | null
  contacts: WhoisContact[]
  raw: unknown
}

export type PingResponse = {
  title: string
}
