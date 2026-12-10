// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { useRef } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Popover } from './Popover'

const VIEWPORT = { width: 1000, height: 600 }
const PANEL = { width: 300, height: 360 }

function Harness({ anchorTop }: { anchorTop: number }) {
  const anchor = useRef<HTMLButtonElement>(null)
  return (
    <>
      <button
        ref={(el) => {
          anchor.current = el
          if (el)
            el.getBoundingClientRect = () =>
              DOMRect.fromRect({ x: 100, y: anchorTop, width: 200, height: 40 })
        }}
        type="button"
      >
        Open
      </button>
      <Popover open anchorRef={anchor} onClose={() => {}} label="Picker">
        <p>Panel</p>
      </Popover>
    </>
  )
}

async function panelTop(anchorTop: number): Promise<number> {
  render(<Harness anchorTop={anchorTop} />)
  const panel = screen.getByRole('dialog', { name: 'Picker' })
  await waitFor(() => expect(panel).toHaveStyle({ visibility: 'visible' }))
  return parseFloat(panel.style.top)
}

beforeEach(() => {
  vi.stubGlobal('innerWidth', VIEWPORT.width)
  vi.stubGlobal('innerHeight', VIEWPORT.height)
  vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(PANEL.height)
  vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(PANEL.width)
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('Popover placement', () => {
  it('opens below its trigger when there is room', async () => {
    expect(await panelTop(40)).toBe(86)
  })

  it('flips above when only the space above fits', async () => {
    expect(await panelTop(500)).toBe(500 - 6 - PANEL.height)
  })

  it('stays inside the viewport when neither side fits', async () => {
    const top = await panelTop(250)
    expect(top).toBeGreaterThanOrEqual(8)
    expect(top + PANEL.height).toBeLessThanOrEqual(VIEWPORT.height - 8)
  })
})
