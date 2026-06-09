import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import type { Task } from '@task-app/shared'
import { apiClient } from '@/lib/apiClient'

export function useCreateTask() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (description: string) => apiClient.createTask(description),

    onMutate: async (description: string) => {
      await queryClient.cancelQueries({ queryKey: ['tasks'] })
      const tempId = crypto.randomUUID()
      const tempTask: Task = {
        id: tempId,
        description,
        completed: false,
        createdAt: new Date().toISOString(),
      }
      queryClient.setQueryData<Task[]>(['tasks'], (old = []) => [tempTask, ...old])
      return { tempId, description }
    },

    onError: (_err, _vars, ctx) => {
      if (ctx) {
        queryClient.setQueryData<Task[]>(['tasks'], (old = []) =>
          old.filter((t) => t.id !== ctx.tempId),
        )
      }
      toast.error("Couldn't save — check your connection and try again.")
    },

    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] })
    },
  })
}
