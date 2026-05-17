import mongoose from 'mongoose';

const shoppingListItemSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    quantity: { type: Number, required: true, min: 0 },
    unit: { type: String, required: true, trim: true, maxlength: 30 },
    category: {
      type: String,
      enum: ['Produce', 'Dairy', 'Meat', 'Grains', 'Spices', 'Beverages', 'Other'],
      default: 'Other'
    },
    isChecked: { type: Boolean, default: false },
    fromMealPlan: { type: Boolean, default: false }
  },
  { timestamps: true }
);

shoppingListItemSchema.index({ user: 1, isChecked: 1 });
shoppingListItemSchema.index({ user: 1, category: 1, name: 1 });

export default mongoose.model('ShoppingListItem', shoppingListItemSchema);
