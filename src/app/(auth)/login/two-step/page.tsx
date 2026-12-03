import { redirect } from 'next/navigation'
import { TwoStepSetupShell } from '@/components/two-step/TwoStepSetupShell'
import { readPendingMfa } from '@/lib/mfa-pending'

/**
 * Reachable only half-way through a sign-in whose account must set up a second factor: without
 * that pending sign-in there is nothing to enrol, so the page sends the person back to sign in.
 */
export default async function TwoStepSetupPage() {
  const pending = await readPendingMfa()
  if (pending?.purpose !== 'enrollment') redirect('/login')

  return <TwoStepSetupShell />
}
