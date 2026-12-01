import type { FormEvent, ReactNode } from 'react'
import { Notice } from './Notice'

interface Props {
  action: (formData: FormData) => void
  onSubmit?: (event: FormEvent<HTMLFormElement>) => void
  /** Result of the last save attempt when it failed; announced as an alert. */
  serverError?: string | null
  /** Problems that block saving, listed under `issuesTitle` until fixed. */
  issues?: string[]
  issuesTitle?: string
  /** Hidden inputs and the section `Card`s; the last card ends with the `SaveFooter`. */
  children: ReactNode
}

/** Editor page form: a column of section cards under the save-failure and validation notices. */
export function EditorForm({
  action,
  onSubmit,
  serverError,
  issues = [],
  issuesTitle,
  children,
}: Props) {
  return (
    <form action={action} onSubmit={onSubmit} noValidate className="pt-col">
      {serverError ? (
        <Notice tone="bad" role="alert">
          {serverError}
        </Notice>
      ) : null}
      {issues.length > 0 ? (
        <Notice tone="warn" role="status">
          {issuesTitle ? <b>{issuesTitle}</b> : null}
          <ul>
            {issues.map((issue) => (
              <li key={issue}>{issue}</li>
            ))}
          </ul>
        </Notice>
      ) : null}
      {children}
    </form>
  )
}
