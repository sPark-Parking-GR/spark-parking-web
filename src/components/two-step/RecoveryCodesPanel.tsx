'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { Check, Copy, Download } from 'lucide-react'

interface Props {
  codes: string[]
}

const FILE_NAME = 'spark-recovery-codes.txt'

/**
 * The recovery codes, shown once. They live only in this component's props: nothing writes them
 * to storage, and the download is built in the browser from what is already on screen.
 */
export function RecoveryCodesPanel({ codes }: Props) {
  const t = useTranslations('twoStep.codes')
  const [copied, setCopied] = useState(false)
  const [downloaded, setDownloaded] = useState(false)

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(codes.join('\n'))
      setCopied(true)
    } catch {
      setCopied(false)
    }
  }

  const download = () => {
    const text = [t('fileHeading'), t('fileNote'), '', ...codes, ''].join('\n')
    const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }))
    const link = document.createElement('a')
    link.href = url
    link.download = FILE_NAME
    link.click()
    URL.revokeObjectURL(url)
    setDownloaded(true)
  }

  return (
    <div className="pt-stack">
      <ol className="pt-codes" aria-label={t('listLabel')}>
        {codes.map((code) => (
          <li key={code}>{code}</li>
        ))}
      </ol>
      <div className="pt-cluster">
        <button type="button" className="pt-btn pt-btn--ghost pt-btn--sm" onClick={copy}>
          {copied ? (
            <Check size={16} strokeWidth={2} aria-hidden="true" />
          ) : (
            <Copy size={16} strokeWidth={1.8} aria-hidden="true" />
          )}
          {copied ? t('copied') : t('copy')}
        </button>
        <button type="button" className="pt-btn pt-btn--ghost pt-btn--sm" onClick={download}>
          {downloaded ? (
            <Check size={16} strokeWidth={2} aria-hidden="true" />
          ) : (
            <Download size={16} strokeWidth={1.8} aria-hidden="true" />
          )}
          {downloaded ? t('downloaded') : t('download')}
        </button>
      </div>
    </div>
  )
}
