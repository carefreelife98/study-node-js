import { z } from 'zod';

// Valid prompt categories
export const PromptCategorySchema = z.enum(['universal', 'coding', 'image', 'video']);

// Schema for generating options
export const GenerateOptionsSchema = z.object({
  input: z
    .string()
    .min(1, '입력은 필수입니다')
    .max(2000, '입력은 2000자를 초과할 수 없습니다')
    .trim(),
  category: PromptCategorySchema,
});

// Schema for generating prompt
export const GeneratePromptSchema = z.object({
  input: z
    .string()
    .min(1, '입력은 필수입니다')
    .max(2000, '입력은 2000자를 초과할 수 없습니다')
    .trim(),
  category: PromptCategorySchema,
  selections: z
    .record(z.string(), z.array(z.string()))
    .optional()
    .default({}),
});

// Type exports
export type GenerateOptionsInput = z.infer<typeof GenerateOptionsSchema>;
export type GeneratePromptInput = z.infer<typeof GeneratePromptSchema>;

