import { z } from 'zod'
import type { BulkOutcome } from '@/components/portal/selection'

export const BULK_MAX = 100

const idsSchema = z.array(z.string().trim().min(1).max(128)).min(1).max(BULK_MAX)

interface Messages {
  /** `{done}`, `{total}` and `{failed}` filled in. */
  partial: (counts: { done: number; total: number; failed: number }) => string
  failed: string
  invalid: string
}

/**
 * Runs a single-row server action over each selected id, one at a time. The API authorises every
 * call on its own, so a bulk run can never do more than the same clicks one by one: rows the
 * caller may not touch simply fail and are counted. `one` reports whether that row succeeded;
 * a redirect to /login thrown from it propagates and ends the run.
 */
export async function runEach(
  rawIds: unknown,
  one: (id: string) => Promise<boolean>,
  messages: Messages,
): Promise<BulkOutcome> {
  const parsed = idsSchema.safeParse(rawIds)
  if (!parsed.success) return { ok: false, error: messages.invalid }
  const ids = [...new Set(parsed.data)]

  let done = 0
  for (const id of ids) {
    if (await one(id)) done += 1
  }
  if (done === ids.length) return { ok: true }
  if (done === 0) return { ok: false, error: messages.failed }
  return {
    ok: false,
    error: messages.partial({ done, total: ids.length, failed: ids.length - done }),
  }
}
