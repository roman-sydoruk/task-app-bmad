import type { Task } from '@task-app/shared'

export class ApiError extends Error {
  readonly code: string
  constructor(
    code: string,
    message: string,
  ) {
    super(message)
    this.code = code
    this.name = 'ApiError'
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const hasBody = init?.body !== undefined && init.body !== null
  const res = await fetch(path, { ...init, headers: { ...(hasBody && { 'Content-Type': 'application/json' }), ...init?.headers } })
  if (!res.ok) {
    const body = await res.json().catch(() => null)
    const code = body?.error?.code ?? 'INTERNAL_ERROR'
    const message = body?.error?.message ?? 'An unexpected error occurred'
    throw new ApiError(code, message)
  }
  if (res.status === 204) return undefined as T
  return res.json() as Promise<T>
}

export const apiClient = {
  getTasks: () => request<Task[]>('/api/tasks'),
  createTask: (description: string) =>
    request<Task>('/api/tasks', { method: 'POST', body: JSON.stringify({ description }) }),
  updateTask: (id: string, fields: { completed?: boolean; description?: string }) =>
    request<Task>(`/api/tasks/${id}`, { method: 'PATCH', body: JSON.stringify(fields) }),
  deleteTask: (id: string) =>
    request<void>(`/api/tasks/${id}`, { method: 'DELETE' }),
}
