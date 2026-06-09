import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { Task } from '@task-app/shared'
import { toast } from 'sonner'
import { apiClient } from '@/lib/apiClient'

export function useUpdateTask() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (vars: { id: string; completed?: boolean; description?: string }) =>
      apiClient.updateTask(vars.id, vars),
    onMutate: async (vars) => {
      await queryClient.cancelQueries({ queryKey: ['tasks'] })
      const previous = queryClient.getQueryData<Task[]>(['tasks']) ?? []
      queryClient.setQueryData<Task[]>(['tasks'], (old) => {
        const updated = (old ?? []).map((t) =>
          t.id === vars.id ? { ...t, ...vars } : t
        )
        return [...updated].sort((a, b) => {
          if (a.completed !== b.completed) return a.completed ? 1 : -1
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        })
      })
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
