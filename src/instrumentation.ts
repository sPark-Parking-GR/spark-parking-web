// Runs once when a server instance starts (never during `next build`), so configuration that
// every API call depends on fails here, loudly, instead of on each request.
export async function register(): Promise<void> {
  // Must stay a positive `=== 'nodejs'` block wrapping the import: Next compiles this file for
  // the edge runtime too, and only this shape lets it drop the node:crypto/node:net import
  // from that bundle. An early return for other runtimes breaks `next build`.
  if (process.env['NEXT_RUNTIME'] === 'nodejs') {
    const { validateClientIpForwarding } = await import('./lib/client-ip-forwarding')
    validateClientIpForwarding(process.env.NODE_ENV === 'production')
  }
}
