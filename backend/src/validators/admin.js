import { z } from 'zod';

const pageFields = {
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
};

const dateText = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use the format YYYY-MM-DD.')
  .refine((v) => !Number.isNaN(Date.parse(v)), 'That is not a real date.');

export const adminRequestQuery = z.object({
  // 'active' = borrowed + overdue
  status: z
    .enum(['pending', 'approved', 'rejected', 'cancelled', 'borrowed', 'returned', 'overdue', 'active'])
    .optional(),
  search: z.string().trim().max(100).optional(),
  course: z.string().trim().max(50).optional(),
  
  // "equipment:<uuid>" or "facility:<uuid>"
  item: z
    .string()
    .regex(/^(equipment|facility):[0-9a-fA-F-]{36}$/, 'Invalid item filter.')
    .optional(),
    from: dateText.optional(),
    to: dateText.optional(),
  ...pageFields,
});

export const pageQuery = z.object(pageFields);

export const approveBody = z.object({
  notes: z.string().trim().max(500).nullable().optional(),
});

// A rejection needs a reason the student can read.
export const rejectBody = z.object({
  notes: z.string().trim().min(3, 'Please give a short reason.').max(500),
});

export const returnBody = z.object({
  condition: z.string().trim().max(500).nullable().optional(),
});

export const reportQuery = z.object({
  from: dateText.optional(),
  to: dateText.optional(),
});