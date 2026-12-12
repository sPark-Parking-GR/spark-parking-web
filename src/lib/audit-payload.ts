export interface PayloadChange {
  field: string
  before: string
  after: string
}

export interface PayloadDetail {
  field: string
  value: string
}

export interface PayloadView {
  changes: PayloadChange[]
  details: PayloadDetail[]
}

type JsonObject = Record<string, unknown>

// Writers record a change in one of these shapes: `{ before: {...}, after: {...} }`,
// `{ from, to }` and its synonyms, or a `<field>From` / `<field>To` pair beside other keys.
const PAIRS: [string, string][] = [
  ['from', 'to'],
  ['old', 'new'],
  ['previous', 'next'],
]

function isObject(value: unknown): value is JsonObject {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

export function formatPayloadValue(value: unknown): string {
  if (value === null || value === undefined) return '—'
  if (typeof value === 'string') return value
  return JSON.stringify(value)
}

function flatten(value: unknown, prefix: string, out: PayloadDetail[]): void {
  if (isObject(value) && Object.keys(value).length > 0) {
    for (const [key, child] of Object.entries(value)) {
      flatten(child, prefix ? `${prefix}.${key}` : key, out)
    }
    return
  }
  out.push({ field: prefix || 'value', value: formatPayloadValue(value) })
}

/**
 * Turns an audit payload into a before/after table plus the remaining facts, so a reader
 * sees "role: operator_staff → operator_admin" rather than a JSON blob. Anything that is
 * not a recognisable change is listed as-is; nothing in the payload is dropped.
 */
export function describePayload(payload: unknown): PayloadView {
  const changes: PayloadChange[] = []
  const details: PayloadDetail[] = []
  if (payload === null || payload === undefined) return { changes, details }
  if (!isObject(payload)) {
    flatten(payload, '', details)
    return { changes, details }
  }

  const rest: JsonObject = { ...payload }

  if (isObject(rest['before']) && isObject(rest['after'])) {
    const before = rest['before']
    const after = rest['after']
    for (const key of new Set([...Object.keys(before), ...Object.keys(after)])) {
      const was = formatPayloadValue(before[key])
      const now = formatPayloadValue(after[key])
      if (was !== now) changes.push({ field: key, before: was, after: now })
    }
    delete rest['before']
    delete rest['after']
  }

  for (const [beforeKey, afterKey] of PAIRS) {
    if (beforeKey in rest && afterKey in rest) {
      changes.push({
        field: 'value',
        before: formatPayloadValue(rest[beforeKey]),
        after: formatPayloadValue(rest[afterKey]),
      })
      delete rest[beforeKey]
      delete rest[afterKey]
    }
  }

  for (const key of Object.keys(rest)) {
    const match = /^(.+)From$/.exec(key)
    const afterKey = match ? `${match[1]}To` : null
    if (match && afterKey && afterKey in rest) {
      changes.push({
        field: match[1]!,
        before: formatPayloadValue(rest[key]),
        after: formatPayloadValue(rest[afterKey]),
      })
      delete rest[key]
      delete rest[afterKey]
    }
  }

  if (Object.keys(rest).length > 0) flatten(rest, '', details)
  return { changes, details }
}
