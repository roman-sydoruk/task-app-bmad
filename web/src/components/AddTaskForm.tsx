import { Loader2 } from 'lucide-react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { taskInputSchema } from '@task-app/shared'
import type { TaskInput } from '@task-app/shared'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form'
import { useCreateTask } from '@/hooks/useCreateTask'

export function AddTaskForm() {
  const mutation = useCreateTask()
  const form = useForm<TaskInput>({
    resolver: zodResolver(taskInputSchema),
    defaultValues: { description: '' },
  })

  function onSubmit(data: TaskInput) {
    const { description } = data
    form.reset()
    form.setFocus('description')
    mutation.mutate(description, {
      onError: () => {
        if (!form.getValues('description')) form.setValue('description', description)
      },
    })
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="flex gap-2">
        <FormField
          control={form.control}
          name="description"
          render={({ field }) => (
            <FormItem className="flex-1">
              <FormLabel className="sr-only">Task description</FormLabel>
              <FormControl>
                <Input placeholder="Add a task…" autoFocus {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button type="submit" disabled={mutation.isPending}>
          {mutation.isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-label="Adding…" />
          ) : (
            'Add'
          )}
        </Button>
      </form>
    </Form>
  )
}
