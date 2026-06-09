import { describe, it, expect, vi } from 'vitest';
import { Request, Response } from 'express';
import { errorHandler } from './errorHandler';
import { ValidationError, NotFoundError } from '../errors';

function mockRes() {
  const res = { status: vi.fn(), json: vi.fn() } as unknown as Response;
  (res.status as ReturnType<typeof vi.fn>).mockReturnValue(res);
  return res;
}

describe('errorHandler', () => {
  it('ValidationError → 400 VALIDATION_ERROR', () => {
    const res = mockRes();
    errorHandler(new ValidationError('bad'), {} as Request, res, vi.fn());
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ error: { code: 'VALIDATION_ERROR', message: 'bad' } });
  });

  it('NotFoundError → 404 NOT_FOUND', () => {
    const res = mockRes();
    errorHandler(new NotFoundError('nope'), {} as Request, res, vi.fn());
    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json).toHaveBeenCalledWith({ error: { code: 'NOT_FOUND', message: 'nope' } });
  });

  it('unknown Error → 500 INTERNAL_ERROR', () => {
    const res = mockRes();
    errorHandler(new Error('boom'), {} as Request, res, vi.fn());
    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({ error: { code: 'INTERNAL_ERROR', message: 'Internal server error' } });
  });
});
