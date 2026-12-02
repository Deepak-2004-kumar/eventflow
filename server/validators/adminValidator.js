import { z } from 'zod';

export const approveEventSchema = z.object({
  status: z.enum(['published', 'cancelled', 'draft', 'pending_approval']),
  rejection_reason: z.string().trim().max(500).optional().nullable(),
  is_featured: z.boolean().optional(),
});

export const updateUserStatusSchema = z.object({
  status: z.enum(['active', 'suspended', 'pending']).optional(),
  role: z.enum(['attendee', 'organizer', 'admin']).optional(),
});

export const categorySchema = z.object({
  name: z.string().trim().min(2).max(60),
  description: z.string().trim().max(250).optional().nullable(),
  icon: z.string().trim().max(40).optional().default('Sparkles'),
  color: z.string().trim().max(20).optional().default('#6366f1'),
  is_active: z.boolean().optional().default(true),
});

export const reviewOrganizerAppSchema = z.object({
  status: z.enum(['approved', 'rejected']),
  review_notes: z.string().trim().max(500).optional().nullable(),
});
