import { el, isAbort, store, table } from 'frame-js'

import { dnsTypes, queryDns, resolveNames } from '../api/dns.ts'
import { errorMessage } from '../api/client.ts'
import { DEFAULT_PROTOCOL, DEFAULT_SOURCE, dnsHref, subdomainsHref } from '../links.ts'
import type { DnsAnswer, ResolveResult, ResolveStatus, SubdomainAnswer } from '../types.ts'
import { dnsTable, type DnsTable } from './dns-table.ts'
import { errorLine, iconLink, toOptions } from './ui.ts'

/** Resolver used for liveness and for the records inside an expanded row. */
const ROW_SOURCE = DEFAULT_SOURCE
const ROW_PROTOCOL = DEFAULT_PROTOCOL

/** Which rows the dns status filter lets through. */
export type LivenessFilter = 'all' | 'active' | 'inactive'

/** What the status column shows: an answer, or that one is on its way. */
export type Liveness = ResolveStatus | 'pending'

/**
 * Whether a row passes the status filter. Rows without an answer yet are only
 * shown unfiltered: hiding them would make the page flicker as answers land.
 */
export function passesLiveness(filter: LivenessFilter, liveness: Liveness | undefined): boolean {
  if (filter === 'all') {
    return true
  }
  return liveness === filter
}

const LIVENESS_FILTERS: { label: string; value: LivenessFilter }[] = [
  { label: 'All', value: 'all' },
  { label: 'Resolving', value: 'active' },
  { label: 'Not resolving', value: 'inactive' },
]

type Row = { name: string }

type RowState = { records: DnsAnswer[]; isLoading: boolean; errorMessage: string | null }

/** The content of an open row: its caption, records table and error line. */
type Detail = { caption: HTMLElement; records: DnsTable; error: ReturnType<typeof errorLine> }

export type SubdomainsTableOptions = {
  onInspectIp(ip: string): void
  /** Aborts the component's requests when the page goes away. */
  signal: AbortSignal
}

export type SubdomainsTable = {
  element: HTMLElement
  setNames(names: SubdomainAnswer[]): void
  setLoading(loading: boolean): void
}

export function subdomainsTable({ onInspectIp, signal }: SubdomainsTableOptions): SubdomainsTable {
  const filter = store<LivenessFilter>('all')
  const recordType = store('A')
  /**
   * Dns answers per hostname. Filled one page at a time (see `resolvePage`) so a
   * search with thousands of results never fires thousands of queries; the api
   * additionally caches every answer per resolver.
   */
  const liveness = store<Record<string, ResolveResult | 'pending'>>({})
  /** Records per record type and hostname, so reopening a row is free. */
  const rowStates = new Map<string, RowState>()
  const details = new Map<string, Detail>()

  const status = (name: string): Liveness | undefined => {
    const answer = liveness.get()[name]
    return answer === 'pending' ? 'pending' : answer?.status
  }

  // Toolbar: status filter and record type
  const segmented = el(
    'fieldset',
    { class: 'segmented' },
    el('legend', { class: 'visually-hidden' }, 'DNS status'),
    ...LIVENESS_FILTERS.map((f) =>
      el(
        'label',
        {},
        el('input', { type: 'radio', name: 'liveness', value: f.value, checked: f.value === filter.get() }),
        f.label,
      ),
    ),
  ).on('change', (e) => filter.set((e.target as HTMLInputElement).value as LivenessFilter))
  const hiddenNote = el('span', { class: 'muted hidden-note', 'aria-live': 'polite' })

  const typeSelect = el('select', { class: 'input', id: 'record-type' }, el('option', { value: 'A' }, 'A'))
  typeSelect.on('change', () => recordType.set(typeSelect.value))
  dnsTypes()
    .then((types) => {
      if (!types.length) return
      typeSelect.empty().addChild(...toOptions(types).map((o) => el('option', { value: o.value }, o.label)))
      typeSelect.value = recordType.get()
    })
    .catch(() => {
      // keep the single 'A' option
    })

  const toolbar = [
    el('div', { class: 'cluster', style: '--gap: var(--space-2)' }, segmented, hiddenNote),
    el(
      'label',
      { class: 'cluster record-type', style: '--gap: var(--space-2)' },
      el('span', { class: 'muted' }, 'Records'),
      typeSelect,
    ),
  ]

  // Rows
  const statusCell = (row: Row): Node | string => {
    const answer = liveness.get()[row.name]
    switch (status(row.name)) {
      case 'active':
        return el(
          'span',
          { class: 'tag tag-success', title: answer && answer !== 'pending' ? answer.addresses.join(', ') : '' },
          'resolves',
        )
      case 'inactive':
        return el('span', { class: 'tag' }, 'no answer')
      case 'error':
        return el('span', { class: 'tag tag-warn', title: 'Resolver timed out or failed' }, 'error')
      case 'pending':
        return el('span', { class: 'spinner muted', role: 'status', title: 'Resolving', 'aria-label': 'Resolving' })
      default:
        return ''
    }
  }

  const linksCell = (row: Row): Node =>
    el(
      'span',
      { class: 'cluster', style: '--gap: 0' },
      iconLink(dnsHref(row.name, recordType.get(), ROW_SOURCE, ROW_PROTOCOL), 'dns', `Open ${row.name} in dns lookup`),
      iconLink(subdomainsHref(row.name), 'subs', `Find subdomains of ${row.name}`),
      iconLink(`https://${row.name}`, '↗', `Visit https://${row.name}`, true),
    )

  function renderDetail(name: string): void {
    const detail = details.get(name)
    if (!detail) return
    const state = rowStates.get(`${recordType.get()}:${name}`) ?? { records: [], isLoading: true, errorMessage: null }
    detail.caption.setText(`${recordType.get()} records for ${name}`)
    detail.records.setRecords(state.records)
    detail.records.setLoading(state.isLoading)
    detail.error.show(state.errorMessage)
  }

  /** Loads the records of an open row for the current type, unless cached. */
  function load(name: string): void {
    const type = recordType.get()
    const key = `${type}:${name}`
    if (rowStates.has(key)) {
      renderDetail(name)
      return
    }
    rowStates.set(key, { records: [], isLoading: true, errorMessage: null })
    renderDetail(name)
    queryDns(name, type, ROW_SOURCE, ROW_PROTOCOL, signal)
      .then((records) => rowStates.set(key, { records, isLoading: false, errorMessage: null }))
      .catch((error) => {
        if (isAbort(error)) return
        rowStates.set(key, { records: [], isLoading: false, errorMessage: errorMessage(error) })
      })
      .finally(() => {
        if (recordType.get() === type) renderDetail(name)
      })
  }

  function expand(row: Row): Node {
    const detail: Detail = {
      caption: el('p', { class: 'muted' }),
      records: dnsTable({ source: ROW_SOURCE, protocol: ROW_PROTOCOL, onInspectIp, filter: false }),
      error: errorLine(),
    }
    details.set(row.name, detail)
    return el('div', { class: 'stack', style: '--gap: var(--space-2)' }, detail.caption, detail.records.element, detail.error)
  }

  /**
   * Resolve the names on the page the table currently shows (after its own
   * text filter and sort), skipping any already answered or in flight.
   */
  function resolvePage(view: Row[]): void {
    const known = liveness.get()
    const names = view.map((row) => row.name).filter((name) => !known[name])
    if (!names.length) return

    liveness.update((states) => {
      const next = { ...states }
      for (const name of names) next[name] = 'pending'
      return next
    })

    resolveNames(names, ROW_SOURCE, signal)
      .then((results) =>
        liveness.update((states) => {
          const next = { ...states }
          for (const result of results) next[result.name] = result
          return next
        }),
      )
      // Forget the names so the next page view retries them.
      .catch(() =>
        liveness.update((states) => {
          const next = { ...states }
          for (const name of names) delete next[name]
          return next
        }),
      )
  }

  const t = table<Row>({
    columns: [
      { key: 'name', label: 'Name', sortable: true, class: 'break-all font-bold' },
      { key: 'dns', label: 'DNS', render: statusCell, title: `A / AAAA answer from ${ROW_SOURCE}, checked per page`, value: (row) => status(row.name) },
      { key: 'links', label: 'Links', render: linksCell, value: () => '' },
    ],
    key: (row) => row.name,
    pageSize: 20,
    pageSizes: [20, 50, 100],
    filter: { placeholder: 'Filter subdomains' },
    toolbar,
    empty: 'No subdomains.',
    expand,
    expandLabel: (row, open) => `${open ? 'Hide' : 'Show'} ${recordType.get()} records of ${row.name}`,
    onToggle: (row, open) => {
      if (open) load(row.name)
      else details.delete(row.name)
    },
    rowFilter: (row) => passesLiveness(filter.get(), status(row.name)),
    onView: (view, hidden) => {
      hiddenNote.setText(hidden ? `${hidden} hidden on this page` : '')
      // After the render: resolving updates state, which renders again
      queueMicrotask(() => resolvePage(view))
    },
  })

  // The first call of each subscription is the initial value: nothing to redo yet
  let ready = false
  liveness.subscribe(() => ready && t.refresh())
  filter.subscribe(() => ready && t.refresh())
  // Rows already open still show the previous type, so reload them.
  recordType.subscribe(() => {
    if (!ready) return
    t.refresh()
    for (const row of t.expanded()) load(row.name)
  })
  ready = true

  return {
    element: t.element,
    setNames(names) {
      t.setRows(names.map((name) => ({ name })))
    },
    setLoading: (loading) => t.setLoading(loading),
  }
}
