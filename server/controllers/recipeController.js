import PantryItem from '../models/PantryItem.js';
import Recipe from '../models/Recipe.js';
import { generateRecipe as generateRecipeWithAI } from '../services/aiService.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const buildRecipeFilter = (userId, query) => {
  const filter = { user: userId };

  if (query.search) {
    filter.$text = { $search: query.search };
  }

  if (query.cuisine && query.cuisine !== 'All') {
    filter.cuisine = query.cuisine;
  }

  if (query.diet && query.diet !== 'All') {
    filter.dietaryTags = query.diet;
  }

  if (query.difficulty) {
    filter.difficulty = query.difficulty;
  }

  if (query.favorite !== undefined) {
    filter.isFavorite = query.favorite;
  }

  return filter;
};

export const generateRecipe = asyncHandler(async (req, res) => {
  let ingredients = req.body.ingredients;

  if (req.body.usePantry) {
    const pantryItems = await PantryItem.find({ user: req.user._id }).sort({ expiryDate: 1 }).limit(30);
    ingredients = [
      ...ingredients,
      ...pantryItems.map((item) => `${item.quantity} ${item.unit} ${item.name}`)
    ];
  }

  if (!ingredients.length) {
    throw new ApiError(400, 'Add ingredients or enable pantry generation first');
  }

  const input = { ...req.body, ingredients };
  const aiRecipe = await generateRecipeWithAI(input);

  if (!aiRecipe.ingredients.length || !aiRecipe.instructions.length) {
    throw new ApiError(502, 'Generated recipe was incomplete');
  }

  if (!req.body.save) {
    return res.status(201).json({ recipe: aiRecipe });
  }

  const recipe = await Recipe.create({
    ...aiRecipe,
    user: req.user._id,
    generationInput: req.body
  });

  res.status(201).json({ recipe });
});

export const listRecipes = asyncHandler(async (req, res) => {
  const filter = buildRecipeFilter(req.user._id, req.query);
  const page = req.query.page;
  const limit = req.query.limit;
  const skip = (page - 1) * limit;

  const [recipes, total] = await Promise.all([
    Recipe.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Recipe.countDocuments(filter)
  ]);

  let filtered = recipes;
  if (req.query.maxTime) {
    filtered = recipes.filter((recipe) => recipe.prepTime + recipe.cookTime <= req.query.maxTime);
  }

  res.json({
    recipes: filtered,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit)
    }
  });
});

export const getRecipe = asyncHandler(async (req, res) => {
  const recipe = await Recipe.findOne({ _id: req.params.id, user: req.user._id });
  if (!recipe) {
    throw new ApiError(404, 'Recipe not found');
  }
  res.json({ recipe });
});

export const updateFavorite = asyncHandler(async (req, res) => {
  const recipe = await Recipe.findOneAndUpdate(
    { _id: req.params.id, user: req.user._id },
    { isFavorite: req.body.isFavorite },
    { new: true, runValidators: true }
  );

  if (!recipe) {
    throw new ApiError(404, 'Recipe not found');
  }

  res.json({ recipe });
});

export const deleteRecipe = asyncHandler(async (req, res) => {
  const recipe = await Recipe.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!recipe) {
    throw new ApiError(404, 'Recipe not found');
  }
  res.status(204).send();
});
