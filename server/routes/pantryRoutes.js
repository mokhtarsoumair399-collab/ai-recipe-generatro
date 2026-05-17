import express from 'express';
import {
  createPantryItem,
  deletePantryItem,
  listPantryItems,
  updatePantryItem
} from '../controllers/pantryController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validate.js';
import { pantryItemSchema, pantryQuerySchema } from '../utils/validators.js';

const router = express.Router();

router.use(protect);

router.get('/', validate(pantryQuerySchema, 'query'), listPantryItems);
router.post('/', validate(pantryItemSchema), createPantryItem);
router.put('/:id', validate(pantryItemSchema), updatePantryItem);
router.delete('/:id', deletePantryItem);

export default router;
