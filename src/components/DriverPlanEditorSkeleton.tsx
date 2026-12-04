import { EditorSkeleton } from './portal/EditorSkeleton'

export function DriverPlanEditorSkeleton() {
  return (
    <EditorSkeleton
      sections={[
        [2, 1, 2, 1, 2],
        [2, 1, 1],
      ]}
    />
  )
}
