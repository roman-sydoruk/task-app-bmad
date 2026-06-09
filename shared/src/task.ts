import { z } from 'zod';

export const MAX_DESCRIPTION_LENGTH = 500;

export const taskInputSchema = z.object({
  description: z
    .string()
    .trim()
    .min(1, 'Description is required')
    .max(
      MAX_DESCRIPTION_LENGTH,
      `Description must be ${MAX_DESCRIPTION_LENGTH} characters or fewer`
    ),
});

export const taskSchema = taskInputSchema.extend({
  id: z.string().uuid(),
  completed: z.boolean(),
  createdAt: z.string().datetime(),
});

export const taskPatchSchema = z.object({
  completed: z.boolean().optional(),
  description: z
    .string()
    .trim()
    .min(1, 'Description is required')
    .max(
      MAX_DESCRIPTION_LENGTH,
      `Description must be ${MAX_DESCRIPTION_LENGTH} characters or fewer`
    )
    .optional(),
}).refine(
  (d) => d.completed !== undefined || d.description !== undefined,
  { message: 'At least one field is required' }
);

export type TaskInput = z.infer<typeof taskInputSchema>;
export type Task = z.infer<typeof taskSchema>;
export type TaskPatch = z.infer<typeof taskPatchSchema>;
