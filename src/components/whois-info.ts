import { el, table } from 'frame-js'

import { dnsHref } from '../links.ts'
import type { WhoisContact, WhoisInfo } from '../types.ts'
import { factsTable } from './facts.ts'
import { iconLink, section } from './ui.ts'

export type WhoisFact = {
  label: string
  value?: string | null
  /** Rendered as a formatted date. */
  date?: string | null
  /** Rendered as a link. */
  href?: string | null
  /** Rendered as tags. */
  tags?: string[]
}

/** The registration facts to list, leaving out empty ones. */
export function whoisFacts(whois: WhoisInfo | undefined): WhoisFact[] {
  if (!whois) {
    return []
  }

  const facts: WhoisFact[] = [
    { label: 'Domain', value: whois.domain },
    { label: 'Source', value: protocolName(whois) },
    { label: 'Registrar', value: whois.registrar, href: whois.registrar_url },
    { label: 'Registered', date: whois.created },
    { label: 'Updated', date: whois.updated },
    { label: 'Expires', date: whois.expires },
    { label: 'Status', tags: whois.status },
    { label: 'DNSSEC', value: whois.dnssec === null ? null : whois.dnssec ? 'signed' : 'unsigned' },
    { label: 'Handle', value: whois.handle },
  ]
  return facts.filter((fact) => !!fact.value || !!fact.date || !!fact.tags?.length)
}

export const protocolName = (whois: WhoisInfo) => (whois.protocol === 'rdap' ? 'RDAP' : 'WHOIS')

/** Contacts worth showing: those with a name, organization or email. */
export const whoisContacts = (whois: WhoisInfo | undefined): WhoisContact[] =>
  (whois?.contacts ?? []).filter((contact) => contact.name || contact.organization || contact.email)

/** Whois answers are plain text already; rdap is json to pretty-print. */
export const rawText = (raw: unknown): string => (typeof raw === 'string' ? raw : JSON.stringify(raw, null, 2))

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' })

/** Registries write dates in many formats; unknown ones are shown as they are. */
export function formatDate(value: string): string {
  const time = Date.parse(value)
  return Number.isNaN(time) ? value : dateFormat.format(time)
}

function renderFact(fact: WhoisFact): Node | string {
  if (fact.tags) {
    return el('span', { class: 'cluster', style: '--gap: var(--space-1)' }, ...fact.tags.map((tag) => el('span', { class: 'tag' }, tag)))
  }
  if (fact.date) {
    return el('time', { title: fact.date, datetime: Number.isNaN(Date.parse(fact.date)) ? null : fact.date }, formatDate(fact.date))
  }
  if (fact.href) {
    return el('a', { href: fact.href, target: '_blank', rel: 'noopener noreferrer' }, fact.value ?? fact.href)
  }
  return fact.value ?? ''
}

function contactsTable(contacts: WhoisContact[]): HTMLElement {
  const name = (c: WhoisContact) => {
    const main = el('span', {}, c.organization || c.name || '')
    return c.organization && c.name && c.name !== c.organization
      ? el('span', { class: 'stack', style: '--gap: 0' }, main, el('span', { class: 'muted' }, c.name))
      : main
  }
  const reach = (c: WhoisContact) =>
    el(
      'span',
      { class: 'stack', style: '--gap: 0' },
      ...(c.email ? [el('a', { href: `mailto:${c.email}` }, c.email)] : []),
      ...(c.phone ? [el('span', { class: 'muted' }, c.phone)] : []),
    )
  return table<WhoisContact>({
    columns: [
      { key: 'roles', label: 'Role', value: (c) => c.roles.join(', ') },
      { key: 'name', label: 'Name', render: name, class: 'break-all' },
      { key: 'email', label: 'Email / Phone', render: reach, class: 'break-all' },
      { key: 'address', label: 'Address', class: 'pre-line' },
    ],
    rows: contacts,
    key: (c) => [c.roles.join(','), c.name, c.organization, c.email].join('|'),
  }).element
}

/** Registration card, then (once there is an answer) nameservers, contacts and the raw answer. */
export function whoisInfo() {
  const facts = factsTable('No registration data.')
  const extra = el('div', { class: 'stack' })
  const element = el('div', { class: 'stack' }, section('Registration', facts.element), extra)

  return {
    element,
    setLoading: facts.setLoading,
    set(whois: WhoisInfo | undefined) {
      facts.set(whoisFacts(whois).map((f) => ({ label: f.label, value: renderFact(f) })))
      extra.empty()
      if (!whois) return

      if (whois.nameservers.length) {
        extra.addChild(
          section(
            'Nameservers',
            el(
              'ul',
              { role: 'list', class: 'stack', style: '--gap: var(--space-1)' },
              ...whois.nameservers.map((ns) =>
                el('li', { class: 'cluster', style: '--gap: var(--space-1)' }, el('span', { class: 'break-all font-bold' }, ns), iconLink(dnsHref(ns), 'dns', `Look up ${ns}`)),
              ),
            ),
          ),
        )
      }

      const contacts = whoisContacts(whois)
      if (contacts.length) extra.addChild(section('Contacts', contactsTable(contacts)))

      extra.addChild(
        el(
          'details',
          { class: 'card disclosure' },
          el('summary', {}, `Raw ${protocolName(whois)} answer`),
          el('pre', { class: 'raw' }, rawText(whois.raw)),
        ),
      )
    },
  }
}
