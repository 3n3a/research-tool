import { html } from 'frame-js'

import { unlessAborted } from '../api/client.ts'
import { queryWhois } from '../api/whois.ts'
import { errorLine, queryForm, relatedLinks } from '../components/ui.ts'
import { whoisInfo } from '../components/whois-info.ts'
import { dnsHref, subdomainsHref } from '../links.ts'
import type { WhoisInfo } from '../types.ts'
import { ResearchPage } from './research-page.ts'

type WhoisQuery = { domain: string }

/** The registered domain the answer is about, which can be a parent of the query. */
export function registeredDomain(query: string, answer: WhoisInfo | undefined): string {
  return answer?.domain ?? query
}

/** Whether the answer is about a parent domain because the query is not registered itself. */
export function isParentAnswer(query: string, answer: WhoisInfo | undefined): boolean {
  return !!answer && !!query && answer.domain !== query.trim().toLowerCase()
}

export class WhoisPage extends ResearchPage {
  render() {
    return html`
      <section class="stack page">
        <header class="page-head">
          <h1>Whois</h1>
          <p class="muted">Registration data over RDAP, or classic whois for tlds without it. A subdomain is looked up as its registered domain.</p>
        </header>
        <div data-slot="form"></div>
        <div data-slot="links"></div>
        <p class="muted" data-slot="note" hidden></p>
        <div data-slot="error"></div>
        <div data-slot="info"></div>
      </section>`
  }

  postRender() {
    const domain = this.param('domain')
    const form = queryForm<WhoisQuery>(
      [{ name: 'domain', label: 'Domain name', required: true, value: domain, attrs: { autocomplete: 'off', spellcheck: 'false' } }],
      (values) => this.router.go('whois', { domain: values.domain.trim() }),
    )
    const links = relatedLinks()
    const error = errorLine()
    const info = whoisInfo()
    const note = this.slot('note') as HTMLElement

    this.mount('form', form.element)
    this.mount('links', links)
    this.mount('error', error)
    this.mount('info', info.element)

    const showLinks = (name: string) =>
      links.set([
        { href: dnsHref(name), label: `DNS records of ${name}` },
        { href: subdomainsHref(name), label: `Subdomains of ${name}` },
      ])

    if (!domain) return
    showLinks(domain)

    form.setBusy(true)
    info.setLoading(true)
    queryWhois(domain, this.signal)
      .then((answer) => {
        info.set(answer)
        showLinks(registeredDomain(domain, answer))
        if (isParentAnswer(domain, answer)) {
          note.setText(`${domain} is not registered itself; showing its registered domain ${answer.domain}.`)
          note.hidden = false
        }
      })
      .catch(unlessAborted((message) => error.show(message)))
      .finally(() => {
        form.setBusy(false)
        info.setLoading(false)
      })
  }
}
