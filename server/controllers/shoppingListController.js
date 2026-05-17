import PantryItem from '../models/PantryItem.js';
import ShoppingListItem from '../models/ShoppingListItem.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const pantryCategoryForShoppingCategory = (category) => {
  const map = {
    Produce: 'Vegetables',
    Beverages: 'Other'
  };
  return map[category] || category;
};

export const listShoppingListItems = asyncHandler(async (req, res) => {
  const items = await ShoppingListItem.find({ user: req.user._id }).sort({
    category: 1,
    createdAt: 1
  });

  res.json({ items });
});

export const createShoppingListItem = asyncHandler(async (req, res) => {
  const item = await ShoppingListItem.create({
    ...req.body,
    user: req.user._id
  });

  res.status(201).json({ item });
});

export const updateShoppingListChecked = asyncHandler(async (req, res) => {
  const item = await ShoppingListItem.findOneAndUpdate(
    { _id: req.params.id, user: req.user._id },
    { isChecked: req.body.isChecked },
    { new: true, runValidators: true }
  );

  if (!item) {
    throw new ApiError(404, 'Shopping list item not found');
  }

  res.json({ item });
});

export const deleteShoppingListItem = asyncHandler(async (req, res) => {
  const item = await ShoppingListItem.findOneAndDelete({ _id: req.params.id, user: req.user._id });

  if (!item) {
    throw new ApiError(404, 'Shopping list item not found');
  }

  res.status(204).send();
});

export const clearCheckedShoppingListItems = asyncHandler(async (req, res) => {
  const result = await ShoppingListItem.deleteMany({ user: req.user._id, isChecked: true });

  res.json({ deletedCount: result.deletedCount });
});

export const addCheckedItemsToPantry = asyncHandler(async (req, res) => {
  const checkedItems = await ShoppingListItem.find({ user: req.user._id, isChecked: true });

  if (!checkedItems.length) {
    throw new ApiError(400, 'No checked shopping list items to add to pantry');
  }

  const pantryItems = await PantryItem.insertMany(
    checkedItems.map((item) => ({
      user: req.user._id,
      name: item.name,
      quantity: item.quantity,
      unit: item.unit,
      category: pantryCategoryForShoppingCategory(item.category)
    }))
  );

  await ShoppingListItem.deleteMany({
    user: req.user._id,
    _id: { $in: checkedItems.map((item) => item._id) }
  });

  res.status(201).json({
    addedCount: pantryItems.length,
    pantryItems
  });
});
