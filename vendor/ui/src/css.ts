import {
  alpha,
  duration,
  easing,
  fontSize,
  palette,
  paletteAlphas,
  radius,
  reducedMotionKeeps,
  sharedTokens,
  space,
  themes,
  zIndex,
} from './tokens'
import type { PaletteColor } from './tokens'

type Declarations = Array<[name: string, value: string | number]>

function prefixed(prefix: string, map: Record<string, string | number>): Declarations {
  return Object.entries(map).map(([key, value]) => [`${prefix}${key}`, value])
}

function paletteDeclarations(): Declarations {
  const colors = Object.keys(palette) as PaletteColor[]
  return colors.flatMap((color): Declarations => [
    [`c-${color}`, palette[color]],
    ...(paletteAlphas[color] ?? []).map((pct): [string, string] => [
      `c-${color}-${pct}`,
      alpha(color, pct / 100),
    ]),
  ])
}

/** Every primitive, as custom properties: theme-independent, emitted once on :root. */
function primitiveDeclarations(): Declarations {
  return [
    ...paletteDeclarations(),
    ...prefixed('space-', space),
    ...prefixed('r-', radius),
    ...prefixed('fs-', fontSize),
    ...prefixed('dur-', duration),
    ...prefixed('ease-', easing),
    ...prefixed('z-', zIndex),
    ...Object.entries(sharedTokens),
  ]
}

function block(selector: string, declarations: Declarations): string {
  return `${selector}{${declarations.map(([name, value]) => `--${name}:${value};`).join('')}}`
}

/**
 * The whole token stylesheet. Dark is the default; the system's light preference applies when
 * no explicit choice was made; an explicit `html[data-theme]` (set before first paint) always
 * wins. Reduced motion collapses every duration except the ones that must keep running.
 */
export function tokenCss(): string {
  const reduced = (Object.keys(duration) as Array<keyof typeof duration>)
    .filter((name) => !reducedMotionKeeps.includes(name))
    .map((name): [string, string] => [`dur-${name}`, '0.01ms'])

  return [
    block(':root', [...primitiveDeclarations(), ...Object.entries(themes.dark)]),
    `@media (prefers-color-scheme: light){${block(':root:not([data-theme="dark"])', Object.entries(themes.light))}}`,
    block(':root[data-theme="light"]', Object.entries(themes.light)),
    `@media (prefers-reduced-motion: reduce){${block(':root', reduced)}}`,
  ].join('\n')
}
