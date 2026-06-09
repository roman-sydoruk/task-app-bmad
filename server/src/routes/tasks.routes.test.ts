import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import request from 'supertest';
import { app } from '../app';
import { closeDb } from '../db/connection';
import { runMigrations } from '../db/migrate';
import * as taskRepo from '../repo/taskRepo';

beforeEach(() => {
  closeDb();
  runMigrations();
});
afterEach(() => {
  closeDb();
  vi.restoreAllMocks();
});

describe('POST /api/tasks', () => {
  it('201 + task DTO on valid description', async () => {
    const res = await request(app)
      .post('/api/tasks')
      .send({ description: 'Email the accountant' });
    expect(res.status).toBe(201);
    expect(res.body.completed).toBe(false);
    expect(res.body.createdAt).toBeDefined();
    expect(res.body.id).toMatch(/^[0-9a-f-]{36}$/);
  });

  it('400 VALIDATION_ERROR on empty description', async () => {
    const res = await request(app).post('/api/tasks').send({ description: '' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('400 VALIDATION_ERROR on whitespace-only description', async () => {
    const res = await request(app).post('/api/tasks').send({ description: '   ' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('400 VALIDATION_ERROR on description >500 chars', async () => {
    const res = await request(app)
      .post('/api/tasks')
      .send({ description: 'a'.repeat(501) });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });
});

describe('GET /api/tasks', () => {
  it('200 [] on empty DB', async () => {
    const res = await request(app).get('/api/tasks');
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  it('active tasks precede completed tasks', async () => {
    await request(app).post('/api/tasks').send({ description: 'First' });
    const list = (await request(app).get('/api/tasks')).body;
    const { getDb } = await import('../db/connection');
    getDb().prepare('UPDATE tasks SET completed=1 WHERE id=?').run(list[0].id);
    await request(app).post('/api/tasks').send({ description: 'Second (active)' });
    const ordered = (await request(app).get('/api/tasks')).body;
    expect(ordered[0].completed).toBe(false);
    expect(ordered[1].completed).toBe(true);
  });

  it('returns camelCase fields with boolean completed', async () => {
    await request(app).post('/api/tasks').send({ description: 'Test' });
    const [task] = (await request(app).get('/api/tasks')).body;
    expect(task).toHaveProperty('createdAt');
    expect(task).not.toHaveProperty('created_at');
    expect(typeof task.completed).toBe('boolean');
  });

  it('500 INTERNAL_ERROR when repo throws', async () => {
    vi.spyOn(taskRepo, 'findAll').mockImplementationOnce(() => {
      throw new Error('DB failure');
    });
    const res = await request(app).get('/api/tasks');
    expect(res.status).toBe(500);
    expect(res.body.error.code).toBe('INTERNAL_ERROR');
  });
});

describe('DELETE /api/tasks/:id', () => {
  it('204 empty body when task exists', async () => {
    const created = (await request(app).post('/api/tasks').send({ description: 'Delete me' })).body;
    const res = await request(app).delete(`/api/tasks/${created.id}`);
    expect(res.status).toBe(204);
    expect(res.body).toEqual({});
  });

  it('subsequent GET does not include the deleted task', async () => {
    const created = (await request(app).post('/api/tasks').send({ description: 'Gone' })).body;
    await request(app).delete(`/api/tasks/${created.id}`);
    const list = (await request(app).get('/api/tasks')).body;
    expect(list.find((t: { id: string }) => t.id === created.id)).toBeUndefined();
  });

  it('404 NOT_FOUND for valid UUID that does not exist', async () => {
    const res = await request(app).delete('/api/tasks/00000000-0000-4000-a000-000000000000');
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });

  it('400 VALIDATION_ERROR for non-UUID id', async () => {
    const res = await request(app).delete('/api/tasks/not-a-uuid');
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('204 for last task; GET returns []', async () => {
    const created = (await request(app).post('/api/tasks').send({ description: 'Last one' })).body;
    await request(app).delete(`/api/tasks/${created.id}`);
    const list = (await request(app).get('/api/tasks')).body;
    expect(list).toEqual([]);
  });

  it('500 INTERNAL_ERROR when repo throws', async () => {
    vi.spyOn(taskRepo, 'remove').mockImplementationOnce(() => {
      throw new Error('DB failure');
    });
    const res = await request(app).delete('/api/tasks/00000000-0000-4000-a000-000000000000');
    expect(res.status).toBe(500);
    expect(res.body.error.code).toBe('INTERNAL_ERROR');
  });
});

describe('PATCH /api/tasks/:id', () => {
  it('200 + completed=true when toggling active task to completed', async () => {
    const created = (await request(app).post('/api/tasks').send({ description: 'Toggle me' })).body;
    const res = await request(app).patch(`/api/tasks/${created.id}`).send({ completed: true });
    expect(res.status).toBe(200);
    expect(res.body.completed).toBe(true);
    expect(res.body.id).toBe(created.id);
    expect(res.body.description).toBe('Toggle me');
    expect(res.body).toHaveProperty('createdAt');
  });

  it('200 + completed=false when toggling completed task back to active', async () => {
    const created = (await request(app).post('/api/tasks').send({ description: 'Toggle back' })).body;
    await request(app).patch(`/api/tasks/${created.id}`).send({ completed: true });
    const res = await request(app).patch(`/api/tasks/${created.id}`).send({ completed: false });
    expect(res.status).toBe(200);
    expect(res.body.completed).toBe(false);
  });

  it('404 NOT_FOUND for valid UUID that does not exist', async () => {
    const res = await request(app).patch('/api/tasks/00000000-0000-4000-a000-000000000000').send({ completed: true });
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });

  it('400 VALIDATION_ERROR for non-UUID id', async () => {
    const res = await request(app).patch('/api/tasks/not-a-uuid').send({ completed: true });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('400 VALIDATION_ERROR when body has no valid fields', async () => {
    const created = (await request(app).post('/api/tasks').send({ description: 'Test' })).body;
    const res = await request(app).patch(`/api/tasks/${created.id}`).send({});
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('GET /api/tasks after toggle shows completed task below active tasks', async () => {
    const active = (await request(app).post('/api/tasks').send({ description: 'Active' })).body;
    const toComplete = (await request(app).post('/api/tasks').send({ description: 'Complete me' })).body;
    await request(app).patch(`/api/tasks/${toComplete.id}`).send({ completed: true });
    const list = (await request(app).get('/api/tasks')).body;
    expect(list[0].id).toBe(active.id);
    expect(list[0].completed).toBe(false);
    expect(list[1].id).toBe(toComplete.id);
    expect(list[1].completed).toBe(true);
  });

  it('200 + updated description when patching description only', async () => {
    const created = (await request(app).post('/api/tasks').send({ description: 'Original text' })).body;
    const res = await request(app).patch(`/api/tasks/${created.id}`).send({ description: 'Updated text' });
    expect(res.status).toBe(200);
    expect(res.body.description).toBe('Updated text');
    expect(res.body.completed).toBe(false);
    expect(res.body.id).toBe(created.id);
    expect(res.body).toHaveProperty('createdAt');
  });

  it('400 VALIDATION_ERROR when description is empty string', async () => {
    const created = (await request(app).post('/api/tasks').send({ description: 'Test' })).body;
    const res = await request(app).patch(`/api/tasks/${created.id}`).send({ description: '' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('400 VALIDATION_ERROR when description exceeds 500 characters', async () => {
    const created = (await request(app).post('/api/tasks').send({ description: 'Test' })).body;
    const res = await request(app).patch(`/api/tasks/${created.id}`).send({ description: 'a'.repeat(501) });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('200 with both description and completed updated simultaneously', async () => {
    const created = (await request(app).post('/api/tasks').send({ description: 'Original' })).body;
    const res = await request(app).patch(`/api/tasks/${created.id}`).send({ description: 'New text', completed: true });
    expect(res.status).toBe(200);
    expect(res.body.description).toBe('New text');
    expect(res.body.completed).toBe(true);
  });
});

describe('Security', () => {
  it('XSS: stores payload as literal text', async () => {
    const xss = '<script>alert(1)</script>';
    const res = await request(app)
      .post('/api/tasks')
      .send({ description: xss });
    expect(res.status).toBe(201);
    expect(res.body.description).toBe(xss);
  });

  it('Path traversal: returns 404 (path with slashes does not match :id route)', async () => {
    const res = await request(app).delete('/api/tasks/../../etc/passwd');
    expect(res.status).toBe(404);
  });

  it('Large body: returns 413', async () => {
    const res = await request(app)
      .post('/api/tasks')
      .set('Content-Type', 'application/json')
      .send(JSON.stringify({ description: 'x'.repeat(10 * 1024 * 1024) }));
    expect(res.status).toBe(413);
  });

  it('Security headers present on GET /api/tasks', async () => {
    const res = await request(app).get('/api/tasks');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-frame-options']).toBe('DENY');
    expect(res.headers['referrer-policy']).toBe('strict-origin-when-cross-origin');
  });
});
