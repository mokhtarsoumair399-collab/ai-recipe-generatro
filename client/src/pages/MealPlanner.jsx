import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ChefHat, Plus, X } from 'lucide-react';
import Navbar from '../components/Navbar';
import toast from 'react-hot-toast';
import { addDays, format, startOfWeek } from 'date-fns';
import { mealPlanApi, recipeApi, showApiError } from '../services/api';

const MEAL_TYPES = ['breakfast', 'lunch', 'dinner'];
const DAYS_OF_WEEK = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const toDateKey = (date) => format(date, 'yyyy-MM-dd');

const organizeMeals = (meals) => {
    const organized = {};

    meals.forEach((meal) => {
        const dateKey = toDateKey(new Date(meal.mealDate));
        if (!organized[dateKey]) {
            organized[dateKey] = {};
        }
        organized[dateKey][meal.mealType] = meal;
    });

    return organized;
};

const MealPlanner = () => {
    const [weekStart, setWeekStart] = useState(startOfWeek(new Date()));
    const [showAddModal, setShowAddModal] = useState(false);
    const [selectedSlot, setSelectedSlot] = useState(null);
    const queryClient = useQueryClient();

    const startDate = toDateKey(weekStart);
    const endDate = toDateKey(addDays(weekStart, 6));

    const { data: mealData, isLoading: mealsLoading } = useQuery({
        queryKey: ['meal-plans', startDate, endDate],
        queryFn: () => mealPlanApi.list({ startDate, endDate })
    });

    const { data: recipeData, isLoading: recipesLoading, isError: recipesError } = useQuery({
        queryKey: ['recipes', 'meal-planner'],
        queryFn: () => recipeApi.list({ limit: 50 })
    });

    const meals = useMemo(() => mealData?.meals || [], [mealData?.meals]);
    const recipes = recipeData?.recipes || [];
    const mealPlan = useMemo(() => organizeMeals(meals), [meals]);

    const deleteMutation = useMutation({
        mutationFn: mealPlanApi.remove,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['meal-plans'] });
            queryClient.invalidateQueries({ queryKey: ['dashboard'] });
            toast.success('Meal removed');
        },
        onError: (error) => showApiError(error, 'Unable to remove meal')
    });

    const handleAddMeal = (date, mealType) => {
        setSelectedSlot({ date, mealType });
        setShowAddModal(true);
    };

    const handleRemoveMeal = (mealId) => {
        if (!confirm('Remove this meal from your plan?')) return;
        deleteMutation.mutate(mealId);
    };

    const getDayMeals = (dayIndex) => {
        const date = toDateKey(addDays(weekStart, dayIndex));
        return mealPlan[date] || {};
    };

    const plannedMealCount = Object.values(mealPlan).reduce((acc, day) => acc + Object.keys(day).length, 0);

    return (
        <div className="min-h-screen bg-gray-50">
            <Navbar />

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between mb-6">
                    <div>
                        <h1 className="text-3xl font-bold text-gray-900">Meal Planner</h1>
                        <p className="text-gray-600 mt-1">Plan your weekly meals</p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                        <button
                            onClick={() => setWeekStart(addDays(weekStart, -7))}
                            className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-medium transition-colors"
                        >
                            Previous Week
                        </button>
                        <button
                            onClick={() => setWeekStart(startOfWeek(new Date()))}
                            className="px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg font-medium transition-colors"
                        >
                            This Week
                        </button>
                        <button
                            onClick={() => setWeekStart(addDays(weekStart, 7))}
                            className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-medium transition-colors"
                        >
                            Next Week
                        </button>
                    </div>
                </div>

                <div className="bg-white rounded-lg border border-gray-200 p-4 mb-6">
                    <div className="text-center">
                        <p className="text-sm text-gray-600">Week of</p>
                        <p className="text-lg font-semibold text-gray-900">
                            {format(weekStart, 'MMMM d')} - {format(addDays(weekStart, 6), 'MMMM d, yyyy')}
                        </p>
                    </div>
                </div>

                <div className="bg-white rounded-xl border border-gray-200 overflow-x-auto">
                    <div className="min-w-[900px]">
                        <div className="grid grid-cols-8 border-b border-gray-200 bg-gray-50">
                            <div className="p-4 font-semibold text-gray-700 border-r border-gray-200">Meal</div>
                            {DAYS_OF_WEEK.map((day, index) => (
                                <div key={day} className="p-4 text-center border-r border-gray-200 last:border-r-0">
                                    <div className="font-semibold text-gray-900">{day}</div>
                                    <div className="text-sm text-gray-500">
                                        {format(addDays(weekStart, index), 'MMM d')}
                                    </div>
                                </div>
                            ))}
                        </div>

                        {MEAL_TYPES.map(mealType => (
                            <div key={mealType} className="grid grid-cols-8 border-b border-gray-200 last:border-b-0">
                                <div className="p-4 font-medium text-gray-700 capitalize border-r border-gray-200 bg-gray-50">
                                    {mealType}
                                </div>
                                {DAYS_OF_WEEK.map((_, dayIndex) => {
                                    const date = toDateKey(addDays(weekStart, dayIndex));
                                    const meal = getDayMeals(dayIndex)[mealType];

                                    return (
                                        <div
                                            key={dayIndex}
                                            className="p-3 border-r border-gray-200 last:border-r-0 min-h-[100px] hover:bg-gray-50 transition-colors"
                                        >
                                            {meal ? (
                                                <div className="relative group">
                                                    <button
                                                        onClick={() => handleAddMeal(date, mealType)}
                                                        className="w-full text-left bg-emerald-50 border border-emerald-200 rounded-lg p-3 hover:border-emerald-300 transition-colors"
                                                    >
                                                        <p className="text-sm font-medium text-emerald-900 line-clamp-2">
                                                            {meal.recipe?.title || 'Untitled recipe'}
                                                        </p>
                                                        {meal.recipe?.cuisine && (
                                                            <p className="text-xs text-emerald-700 mt-1">{meal.recipe.cuisine}</p>
                                                        )}
                                                    </button>
                                                    <button
                                                        onClick={() => handleRemoveMeal(meal._id)}
                                                        className="absolute top-1 right-1 p-1 bg-white rounded hover:bg-red-50 text-gray-400 hover:text-red-600 opacity-0 group-hover:opacity-100 transition-opacity"
                                                    >
                                                        <X className="w-4 h-4" />
                                                    </button>
                                                </div>
                                            ) : (
                                                <button
                                                    onClick={() => handleAddMeal(date, mealType)}
                                                    className="w-full h-full min-h-[74px] flex items-center justify-center text-gray-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
                                                >
                                                    <Plus className="w-6 h-6" />
                                                </button>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        ))}
                    </div>
                </div>

                <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
                    <StatCard label="Meals Planned" value={mealsLoading ? '...' : plannedMealCount} />
                    <StatCard label="Total Recipes" value={recipesLoading ? '...' : recipes.length} />
                    <StatCard label="This Week" value={`${format(weekStart, 'MMM d')} - ${format(addDays(weekStart, 6), 'MMM d')}`} />
                </div>
            </div>

            {showAddModal && selectedSlot && (
                <AddMealModal
                    date={selectedSlot.date}
                    mealType={selectedSlot.mealType}
                    recipes={recipes}
                    isLoadingRecipes={recipesLoading}
                    recipesError={recipesError}
                    onClose={() => {
                        setShowAddModal(false);
                        setSelectedSlot(null);
                    }}
                />
            )}
        </div>
    );
};

const StatCard = ({ label, value }) => (
    <div className="bg-white rounded-lg border border-gray-200 p-4">
        <p className="text-sm text-gray-600">{label}</p>
        <p className="text-2xl font-bold text-gray-900">{value}</p>
    </div>
);

const AddMealModal = ({ date, mealType, recipes, isLoadingRecipes, recipesError, onClose }) => {
    const [selectedRecipe, setSelectedRecipe] = useState('');
    const [searchQuery, setSearchQuery] = useState('');
    const queryClient = useQueryClient();

    const saveMutation = useMutation({
        mutationFn: mealPlanApi.save,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['meal-plans'] });
            queryClient.invalidateQueries({ queryKey: ['dashboard'] });
            toast.success('Meal saved to calendar');
            onClose();
        },
        onError: (error) => showApiError(error, 'Unable to save meal')
    });

    const suggestedRecipes = useMemo(() => {
        const normalizedSearch = searchQuery.trim().toLowerCase();
        const sortedRecipes = [...recipes].sort((a, b) => {
            if (a.isFavorite !== b.isFavorite) return a.isFavorite ? -1 : 1;
            return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
        });

        if (!normalizedSearch) return sortedRecipes;

        return sortedRecipes.filter((recipe) => {
            const searchable = [
                recipe.title,
                recipe.description,
                recipe.cuisine,
                recipe.difficulty,
                ...(recipe.dietaryTags || [])
            ]
                .filter(Boolean)
                .join(' ')
                .toLowerCase();

            return searchable.includes(normalizedSearch);
        });
    }, [recipes, searchQuery]);

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!selectedRecipe) {
            toast.error('Please select a recipe');
            return;
        }

        saveMutation.mutate({
            recipeId: selectedRecipe,
            mealDate: date,
            mealType
        });
    };

    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-xl max-w-md w-full p-6">
                <div className="flex items-center justify-between mb-6">
                    <div>
                        <h2 className="text-xl font-bold text-gray-900">Add Meal</h2>
                        <p className="text-sm text-gray-600 capitalize">
                            {format(new Date(`${date}T00:00:00`), 'EEEE, MMM d')} - {mealType}
                        </p>
                    </div>
                    <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
                        <X className="w-6 h-6" />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <div className="flex items-center justify-between mb-2">
                            <label className="text-sm font-medium text-gray-700">Suggested from My Recipes</label>
                            <span className="text-xs text-gray-500">{recipes.length} saved</span>
                        </div>
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Search by recipe, cuisine, diet, difficulty..."
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none"
                        />
                    </div>

                    <div className="max-h-64 overflow-y-auto space-y-2 custom-scrollbar">
                        {isLoadingRecipes ? (
                            <div className="text-center py-8">
                                <ChefHat className="w-12 h-12 text-gray-300 mx-auto mb-2" />
                                <p className="text-gray-500">Loading recipes from My Recipes...</p>
                            </div>
                        ) : recipesError ? (
                            <div className="text-center py-8">
                                <ChefHat className="w-12 h-12 text-gray-300 mx-auto mb-2" />
                                <p className="text-gray-500">Could not load recipes from My Recipes</p>
                            </div>
                        ) : suggestedRecipes.length > 0 ? (
                            suggestedRecipes.map(recipe => (
                                <label
                                    key={recipe._id}
                                    className={`flex items-center gap-3 p-3 border rounded-lg cursor-pointer transition-colors ${selectedRecipe === recipe._id
                                        ? 'border-emerald-500 bg-emerald-50'
                                        : 'border-gray-200 hover:bg-gray-50'
                                        }`}
                                >
                                    <input
                                        type="radio"
                                        name="recipe"
                                        value={recipe._id}
                                        checked={selectedRecipe === recipe._id}
                                        onChange={(e) => setSelectedRecipe(e.target.value)}
                                        className="w-4 h-4 text-emerald-500 border-gray-300 focus:ring-emerald-500"
                                    />
                                    <div className="flex-1">
                                        <div className="flex items-start justify-between gap-3">
                                            <p className="font-medium text-gray-900">{recipe.title}</p>
                                            {recipe.isFavorite && (
                                                <span className="shrink-0 px-2 py-0.5 bg-amber-100 text-amber-700 rounded text-xs font-medium">
                                                    Favorite
                                                </span>
                                            )}
                                        </div>
                                        <div className="flex flex-wrap gap-2 mt-1 text-xs text-gray-500">
                                            {recipe.cuisine && <span>{recipe.cuisine}</span>}
                                            {recipe.difficulty && <span className="capitalize">{recipe.difficulty}</span>}
                                            <span>{(recipe.prepTime || 0) + (recipe.cookTime || 0)} min</span>
                                        </div>
                                    </div>
                                </label>
                            ))
                        ) : (
                            <div className="text-center py-8">
                                <ChefHat className="w-12 h-12 text-gray-300 mx-auto mb-2" />
                                <p className="text-gray-500">
                                    {recipes.length === 0 ? 'No saved recipes in My Recipes yet' : 'No saved recipes match your search'}
                                </p>
                            </div>
                        )}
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
                            disabled={saveMutation.isPending || !selectedRecipe}
                            className="flex-1 px-4 py-2.5 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg font-medium transition-colors disabled:opacity-50"
                        >
                            {saveMutation.isPending ? 'Saving...' : 'Save Meal'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default MealPlanner;
