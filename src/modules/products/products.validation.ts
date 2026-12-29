import { z } from 'zod';

export const createProductSchema = z.object({
  name: z
    .string({ error: 'Name must be a string.' })
    .trim()
    .min(3, { error: 'Name must contain at least 3 characters.' })
    .max(255, { error: 'Name cannot exceed 255 characters.' }),
  stock: z
    .number({ error: 'Stock must be a number' })
    .int({ error: 'Stock must be an integer' })
    .nonnegative('Stock must be 0 or greater.'),
  price: z
    .number({ error: 'Price must be a number.' })
    .int({ error: 'Price must be an integer.' })
    .positive({ error: 'Price must be a positive number.' }),
});

export const updateProductSchema = createProductSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    error: 'At least one field must be provided.',
  });

export const productIdSchema = z.object({
  id: z.uuidv7('Invalid product id.'),
});

export const queryProductSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});

export type CreateProductPayload = z.infer<typeof createProductSchema>;
export type UpdateProductPayload = z.infer<typeof updateProductSchema>;
export type ProductIdParams = z.infer<typeof productIdSchema>;
export type QueryProductParams = z.infer<typeof queryProductSchema>;
