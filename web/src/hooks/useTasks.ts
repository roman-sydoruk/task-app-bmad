import { useQuery } from '@tanstack/react-query'
import type { Task } from '@task-app/shared'
import { apiClient } from '@/lib/apiClient'

export function useTasks() {
  return useQuery<Task[]>({
    queryKey: ['tasks'],
    queryFn: () => apiClient.getTasks(),
  })
}
