import { z } from 'zod';

export const registerSchema = z.object({
  email: z.string().trim().email('Valid email is required').toLowerCase(),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128)
    .regex(/[A-Za-z]/, 'Password must include a letter')
    .regex(/[0-9]/, 'Password must include a number'),
  full_name: z.string().trim().min(2, 'Full name is required').max(100),
  role: z.enum(['attendee', 'organizer']).optional().default('attendee'),
  organization_name: z.string().trim().max(120).optional().nullable(),
  city: z.string().trim().max(80).optional().nullable(),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Valid email is required').toLowerCase(),
  password: z.string().min(1, 'Password is required'),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email('Valid email is required').toLowerCase(),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(16, 'Reset token is required'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128)
    .regex(/[A-Za-z]/, 'Password must include a letter')
    .regex(/[0-9]/, 'Password must include a number'),
});

export const updateProfileSchema = z.object({
  full_name: z.string().trim().min(2).max(100).optional(),
  phone: z.string().trim().max(30).optional().nullable(),
  city: z.string().trim().max(80).optional().nullable(),
  bio: z.string().trim().max(500).optional().nullable(),
  organization_name: z.string().trim().max(120).optional().nullable(),
  avatar_url: z.string().trim().url().optional().or(z.literal('')).nullable(),
});

export const organizerApplicationSchema = z.object({
  organization_name: z.string().trim().min(2, 'Organization name is required').max(120),
  website: z.string().trim().url('Must be a valid URL').optional().or(z.literal('')).nullable(),
  description: z.string().trim().min(20, 'Please describe your events (min 20 chars)').max(1000),
  experience: z.string().trim().max(600).optional().nullable(),
});
