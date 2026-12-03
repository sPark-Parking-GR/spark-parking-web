// Runs once when a server instance starts (never during `next build`), so configuration that
// every API call depends on fails here, loudly, instead of on each request.
export async function register(): Promise<void> {
  if (process.env['NEXT_RUNTIME'] !== 'nodejs') return
  const { validateClientIpForwarding } = await import('./lib/client-ip-forwarding')
  validateClientIpForwarding(process.env.NODE_ENV === 'production')
}
