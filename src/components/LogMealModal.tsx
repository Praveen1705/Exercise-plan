import { useState } from 'react';
import { X } from 'lucide-react';
import type { MealDietTag, MealSlot } from '../types/fitness';

interface LogMealModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (input: {
    name: string;
    mealSlot: MealSlot;
    dietTag: MealDietTag;
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    servings: number;
  }) => Promise<void>;
}

export function LogMealModal({ open, onClose, onSubmit }: LogMealModalProps) {
  const [name, setName] = useState('');
  const [mealSlot, setMealSlot] = useState<MealSlot>('lunch');
  const [dietTag, setDietTag] = useState<MealDietTag>('veg');
  const [protein, setProtein] = useState('25');
  const [carbs, setCarbs] = useState('45');
  const [fat, setFat] = useState('14');
  const [calories, setCalories] = useState('406');
  const [servings, setServings] = useState('1');
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  function syncCalories(p: string, c: string, f: string) {
    const pNum = Number(p) || 0;
    const cNum = Number(c) || 0;
    const fNum = Number(f) || 0;
    setCalories(String(Math.round(pNum * 4 + cNum * 4 + fNum * 9)));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setSubmitting(true);
    try {
      const mult = Math.max(0.25, Number(servings) || 1);
      await onSubmit({
        name: name.trim(),
        mealSlot,
        dietTag,
        calories: Math.round((Number(calories) || 0) * mult),
        protein: Math.round((Number(protein) || 0) * mult),
        carbs: Math.round((Number(carbs) || 0) * mult),
        fat: Math.round((Number(fat) || 0) * mult),
        servings: mult,
      });
      setName('');
      setServings('1');
      onClose();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/40 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="log-meal-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-lg p-6 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 id="log-meal-title" className="text-lg font-semibold text-slate-900">
              Log Meal
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Enter home veg/egg meals or restaurant portions to update your daily macro check
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 text-slate-400 hover:text-slate-900 rounded-lg cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Meal Name</label>
            <input
              type="text"
              required
              maxLength={120}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Paneer Bhurji & 2 Rotis, or Grilled Chicken Bowl"
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/30 focus:border-emerald-600"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Meal Slot</label>
              <select
                value={mealSlot}
                onChange={(e) => setMealSlot(e.target.value as MealSlot)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
              >
                <option value="breakfast">Breakfast</option>
                <option value="lunch">Lunch</option>
                <option value="dinner">Dinner</option>
                <option value="snack">Snack</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Diet Type</label>
              <select
                value={dietTag}
                onChange={(e) => setDietTag(e.target.value as MealDietTag)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
              >
                <option value="veg">Vegetarian</option>
                <option value="eggs">Eggetarian (Eggs)</option>
                <option value="non_veg_outside">Non-Veg (Outside)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Protein (g)</label>
              <input
                type="number"
                min={0}
                max={250}
                value={protein}
                onChange={(e) => {
                  setProtein(e.target.value);
                  syncCalories(e.target.value, carbs, fat);
                }}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Carbs (g)</label>
              <input
                type="number"
                min={0}
                max={400}
                value={carbs}
                onChange={(e) => {
                  setCarbs(e.target.value);
                  syncCalories(protein, e.target.value, fat);
                }}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Fat (g)</label>
              <input
                type="number"
                min={0}
                max={200}
                value={fat}
                onChange={(e) => {
                  setFat(e.target.value);
                  syncCalories(protein, carbs, e.target.value);
                }}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Calories</label>
              <input
                type="number"
                min={0}
                max={3500}
                value={calories}
                onChange={(e) => setCalories(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg"
              />
            </div>
          </div>

          <div className="flex items-center justify-between gap-4 pt-2 border-t border-slate-100">
            <div className="flex items-center gap-2">
              <label className="text-xs font-medium text-slate-700">Servings</label>
              <input
                type="number"
                min={0.25}
                max={10}
                step={0.25}
                value={servings}
                onChange={(e) => setServings(e.target.value)}
                className="w-20 px-2.5 py-1.5 text-sm font-mono border border-slate-200 rounded-lg"
              />
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 text-xs font-medium text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 rounded-lg cursor-pointer"
              >
                {submitting ? 'Saving...' : 'Save Meal'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
