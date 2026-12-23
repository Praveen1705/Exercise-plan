import { useMemo, useState } from 'react';
import { Plus, Search, SlidersHorizontal, Trash2 } from 'lucide-react';
import {
  EATING_OUT_TIPS,
  FOOD_SUGGESTIONS,
  VISUAL_ASSETS,
} from '../data/fitnessData';
import type {
  DietMode,
  FoodSuggestion,
  GoalType,
  MealDietTag,
  MealEntry,
  MealSlot,
  UserProfile,
} from '../types/fitness';
import { SafeImage } from './SafeImage';

interface NutritionMacrosViewProps {
  profile: UserProfile;
  mealsToday: MealEntry[];
  onQuickLogFood: (food: FoodSuggestion) => void;
  onDeleteMeal: (entryId: string) => void;
  onOpenLogMealModal: () => void;
  onUpdateTargets: (updates: {
    calorieTarget: number;
    proteinTarget: number;
    carbsTarget: number;
    fatTarget: number;
    waterTargetLiters: number;
    dietMode: DietMode;
    goalType: GoalType;
  }) => Promise<void>;
}

const DIET_LABELS: Record<MealDietTag, string> = {
  veg: 'Vegetarian',
  eggs: 'Eggetarian',
  non_veg_outside: 'Non-Veg Outside',
};

export function NutritionMacrosView({
  profile,
  mealsToday,
  onQuickLogFood,
  onDeleteMeal,
  onOpenLogMealModal,
  onUpdateTargets,
}: NutritionMacrosViewProps) {
  const [dietFilter, setDietFilter] = useState<'all' | MealDietTag>('all');
  const [slotFilter, setSlotFilter] = useState<'all' | MealSlot>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showTargetEditor, setShowTargetEditor] = useState(false);

  // Target editor drafts
  const [calDraft, setCalDraft] = useState(String(profile.calorieTarget));
  const [proDraft, setProDraft] = useState(String(profile.proteinTarget));
  const [carbDraft, setCarbDraft] = useState(String(profile.carbsTarget));
  const [fatDraft, setFatDraft] = useState(String(profile.fatTarget));
  const [waterDraft, setWaterDraft] = useState(String(profile.waterTargetLiters));
  const [dietModeDraft, setDietModeDraft] = useState<DietMode>(profile.dietMode);
  const [goalTypeDraft, setGoalTypeDraft] = useState<GoalType>(profile.goalType);
  const [savingTargets, setSavingTargets] = useState(false);

  function openEditor() {
    setCalDraft(String(profile.calorieTarget));
    setProDraft(String(profile.proteinTarget));
    setCarbDraft(String(profile.carbsTarget));
    setFatDraft(String(profile.fatTarget));
    setWaterDraft(String(profile.waterTargetLiters));
    setDietModeDraft(profile.dietMode);
    setGoalTypeDraft(profile.goalType);
    setShowTargetEditor(true);
  }

  async function handleSaveTargets(e: React.FormEvent) {
    e.preventDefault();
    setSavingTargets(true);
    try {
      await onUpdateTargets({
        calorieTarget: Number(calDraft) || 2150,
        proteinTarget: Number(proDraft) || 135,
        carbsTarget: Number(carbDraft) || 230,
        fatTarget: Number(fatDraft) || 68,
        waterTargetLiters: Number(waterDraft) || 3,
        dietMode: dietModeDraft,
        goalType: goalTypeDraft,
      });
      setShowTargetEditor(false);
    } finally {
      setSavingTargets(false);
    }
  }

  const totals = useMemo(() => {
    return mealsToday.reduce(
      (acc, m) => ({
        calories: acc.calories + m.calories,
        protein: acc.protein + m.protein,
        carbs: acc.carbs + m.carbs,
        fat: acc.fat + m.fat,
      }),
      { calories: 0, protein: 0, carbs: 0, fat: 0 },
    );
  }, [mealsToday]);

  const filteredSuggestions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return FOOD_SUGGESTIONS.filter((item) => {
      if (dietFilter !== 'all' && item.dietTag !== dietFilter) return false;
      if (slotFilter !== 'all' && item.mealSlot !== slotFilter) return false;
      if (q) {
        const hay = `${item.name} ${item.highlight} ${item.ingredients.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [dietFilter, slotFilter, searchQuery]);

  const macroRows = [
    {
      label: 'Calories',
      value: totals.calories,
      target: profile.calorieTarget,
      unit: 'kcal',
      color: 'bg-slate-900',
    },
    {
      label: 'Protein',
      value: totals.protein,
      target: profile.proteinTarget,
      unit: 'g',
      color: 'bg-emerald-600',
    },
    {
      label: 'Carbohydrates',
      value: totals.carbs,
      target: profile.carbsTarget,
      unit: 'g',
      color: 'bg-slate-600',
    },
    {
      label: 'Healthy Fats',
      value: totals.fat,
      target: profile.fatTarget,
      unit: 'g',
      color: 'bg-amber-600',
    },
  ];

  return (
    <div className="space-y-8">
      {/* Macro Check Summary Strip */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-medium text-slate-500">
              Daily Macro Check ·{' '}
              {profile.dietMode === 'veg_eggs_flex'
                ? 'Mostly Veg + Eggs + Non-Veg Outside'
                : profile.dietMode === 'eggetarian'
                  ? 'Veg + Eggs'
                  : 'Vegetarian Only'}
            </p>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Nutrition &amp; Daily Food Suggestions
            </h1>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={openEditor}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
              Edit Targets
            </button>
            <button
              type="button"
              onClick={onOpenLogMealModal}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              Log Custom Meal
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 pt-2 border-t border-slate-100">
          {macroRows.map((row) => {
            const pct = Math.min(100, Math.round((row.value / row.target) * 100));
            const diff = row.target - row.value;
            return (
              <div key={row.label} className="space-y-2">
                <div className="flex items-baseline justify-between">
                  <span className="text-sm font-medium text-slate-700">{row.label}</span>
                  <span className="text-xs font-mono tabular-nums text-slate-500">{pct}%</span>
                </div>
                <p className="text-xl font-mono tabular-nums font-semibold text-slate-900">
                  {row.value.toLocaleString()}
                  <span className="text-xs font-normal text-slate-500 ml-1">
                    / {row.target.toLocaleString()} {row.unit}
                  </span>
                </p>
                <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${diff < 0 ? 'bg-amber-600' : row.color}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <p className="text-xs font-mono tabular-nums text-slate-500">
                  {diff >= 0
                    ? `${diff.toLocaleString()} ${row.unit} left`
                    : `${Math.abs(diff).toLocaleString()} ${row.unit} over`}
                </p>
              </div>
            );
          })}
        </div>

        {/* Inline Target Editor */}
        {showTargetEditor && (
          <form
            onSubmit={handleSaveTargets}
            className="pt-5 border-t border-slate-200 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900">
                Customize Daily Macro Targets &amp; Diet Preference
              </h2>
              <button
                type="button"
                onClick={() => setShowTargetEditor(false)}
                className="text-xs text-slate-500 hover:text-slate-900 cursor-pointer"
              >
                Cancel
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-3">
              <div>
                <label className="block text-xs text-slate-600 mb-1">Calories</label>
                <input
                  type="number"
                  min={1000}
                  max={6000}
                  value={calDraft}
                  onChange={(e) => setCalDraft(e.target.value)}
                  className="w-full px-3 py-1.5 text-sm font-mono border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-600 mb-1">Protein (g)</label>
                <input
                  type="number"
                  min={40}
                  max={350}
                  value={proDraft}
                  onChange={(e) => setProDraft(e.target.value)}
                  className="w-full px-3 py-1.5 text-sm font-mono border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-600 mb-1">Carbs (g)</label>
                <input
                  type="number"
                  min={20}
                  max={700}
                  value={carbDraft}
                  onChange={(e) => setCarbDraft(e.target.value)}
                  className="w-full px-3 py-1.5 text-sm font-mono border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-600 mb-1">Fat (g)</label>
                <input
                  type="number"
                  min={20}
                  max={250}
                  value={fatDraft}
                  onChange={(e) => setFatDraft(e.target.value)}
                  className="w-full px-3 py-1.5 text-sm font-mono border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-600 mb-1">Water (L)</label>
                <input
                  type="number"
                  min={1}
                  max={10}
                  step={0.5}
                  value={waterDraft}
                  onChange={(e) => setWaterDraft(e.target.value)}
                  className="w-full px-3 py-1.5 text-sm font-mono border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-600 mb-1">Diet Mode</label>
                <select
                  value={dietModeDraft}
                  onChange={(e) => setDietModeDraft(e.target.value as DietMode)}
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"
                >
                  <option value="veg_eggs_flex">Veg + Eggs + Non-Veg Out</option>
                  <option value="eggetarian">Veg + Eggs Only</option>
                  <option value="veg_only">Vegetarian Only</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-600 mb-1">Goal</label>
                <select
                  value={goalTypeDraft}
                  onChange={(e) => setGoalTypeDraft(e.target.value as GoalType)}
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"
                >
                  <option value="recomp">Recomposition</option>
                  <option value="fat_loss">Fat Loss</option>
                  <option value="lean_bulk">Lean Bulk</option>
                </select>
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={savingTargets}
                className="px-4 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg cursor-pointer"
              >
                {savingTargets ? 'Saving...' : 'Save Targets'}
              </button>
            </div>
          </form>
        )}
      </section>

      {/* Featured Home vs Eating Out Spotlights */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden grid grid-cols-1 sm:grid-cols-12 items-stretch">
          <div className="sm:col-span-5 h-48 sm:h-full">
            <SafeImage
              src={VISUAL_ASSETS.paneerEggsBowl}
              alt="Seared paneer and soft-boiled egg quinoa bowl"
              fallbackTitle="Home Veg + Egg Anchor"
            />
          </div>
          <div className="sm:col-span-7 p-5 flex flex-col justify-between gap-4">
            <div className="space-y-1.5">
              <p className="text-xs text-slate-500">Home Anchor · Veg + Eggs · 18 min</p>
              <h2 className="text-base font-semibold text-slate-900">
                Seared Paneer &amp; Soft-Boiled Egg Quinoa Bowl
              </h2>
              <p className="text-xs text-slate-600 leading-relaxed">
                Combines complete egg protein with paneer and roasted chickpeas so you clear 36g
                protein in one satisfying home bowl.
              </p>
            </div>
            <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-100">
              <span className="text-xs font-mono tabular-nums text-slate-700">
                510 kcal · 36g P · 42g C · 21g F
              </span>
              <button
                type="button"
                onClick={() => onQuickLogFood(FOOD_SUGGESTIONS[0])}
                className="px-3 py-1.5 text-xs font-medium text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg whitespace-nowrap cursor-pointer"
              >
                + Log Bowl
              </button>
            </div>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden grid grid-cols-1 sm:grid-cols-12 items-stretch">
          <div className="sm:col-span-5 h-48 sm:h-full">
            <SafeImage
              src={VISUAL_ASSETS.eatingOutGrill}
              alt="Grilled chicken tikka platter with cucumber salad and raita"
              fallbackTitle="Eating Out Non-Veg Pick"
            />
          </div>
          <div className="sm:col-span-7 p-5 flex flex-col justify-between gap-4">
            <div className="space-y-1.5">
              <p className="text-xs text-slate-500">Eating Out · Non-Veg OK · Restaurant</p>
              <h2 className="text-base font-semibold text-slate-900">
                Grilled Chicken Tikka Platter + Salad &amp; Raita
              </h2>
              <p className="text-xs text-slate-600 leading-relaxed">
                Mild, boneless, tandoori-charred protein with zero heavy cream gravy—ideal when
                trying non-veg outside to hit 48g protein cleanly.
              </p>
            </div>
            <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-100">
              <span className="text-xs font-mono tabular-nums text-slate-700">
                480 kcal · 48g P · 16g C · 22g F
              </span>
              <button
                type="button"
                onClick={() =>
                  onQuickLogFood(
                    FOOD_SUGGESTIONS.find((f) => f.id === 'food-chicken-tikka-out') ||
                      FOOD_SUGGESTIONS[0],
                  )
                }
                className="px-3 py-1.5 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg whitespace-nowrap cursor-pointer"
              >
                + Log Platter
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Filterable Food Suggestions Directory */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-6 border-b border-slate-100 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Daily Food Suggestions Library
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Filter by Vegetarian, Eggetarian, or Eating-Out Non-Veg options and log in one click
              </p>
            </div>
            <div className="relative w-full sm:w-64">
              <Search
                className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search paneer, eggs, fish..."
                className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/30 focus:border-emerald-600"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* Diet Filter Tabs */}
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto">
              {[
                { key: 'all', label: 'All Options' },
                { key: 'veg', label: 'Vegetarian' },
                { key: 'eggs', label: 'With Eggs' },
                { key: 'non_veg_outside', label: 'Non-Veg Outside' },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setDietFilter(tab.key as 'all' | MealDietTag)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    dietFilter === tab.key
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Meal Slot Filter */}
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto">
              {(['all', 'breakfast', 'lunch', 'dinner', 'snack'] as const).map((slot) => (
                <button
                  key={slot}
                  type="button"
                  onClick={() => setSlotFilter(slot)}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md capitalize transition-colors whitespace-nowrap cursor-pointer ${
                    slotFilter === slot
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {slot === 'all' ? 'Any Meal' : slot}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 text-xs font-medium text-slate-500 bg-slate-50/70">
                <th className="py-3 pl-6 pr-3">Meal Suggestion</th>
                <th className="py-3 px-3 whitespace-nowrap">Diet &amp; Slot</th>
                <th className="py-3 px-3 text-right whitespace-nowrap">Calories</th>
                <th className="py-3 px-3 text-right whitespace-nowrap">Protein</th>
                <th className="py-3 px-3 text-right whitespace-nowrap">Carbs / Fat</th>
                <th className="py-3 pl-3 pr-6 text-right whitespace-nowrap">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredSuggestions.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-sm text-slate-500">
                    No food suggestions match your current filters.
                  </td>
                </tr>
              ) : (
                filteredSuggestions.map((food) => (
                  <tr key={food.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 pl-6 pr-3">
                      <p className="font-medium text-slate-900">{food.name}</p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {food.highlight} · {food.ingredients.slice(0, 3).join(', ')}
                      </p>
                    </td>
                    <td className="py-3.5 px-3 text-xs text-slate-600 whitespace-nowrap capitalize">
                      {DIET_LABELS[food.dietTag]} · {food.mealSlot}
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono tabular-nums text-slate-900 whitespace-nowrap">
                      {food.calories} kcal
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono tabular-nums font-semibold text-emerald-700 whitespace-nowrap">
                      {food.protein}g
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono tabular-nums text-xs text-slate-600 whitespace-nowrap">
                      {food.carbs}g C / {food.fat}g F
                    </td>
                    <td className="py-3.5 pl-3 pr-6 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onQuickLogFood(food)}
                        className="px-3 py-1.5 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-emerald-50 hover:text-emerald-800 border border-slate-200 rounded-lg transition-colors cursor-pointer"
                      >
                        + Log
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Eating Out Playbook + Logged Today Table */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Today’s Food Log</h2>
            <span className="text-xs font-mono tabular-nums text-slate-500">
              {mealsToday.length} entries
            </span>
          </div>
          {mealsToday.length === 0 ? (
            <div className="p-8 text-center space-y-2">
              <p className="text-sm text-slate-600">
                Tap + Log on any suggestion above or log a custom meal to check your macros.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {mealsToday.map((meal) => (
                <li
                  key={meal.id}
                  className="px-6 py-3.5 flex items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">{meal.name}</p>
                    <p className="text-xs text-slate-500 capitalize">
                      {meal.mealSlot} · {DIET_LABELS[meal.dietTag]}
                    </p>
                  </div>
                  <div className="flex items-center gap-4 shrink-0">
                    <span className="text-xs font-mono tabular-nums text-slate-700">
                      {meal.calories} kcal · {meal.protein}g P · {meal.carbs}g C · {meal.fat}g F
                    </span>
                    <button
                      type="button"
                      onClick={() => onDeleteMeal(meal.id)}
                      aria-label={`Delete ${meal.name}`}
                      className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Eating Out Playbook (Non-Veg Optional)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Practical ordering cues when you keep home mostly veg/eggs and try non-veg outside
            </p>
          </div>
          <div className="divide-y divide-slate-100">
            {EATING_OUT_TIPS.map((tip, index) => (
              <div key={tip.title} className="py-3 first:pt-0 last:pb-0 space-y-1">
                <p className="text-sm font-semibold text-slate-900">
                  0{index + 1}. {tip.title}
                </p>
                <p className="text-xs text-slate-600 leading-relaxed">{tip.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
