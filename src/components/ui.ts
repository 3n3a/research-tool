import { el, field, form, type FieldSpec, type Form } from 'frame-js'

/** A titled card section. */
export function section(title: string, ...children: (Node | string)[]): HTMLElement {
  return el('section', { class: 'card stack' }, el('h2', { class: 'section-title' }, title), ...children)
}

/** An error line that hides itself while empty. */
export function errorLine(): HTMLParagraphElement & { show(message: string | null): void } {
  const p = el('p', { class: 'error', role: 'alert', hidden: true }) as HTMLParagraphElement & {
    show(message: string | null): void
  }
  p.show = (message) => {
    p.setText(message ?? '')
    p.hidden = !message
  }
  return p
}

export type RelatedLink = { href: string; label: string }

/** Links to the other views of the same name. */
export function relatedLinks(): HTMLElement & { set(links: RelatedLink[]): void } {
  const nav = el('nav', { class: 'related cluster', 'aria-label': 'Related lookups', hidden: true }) as HTMLElement & {
    set(links: RelatedLink[]): void
  }
  nav.set = (links) => {
    nav.empty().addChild(...links.map((l) => el('a', { class: 'button button-text button-sm', href: l.href }, '→ ' + l.label)))
    nav.hidden = !links.length
  }
  return nav
}

/** A compact icon-like link or button with a text glyph and an accessible title. */
export function iconLink(href: string, glyph: string, title: string, external = false): HTMLAnchorElement {
  return el(
    'a',
    {
      class: 'button button-text button-sm',
      href,
      title,
      'aria-label': title,
      target: external ? '_blank' : null,
      rel: external ? 'noopener noreferrer' : null,
    },
    glyph,
  )
}

/** The query form of a page: fields in a row and a submit button. */
export function queryForm<T extends Record<string, string>>(
  fields: FieldSpec[],
  onSubmit: (values: T) => void,
  submitLabel = 'Search',
): Form<T> {
  const element = el(
    'form',
    { class: 'form', role: 'search' },
    ...fields.map(field),
    el('button', { type: 'submit', class: 'button button-primary' }, submitLabel),
  )
  return form<T>(element, { onSubmit })
}

/** A select's options from an option endpoint: `key` is the label. */
export const toOptions = (options: { key: string; value: string }[]) =>
  options.map((o) => ({ label: o.key, value: o.value }))
