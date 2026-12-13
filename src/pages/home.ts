import { html } from 'frame-js'

import { pageHref } from '../links.ts'
import { menu } from '../menu.ts'
import { ResearchPage } from './research-page.ts'

export class HomePage extends ResearchPage {
  render() {
    const tools = menu.filter((item) => item.page !== 'home')
    return html`
      <section class="stack page">
        <header class="page-head">
          <h1>Research Tool</h1>
          <p class="muted">Look up a domain, then follow the trail: subdomains, records, owners and addresses.</p>
        </header>
        <nav class="grid tools" style="--min: 15rem" aria-label="Tools">
          ${tools.map(
            (item) => html`
              <a class="card tool" href="${pageHref(item.page)}">
                <span class="tool-name">${item.label} <span aria-hidden="true">→</span></span>
                <span class="muted">${item.description}</span>
              </a>`,
          )}
        </nav>
      </section>`
  }
}
