'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Check, X } from 'lucide-react'

const TOAST_MS = 2600

type ToastTone = 'good' | 'bad'

interface ToastApi {
  show: (text: string, tone?: ToastTone) => void
}

const ToastContext = createContext<ToastApi | null>(null)

/**
 * One toast at a time, for the whole shell. It lives above the pages so it outlasts the
 * button or dialog that raised it (a revoked row unmounts with its dialog). The live region
 * stays mounted so assistive tech has somewhere to announce into; only its content changes.
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [message, setMessage] = useState<{ text: string; tone: ToastTone }>({
    text: '',
    tone: 'good',
  })
  const [visible, setVisible] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const show = useCallback((text: string, tone: ToastTone = 'good') => {
    if (timer.current) clearTimeout(timer.current)
    setMessage({ text, tone })
    setVisible(true)
    timer.current = setTimeout(() => setVisible(false), TOAST_MS)
  }, [])

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current)
    },
    [],
  )

  const api = useMemo(() => ({ show }), [show])

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className={`pt-toast${visible ? ' pt-toast--on' : ''}`} role="status">
        {message.text ? (
          <>
            <span
              className={`pt-toast__tick${message.tone === 'bad' ? ' pt-toast__tick--bad' : ''}`}
              aria-hidden="true"
            >
              {message.tone === 'bad' ? (
                <X size={15} strokeWidth={2.8} />
              ) : (
                <Check size={15} strokeWidth={2.8} />
              )}
            </span>
            {message.text}
          </>
        ) : null}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast(): ToastApi {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast must be used inside ToastProvider')
  return ctx
}
