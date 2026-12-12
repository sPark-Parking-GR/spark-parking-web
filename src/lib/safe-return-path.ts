export const DASHBOARD_HOME = '/dashboard'

const RESOLUTION_BASE = 'https://return-path.invalid'
// Browsers' URL parsers strip tabs and newlines and read a backslash as a slash, so
// `/\t/evil.example` or `/\evil.example` reach the address bar as `//evil.example`.
// eslint-disable-next-line no-control-regex
const UNSAFE_CHARACTERS = /[\u0000-\u001f\u007f\\]/

/**
 * Only same-origin paths are honoured; anything else falls back to the home page, closing the
 * open-redirect vector on the `from` query param. The value is resolved the way a browser
 * would and must stay on the placeholder origin, and only its path, query and hash come back,
 * so dot segments (`/.//evil.example`) cannot collapse into a protocol-relative URL either.
 */
export function safeReturnPath(from: string | undefined): string {
  if (!from || !from.startsWith('/') || from.startsWith('//') || UNSAFE_CHARACTERS.test(from)) {
    return DASHBOARD_HOME
  }
  let url: URL
  try {
    url = new URL(from, RESOLUTION_BASE)
  } catch {
    return DASHBOARD_HOME
  }
  if (url.origin !== RESOLUTION_BASE) return DASHBOARD_HOME
  const path = `${url.pathname}${url.search}${url.hash}`
  return path.startsWith('//') ? DASHBOARD_HOME : path
}
