import { Card, CardHead } from '@/components/portal/Card'
import { SectionError } from '@/components/dashboard-overview/SectionError'

/** A tab whose data could not load: the tab stays, the card says so and offers a retry. */
export function TabError({ title, message }: { title: string; message: string }) {
  return (
    <Card labelledBy="analytics-tab-error">
      <CardHead flat titleId="analytics-tab-error" title={title} />
      <SectionError message={message} />
    </Card>
  )
}
