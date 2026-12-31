import type { Language } from '../report/copy.js'

// Only the visible, locally authored instruction immediately before the button.
export function clipboard() {
  document.addEventListener('click', async event => {
    const button = event.target
    if (!(button instanceof HTMLButtonElement) || !event.isTrusted || !button.hasAttribute('data-copy')) return
    const text = button.previousElementSibling?.textContent
    if (!text) return
    const original = button.textContent
    button.disabled = true
    try {
      await navigator.clipboard.writeText(text)
      button.textContent = button.dataset.success!
    } catch { button.textContent = button.dataset.failure! }
    setTimeout(() => { button.textContent = original; button.disabled = false }, 2000)
  })
}

export async function standalone(body: string, css: string, lang: Language) {
  const script = '(' + clipboard.toString() + ')()'
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(script))
  const hash = btoa(String.fromCharCode(...new Uint8Array(digest)))
  const policy = "default-src 'none'; img-src data:; style-src 'unsafe-inline'; script-src 'sha256-" + hash + "'; base-uri 'none'; form-action 'none'"
  return '<!doctype html><html lang="' + lang + '"><head><meta charset="utf-8">' +
    '<meta http-equiv="Content-Security-Policy" content="' + policy + '">' +
    '<meta name="viewport" content="width=device-width,initial-scale=1"><title>16Vibes</title>' +
    '<style>' + css + '</style></head><body>' + body + '<script>' + script + '</script></body></html>'
}
