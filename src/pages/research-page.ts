import { $, Page } from 'frame-js'

/** Base for every page: a signal that aborts the page's requests when it is left. */
export class ResearchPage extends Page {
  private controller = new AbortController()

  /** Pass to every request; aborted when another page replaces this one. */
  get signal(): AbortSignal {
    return this.controller.signal
  }

  /** An element of this page by its `data-slot` name. */
  protected slot(name: string): Element {
    const found = $(`[data-slot="${name}"]`, this.outlet)
    if (!found) throw new Error(`slot ${name} not found`)
    return found
  }

  /** Puts `node` in place of the slot placeholder. */
  protected mount(name: string, node: Node): void {
    this.slot(name).replaceWith(node)
  }

  /** A param, trimmed, or `fallback` when missing or empty. */
  protected param(name: string, fallback = ''): string {
    return this.params.get(name)?.trim() || fallback
  }

  destroy(): void {
    this.controller.abort()
  }
}
