import MealPlan from '../models/MealPlan.js';
import PantryItem from '../models/PantryItem.js';
import Recipe from '../models/Recipe.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getDashboard = asyncHandler(async (req, res) => {
  const now = new Date();
  const weekEnd = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

  const [totalRecipes, pantryItems, recentRecipes, expiringSoon, mealsThisWeek, upcomingMeals] = await Promise.all([
    Recipe.countDocuments({ user: req.user._id }),
    PantryItem.countDocuments({ user: req.user._id }),
    Recipe.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(5),
    PantryItem.countDocuments({
      user: req.user._id,
      expiryDate: {
        $gte: new Date(),
        $lte: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
      }
    }),
    MealPlan.countDocuments({
      user: req.user._id,
      mealDate: { $gte: now, $lte: weekEnd }
    }),
    MealPlan.find({
      user: req.user._id,
      mealDate: { $gte: now, $lte: weekEnd }
    })
      .populate('recipe', 'title')
      .sort({ mealDate: 1 })
      .limit(5)
  ]);

  res.json({
    stats: {
      totalRecipes,
      pantryItems,
      expiringSoon,
      mealsThisWeek
    },
    recentRecipes,
    upcomingMeals: upcomingMeals.map((meal) => ({
      id: meal._id,
      recipe_name: meal.recipe?.title || 'Untitled recipe',
      meal_type: meal.mealType,
      meal_date: meal.mealDate
    }))
  });
});
