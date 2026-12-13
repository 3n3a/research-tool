import { el, table } from 'frame-js'

/** A label/value table (`.table-kv`). Values are rendered by the caller. */
export type Fact = { label: string; value: Node | string }

export function factsTable(empty: string) {
  const t = table<Fact>({
    columns: [
      { key: 'label', label: 'Field', rowHeader: true },
      { key: 'value', label: 'Value', render: (fact) => fact.value, class: 'break-all', value: () => '' },
    ],
    key: (fact) => fact.label,
    head: false,
    class: 'table-kv',
    empty,
  })
  return { element: t.element, set: (facts: Fact[]) => t.setRows(facts), setLoading: (b: boolean) => t.setLoading(b) }
}

export const yesNo = (flag: boolean, warnOnYes = true): HTMLElement =>
  el('span', { class: `tag ${flag === warnOnYes ? 'tag-warn' : 'tag-success'}` }, flag ? 'yes' : 'no')
