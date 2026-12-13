import { html } from 'frame-js'

import { unlessAborted } from '../api/client.ts'
import { currentIp, queryIp } from '../api/ip.ts'
import { ipInfo } from '../components/ip-info.ts'
import { errorLine, queryForm, relatedLinks } from '../components/ui.ts'
import { dnsHref, whoisHref } from '../links.ts'
import { ResearchPage } from './research-page.ts'

type IpQuery = { query: string }

export class IpPage extends ResearchPage {
  render() {
    return html`
      <section class="stack page">
        <header class="page-head">
          <h1>IP addresses</h1>
          <p class="muted">Location, network and owner of an address. Without one, your own is looked up.</p>
        </header>
        <div data-slot="form"></div>
        <div data-slot="error"></div>
        <section class="card stack">
          <h2 class="section-title">IP information</h2>
          <div data-slot="info"></div>
        </section>
        <div data-slot="links"></div>
      </section>`
  }

  postRender() {
    const requested = this.param('query')
    const form = queryForm<IpQuery>(
      [{ name: 'query', label: 'IP address', required: true, value: requested, attrs: { autocomplete: 'off', spellcheck: 'false' } }],
      (values) => this.router.go('ip', { query: values.query.trim() }),
    )
    const error = errorLine()
    const info = ipInfo()
    const links = relatedLinks()

    this.mount('form', form.element)
    this.mount('error', error)
    this.mount('info', info.element)
    this.mount('links', links)

    const run = (query: string) => {
      form.setBusy(true)
      info.setLoading(true)
      queryIp(query, this.signal)
        .then((answer) => {
          info.set(answer)
          const name = answer.reverse_dns
          if (name) {
            links.set([
              { href: dnsHref(name), label: `DNS records for ${name}` },
              { href: whoisHref(name), label: `Whois of ${name}` },
            ])
          }
        })
        .catch(unlessAborted((message) => error.show(message)))
        .finally(() => {
          form.setBusy(false)
          info.setLoading(false)
        })
    }

    if (requested) {
      run(requested)
      return
    }
    // Fall back to the visitor's own address, but only when none was asked for.
    currentIp(this.signal)
      .then((ip) => {
        form.setValues({ query: ip })
        run(ip)
      })
      .catch(unlessAborted((message) => error.show(message)))
  }
}
