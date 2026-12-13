import { html } from 'frame-js'

import { dnsProtocols, dnsSources, dnsTypes } from '../api/dns.ts'
import { queryDns } from '../api/dns.ts'
import { unlessAborted } from '../api/client.ts'
import { dnsTable } from '../components/dns-table.ts'
import { ipInspector } from '../components/ip-inspector.ts'
import { errorLine, queryForm, relatedLinks, toOptions } from '../components/ui.ts'
import { subdomainsHref, whoisHref } from '../links.ts'
import { ResearchPage } from './research-page.ts'

type DnsQuery = { domain: string; dns_type: string; dns_source: string; dns_proto: string }

export class DnsPage extends ResearchPage {
  render() {
    return html`
      <section class="stack page">
        <header class="page-head">
          <h1>DNS lookup</h1>
          <p class="muted">Records of a name, from the resolver and protocol you pick.</p>
        </header>
        <div data-slot="form"></div>
        <div data-slot="links"></div>
        <div data-slot="error"></div>
        <section class="card stack">
          <h2 class="section-title">DNS records</h2>
          <div data-slot="table"></div>
        </section>
        <div data-slot="inspector"></div>
      </section>`
  }

  postRender() {
    const query: DnsQuery = {
      domain: this.param('domain'),
      dns_type: this.param('dns_type', 'A'),
      dns_source: this.param('dns_source', 'cloudflare'),
      dns_proto: this.param('dns_proto', 'DoT'),
    }

    const form = queryForm<DnsQuery>(
      [
        { name: 'domain', label: 'Domain name', required: true, value: query.domain, attrs: { autocomplete: 'off', spellcheck: 'false' } },
        { name: 'dns_type', label: 'Record type', kind: 'select', required: true, value: query.dns_type },
        { name: 'dns_source', label: 'Resolver', kind: 'select', required: true, value: query.dns_source },
        { name: 'dns_proto', label: 'Protocol', kind: 'select', required: true, value: query.dns_proto },
      ],
      (values) => this.router.go('dns', { ...values, domain: values.domain.trim() }),
    )
    const links = relatedLinks()
    const error = errorLine()
    const inspector = ipInspector(this.signal)
    const records = dnsTable({
      source: query.dns_source,
      protocol: query.dns_proto,
      onInspectIp: (ip) => inspector.show(ip),
    })

    this.mount('form', form.element)
    this.mount('links', links)
    this.mount('error', error)
    this.mount('table', records.element)
    this.mount('inspector', inspector.element)

    const options = [
      ['dns_type', dnsTypes],
      ['dns_source', dnsSources],
      ['dns_proto', dnsProtocols],
    ] as const
    for (const [name, load] of options) {
      load()
        .then((list) => form.setOptions(name, toOptions(list)))
        .catch(unlessAborted((message) => error.show(message)))
    }

    if (!query.domain) return
    links.set([
      { href: subdomainsHref(query.domain), label: `Subdomains of ${query.domain}` },
      { href: whoisHref(query.domain), label: `Whois of ${query.domain}` },
    ])

    form.setBusy(true)
    records.setLoading(true)
    queryDns(query.domain, query.dns_type, query.dns_source, query.dns_proto, this.signal)
      .then((answers) => records.setRecords(answers))
      .catch(unlessAborted((message) => error.show(message)))
      .finally(() => {
        form.setBusy(false)
        records.setLoading(false)
      })
  }
}
