import { useTasks } from '@/hooks/useTasks'
import { EmptyState } from '@/components/states/EmptyState'
import { ListSkeleton } from '@/components/states/ListSkeleton'
import { TaskRow } from '@/components/TaskRow'

export function TaskList() {
  const { data: tasks, isLoading, isError } = useTasks()

  if (isLoading) return <ListSkeleton />
  if (isError) return <p className="py-12 text-center text-sm text-destructive">Failed to load tasks. Check your connection and refresh.</p>
  if (!tasks || tasks.length === 0) return <EmptyState />

  return (
    <ul className="divide-y divide-border">
      {tasks.map((task) => (
        <TaskRow key={task.id} task={task} />
      ))}
    </ul>
  )
}
