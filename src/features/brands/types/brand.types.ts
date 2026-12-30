import { z } from 'zod';

export interface Brand {
  readonly id: string;
  readonly shopId: string;
  readonly name: string;
  readonly productCount: number;
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly deletedAt: string | null;
}

export const brandSchema = z.object({
  name: z.string().trim().min(1, 'ব্র্যান্ডের নাম লিখুন'),
});

export type BrandFormValues = z.infer<typeof brandSchema>;
