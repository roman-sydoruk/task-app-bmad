import { randomUUID } from 'crypto';
import type { Task } from '@task-app/shared';
import { getDb } from '../db/connection';

interface TaskRow {
  id: string;
  description: string;
  completed: number;
  created_at: string;
}

function toDto(row: TaskRow): Task {
  return {
    id: row.id,
    description: row.description,
    completed: row.completed === 1,
    createdAt: row.created_at,
  };
}

export function insert(description: string): Task {
  const db = getDb();
  const id = randomUUID();
  const createdAt = new Date().toISOString();
  db.prepare(
    'INSERT INTO tasks (id, description, completed, created_at) VALUES (?, ?, 0, ?)'
  ).run(id, description, createdAt);
  return { id, description, completed: false, createdAt };
}

export function findAll(): Task[] {
  const db = getDb();
  const rows = db
    .prepare('SELECT * FROM tasks ORDER BY completed ASC, created_at DESC')
    .all() as TaskRow[];
  return rows.map(toDto);
}

export function remove(id: string): boolean {
  const db = getDb();
  return db.prepare('DELETE FROM tasks WHERE id = ?').run(id).changes > 0;
}

export function update(id: string, fields: { completed?: boolean; description?: string }): Task | null {
  const db = getDb();
  const row = db.prepare('SELECT * FROM tasks WHERE id = ?').get(id) as TaskRow | undefined;
  if (!row) return null;

  const newCompleted = fields.completed !== undefined ? (fields.completed ? 1 : 0) : row.completed;
  const newDescription = fields.description !== undefined ? fields.description : row.description;

  db.prepare('UPDATE tasks SET completed = ?, description = ? WHERE id = ?')
    .run(newCompleted, newDescription, id);

  return toDto({ ...row, completed: newCompleted, description: newDescription });
}
