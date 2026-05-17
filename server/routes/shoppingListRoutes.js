import express from 'express';
import {
  addCheckedItemsToPantry,
  clearCheckedShoppingListItems,
  createShoppingListItem,
  deleteShoppingListItem,
  listShoppingListItems,
  updateShoppingListChecked
} from '../controllers/shoppingListController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validate.js';
import { shoppingListCheckedSchema, shoppingListItemSchema } from '../utils/validators.js';

const router = express.Router();

router.use(protect);

router.get('/', listShoppingListItems);
router.post('/', validate(shoppingListItemSchema), createShoppingListItem);
router.post('/add-checked-to-pantry', addCheckedItemsToPantry);
router.delete('/checked', clearCheckedShoppingListItems);
router.patch('/:id/checked', validate(shoppingListCheckedSchema), updateShoppingListChecked);
router.delete('/:id', deleteShoppingListItem);

export default router;
