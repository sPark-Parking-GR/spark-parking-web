// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { NextIntlClientProvider, useTranslations } from 'next-intl'
import { afterEach, describe, expect, it } from 'vitest'
import { supportTags } from './support-tags'

const messages = { x: { hint: 'Please <support>contact support</support> today.' } }

function Hint({ email }: { email: string | null }) {
  const t = useTranslations('x')
  return <p data-testid="p">{t.rich('hint', supportTags(email))}</p>
}

const setup = (email: string | null) =>
  render(
    <NextIntlClientProvider locale="en" messages={messages}>
      <Hint email={email} />
    </NextIntlClientProvider>,
  )

afterEach(cleanup)

describe('supportTags', () => {
  it('links the words to the address when one is set', () => {
    setup('help@sparkparking.gr')
    expect(screen.getByRole('link', { name: 'contact support' })).toHaveAttribute(
      'href',
      'mailto:help@sparkparking.gr',
    )
  })

  it('keeps the sentence without a link when none is set', () => {
    setup(null)
    expect(screen.queryByRole('link')).toBeNull()
    expect(screen.getByTestId('p')).toHaveTextContent('Please contact support today.')
  })
})
