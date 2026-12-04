import { beforeEach, describe, expect, it, vi } from 'vitest'

const apiFetch = vi.fn()

vi.mock('./api', () => ({ apiFetch: (...args: unknown[]) => apiFetch(...args) }))

import {
  deleteOwnerReply,
  getOperatorRatingsOverview,
  listOperatorReviews,
  listPublicReviews,
  loadOperatorRatingsOverview,
  putOwnerReply,
  setReviewStatus,
} from './ratings-api'

beforeEach(() => {
  apiFetch.mockReset()
  apiFetch.mockResolvedValue({})
})

describe('operator ratings', () => {
  it('reads the overview of one facility', async () => {
    await getOperatorRatingsOverview('f1')
    expect(apiFetch).toHaveBeenCalledWith('/operator/ratings/overview?facilityId=f1')
  })

  it('loads the overview as null instead of throwing', async () => {
    apiFetch.mockImplementation(() => Promise.reject(new Error('down')))
    expect(await loadOperatorRatingsOverview('f1')).toBeNull()
  })

  it('sends only the filters that are set', async () => {
    await listOperatorReviews({ facilityId: 'f1' })
    expect(apiFetch).toHaveBeenLastCalledWith('/operator/ratings/reviews?facilityId=f1')

    await listOperatorReviews({ facilityId: 'f1', cursor: 'abc', rating: 2, withComment: true })
    expect(apiFetch).toHaveBeenLastCalledWith(
      '/operator/ratings/reviews?facilityId=f1&cursor=abc&rating=2&withComment=true',
    )
  })

  it('refuses a rating outside one to five before calling the API', () => {
    expect(() => listOperatorReviews({ facilityId: 'f1', rating: 6 })).toThrow()
    expect(apiFetch).not.toHaveBeenCalled()
  })

  it('PUTs a trimmed reply to the review', async () => {
    await putOwnerReply('r1', '  Thank you  ')
    expect(apiFetch).toHaveBeenCalledWith('/operator/ratings/reviews/r1/reply', {
      method: 'PUT',
      body: JSON.stringify({ body: 'Thank you' }),
    })
  })

  it('refuses an empty or oversized reply', () => {
    expect(() => putOwnerReply('r1', '   ')).toThrow()
    expect(() => putOwnerReply('r1', 'x'.repeat(1001))).toThrow()
    expect(apiFetch).not.toHaveBeenCalled()
  })

  it('DELETEs the reply', async () => {
    await deleteOwnerReply('r1')
    expect(apiFetch).toHaveBeenCalledWith('/operator/ratings/reviews/r1/reply', {
      method: 'DELETE',
    })
  })
})

describe('platform review moderation', () => {
  it('lists the published reviews of a facility, paging by cursor', async () => {
    await listPublicReviews({ facilityId: 'f1' })
    expect(apiFetch).toHaveBeenLastCalledWith('/facilities/f1/reviews')
    await listPublicReviews({ facilityId: 'f1', cursor: 'c2' })
    expect(apiFetch).toHaveBeenLastCalledWith('/facilities/f1/reviews?cursor=c2')
  })

  it('PATCHes the status', async () => {
    await setReviewStatus('r1', 'HIDDEN')
    expect(apiFetch).toHaveBeenCalledWith('/admin/reviews/r1', {
      method: 'PATCH',
      body: JSON.stringify({ status: 'HIDDEN' }),
    })
  })

  it('refuses a status the API does not know', () => {
    expect(() => setReviewStatus('r1', 'DELETED' as 'HIDDEN')).toThrow()
    expect(apiFetch).not.toHaveBeenCalled()
  })
})
