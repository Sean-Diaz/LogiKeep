import { z } from 'zod';

const dateText = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use the format YYYY-MM-DD.')
  .refine((v) => !Number.isNaN(Date.parse(v)), 'That is not a real date.');

const requestItem = z
  .object({
    equipment_id: z.string().uuid().optional(),
    facility_id: z.string().uuid().optional(),
    quantity: z.number().int('Quantity must be a whole number.').min(1, 'Quantity must be at least 1.').max(10000),
  })
  .refine(
    (i) => Boolean(i.equipment_id) !== Boolean(i.facility_id),
    'Each item needs either an equipment_id or a facility_id.'
  );

export const requestCreate = z
  .object({
    purpose: z.string().trim().max(500).nullable().optional(),
    borrow_date: dateText,
    expected_return: dateText,
    items: z.array(requestItem).min(1, 'Add at least one item.').max(10, 'No more than 10 items per request.'),
  })
  .refine((r) => r.expected_return >= r.borrow_date, {
    message: 'The expected return date cannot be before the borrow date.',
    path: ['expected_return'],
  })
  .refine(
    (r) => {
      const ids = r.items.map((i) => i.equipment_id || i.facility_id);
      return new Set(ids).size === ids.length;
    },
    { message: 'The same item is listed twice.', path: ['items'] }
  );

export const requestListQuery = z.object({
  // 'active' means borrowed + overdue (items the student currently holds).
  status: z
    .enum(['pending', 'approved', 'rejected', 'cancelled', 'borrowed', 'returned', 'overdue', 'active'])
    .optional(),
  search: z.string().trim().max(100).optional(), // matches item names
  from: dateText.optional(),
  to: dateText.optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});