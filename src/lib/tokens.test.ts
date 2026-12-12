import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { reducedMotionKeeps, themes, tokenCss } from '@spark/ui'

const css = tokenCss()

function declared(block: string): Map<string, string> {
  return new Map(
    [...block.matchAll(/--([\w-]+):([^;]*);/g)].map((m): [string, string] => [
      m[1] ?? '',
      m[2] ?? '',
    ]),
  )
}

function blockAfter(marker: string): string {
  const start = css.indexOf(marker)
  return css.slice(start, css.indexOf('}', start))
}

describe('token stylesheet', () => {
  it('defines every semantic token in both themes, with a value', () => {
    const darkKeys = Object.keys(themes.dark).sort()
    expect(Object.keys(themes.light).sort()).toEqual(darkKeys)
    for (const theme of [themes.dark, themes.light]) {
      for (const value of Object.values(theme)) {
        expect(value.trim()).not.toBe('')
      }
    }
  })

  it('emits no undefined or non-numeric values, and each name once per block', () => {
    expect(css).not.toMatch(/undefined|NaN|\[object/)
    const root = css.slice(0, css.indexOf('}'))
    const names = [...root.matchAll(/--([\w-]+):/g)].map((m) => m[1])
    expect(new Set(names).size).toBe(names.length)
  })

  it('switches every themed token, and only those, for light', () => {
    const themed = Object.keys(themes.dark).sort()
    expect([...declared(blockAfter(':root:not([data-theme="dark"])')).keys()].sort()).toEqual(
      themed,
    )
    expect([...declared(blockAfter(':root[data-theme="light"]')).keys()].sort()).toEqual(themed)
  })

  it('collapses every duration under reduced motion except the ones that must keep running', () => {
    const reduced = declared(blockAfter('@media (prefers-reduced-motion: reduce){'))
    const root = declared(css.slice(0, css.indexOf('}')))
    const durations = [...root.keys()].filter((name) => name.startsWith('dur-'))
    for (const name of durations) {
      const kept = reducedMotionKeeps.some((keep) => `dur-${keep}` === name)
      expect(reduced.has(name)).toBe(!kept)
    }
  })

  it('defines every custom property the app stylesheets read', () => {
    const appDir = join(process.cwd(), 'src', 'app')
    const files = [
      join(appDir, 'globals.css'),
      join(appDir, 'dashboard-shell.css'),
      ...readdirSync(join(appDir, 'portal')).map((file) => join(appDir, 'portal', file)),
    ]
    const sources = files.map((file) => readFileSync(file, 'utf8')).join('\n')
    const defined = new Set([
      ...declared(css).keys(),
      ...[...sources.matchAll(/(?:^|[;{\s])--([\w-]+)\s*:/g)].map((m) => m[1]),
      'font-sans',
      'font-display',
      'font-mono',
      'i',
      'len',
      'h',
      'from',
      'to',
      'fill',
      'ar',
      'min',
      'gap',
    ])
    const read = [...sources.matchAll(/var\(--([\w-]+)/g)].map((m) => m[1] ?? '')
    expect(read.filter((name) => !defined.has(name))).toEqual([])
  })
})
