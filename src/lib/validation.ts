import { z } from 'zod';

// Counseling form validation schema
export const counselingSchema = z.object({
  studentId: z.string()
    .trim()
    .min(1, 'Student ID is required')
    .max(50, 'Student ID must be less than 50 characters')
    .regex(/^[a-zA-Z0-9가-힣\s_-]+$/, 'Student ID contains invalid characters'),
  studentName: z.string()
    .trim()
    .min(1, 'Student name is required')
    .max(100, 'Student name must be less than 100 characters'),
  counselingDate: z.string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format'),
  counselingField: z.string()
    .trim()
    .min(1, 'Counseling field is required')
    .max(50, 'Counseling field must be less than 50 characters'),
  counselingTypes: z.array(z.string())
    .min(1, 'At least one counseling type is required'),
  counselingContent: z.string()
    .trim()
    .min(1, 'Counseling content is required')
    .max(5000, 'Counseling content must be less than 5000 characters'),
});

// Document upload validation schema
export const documentSchema = z.object({
  studentId: z.string()
    .trim()
    .min(1, 'Student ID is required')
    .max(50, 'Student ID must be less than 50 characters')
    .regex(/^[a-zA-Z0-9가-힣\s_-]+$/, 'Student ID contains invalid characters'),
  studentName: z.string()
    .trim()
    .min(1, 'Student name is required')
    .max(100, 'Student name must be less than 100 characters'),
  documentTitle: z.string()
    .trim()
    .min(1, 'Document title is required')
    .max(200, 'Document title must be less than 200 characters'),
  documentUrl: z.string()
    .trim()
    .url('Invalid URL format')
    .max(500, 'URL must be less than 500 characters'),
});

// Authentication validation schemas
export const signUpSchema = z.object({
  email: z.string()
    .trim()
    .email('Invalid email address')
    .max(255, 'Email must be less than 255 characters'),
  password: z.string()
    .min(8, 'Password must be at least 8 characters')
    .max(100, 'Password must be less than 100 characters'),
  fullName: z.string()
    .trim()
    .min(1, 'Full name is required')
    .max(100, 'Full name must be less than 100 characters'),
});

export const signInSchema = z.object({
  email: z.string()
    .trim()
    .email('Invalid email address')
    .max(255, 'Email must be less than 255 characters'),
  password: z.string()
    .min(1, 'Password is required')
    .max(100, 'Password must be less than 100 characters'),
});

export type CounselingFormData = z.infer<typeof counselingSchema>;
export type DocumentFormData = z.infer<typeof documentSchema>;
export type SignUpFormData = z.infer<typeof signUpSchema>;
export type SignInFormData = z.infer<typeof signInSchema>;
