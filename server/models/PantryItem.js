import mongoose from 'mongoose';

const pantryItemSchema = new mongoose.Schema(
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
      enum: ['Vegetables', 'Fruits', 'Dairy', 'Meat', 'Grains', 'Spices', 'Other'],
      default: 'Other'
    },
    expiryDate: { type: Date, default: null },
    isRunningLow: { type: Boolean, default: false }
  },
  { timestamps: true }
);

pantryItemSchema.index({ user: 1, name: 1 });
pantryItemSchema.index({ user: 1, expiryDate: 1 });

export default mongoose.model('PantryItem', pantryItemSchema);
