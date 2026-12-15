'use server'

import { getTranslations } from 'next-intl/server'
import { runEach } from './bulk-run'
import { resendAdminInviteAction, revokeAdminInviteAction } from './admin-invite-actions'
import { resendInviteAction, revokeInviteAction } from './invite-actions'
import type { BulkOutcome } from '@/components/portal/selection'

async function messages() {
  const t = await getTranslations('portal.selection')
  return {
    partial: (counts: { done: number; total: number; failed: number }) => t('partial', counts),
    failed: t('failed'),
    invalid: t('failed'),
  }
}

function idForm(id: string) {
  const form = new FormData()
  form.set('id', id)
  return form
}

export async function bulkResendInvitesAction(ids: string[]): Promise<BulkOutcome> {
  return runEach(
    ids,
    async (id) => (await resendInviteAction({ ok: true, delivered: true }, idForm(id))).ok,
    await messages(),
  )
}

export async function bulkRevokeInvitesAction(ids: string[]): Promise<BulkOutcome> {
  return runEach(
    ids,
    async (id) => (await revokeInviteAction({ ok: true }, idForm(id))).ok,
    await messages(),
  )
}

export async function bulkResendAdminInvitesAction(ids: string[]): Promise<BulkOutcome> {
  return runEach(
    ids,
    async (id) => (await resendAdminInviteAction({ ok: true, delivered: true }, idForm(id))).ok,
    await messages(),
  )
}

export async function bulkRevokeAdminInvitesAction(ids: string[]): Promise<BulkOutcome> {
  return runEach(
    ids,
    async (id) => (await revokeAdminInviteAction({ ok: true }, idForm(id))).ok,
    await messages(),
  )
}
