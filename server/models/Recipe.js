import mongoose from 'mongoose';

const ingredientSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    quantity: { type: Number, required: true, min: 0 },
    unit: { type: String, required: true, trim: true }
  },
  { _id: false }
);

const nutritionSchema = new mongoose.Schema(
  {
    calories: { type: Number, min: 0, default: 0 },
    protein: { type: Number, min: 0, default: 0 },
    carbs: { type: Number, min: 0, default: 0 },
    fats: { type: Number, min: 0, default: 0 },
    fiber: { type: Number, min: 0, default: 0 }
  },
  { _id: false }
);

const recipeSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    title: { type: String, required: true, trim: true, maxlength: 140 },
    description: { type: String, trim: true, maxlength: 700 },
    prepTime: { type: Number, min: 0, default: 0 },
    cookTime: { type: Number, min: 0, default: 0 },
    servings: { type: Number, min: 1, max: 24, required: true },
    difficulty: { type: String, enum: ['easy', 'medium', 'hard'], default: 'easy' },
    ingredients: {
      type: [ingredientSchema],
      validate: [(value) => value.length > 0, 'At least one ingredient is required']
    },
    instructions: {
      type: [String],
      validate: [(value) => value.length > 0, 'At least one instruction is required']
    },
    nutrition: { type: nutritionSchema, default: () => ({}) },
    cuisine: { type: String, trim: true, default: 'Any' },
    dietaryTags: [{ type: String, trim: true }],
    imagePromptSuggestion: { type: String, trim: true },
    tips: [{ type: String, trim: true }],
    isFavorite: { type: Boolean, default: false },
    source: { type: String, enum: ['ai', 'manual'], default: 'ai' },
    generationInput: {
      ingredients: [String],
      cuisine: String,
      dietaryRestrictions: [String],
      time: String,
      servings: Number,
      skillLevel: String,
      usePantry: Boolean
    }
  },
  { timestamps: true }
);

recipeSchema.index({ user: 1, createdAt: -1 });
recipeSchema.index({ user: 1, cuisine: 1 });
recipeSchema.index({ user: 1, dietaryTags: 1 });
recipeSchema.index({ title: 'text', description: 'text', cuisine: 'text', dietaryTags: 'text' });

export default mongoose.model('Recipe', recipeSchema);
