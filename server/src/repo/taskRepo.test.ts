import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { closeDb, getDb } from '../db/connection';
import { runMigrations } from '../db/migrate';
import * as taskRepo from './taskRepo';

beforeEach(() => {
  closeDb();
  runMigrations();
});
afterEach(() => {
  closeDb();
});

describe('taskRepo.insert', () => {
  it('returns a DTO with boolean completed=false and camelCase fields', () => {
    const task = taskRepo.insert('Email the accountant');
    expect(task.completed).toBe(false);
    expect(task.createdAt).toBeDefined();
    expect(typeof task.id).toBe('string');
    expect(task.id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
    );
  });

  it('persists so findAll returns the inserted row', () => {
    taskRepo.insert('Task A');
    expect(taskRepo.findAll()).toHaveLength(1);
  });
});

describe('taskRepo.findAll ordering', () => {
  it('returns empty array when no tasks', () => {
    expect(taskRepo.findAll()).toEqual([]);
  });

  it('returns active tasks before completed tasks', () => {
    const active = taskRepo.insert('Active task');
    const completed = taskRepo.insert('Completed task');
    getDb().prepare('UPDATE tasks SET completed=1 WHERE id=?').run(completed.id);
    const results = taskRepo.findAll();
    expect(results[0].id).toBe(active.id);
    expect(results[0].completed).toBe(false);
    expect(results[1].id).toBe(completed.id);
    expect(results[1].completed).toBe(true);
  });

  it('returns camelCase createdAt, never created_at', () => {
    taskRepo.insert('Test');
    const [task] = taskRepo.findAll();
    expect(task).toHaveProperty('createdAt');
    expect(task).not.toHaveProperty('created_at');
  });
});

describe('taskRepo.remove', () => {
  it('returns true and removes the row when id exists', () => {
    const task = taskRepo.insert('Delete me')
    const result = taskRepo.remove(task.id)
    expect(result).toBe(true)
    expect(taskRepo.findAll()).toHaveLength(0)
  })

  it('returns false for unknown id', () => {
    const result = taskRepo.remove('00000000-0000-4000-a000-000000000000')
    expect(result).toBe(false)
  })

  it('findAll does not include the deleted task after remove', () => {
    const keep = taskRepo.insert('Keep me')
    const del = taskRepo.insert('Delete me')
    taskRepo.remove(del.id)
    const all = taskRepo.findAll()
    expect(all).toHaveLength(1)
    expect(all[0].id).toBe(keep.id)
  })

  it('removing last task leaves findAll returning []', () => {
    const task = taskRepo.insert('Only task')
    taskRepo.remove(task.id)
    expect(taskRepo.findAll()).toEqual([])
  })

  it('returns false when called a second time with the same id', () => {
    const task = taskRepo.insert('Delete me')
    taskRepo.remove(task.id)
    expect(taskRepo.remove(task.id)).toBe(false)
  })
})

describe('taskRepo.update', () => {
  it('toggles completed to true and returns DTO with completed=true', () => {
    const task = taskRepo.insert('Buy milk');
    const updated = taskRepo.update(task.id, { completed: true });
    expect(updated).not.toBeNull();
    expect(updated!.completed).toBe(true);
    expect(updated!.id).toBe(task.id);
    expect(updated!.description).toBe('Buy milk');
  });

  it('toggles completed back to false and returns DTO with completed=false', () => {
    const task = taskRepo.insert('Buy milk');
    taskRepo.update(task.id, { completed: true });
    const updated = taskRepo.update(task.id, { completed: false });
    expect(updated!.completed).toBe(false);
  });

  it('returns null for unknown id', () => {
    const result = taskRepo.update('non-existent-id', { completed: true });
    expect(result).toBeNull();
  });

  it('does not change description when only completed is passed', () => {
    const task = taskRepo.insert('Original description');
    const updated = taskRepo.update(task.id, { completed: true });
    expect(updated!.description).toBe('Original description');
  });

  it('persists completed change so findAll reflects updated state', () => {
    const task = taskRepo.insert('Persist test');
    taskRepo.update(task.id, { completed: true });
    const all = taskRepo.findAll();
    const found = all.find((t) => t.id === task.id);
    expect(found!.completed).toBe(true);
  });
});
