import { describe, it, expect } from 'vitest';
import { taskSchema, taskInputSchema, taskPatchSchema, MAX_DESCRIPTION_LENGTH } from './task.js';

describe('MAX_DESCRIPTION_LENGTH', () => {
  it('equals 500', () => {
    expect(MAX_DESCRIPTION_LENGTH).toBe(500);
  });
});

describe('taskInputSchema', () => {
  it('accepts a valid description', () => {
    const result = taskInputSchema.safeParse({ description: 'Email the accountant' });
    expect(result.success).toBe(true);
  });

  it('rejects empty string', () => {
    const result = taskInputSchema.safeParse({ description: '' });
    expect(result.success).toBe(false);
  });

  it('rejects whitespace-only string', () => {
    const result = taskInputSchema.safeParse({ description: '   ' });
    expect(result.success).toBe(false);
  });

  it('rejects description longer than 500 chars', () => {
    const result = taskInputSchema.safeParse({ description: 'a'.repeat(501) });
    expect(result.success).toBe(false);
  });

  it('accepts description exactly 500 chars', () => {
    const result = taskInputSchema.safeParse({ description: 'a'.repeat(500) });
    expect(result.success).toBe(true);
  });
});

describe('taskPatchSchema', () => {
  it('accepts completed field only', () => {
    expect(taskPatchSchema.safeParse({ completed: true }).success).toBe(true);
  });

  it('accepts description field only', () => {
    expect(taskPatchSchema.safeParse({ description: 'Updated' }).success).toBe(true);
  });

  it('accepts both fields', () => {
    expect(taskPatchSchema.safeParse({ completed: false, description: 'Updated' }).success).toBe(true);
  });

  it('rejects empty patch (refine: at least one field required)', () => {
    expect(taskPatchSchema.safeParse({}).success).toBe(false);
  });

  it('rejects description with whitespace only', () => {
    expect(taskPatchSchema.safeParse({ description: '   ' }).success).toBe(false);
  });
});

describe('taskSchema', () => {
  it('accepts a valid full task object', () => {
    const task = {
      id: 'f47ac10b-58cc-4372-a567-0e02b2c3d479',
      description: 'Valid task',
      completed: false,
      createdAt: '2026-06-09T00:00:00.000Z',
    };
    expect(taskSchema.safeParse(task).success).toBe(true);
  });

  it('rejects task with invalid uuid', () => {
    const task = {
      id: 'not-a-uuid',
      description: 'Valid task',
      completed: false,
      createdAt: '2026-06-09T00:00:00.000Z',
    };
    expect(taskSchema.safeParse(task).success).toBe(false);
  });

  it('rejects task with non-boolean completed', () => {
    const task = {
      id: 'f47ac10b-58cc-4372-a567-0e02b2c3d479',
      description: 'Valid task',
      completed: 1,
      createdAt: '2026-06-09T00:00:00.000Z',
    };
    expect(taskSchema.safeParse(task).success).toBe(false);
  });
});
