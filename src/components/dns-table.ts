import { el, table } from 'frame-js'

import { dnsHref, subdomainsHref } from '../links.ts'
import type { DnsAnswer } from '../types.ts'
import { iconLink } from './ui.ts'

/** What the `data` of a record points at, and so what you can do with it. */
export type DnsTarget =
  | { kind: 'ip'; value: string }
  | { kind: 'host'; value: string }
  | { kind: 'text'; value: string }

const IP_TYPES = ['A', 'AAAA']
/** Types whose rdata ends in a hostname, mapped to the field that holds it. */
const HOST_TYPES: Record<string, 'only' | 'last'> = {
  CNAME: 'only',
  DNAME: 'only',
  NS: 'only',
  PTR: 'only',
  // "10 mx.example.com." and "0 5 5060 sip.example.com." both end in the name.
  MX: 'last',
  SRV: 'last',
}

/**
 * Classifies a record so the table knows whether its value can be inspected as
 * an ip, followed as a hostname, or just printed.
 */
export function dnsTarget(record: Pick<DnsAnswer, 'type' | 'data'>): DnsTarget {
  const data = (record.data ?? '').trim()
  const type = (record.type ?? '').toUpperCase()

  if (IP_TYPES.includes(type)) {
    return { kind: 'ip', value: data }
  }

  const position = HOST_TYPES[type]
  if (position) {
    const fields = data.split(/\s+/)
    const candidate = (position === 'last' ? fields[fields.length - 1] : fields[0]).replace(/\.$/, '').toLowerCase()
    // A root target ("."), or anything that is not a name, is not followable.
    if (candidate.includes('.') && !candidate.includes('/')) {
      return { kind: 'host', value: candidate }
    }
  }

  return { kind: 'text', value: data }
}

type DnsRow = DnsAnswer & { target: DnsTarget }

export type DnsTableOptions = {
  /** Resolver and protocol the drill-down links keep using. */
  source: string
  protocol: string
  /** An `A` / `AAAA` value was clicked. */
  onInspectIp(ip: string): void
  /** Text filter above the table. Default `true`; off when nested. */
  filter?: boolean
}

export type DnsTable = {
  element: HTMLElement
  setRecords(records: DnsAnswer[]): void
  setLoading(loading: boolean): void
}

export function dnsTable(options: DnsTableOptions): DnsTable {
  const data = (row: DnsRow): Node => {
    const value = el('span', { class: 'break-all' }, row.data)
    switch (row.target.kind) {
      case 'ip': {
        const ip = row.target.value
        return el(
          'button',
          { type: 'button', class: 'button button-text button-sm inspect', title: `Show ip information for ${ip}` },
          value,
          el('span', { 'aria-hidden': 'true', class: 'muted' }, 'ⓘ'),
        ).on('click', () => options.onInspectIp(ip))
      }
      case 'host': {
        const host = row.target.value
        return el(
          'span',
          { class: 'cluster', style: '--gap: var(--space-1)' },
          value,
          iconLink(dnsHref(host, 'A', options.source, options.protocol), 'dns', `Look up ${host}`),
          iconLink(subdomainsHref(host), 'subs', `Find subdomains of ${host}`),
        )
      }
      default:
        return value
    }
  }

  const t = table<DnsRow>({
    columns: [
      { key: 'name', label: 'Name', sortable: true, class: 'break-all' },
      { key: 'type', label: 'Type', sortable: true },
      { key: 'ttl', label: 'TTL', sortable: true, class: 'tabular-nums' },
      { key: 'data', label: 'Data', render: data },
      { key: 'server', label: 'Server', class: 'break-all muted' },
    ],
    key: (row) => `${row.name} ${row.type} ${row.data}`,
    pageSize: 15,
    filter: options.filter === false ? false : { placeholder: 'Filter records' },
    empty: 'No dns records.',
    class: 'table-dns',
  })

  return {
    element: t.element,
    setRecords: (records) => t.setRows(records.map((r) => ({ ...r, target: dnsTarget(r) }))),
    setLoading: (loading) => t.setLoading(loading),
  }
}
