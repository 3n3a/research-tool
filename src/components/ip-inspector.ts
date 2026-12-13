import { dialog, el, isAbort } from 'frame-js'

import { errorMessage } from '../api/client.ts'
import { queryIp } from '../api/ip.ts'
import { ipHref } from '../links.ts'
import { ipInfo } from './ip-info.ts'
import { errorLine } from './ui.ts'

/**
 * Looks up an ip address in a side drawer, so a dns answer can be inspected
 * without leaving the page it was found on.
 */
export function ipInspector(signal: AbortSignal) {
  const title = el('strong', { class: 'break-all' })
  const info = ipInfo()
  const error = errorLine()
  const pageLink = el('a', { class: 'button button-text', 'data-close': '' }, '→ Open on the ip page')
  const element = el(
    'dialog',
    { class: 'drawer', 'aria-labelledby': 'ip-inspector-title' },
    el(
      'header',
      { class: 'dialog-header' },
      el('span', { 'aria-hidden': 'true', class: 'muted' }, 'ip'),
      title.attr('id', 'ip-inspector-title'),
      el('span', { class: 'spacer' }),
      el('button', { type: 'button', class: 'button button-text button-sm', 'data-close': '', 'aria-label': 'Close' }, '[close]'),
    ),
    el('div', { class: 'dialog-body stack' }, info.element, error, pageLink),
  )

  /** The address being shown; answers for an earlier one are dropped. */
  let current: string | null = null
  let request: AbortController | undefined
  const drawer = dialog(element, {
    onClose: () => {
      current = null
      request?.abort()
    },
  })
  signal.addEventListener('abort', () => {
    request?.abort()
    drawer.destroy()
  })

  return {
    element,
    show(ip: string) {
      current = ip
      title.setText(ip)
      pageLink.attr('href', ipHref(ip))
      info.set(undefined)
      info.setLoading(true)
      error.show(null)
      drawer.open()

      request?.abort()
      request = new AbortController()
      queryIp(ip, request.signal)
        .then((answer) => {
          if (current === ip) info.set(answer)
        })
        .catch((e) => {
          if (current === ip && !isAbort(e)) error.show(errorMessage(e))
        })
        .finally(() => {
          if (current === ip) info.setLoading(false)
        })
    },
  }
}
