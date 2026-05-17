import MealPlan from '../models/MealPlan.js';
import Recipe from '../models/Recipe.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const endOfDay = (value) => {
  const date = new Date(`${value}T23:59:59.999Z`);
  return date;
};

export const listMealPlans = asyncHandler(async (req, res) => {
  const meals = await MealPlan.find({
    user: req.user._id,
    mealDate: {
      $gte: new Date(`${req.query.startDate}T00:00:00.000Z`),
      $lte: endOfDay(req.query.endDate)
    }
  })
    .populate('recipe', 'title cuisine prepTime cookTime')
    .sort({ mealDate: 1, mealType: 1 });

  res.json({ meals });
});

export const upsertMealPlan = asyncHandler(async (req, res) => {
  const recipe = await Recipe.findOne({ _id: req.body.recipeId, user: req.user._id });

  if (!recipe) {
    throw new ApiError(404, 'Recipe not found');
  }

  const meal = await MealPlan.findOneAndUpdate(
    {
      user: req.user._id,
      mealDate: req.body.mealDate,
      mealType: req.body.mealType
    },
    {
      user: req.user._id,
      recipe: recipe._id,
      mealDate: req.body.mealDate,
      mealType: req.body.mealType
    },
    {
      new: true,
      upsert: true,
      runValidators: true,
      setDefaultsOnInsert: true
    }
  ).populate('recipe', 'title cuisine prepTime cookTime');

  res.status(201).json({ meal });
});

export const deleteMealPlan = asyncHandler(async (req, res) => {
  const meal = await MealPlan.findOneAndDelete({ _id: req.params.id, user: req.user._id });

  if (!meal) {
    throw new ApiError(404, 'Meal plan not found');
  }

  res.status(204).send();
});
