import mongoose from 'mongoose';

const mealPlanSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    recipe: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Recipe',
      required: true
    },
    mealDate: {
      type: Date,
      required: true
    },
    mealType: {
      type: String,
      enum: ['breakfast', 'lunch', 'dinner'],
      required: true
    }
  },
  { timestamps: true }
);

mealPlanSchema.index({ user: 1, mealDate: 1 });
mealPlanSchema.index({ user: 1, mealDate: 1, mealType: 1 }, { unique: true });

export default mongoose.model('MealPlan', mealPlanSchema);
