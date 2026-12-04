import type { ReactNode } from 'react'
import { supportMailto } from '@/lib/support-contact'

/**
 * The `<support>` tag of a rich message: a mailto link while a support address is configured,
 * otherwise the plain words, so the sentence reads the same either way.
 */
export function supportTags(email?: string | null): {
  support: (chunks: ReactNode) => ReactNode
} {
  const href = supportMailto(email)
  return {
    support: (chunks) =>
      href === null ? (
        chunks
      ) : (
        <a href={href} className="pt-tlink">
          {chunks}
        </a>
      ),
  }
}
