import { useState, useEffect, useRef } from 'react'
import { Loader2, Pencil, Trash2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { Task } from '@task-app/shared'
import { MAX_DESCRIPTION_LENGTH } from '@task-app/shared'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useUpdateTask } from '@/hooks/useUpdateTask'
import { DeleteTaskDialog } from './DeleteTaskDialog'

interface TaskRowProps {
  task: Task
}

export function TaskRow({ task }: TaskRowProps) {
  const { mutate: toggleTask, isPending, reset } = useUpdateTask()
  const [isEditing, setIsEditing] = useState(false)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editValue, setEditValue] = useState('')
  const [charError, setCharError] = useState(false)
  const editInputRef = useRef<HTMLInputElement>(null)
  // Prevents blur from double-saving when Enter or Escape already handled the event
  const handledRef = useRef(false)

  // Reset mutation state when task changes to avoid carrying over isPending from previous task
  useEffect(() => {
    reset()
  }, [task.id, reset])

  useEffect(() => {
    if (isEditing && editInputRef.current) {
      const el = editInputRef.current
      el.focus()
      const len = el.value.length
      el.setSelectionRange(len, len)
    }
  }, [isEditing])

  const enterEdit = () => {
    handledRef.current = false
    setCharError(false)
    setEditValue(task.description)
    setIsEditing(true)
  }

  const handleSave = () => {
    const trimmed = editValue.trim()
    if (!trimmed) {
      setIsEditing(false)
      return
    }
    if (trimmed.length > MAX_DESCRIPTION_LENGTH) {
      setCharError(true)
      handledRef.current = false // P9: allow blur to re-trigger after user fixes the length
      return
    }
    setCharError(false)
    if (trimmed !== task.description) {
      toggleTask({ id: task.id, description: trimmed })
    }
    setIsEditing(false)
  }

  const handleCancel = () => {
    handledRef.current = true
    setIsEditing(false)
    setEditValue(task.description)
    setCharError(false)
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      handledRef.current = true
      handleSave()
    }
    if (e.key === 'Escape') {
      e.preventDefault()
      handleCancel()
    }
  }

  const handleBlur = () => {
    if (handledRef.current) {
      handledRef.current = false
      return
    }
    handleSave()
  }

  return (
    <li
      tabIndex={0}
      className="group flex items-center gap-3 py-4 border-b border-border last:border-b-0 animate-in fade-in-0 slide-in-from-top-2 duration-200 motion-reduce:animate-none"
      onKeyDown={(e) => {
        if (e.key === ' ' && e.target === e.currentTarget && !isPending && !isEditing) {
          e.preventDefault()
          toggleTask({ id: task.id, completed: !task.completed })
        }
      }}
    >
      <Checkbox
        checked={task.completed}
        disabled={isPending}
        aria-label={task.description}
        onCheckedChange={(checked) =>
          toggleTask({ id: task.id, completed: Boolean(checked) })
        }
      />

      {isEditing ? (
        <div className="flex-1 flex flex-col gap-1">
          <Label className="sr-only" htmlFor={`edit-${task.id}`}>
            Edit task
          </Label>
          <div className="flex items-center gap-2">
            <Input
              id={`edit-${task.id}`}
              ref={editInputRef}
              value={editValue}
              aria-describedby={charError ? `char-error-${task.id}` : undefined}
              onChange={(e) => {
                setEditValue(e.target.value)
                setCharError(false)
              }}
              onKeyDown={handleKeyDown}
              onBlur={handleBlur}
              disabled={isPending}
              className="h-auto py-0 px-1 text-sm"
            />
            {isPending && <Loader2 className="h-4 w-4 animate-spin shrink-0 text-muted-foreground" />}
          </div>
          {charError && (
            <p id={`char-error-${task.id}`} className="text-xs text-destructive">
              Description must be {MAX_DESCRIPTION_LENGTH} characters or fewer
            </p>
          )}
        </div>
      ) : (
        <span
          className={cn(
            'flex-1 text-sm',
            !isPending && 'cursor-pointer',
            task.completed && 'line-through opacity-50 text-muted-foreground',
          )}
          onClick={() => { if (!isPending) enterEdit() }}
        >
          {task.description}
        </span>
      )}

      <button
        aria-label="Edit task"
        onClick={enterEdit}
        disabled={isPending || isEditing}
        className="opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity motion-reduce:transition-none p-2 rounded-md hover:bg-muted min-h-[44px] min-w-[44px] flex items-center justify-center"
      >
        <Pencil className="h-4 w-4" />
      </button>

      <button
        aria-label="Delete task"
        onClick={() => setDialogOpen(true)}
        disabled={isPending || isEditing}
        className="opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity motion-reduce:transition-none p-2 rounded-md hover:bg-muted min-h-[44px] min-w-[44px] flex items-center justify-center"
      >
        <Trash2 className="h-4 w-4 text-destructive" />
      </button>
      <DeleteTaskDialog task={task} open={dialogOpen} onOpenChange={setDialogOpen} />
    </li>
  )
}
