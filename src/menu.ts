import type { PageName } from './links.ts'

export type MenuItem = {
  page: PageName
  label: string
  /** One line for the home page. */
  description: string
}

export const menu: MenuItem[] = [
  { page: 'home', label: 'home', description: 'Start page.' },
  { page: 'dns', label: 'dns', description: 'Records of a name, from the resolver and protocol you pick.' },
  { page: 'subdomains', label: 'subdomains', description: 'Hostnames under a domain, with live dns status.' },
  { page: 'whois', label: 'whois', description: 'Registrar, dates, status and contacts, over RDAP or whois.' },
  { page: 'ip', label: 'ip', description: 'Location, network and owner of an address.' },
]
