export type Tone =
  'pri' | 'blue' | 'violet' | 'green' | 'amber' | 'cyan' | 'good' | 'warn' | 'bad' | 'neutral'

export function toneClass(tone: Tone): string {
  return `pt-t-${tone}`
}

const BADGE_TONE: Record<'ok' | 'warn' | 'bad' | 'neutral', Tone> = {
  ok: 'good',
  warn: 'warn',
  bad: 'bad',
  neutral: 'neutral',
}

/** Maps the legacy ok/warn/bad/neutral badge variants onto pill tones. */
export function badgeTone(variant: keyof typeof BADGE_TONE): Tone {
  return BADGE_TONE[variant]
}
