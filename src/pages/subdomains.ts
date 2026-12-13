import { html } from 'frame-js'

import { unlessAborted } from '../api/client.ts'
import { querySubdomains, subdomainSources } from '../api/subdomains.ts'
import { ipInspector } from '../components/ip-inspector.ts'
import { subdomainsTable } from '../components/subdomains-table.ts'
import { errorLine, queryForm, relatedLinks, toOptions } from '../components/ui.ts'
import { dnsHref, whoisHref } from '../links.ts'
import { ResearchPage } from './research-page.ts'

type SubdomainQuery = { domain: string; source: string }

export class SubdomainsPage extends ResearchPage {
  render() {
    return html`
      <section class="stack page">
        <header class="page-head">
          <h1>Subdomains</h1>
          <p class="muted">Hostnames under a domain. Open a row for its records; the DNS column checks the page you see.</p>
        </header>
        <div data-slot="form"></div>
        <div data-slot="links"></div>
        <div data-slot="error"></div>
        <section class="card stack">
          <h2 class="section-title">Subdomains</h2>
          <div data-slot="table"></div>
        </section>
        <div data-slot="inspector"></div>
      </section>`
  }

  postRender() {
    const query: SubdomainQuery = {
      domain: this.param('domain'),
      source: this.param('source', 'all'),
    }

    const form = queryForm<SubdomainQuery>(
      [
        { name: 'domain', label: 'Domain name', required: true, value: query.domain, attrs: { autocomplete: 'off', spellcheck: 'false' } },
        { name: 'source', label: 'Subdomain source', kind: 'select', required: true, value: query.source },
      ],
      (values) => this.router.go('subdomains', { ...values, domain: values.domain.trim() }),
    )
    const links = relatedLinks()
    const error = errorLine()
    const inspector = ipInspector(this.signal)
    const names = subdomainsTable({ onInspectIp: (ip) => inspector.show(ip), signal: this.signal })

    this.mount('form', form.element)
    this.mount('links', links)
    this.mount('error', error)
    this.mount('table', names.element)
    this.mount('inspector', inspector.element)

    subdomainSources()
      .then((list) => form.setOptions('source', toOptions(list)))
      .catch(unlessAborted((message) => error.show(message)))

    if (!query.domain) return
    links.set([
      { href: dnsHref(query.domain), label: `DNS records of ${query.domain}` },
      { href: whoisHref(query.domain), label: `Whois of ${query.domain}` },
    ])

    form.setBusy(true)
    names.setLoading(true)
    querySubdomains(query.domain, query.source, this.signal)
      .then((answers) => names.setNames(answers))
      .catch(unlessAborted((message) => error.show(message)))
      .finally(() => {
        form.setBusy(false)
        names.setLoading(false)
      })
  }
}
