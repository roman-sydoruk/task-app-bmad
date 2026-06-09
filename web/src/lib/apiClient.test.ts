import { ApiError, apiClient } from './apiClient'

describe('apiClient', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('throws ApiError with code and message on non-2xx', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: false,
      status: 404,
      json: async () => ({ error: { code: 'NOT_FOUND', message: 'Task not found' } }),
    } as Response)

    await expect(apiClient.getTasks()).rejects.toMatchObject({
      code: 'NOT_FOUND',
      message: 'Task not found',
    })
    await expect(apiClient.getTasks()).rejects.toBeInstanceOf(ApiError)
  })

  it('uses INTERNAL_ERROR code when error body is unparseable', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: false,
      status: 500,
      json: async () => { throw new Error('bad json') },
    } as unknown as Response)

    await expect(apiClient.getTasks()).rejects.toMatchObject({ code: 'INTERNAL_ERROR' })
  })

  it('returns parsed JSON array on 200', async () => {
    const tasks = [{ id: 'a', description: 'Test', completed: false, createdAt: '2026-06-09T00:00:00Z' }]
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => tasks,
    } as Response)

    await expect(apiClient.getTasks()).resolves.toEqual(tasks)
  })
})
