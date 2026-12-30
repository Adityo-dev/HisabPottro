import { z } from 'zod';

export interface Category {
  readonly id: string;
  readonly shopId: string;
  readonly name: string;
  readonly parentId: string | null;
  readonly parentName: string | null;
  readonly sortOrder: number;
  readonly productCount: number;
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly deletedAt: string | null;
}

export const categorySchema = z.object({
  name: z.string().trim().min(1, 'ক্যাটাগরির নাম লিখুন'),
  parentId: z.string().nullable().optional(),
});

export type CategoryFormValues = z.infer<typeof categorySchema>;
