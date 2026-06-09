import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import request from 'supertest';
import { app } from '../app';
import { closeDb } from '../db/connection';
import { runMigrations } from '../db/migrate';
import * as connection from '../db/connection';

beforeEach(() => {
  closeDb();
  runMigrations();
});
afterEach(() => {
  closeDb();
  vi.restoreAllMocks();
});

describe('GET /health', () => {
  it('200 { status: ok, db: ok } when DB is healthy', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/application\/json/);
    expect(res.body).toEqual({ status: 'ok', db: 'ok' });
  });

  it('503 { status: error, db: error } when DB throws', async () => {
    vi.spyOn(connection, 'getDb').mockImplementationOnce(() => {
      throw new Error('DB unavailable');
    });
    const res = await request(app).get('/health');
    expect(res.status).toBe(503);
    expect(res.headers['content-type']).toMatch(/application\/json/);
    expect(res.body).toEqual({ status: 'error', db: 'error' });
    expect(res.body).not.toHaveProperty('error');
  });

  it('response body never matches the task error envelope shape', async () => {
    const res = await request(app).get('/health');
    expect(res.body).not.toHaveProperty('error');
  });
});
