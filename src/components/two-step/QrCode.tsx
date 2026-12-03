import { encode } from 'uqr'

interface Props {
  value: string
  label: string
}

// Four modules of white around the code, as the QR specification asks; .pt-qr paints it white.
const QUIET_ZONE = 4

/**
 * A QR code as plain SVG, one path of dark modules built from the encoder's matrix: no markup
 * from anywhere else is ever injected into the page. Level M survives a scratched or glare-hit
 * screen without making an otpauth URI too dense to scan.
 */
export function QrCode({ value, label }: Props) {
  const { data, size } = encode(value, { ecc: 'M', border: QUIET_ZONE })
  let path = ''
  data.forEach((row, y) => {
    row.forEach((dark, x) => {
      if (dark) path += `M${x} ${y}h1v1h-1z`
    })
  })

  return (
    <div className="pt-qr">
      <svg
        viewBox={`0 0 ${size} ${size}`}
        role="img"
        aria-label={label}
        shapeRendering="crispEdges"
      >
        <path d={path} fill="#000" />
      </svg>
    </div>
  )
}
