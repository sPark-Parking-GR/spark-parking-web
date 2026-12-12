import { getTranslations } from 'next-intl/server'
import { KeyValueGrid } from '@/components/portal/KeyValueGrid'
import type { AuditLogDetail } from '@/lib/audit-api'
import { actionLabel } from '@/lib/audit-format'
import { describePayload } from '@/lib/audit-payload'

const REDACTED = '[REDACTED]'

/** What an audit entry recorded: who, when, from where, and the payload as a diff. */
export async function AuditEntryDetail({ entry, when }: { entry: AuditLogDetail; when: string }) {
  const t = await getTranslations('insights.audit')
  const { changes, details } = describePayload(entry.payload)
  const show = (value: string) => (value === REDACTED ? t('detail.redacted') : value)
  const none = t('detail.none')

  return (
    <div className="pt-stack">
      <KeyValueGrid
        columns={2}
        items={[
          { label: t('detail.when'), value: when },
          { label: t('detail.action'), value: actionLabel(t, entry.action) },
          { label: t('detail.actor'), value: entry.actorName ?? t('system') },
          { label: t('detail.role'), value: entry.actorRole ?? none },
          {
            label: t('detail.subject'),
            value: entry.entityLabel
              ? `${entry.entityType} · ${entry.entityLabel} (${entry.entityId})`
              : `${entry.entityType} · ${entry.entityId}`,
            wide: true,
          },
          {
            label: t('detail.ip'),
            value: <span className="pt-mono">{entry.ipAddress ?? none}</span>,
          },
          {
            label: t('detail.requestId'),
            value: <span className="pt-mono">{entry.requestId ?? none}</span>,
          },
        ]}
      />

      {changes.length > 0 ? (
        <section aria-label={t('detail.changes')}>
          <h3 className="pt-small">{t('detail.changes')}</h3>
          <div className="pt-tblwrap">
            <table className="pt-tbl">
              <thead>
                <tr>
                  <th scope="col">{t('detail.field')}</th>
                  <th scope="col">{t('detail.before')}</th>
                  <th scope="col">{t('detail.after')}</th>
                </tr>
              </thead>
              <tbody>
                {changes.map((change) => (
                  <tr key={change.field}>
                    <td>{change.field}</td>
                    <td className="pt-wrap">{show(change.before)}</td>
                    <td className="pt-wrap">{show(change.after)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      {details.length > 0 ? (
        <section aria-label={t('detail.details')}>
          <h3 className="pt-small">{t('detail.details')}</h3>
          <KeyValueGrid
            columns={2}
            items={details.map((detail) => ({
              label: detail.field,
              value: show(detail.value),
              wide: detail.value.length > 40,
            }))}
          />
        </section>
      ) : null}

      {changes.length === 0 && details.length === 0 ? (
        <p className="pt-modal__text">{t('detail.noPayload')}</p>
      ) : null}
    </div>
  )
}
