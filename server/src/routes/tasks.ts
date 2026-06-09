import { Router } from 'express';
import { z } from 'zod';
import { taskInputSchema, taskPatchSchema } from '@task-app/shared';
import * as taskRepo from '../repo/taskRepo';
import { ValidationError, NotFoundError } from '../errors';

const uuidSchema = z.string().uuid();

export const tasksRouter = Router();

tasksRouter.get('/', (_req, res, next) => {
  try {
    const tasks = taskRepo.findAll();
    res.json(tasks);
  } catch (err) {
    next(err);
  }
});

tasksRouter.post('/', (req, res, next) => {
  try {
    const result = taskInputSchema.safeParse(req.body);
    if (!result.success) {
      throw new ValidationError(result.error.issues[0].message);
    }
    const task = taskRepo.insert(result.data.description);
    res.status(201).json(task);
  } catch (err) {
    next(err);
  }
});

tasksRouter.delete('/:id', (req, res, next) => {
  try {
    if (!uuidSchema.safeParse(req.params.id).success) {
      throw new ValidationError('Invalid task id');
    }
    const deleted = taskRepo.remove(req.params.id);
    if (!deleted) throw new NotFoundError('Task not found');
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

tasksRouter.patch('/:id', (req, res, next) => {
  try {
    if (!uuidSchema.safeParse(req.params.id).success) {
      throw new ValidationError('Invalid task id');
    }
    const result = taskPatchSchema.safeParse(req.body);
    if (!result.success) {
      throw new ValidationError(result.error.issues[0].message);
    }
    const task = taskRepo.update(req.params.id, result.data);
    if (!task) throw new NotFoundError('Task not found');
    res.json(task);
  } catch (err) {
    next(err);
  }
});
