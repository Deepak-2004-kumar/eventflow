import { z } from 'zod';

const ticketTypeInputSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(2, 'Ticket name is required').max(80),
  description: z.string().trim().max(300).optional().nullable(),
  price: z.coerce.number().min(0, 'Price cannot be negative').max(100000),
  quantity_total: z.coerce.number().int().min(1, 'Quantity must be at least 1').max(100000),
  max_per_order: z.coerce.number().int().min(1).max(50).optional().default(10),
  is_active: z.boolean().optional().default(true),
});

export const createEventSchema = z
  .object({
    title: z.string().trim().min(4, 'Title must be at least 4 characters').max(150),
    short_description: z.string().trim().max(260).optional().nullable(),
    description: z.string().trim().min(20, 'Description must be at least 20 characters').max(8000),
    category_id: z.string().uuid('Valid category is required'),
    venue: z.string().trim().min(2, 'Venue is required').max(150),
    address: z.string().trim().max(220).optional().nullable(),
    city: z.string().trim().min(2, 'City is required').max(100),
    country: z.string().trim().max(80).optional().default('USA'),
    is_online: z.coerce.boolean().optional().default(false),
    online_url: z.string().trim().url().optional().or(z.literal('')).nullable(),
    start_time: z.string().datetime({ offset: true }).or(z.string().min(10)),
    end_time: z.string().datetime({ offset: true }).or(z.string().min(10)),
    max_capacity: z.coerce.number().int().positive().optional().nullable(),
    cancellation_policy: z.string().trim().max(500).optional().nullable(),
    banner_url: z.string().trim().optional().nullable(),
    status: z.enum(['draft', 'pending_approval', 'published']).optional().default('pending_approval'),
    ticket_types: z.array(ticketTypeInputSchema).min(1, 'Add at least one ticket type'),
  })
  .refine((data) => new Date(data.end_time) > new Date(data.start_time), {
    message: 'End time must be after start time',
    path: ['end_time'],
  });

export const updateEventSchema = z.object({
  title: z.string().trim().min(4).max(150).optional(),
  short_description: z.string().trim().max(260).optional().nullable(),
  description: z.string().trim().min(20).max(8000).optional(),
  category_id: z.string().uuid().optional(),
  venue: z.string().trim().min(2).max(150).optional(),
  address: z.string().trim().max(220).optional().nullable(),
  city: z.string().trim().min(2).max(100).optional(),
  country: z.string().trim().max(80).optional(),
  is_online: z.coerce.boolean().optional(),
  online_url: z.string().trim().url().optional().or(z.literal('')).nullable(),
  start_time: z.string().optional(),
  end_time: z.string().optional(),
  max_capacity: z.coerce.number().int().positive().optional().nullable(),
  cancellation_policy: z.string().trim().max(500).optional().nullable(),
  banner_url: z.string().trim().optional().nullable(),
  status: z.enum(['draft', 'pending_approval', 'published', 'cancelled', 'completed']).optional(),
  ticket_types: z.array(ticketTypeInputSchema).min(1).optional(),
});

export const eventQuerySchema = z.object({
  search: z.string().trim().optional(),
  category: z.string().trim().optional(),
  city: z.string().trim().optional(),
  dateFrom: z.string().optional(),
  dateTo: z.string().optional(),
  priceType: z.enum(['all', 'free', 'paid']).optional().default('all'),
  minPrice: z.coerce.number().min(0).optional(),
  maxPrice: z.coerce.number().min(0).optional(),
  featured: z.enum(['true', 'false']).optional(),
  sort: z
    .enum(['date_asc', 'date_desc', 'popular', 'price_asc', 'price_desc'])
    .optional()
    .default('date_asc'),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(50).optional().default(12),
});

export const reviewSchema = z.object({
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().max(1000).optional().nullable(),
});
