// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import jsQR from 'jsqr'
import { NextIntlClientProvider } from 'next-intl'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import messages from '../../../messages/en.json'
import { QrCode } from './QrCode'
import { RecoveryCodesPanel } from './RecoveryCodesPanel'
import { TwoStepSetup } from './TwoStepSetup'

const URI =
  'otpauth://totp/sPark:anna.papadaki%40centralpark.gr?secret=JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP&issuer=sPark&algorithm=SHA1&digits=6&period=30'
const SECRET = 'JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP'
const CODES = [
  'ABCDE-23456',
  'FGHJK-34567',
  'LMNPQ-45678',
  'RSTUV-56789',
  'WXYZA-23456',
  'BCDEF-34567',
  'GHJKL-45678',
  'MNPQR-56789',
  'STUVW-23456',
  'XYZAB-34567',
]

function withIntl(node: ReactNode) {
  return render(
    <NextIntlClientProvider locale="en" messages={messages}>
      {node}
    </NextIntlClientProvider>,
  )
}

/** Reads the drawn modules back out of the SVG path and decodes them like a phone would. */
function decode(svg: SVGSVGElement): string | null {
  const size = Number(svg.getAttribute('viewBox')!.split(' ')[2])
  const scale = 6
  const width = size * scale
  const pixels = new Uint8ClampedArray(width * width * 4).fill(255)
  const d = svg.querySelector('path')!.getAttribute('d')!
  for (const [, x, y] of d.matchAll(/M(\d+) (\d+)h1v1h-1z/g)) {
    for (let dy = 0; dy < scale; dy++) {
      for (let dx = 0; dx < scale; dx++) {
        const offset = ((Number(y) * scale + dy) * width + Number(x) * scale + dx) * 4
        pixels[offset] = 0
        pixels[offset + 1] = 0
        pixels[offset + 2] = 0
      }
    }
  }
  return jsQR(pixels, width, width)?.data ?? null
}

afterEach(cleanup)

describe('QrCode', () => {
  it('draws a code that scans back to the exact otpauth URI', () => {
    render(<QrCode value={URI} label="Scan me" />)

    const svg = screen.getByRole('img', { name: 'Scan me' }) as unknown as SVGSVGElement
    expect(decode(svg)).toBe(URI)
  })

  it('is plain SVG: no markup but its own path', () => {
    const { container } = render(<QrCode value={'<script>alert(1)</script>'} label="x" />)

    expect(container.querySelector('script')).toBeNull()
    expect(container.querySelectorAll('svg > *')).toHaveLength(1)
  })
})

describe('RecoveryCodesPanel', () => {
  it('lists every code and copies them all, one per line', async () => {
    withIntl(<RecoveryCodesPanel codes={CODES} />)
    // user-event installs its own clipboard, so it is read back rather than stubbed.
    const user = userEvent.setup()

    expect(screen.getAllByRole('listitem').map((item) => item.textContent)).toEqual(CODES)
    await user.click(screen.getByRole('button', { name: 'Copy codes' }))

    await expect(navigator.clipboard.readText()).resolves.toBe(CODES.join('\n'))
    expect(screen.getByRole('button', { name: 'Copied' })).toBeInTheDocument()
  })

  it('builds the download in the browser, from what is on screen', async () => {
    const createObjectURL = vi.fn().mockReturnValue('blob:codes')
    const revokeObjectURL = vi.fn()
    Object.assign(URL, { createObjectURL, revokeObjectURL })
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined)
    withIntl(<RecoveryCodesPanel codes={CODES} />)

    await userEvent.setup().click(screen.getByRole('button', { name: 'Download .txt' }))

    const blob = createObjectURL.mock.calls[0]![0] as Blob
    const text = await blob.text()
    for (const code of CODES) expect(text).toContain(code)
    expect(click).toHaveBeenCalled()
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:codes')
    click.mockRestore()
  })
})

describe('TwoStepSetup', () => {
  const start = vi.fn()
  const confirm = vi.fn()
  const onFinish = vi.fn()
  const onExpired = vi.fn()

  beforeEach(() => {
    start.mockReset().mockResolvedValue({ ok: true, otpauthUri: URI, secret: SECRET })
    confirm.mockReset()
    onFinish.mockReset()
    onExpired.mockReset()
  })

  const renderSetup = () =>
    withIntl(
      <TwoStepSetup
        start={start}
        confirm={confirm}
        onExpired={onExpired}
        finishLabel="Continue"
        onFinish={onFinish}
      />,
    )

  it('starts once, shows the QR code, and the key only when asked', async () => {
    renderSetup()
    const user = userEvent.setup()

    await screen.findByRole('img', { name: /QR code/ })
    expect(start).toHaveBeenCalledTimes(1)
    expect(screen.queryByText(/JBSW/)).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /Enter the key by hand/ }))
    expect(screen.getByText('JBSW Y3DP EHPK 3PXP JBSW Y3DP EHPK 3PXP')).toBeInTheDocument()
  })

  it('keeps the person on the code after a wrong one, then shows the recovery codes', async () => {
    confirm
      .mockResolvedValueOnce({ ok: false, errorKey: 'codeInvalid' })
      .mockResolvedValueOnce({ ok: true, recoveryCodes: CODES })
    renderSetup()
    const user = userEvent.setup()
    const field = await screen.findByLabelText('6-digit code from the app')

    await user.type(field, '000000')
    await user.click(screen.getByRole('button', { name: 'Turn on' }))
    expect(await screen.findByRole('alert')).toHaveTextContent("That code didn't work.")

    await user.type(field, '12a3456')
    await user.click(screen.getByRole('button', { name: 'Turn on' }))
    expect(confirm).toHaveBeenLastCalledWith('123456')

    expect(await screen.findByText('Save your recovery codes')).toBeInTheDocument()
    expect(screen.getAllByRole('listitem')).toHaveLength(10)
    const finish = screen.getByRole('button', { name: 'Continue' })
    expect(finish).toBeDisabled()
    await user.click(screen.getByLabelText('I have saved my recovery codes'))
    await user.click(finish)
    expect(onFinish).toHaveBeenCalled()
  })

  it('never sends an incomplete code', async () => {
    renderSetup()
    const user = userEvent.setup()
    await user.type(await screen.findByLabelText('6-digit code from the app'), '123')
    await user.click(screen.getByRole('button', { name: 'Turn on' }))

    expect(confirm).not.toHaveBeenCalled()
  })

  it('hands an expired sign-in back to the page', async () => {
    start.mockResolvedValue({ ok: false, errorKey: 'challengeExpired' })
    renderSetup()

    await waitFor(() => expect(onExpired).toHaveBeenCalled())
  })

  it('offers to start again when the setup itself expired', async () => {
    confirm.mockResolvedValue({ ok: false, errorKey: 'setupExpired' })
    renderSetup()
    const user = userEvent.setup()
    await user.type(await screen.findByLabelText('6-digit code from the app'), '123456')
    await user.click(screen.getByRole('button', { name: 'Turn on' }))

    await user.click(await screen.findByRole('button', { name: 'Try again' }))
    await waitFor(() => expect(start).toHaveBeenCalledTimes(2))
  })
})
