import { z } from 'zod';

export const registerSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(8, 'Password must be at least 8 characters')
});

export const loginSchema = z.object({
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(1)
});

export const updatePreferencesSchema = z.object({
  dietaryRestrictions: z.array(z.string().trim()).default([]),
  preferredCuisines: z.array(z.string().trim()).default([]),
  defaultServings: z.coerce.number().int().min(1).max(16).default(4),
  measurementUnit: z.enum(['metric', 'imperial']).default('metric')
});

export const generateRecipeSchema = z.object({
  ingredients: z.array(z.string().trim().min(1)).default([]),
  cuisine: z.string().trim().default('Any'),
  dietaryRestrictions: z.array(z.string().trim()).default([]),
  time: z.enum(['quick', 'medium', 'long']).default('medium'),
  servings: z.coerce.number().int().min(1).max(16).default(4),
  skillLevel: z.enum(['beginner', 'intermediate', 'advanced']).default('beginner'),
  usePantry: z.boolean().default(false),
  save: z.boolean().default(true)
});

export const recipeQuerySchema = z.object({
  search: z.string().trim().optional(),
  cuisine: z.string().trim().optional(),
  diet: z.string().trim().optional(),
  difficulty: z.enum(['easy', 'medium', 'hard']).optional(),
  maxTime: z.coerce.number().int().positive().optional(),
  favorite: z.coerce.boolean().optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12)
});

export const favoriteRecipeSchema = z.object({
  isFavorite: z.boolean()
});

export const pantryItemSchema = z.object({
  name: z.string().trim().min(1).max(80),
  quantity: z.coerce.number().min(0),
  unit: z.string().trim().min(1).max(30),
  category: z
    .enum(['Vegetables', 'Fruits', 'Dairy', 'Meat', 'Grains', 'Spices', 'Other'])
    .default('Other'),
  expiryDate: z
    .union([z.string().datetime(), z.string().date(), z.literal(''), z.null()])
    .optional()
    .transform((value) => (value ? new Date(value) : null)),
  isRunningLow: z.boolean().default(false)
});

export const pantryQuerySchema = z.object({
  search: z.string().trim().optional(),
  category: z.string().trim().optional(),
  expiringSoon: z.coerce.boolean().optional()
});

export const mealPlanQuerySchema = z.object({
  startDate: z.string().date(),
  endDate: z.string().date()
});

export const mealPlanSchema = z.object({
  recipeId: z.string().trim().min(1),
  mealDate: z.string().date().transform((value) => new Date(`${value}T00:00:00.000Z`)),
  mealType: z.enum(['breakfast', 'lunch', 'dinner'])
});

export const shoppingListItemSchema = z.object({
  name: z.string().trim().min(1).max(80),
  quantity: z.coerce.number().min(0),
  unit: z.string().trim().min(1).max(30),
  category: z
    .enum(['Produce', 'Dairy', 'Meat', 'Grains', 'Spices', 'Beverages', 'Other'])
    .default('Other'),
  isChecked: z.boolean().default(false),
  fromMealPlan: z.boolean().default(false)
});

export const shoppingListCheckedSchema = z.object({
  isChecked: z.boolean()
});
