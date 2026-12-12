'use client'

import { useEffect, useOptimistic, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { useDashboardFormatters } from '@/lib/use-dashboard-formatters'
import {
  Activity,
  AlertTriangle,
  Check,
  DatabaseZap,
  Download,
  Inbox,
  Loader,
  MapPin,
  RefreshCw,
  Tags,
  X,
} from 'lucide-react'
import {
  retryFailedTilesAction,
  runPromotionAction,
  runReclassifyAction,
  setIngestionBacklogAction,
  type IngestionActionResult,
} from '@/lib/ingestion-actions'
import {
  activeTiles,
  coveragePercent,
  crawlState,
  NAMING_LAYERS,
  namingTotal,
} from '@/lib/ingestion-format'
import type { BacklogTickResult, IngestionStatus } from '@/lib/ingestion-types'
import { EmptyState } from './EmptyState'
import { StatCard } from './StatCard'
import { Card, CardHead, IconTile } from './portal/Card'
import { KeyValueGrid } from './portal/KeyValueGrid'
import { Notice } from './portal/Notice'
import { StatusPill } from './portal/StatusPill'
import { TableCard } from './portal/TableCard'
import { useToast } from './portal/Toast'
import type { Tone } from './portal/tone'

const REFRESH_MS = 15_000

const STATE_TONE: Record<ReturnType<typeof crawlState>, Tone> = {
  running: 'good',
  finished: 'blue',
  off: 'neutral',
  offline: 'warn',
  unavailable: 'bad',
}

export function IngestionPanel({ status }: { status: IngestionStatus }) {
  const t = useTranslations('ingestion')
  const format = useDashboardFormatters()
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const { show } = useToast()
  const [crawlOn, setCrawlOn] = useOptimistic(status.control.backlogEnabled)

  useEffect(() => {
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') router.refresh()
    }, REFRESH_MS)
    return () => clearInterval(timer)
  }, [router])

  const { control } = status
  const state = crawlState(status)
  const percent = coveragePercent(status.coverage.planned, status.coverage.seeded)
  const failedTiles = status.tiles['FAILED'] ?? 0
  const namedTotal = namingTotal(status.naming)
  const redisUp = control.redis === 'ok'
  const when = (iso: string) =>
    format.dateTime(new Date(iso), { dateStyle: 'medium', timeStyle: 'short' })

  const perform = (
    action: () => Promise<IngestionActionResult>,
    success: (result: Extract<IngestionActionResult, { ok: true }>) => string,
    optimistic?: () => void,
  ) => {
    setError(null)
    startTransition(async () => {
      optimistic?.()
      const result = await action()
      if (!result.ok) {
        if (optimistic) show(t(result.errorKey), 'bad')
        else setError(t(result.errorKey))
        return
      }
      show(success(result))
      router.refresh()
    })
  }

  const describeTick = (result: BacklogTickResult | null): string => {
    if (!result) return t('tick.unknown')
    if ('paused' in result) return t('tick.paused')
    return t('tick.summary', {
      seeded: result.seeded,
      retried: result.retried,
      inFlight: result.inFlight,
    })
  }

  const chips: Array<{ label: string; up: boolean }> = [
    { label: t('health.redis'), up: redisUp },
    { label: t('health.workers.fetch'), up: (control.workers?.fetch ?? 0) > 0 },
    { label: t('health.workers.promote'), up: (control.workers?.promote ?? 0) > 0 },
    { label: t('health.workers.backlog'), up: (control.workers?.backlog ?? 0) > 0 },
  ]

  const queueRows = control.queues
    ? [
        { key: 'fetch', counts: control.queues.fetch },
        { key: 'promote', counts: control.queues.promote },
      ]
    : []

  const actions = [
    {
      key: 'promote',
      icon: <DatabaseZap size={20} strokeWidth={1.8} />,
      title: t('actions.promote'),
      hint: t('actions.promoteHint'),
      disabled: pending,
      run: () => perform(runPromotionAction, () => t('actions.queued')),
    },
    {
      key: 'reclassify',
      icon: <Tags size={20} strokeWidth={1.8} />,
      title: t('actions.reclassify'),
      hint: t('actions.reclassifyHint'),
      disabled: pending,
      run: () => perform(runReclassifyAction, () => t('actions.queued')),
    },
    {
      key: 'retry',
      icon: <RefreshCw size={20} strokeWidth={1.8} />,
      title: t('actions.retry'),
      hint: t('actions.retryHint'),
      disabled: pending || failedTiles === 0,
      run: () =>
        perform(retryFailedTilesAction, (result) =>
          t('actions.retried', {
            retried: result.retried ?? 0,
            remaining: result.remaining ?? 0,
          }),
        ),
    },
  ]

  return (
    <>
      <Card index={0} labelledBy="ing-state">
        <CardHead
          titleId="ing-state"
          icon={<Activity size={20} strokeWidth={1.8} />}
          tone={STATE_TONE[state]}
          title={t(`state.${state}`)}
          sub={t(`stateHint.${state}`)}
        />
        <div className="pt-cbody pt-stack">
          <div>
            <div
              className="pt-kpi__bar"
              role="progressbar"
              aria-label={t('stats.coverage')}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={percent}
            >
              <i style={{ width: `${percent}%` }} />
            </div>
            <p className="pt-small pt-muted">
              <b className="pt-num">{percent}%</b>{' '}
              {t('stats.coverageDetail', {
                seeded: status.coverage.seeded,
                planned: status.coverage.planned,
              })}
            </p>
          </div>

          <div className="pt-panel">
            <div className="pt-panel__text">
              <b>{t('crawl.label')}</b>
              <p>{t('crawl.description')}</p>
            </div>
            <label className="pt-check">
              <input
                type="checkbox"
                role="switch"
                className="pt-switch"
                checked={crawlOn}
                disabled={pending}
                aria-label={t('crawl.label')}
                onChange={() =>
                  perform(
                    () => setIngestionBacklogAction(!crawlOn),
                    () => (crawlOn ? t('crawl.turnedOff') : t('crawl.turnedOn')),
                    () => setCrawlOn(!crawlOn),
                  )
                }
              />
              <span>{crawlOn ? t('crawl.on') : t('crawl.off')}</span>
            </label>
          </div>

          <div className="pt-cluster" role="group" aria-label={t('health.title')}>
            {chips.map((chip) => (
              <StatusPill
                key={chip.label}
                tone={chip.up ? 'good' : 'bad'}
                size="sm"
                icon={
                  chip.up ? (
                    <Check size={13} strokeWidth={2.4} />
                  ) : (
                    <X size={13} strokeWidth={2.4} />
                  )
                }
              >
                {chip.label}
                <span className="pt-sr">
                  {chip.up ? t('health.upLabel') : t('health.downLabel')}
                </span>
              </StatusPill>
            ))}
          </div>

          <KeyValueGrid
            columns={2}
            items={[
              {
                label: t('health.lastTick'),
                value: control.lastTick
                  ? `${when(control.lastTick.at)} · ${describeTick(control.lastTick.result)}`
                  : t('health.never'),
              },
              {
                label: t('health.nextTick'),
                value: control.nextTickAt ? when(control.nextTickAt) : t('health.never'),
              },
            ]}
          />
        </div>
      </Card>

      {error ? (
        <Notice tone="bad" role="alert">
          {error}
        </Notice>
      ) : null}

      <div className="pt-kpis" data-count={4}>
        <StatCard
          label={t('stats.activeTiles')}
          value={activeTiles(status)}
          trend={t('stats.activeTilesDetail', { fetched: status.tiles['FETCHED'] ?? 0 })}
          icon={Loader}
          tone="blue"
          index={1}
        />
        <StatCard
          label={t('stats.failedTiles')}
          value={failedTiles}
          trend={failedTiles > 0 ? t('stats.failedHint') : t('stats.failedNone')}
          icon={AlertTriangle}
          tone={failedTiles > 0 ? 'amber' : 'green'}
          warn={failedTiles > 0}
          index={2}
        />
        <StatCard
          label={t('stats.rawPending')}
          value={status.rawPlaces['PENDING'] ?? 0}
          trend={t('stats.rawSkipped', { skipped: status.rawPlaces['SKIPPED'] ?? 0 })}
          icon={Inbox}
          tone="neutral"
          index={3}
        />
        <StatCard
          label={t('stats.live')}
          value={status.facilities.published}
          trend={t('stats.held', { held: status.facilities.unpublished })}
          icon={MapPin}
          tone="green"
          index={4}
        />
      </div>

      <div className="pt-halves">
        <TableCard title={t('queues.title')} titleId="ing-queues">
          {queueRows.length > 0 ? (
            <table className="pt-tbl">
              <thead>
                <tr>
                  <th scope="col">{t('queues.queue')}</th>
                  <th scope="col" className="pt-r">
                    {t('queues.waiting')}
                  </th>
                  <th scope="col" className="pt-r">
                    {t('queues.active')}
                  </th>
                  <th scope="col" className="pt-r">
                    {t('queues.delayed')}
                  </th>
                  <th scope="col" className="pt-r">
                    {t('queues.failed')}
                  </th>
                </tr>
              </thead>
              <tbody>
                {queueRows.map(({ key, counts }) => (
                  <tr key={key}>
                    <td className="pt-ref">{t(`queues.names.${key}`)}</td>
                    <td className="pt-r pt-num">{counts.waiting}</td>
                    <td className="pt-r pt-num">{counts.active}</td>
                    <td className="pt-r pt-num">{counts.delayed}</td>
                    <td className="pt-r pt-num">
                      {counts.failed > 0 ? (
                        <StatusPill tone="bad" size="sm">
                          {counts.failed}
                        </StatusPill>
                      ) : (
                        counts.failed
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <EmptyState
              variant="inset"
              title={t('queues.title')}
              message={t('queues.unavailable')}
              icon={Inbox}
            />
          )}
        </TableCard>

        <Card index={5} labelledBy="ing-naming">
          <CardHead
            flat
            titleId="ing-naming"
            title={t('naming.title')}
            sub={t('naming.description', { total: namedTotal })}
          />
          <ul className="pt-list">
            {NAMING_LAYERS.map((layer) => {
              const count = status.naming[layer] ?? 0
              const share = namedTotal > 0 ? Math.round((count / namedTotal) * 100) : 0
              return (
                <li key={layer}>
                  <div className="pt-list__main">
                    <span className="pt-list__title">{t(`naming.layers.${layer}`)}</span>
                    <div className="pt-kpi__bar" aria-hidden="true">
                      <i style={{ width: `${share}%` }} />
                    </div>
                  </div>
                  <div className="pt-list__end">
                    <b>{count}</b>
                  </div>
                </li>
              )
            })}
          </ul>
        </Card>
      </div>

      <Card index={6} labelledBy="ing-actions">
        <CardHead
          titleId="ing-actions"
          icon={<Download size={20} strokeWidth={1.8} />}
          tone="blue"
          title={t('actions.title')}
          sub={t('actions.description')}
        />
        <div className="pt-cbody pt-stack">
          {actions.map((action) => (
            <div key={action.key} className="pt-panel">
              <IconTile tone="blue" size="sm">
                {action.icon}
              </IconTile>
              <div className="pt-panel__text">
                <b>{action.title}</b>
                <p>{action.hint}</p>
              </div>
              <button
                type="button"
                className="pt-btn"
                disabled={action.disabled}
                aria-label={`${t('actions.run')}: ${action.title}`}
                onClick={action.run}
              >
                {t('actions.run')}
              </button>
            </div>
          ))}
        </div>
      </Card>

      <TableCard
        title={t('failures.title')}
        titleId="ing-failures"
        actions={<span className="pt-badge">{status.recentFailures.length}</span>}
      >
        {status.recentFailures.length === 0 ? (
          <EmptyState
            variant="inset"
            title={t('failures.title')}
            message={t('failures.empty')}
            icon={Check}
          />
        ) : (
          <table className="pt-tbl pt-tbl--stack">
            <thead>
              <tr>
                <th scope="col">{t('failures.area')}</th>
                <th scope="col">{t('failures.error')}</th>
              </tr>
            </thead>
            <tbody>
              {status.recentFailures.map((failure) => (
                <tr key={`${failure.south}:${failure.west}:${failure.north}:${failure.east}`}>
                  <td className="pt-mono">
                    {failure.south}, {failure.west} → {failure.north}, {failure.east}
                  </td>
                  <td data-label={t('failures.error')} className="pt-wrap">
                    {failure.error ?? t('failures.unknown')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </TableCard>
    </>
  )
}
