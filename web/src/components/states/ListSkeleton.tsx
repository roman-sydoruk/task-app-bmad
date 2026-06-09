import { Skeleton } from '@/components/ui/skeleton'

const ROW_COUNT = 3

export function ListSkeleton() {
  return (
    <ul aria-label="Loading tasks" className="divide-y divide-border">
      {Array.from({ length: ROW_COUNT }).map((_, i) => (
        <li key={i} className="py-4">
          <Skeleton className="h-5 w-full animate-pulse" />
        </li>
      ))}
    </ul>
  )
}
