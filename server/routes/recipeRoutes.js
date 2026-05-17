import express from 'express';
import {
  deleteRecipe,
  generateRecipe,
  getRecipe,
  listRecipes,
  updateFavorite
} from '../controllers/recipeController.js';
import { protect } from '../middleware/authMiddleware.js';
import { aiLimiter } from '../middleware/rateLimiters.js';
import { validate } from '../middleware/validate.js';
import {
  favoriteRecipeSchema,
  generateRecipeSchema,
  recipeQuerySchema
} from '../utils/validators.js';

const router = express.Router();

router.use(protect);

router.get('/', validate(recipeQuerySchema, 'query'), listRecipes);
router.post('/generate', aiLimiter, validate(generateRecipeSchema), generateRecipe);
router.get('/:id', getRecipe);
router.patch('/:id/favorite', validate(favoriteRecipeSchema), updateFavorite);
router.delete('/:id', deleteRecipe);

export default router;
