import PantryItem from '../models/PantryItem.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const pantryFilter = (userId, query) => {
  const filter = { user: userId };

  if (query.search) {
    filter.name = { $regex: query.search, $options: 'i' };
  }

  if (query.category && query.category !== 'All') {
    filter.category = query.category;
  }

  if (query.expiringSoon) {
    const now = new Date();
    const week = new Date();
    week.setDate(now.getDate() + 7);
    filter.expiryDate = { $gte: now, $lte: week };
  }

  return filter;
};

export const listPantryItems = asyncHandler(async (req, res) => {
  const items = await PantryItem.find(pantryFilter(req.user._id, req.query)).sort({
    expiryDate: 1,
    name: 1
  });

  res.json({ items });
});

export const createPantryItem = asyncHandler(async (req, res) => {
  const item = await PantryItem.create({
    ...req.body,
    user: req.user._id
  });

  res.status(201).json({ item });
});

export const updatePantryItem = asyncHandler(async (req, res) => {
  const item = await PantryItem.findOneAndUpdate(
    { _id: req.params.id, user: req.user._id },
    req.body,
    { new: true, runValidators: true }
  );

  if (!item) {
    throw new ApiError(404, 'Pantry item not found');
  }

  res.json({ item });
});

export const deletePantryItem = asyncHandler(async (req, res) => {
  const item = await PantryItem.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!item) {
    throw new ApiError(404, 'Pantry item not found');
  }
  res.status(204).send();
});
