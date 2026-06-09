import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { Task } from '@task-app/shared'
import { toast } from 'sonner'
import { apiClient } from '@/lib/apiClient'

export function useDeleteTask() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id }: { id: string }) => apiClient.deleteTask(id),
    onMutate: async ({ id }) => {
      await queryClient.cancelQueries({ queryKey: ['tasks'] })
      const previous = queryClient.getQueryData<Task[]>(['tasks']) ?? []
      queryClient.setQueryData<Task[]>(['tasks'], (old) =>
        (old ?? []).filter((t) => t.id !== id),
      )
      return { previous }
    },
    onError: (_err, _vars, ctx) => {
      if (ctx) queryClient.setQueryData(['tasks'], ctx.previous)
      toast.error("Couldn't save — check your connection and try again.")
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] })
    },
  })
}
