'use client'

import { useCallback, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { useTranslations } from 'next-intl'
import { Camera, Keyboard, Volume2, VolumeX } from 'lucide-react'
import { ManualCodeForm } from './ManualCodeForm'
import { ScanResultPanel } from './ScanResultPanel'
import { Card, CardHead } from './portal/Card'
import { useQrCamera } from '@/lib/use-qr-camera'
import { useScanAudio } from '@/lib/use-scan-audio'
import { verifyQrAction } from '@/lib/scan-actions'
import type { VerifyQrActionInput, VerifyQrActionResult } from '@/lib/scan-actions'

const RESUBMIT_DEBOUNCE_MS = 4000

export function QrScanner() {
  const t = useTranslations('scan')
  const [result, setResult] = useState<VerifyQrActionResult | null>(null)
  const [pending, setPending] = useState(false)
  const lastSubmissionRef = useRef<{ key: string; at: number } | null>(null)
  const pendingRef = useRef(false)
  const { playSuccess, playWarn, playError, muted, toggleMuted } = useScanAudio()

  const submit = useCallback(
    async (input: VerifyQrActionInput, dedupeKey: string) => {
      if (pendingRef.current) return
      pendingRef.current = true
      lastSubmissionRef.current = { key: dedupeKey, at: Date.now() }
      setPending(true)

      const outcome = await verifyQrAction(input)

      pendingRef.current = false
      setPending(false)
      setResult(outcome)

      if (!outcome.ok) {
        playError()
      } else if (outcome.result.verdict === 'valid' && outcome.result.checkIn === 'performed') {
        playSuccess()
      } else if (outcome.result.verdict === 'valid') {
        playWarn()
      } else {
        playError()
      }
    },
    [playSuccess, playWarn, playError],
  )

  const handleDecode = useCallback(
    (value: string) => {
      if (pendingRef.current) return
      const last = lastSubmissionRef.current
      if (last && last.key === value && Date.now() - last.at < RESUBMIT_DEBOUNCE_MS) return
      void submit({ payload: value }, value)
    },
    [submit],
  )

  const { videoRef, status, errorKey } = useQrCamera(handleDecode)

  const handleManualSubmit = useCallback(
    (code: string) => {
      if (pendingRef.current) return
      void submit({ accessCode: code }, `code:${code}`)
    },
    [submit],
  )

  return (
    <div className="pt-halves">
      <Card index={0} labelledBy="scan-camera">
        <CardHead
          titleId="scan-camera"
          icon={<Camera size={20} strokeWidth={1.8} />}
          tone="blue"
          title={t('camera.heading')}
          actions={
            <button
              type="button"
              className="pt-ibtn"
              onClick={toggleMuted}
              aria-pressed={muted}
              aria-label={t(muted ? 'mute.off' : 'mute.on')}
              data-tooltip={t(muted ? 'mute.off' : 'mute.on')}
            >
              {muted ? (
                <VolumeX size={18} strokeWidth={1.8} aria-hidden="true" />
              ) : (
                <Volume2 size={18} strokeWidth={1.8} aria-hidden="true" />
              )}
            </button>
          }
        />
        <div className="pt-cbody pt-stack">
          <div className="pt-media" style={{ '--ar': '4 / 3' } as CSSProperties}>
            <video ref={videoRef} muted playsInline autoPlay />
            {status === 'active' ? <div className="pt-media__frame" aria-hidden="true" /> : null}
            {status !== 'active' ? (
              <div className="pt-media__overlay" role="status">
                <p>
                  {status === 'starting' ? t('camera.starting') : t(`camera.error.${errorKey}`)}
                </p>
              </div>
            ) : null}
          </div>
          {status === 'active' ? <p className="pt-help">{t('camera.hint')}</p> : null}
        </div>
      </Card>

      <div className="pt-col">
        <ScanResultPanel result={result} pending={pending} />

        <Card index={1} labelledBy="scan-manual">
          <CardHead
            titleId="scan-manual"
            icon={<Keyboard size={20} strokeWidth={1.8} />}
            tone="violet"
            title={t('manual.heading')}
          />
          <div className="pt-cbody">
            <ManualCodeForm onSubmit={handleManualSubmit} pending={pending} />
          </div>
        </Card>
      </div>
    </div>
  )
}
