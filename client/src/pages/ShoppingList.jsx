import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Plus, ShoppingCart, Trash2, X } from 'lucide-react';
import Navbar from '../components/Navbar';
import toast from 'react-hot-toast';
import { shoppingListApi, showApiError } from '../services/api';

const CATEGORIES = ['Produce', 'Dairy', 'Meat', 'Grains', 'Spices', 'Beverages', 'Other'];

const organizeByCategory = (itemsList) =>
    itemsList.reduce((grouped, item) => {
        const category = item.category || 'Other';
        return {
            ...grouped,
            [category]: [...(grouped[category] || []), item]
        };
    }, {});

const ShoppingList = () => {
    const [showAddModal, setShowAddModal] = useState(false);
    const queryClient = useQueryClient();

    const { data, isLoading } = useQuery({
        queryKey: ['shopping-list'],
        queryFn: shoppingListApi.list
    });

    const items = useMemo(() => data?.items || [], [data?.items]);
    const groupedItems = useMemo(() => organizeByCategory(items), [items]);

    const invalidateShoppingData = () => {
        queryClient.invalidateQueries({ queryKey: ['shopping-list'] });
        queryClient.invalidateQueries({ queryKey: ['pantry'] });
        queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    };

    const toggleMutation = useMutation({
        mutationFn: ({ id, isChecked }) => shoppingListApi.setChecked(id, isChecked),
        onSuccess: () => queryClient.invalidateQueries({ queryKey: ['shopping-list'] }),
        onError: (error) => showApiError(error, 'Unable to update item')
    });

    const deleteMutation = useMutation({
        mutationFn: shoppingListApi.remove,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['shopping-list'] });
            toast.success('Item removed');
        },
        onError: (error) => showApiError(error, 'Unable to remove item')
    });

    const clearCheckedMutation = useMutation({
        mutationFn: shoppingListApi.clearChecked,
        onSuccess: ({ deletedCount }) => {
            queryClient.invalidateQueries({ queryKey: ['shopping-list'] });
            toast.success(`${deletedCount} checked item${deletedCount === 1 ? '' : 's'} cleared`);
        },
        onError: (error) => showApiError(error, 'Unable to clear checked items')
    });

    const addToPantryMutation = useMutation({
        mutationFn: shoppingListApi.addCheckedToPantry,
        onSuccess: ({ addedCount }) => {
            invalidateShoppingData();
            toast.success(`${addedCount} item${addedCount === 1 ? '' : 's'} added to pantry`);
        },
        onError: (error) => showApiError(error, 'Unable to add items to pantry')
    });

    const handleToggleChecked = (item) => {
        toggleMutation.mutate({ id: item._id, isChecked: !item.isChecked });
    };

    const handleDeleteItem = (id) => {
        deleteMutation.mutate(id);
    };

    const handleClearChecked = () => {
        if (!confirm('Remove all checked items?')) return;
        clearCheckedMutation.mutate();
    };

    const handleAddToPantry = () => {
        if (checkedCount === 0) {
            toast.error('No items checked');
            return;
        }

        if (!confirm(`Add ${checkedCount} checked item${checkedCount === 1 ? '' : 's'} to pantry?`)) return;
        addToPantryMutation.mutate();
    };

    const checkedCount = items.filter(item => item.isChecked).length;
    const totalCount = items.length;

    return (
        <div className="min-h-screen bg-gray-50">
            <Navbar />

            <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                <div className="mb-6">
                    <h1 className="text-3xl font-bold text-gray-900">Shopping List</h1>
                    <p className="text-gray-600 mt-1">
                        {isLoading
                            ? 'Loading shopping list...'
                            : totalCount > 0
                                ? `${checkedCount} of ${totalCount} items checked`
                                : 'Your shopping list is empty'}
                    </p>
                </div>

                {totalCount > 0 && (
                    <div className="flex flex-wrap gap-3 mb-6">
                        <button
                            onClick={() => setShowAddModal(true)}
                            className="flex items-center gap-2 bg-emerald-500 hover:bg-emerald-600 text-white px-4 py-2.5 rounded-lg font-medium transition-colors"
                        >
                            <Plus className="w-5 h-5" />
                            Add Item
                        </button>
                        {checkedCount > 0 && (
                            <>
                                <button
                                    onClick={handleAddToPantry}
                                    disabled={addToPantryMutation.isPending}
                                    className="flex items-center gap-2 bg-blue-500 hover:bg-blue-600 text-white px-4 py-2.5 rounded-lg font-medium transition-colors disabled:opacity-50"
                                >
                                    <ShoppingCart className="w-5 h-5" />
                                    {addToPantryMutation.isPending ? 'Adding...' : `Add to Pantry (${checkedCount})`}
                                </button>
                                <button
                                    onClick={handleClearChecked}
                                    disabled={clearCheckedMutation.isPending}
                                    className="flex items-center gap-2 border border-gray-300 text-gray-700 hover:bg-gray-50 px-4 py-2.5 rounded-lg font-medium transition-colors disabled:opacity-50"
                                >
                                    <Trash2 className="w-5 h-5" />
                                    Clear Checked
                                </button>
                            </>
                        )}
                    </div>
                )}

                {isLoading ? (
                    <div className="bg-white rounded-xl border border-gray-200 p-12 text-center text-gray-500">
                        Loading shopping list...
                    </div>
                ) : totalCount > 0 ? (
                    <div className="space-y-6">
                        {Object.entries(groupedItems).map(([category, categoryItems]) => (
                            <div key={category} className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                                <div className="bg-gray-50 px-6 py-3 border-b border-gray-200">
                                    <h2 className="font-semibold text-gray-900">{category}</h2>
                                </div>
                                <div className="divide-y divide-gray-100">
                                    {categoryItems.map(item => (
                                        <ShoppingListItem
                                            key={item._id}
                                            item={item}
                                            onToggle={handleToggleChecked}
                                            onDelete={handleDeleteItem}
                                        />
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="bg-white rounded-xl border border-gray-200 p-12 text-center">
                        <ShoppingCart className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                        <p className="text-gray-500 mb-4">Your shopping list is empty</p>
                        <button
                            onClick={() => setShowAddModal(true)}
                            className="inline-flex items-center gap-2 bg-emerald-500 hover:bg-emerald-600 text-white px-6 py-2.5 rounded-lg font-medium transition-colors"
                        >
                            <Plus className="w-5 h-5" />
                            Add First Item
                        </button>
                    </div>
                )}
            </div>

            {showAddModal && (
                <AddItemModal
                    onClose={() => setShowAddModal(false)}
                />
            )}
        </div>
    );
};

const ShoppingListItem = ({ item, onToggle, onDelete }) => {
    return (
        <div className="flex items-center gap-4 px-6 py-4 hover:bg-gray-50 transition-colors group">
            <button onClick={() => onToggle(item)} className="shrink-0">
                <div className={`w-6 h-6 rounded border-2 flex items-center justify-center transition-all ${item.isChecked
                    ? 'bg-emerald-500 border-emerald-500'
                    : 'border-gray-300 hover:border-emerald-500'
                    }`}>
                    {item.isChecked && <Check className="w-4 h-4 text-white" />}
                </div>
            </button>

            <div className="flex-1 min-w-0">
                <p className={`font-medium ${item.isChecked ? 'line-through text-gray-400' : 'text-gray-900'}`}>
                    {item.name}
                </p>
                <p className={`text-sm ${item.isChecked ? 'text-gray-400' : 'text-gray-600'}`}>
                    {item.quantity} {item.unit}
                    {item.fromMealPlan && (
                        <span className="ml-2 text-xs text-emerald-600">From meal plan</span>
                    )}
                </p>
            </div>

            <button
                onClick={() => onDelete(item._id)}
                className="shrink-0 p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors opacity-0 group-hover:opacity-100"
            >
                <X className="w-5 h-5" />
            </button>
        </div>
    );
};

const AddItemModal = ({ onClose }) => {
    const [formData, setFormData] = useState({
        name: '',
        quantity: '',
        unit: 'pieces',
        category: 'Other'
    });
    const queryClient = useQueryClient();

    const createMutation = useMutation({
        mutationFn: shoppingListApi.create,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['shopping-list'] });
            toast.success('Item added to shopping list');
            onClose();
        },
        onError: (error) => showApiError(error, 'Unable to add item')
    });

    const handleSubmit = (e) => {
        e.preventDefault();
        createMutation.mutate({
            ...formData,
            quantity: parseFloat(formData.quantity)
        });
    };

    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-xl max-w-md w-full p-6">
                <div className="flex items-center justify-between mb-6">
                    <h2 className="text-xl font-bold text-gray-900">Add Item</h2>
                    <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
                        <X className="w-6 h-6" />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Item Name</label>
                        <input
                            type="text"
                            value={formData.name}
                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none"
                            required
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">Quantity</label>
                            <input
                                type="number"
                                step="0.01"
                                value={formData.quantity}
                                onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none"
                                required
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">Unit</label>
                            <select
                                value={formData.unit}
                                onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none"
                            >
                                <option value="pieces">Pieces</option>
                                <option value="kg">Kilograms</option>
                                <option value="g">Grams</option>
                                <option value="l">Liters</option>
                                <option value="ml">Milliliters</option>
                                <option value="cups">Cups</option>
                                <option value="tbsp">Tablespoons</option>
                                <option value="tsp">Teaspoons</option>
                            </select>
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Category</label>
                        <select
                            value={formData.category}
                            onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none"
                        >
                            {CATEGORIES.map(cat => (
                                <option key={cat} value={cat}>{cat}</option>
                            ))}
                        </select>
                    </div>

                    <div className="flex gap-3 pt-4">
                        <button
                            type="button"
                            onClick={onClose}
                            className="flex-1 px-4 py-2.5 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-medium transition-colors"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={createMutation.isPending}
                            className="flex-1 px-4 py-2.5 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg font-medium transition-colors disabled:opacity-50"
                        >
                            {createMutation.isPending ? 'Adding...' : 'Add Item'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default ShoppingList;
