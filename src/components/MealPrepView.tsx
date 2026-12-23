import { useState } from 'react';
import { Check, ChevronDown, ChevronUp, Plus, Trash2 } from 'lucide-react';
import { MEAL_PREP_BLUEPRINTS, VISUAL_ASSETS } from '../data/fitnessData';
import type {
  MealPrepBlueprint,
  PrepCategory,
  PrepDietTag,
  PrepTask,
} from '../types/fitness';
import { SafeImage } from './SafeImage';

interface MealPrepViewProps {
  prepTasks: PrepTask[];
  onToggleTask: (task: PrepTask) => void;
  onAddTask: (input: {
    category: PrepCategory;
    title: string;
    quantity: string;
    dietTag: PrepDietTag;
  }) => Promise<void>;
  onDeleteTask: (taskId: string) => void;
  onLoadStarterList: () => Promise<void>;
  onLogPrepServing: (blueprint: MealPrepBlueprint) => void;
}

export function MealPrepView({
  prepTasks,
  onToggleTask,
  onAddTask,
  onDeleteTask,
  onLoadStarterList,
  onLogPrepServing,
}: MealPrepViewProps) {
  const [expandedId, setExpandedId] = useState<string | null>(MEAL_PREP_BLUEPRINTS[0].id);
  const [newCategory, setNewCategory] = useState<PrepCategory>('prep_batch');
  const [newTitle, setNewTitle] = useState('');
  const [newQty, setNewQty] = useState('');
  const [newTag, setNewTag] = useState<PrepDietTag>('veg');
  const [adding, setAdding] = useState(false);
  const [loadingStarter, setLoadingStarter] = useState(false);

  const batchTasks = prepTasks.filter((t) => t.category === 'prep_batch');
  const groceryTasks = prepTasks.filter((t) => t.category === 'grocery');

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!newTitle.trim()) return;
    setAdding(true);
    try {
      await onAddTask({
        category: newCategory,
        title: newTitle,
        quantity: newQty || '1 batch',
        dietTag: newTag,
      });
      setNewTitle('');
      setNewQty('');
    } finally {
      setAdding(false);
    }
  }

  async function handleStarter() {
    setLoadingStarter(true);
    try {
      await onLoadStarterList();
    } finally {
      setLoadingStarter(false);
    }
  }

  return (
    <div className="space-y-8">
      {/* Hero Banner */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <p className="text-xs font-medium text-slate-500">
              Sunday 90-Minute Batch Strategy · Home Veg &amp; Eggs
            </p>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Weekly Meal Prep &amp; Grocery Planner
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed max-w-xl">
              Prep 2 vegetarian protein bases and 1 batch of boiled eggs on Sunday so weekday
              lunches take under 3 minutes—leaving dinners flexible for fresh home cooking or
              eating non-veg outside.
            </p>
          </div>
          <div className="grid grid-cols-3 gap-4 pt-4 border-t border-slate-100">
            <div>
              <p className="text-xs text-slate-500">Batch Tasks Done</p>
              <p className="text-xl font-mono tabular-nums font-semibold text-slate-900 mt-0.5">
                {batchTasks.filter((t) => t.completed).length}/{batchTasks.length}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Groceries Checked</p>
              <p className="text-xl font-mono tabular-nums font-semibold text-slate-900 mt-0.5">
                {groceryTasks.filter((t) => t.completed).length}/{groceryTasks.length}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Ready Servings</p>
              <p className="text-xl font-mono tabular-nums font-semibold text-emerald-700 mt-0.5">
                15 meals
              </p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl overflow-hidden min-h-[210px]">
          <SafeImage
            src={VISUAL_ASSETS.mealPrepContainers}
            alt="Glass meal prep containers with high-protein vegetarian and egg meals"
            fallbackTitle="Weekly Glass Container Prep"
          />
        </div>
      </section>

      {/* Batch Prep Blueprints */}
      <section className="space-y-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            High-Protein Batch Blueprints (Veg &amp; Eggs)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Expand any blueprint for step-by-step prep instructions, or log a prepped box directly
            to today’s macros
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {MEAL_PREP_BLUEPRINTS.map((bp) => {
            const expanded = expandedId === bp.id;
            return (
              <article
                key={bp.id}
                className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs text-slate-500">
                        {bp.dietTag === 'veg' ? 'Vegetarian' : 'Veg + Eggs'} · {bp.servings}{' '}
                        servings · {bp.prepTimeMin} min · Keeps {bp.keepsDays}d
                      </p>
                      <h3 className="text-base font-semibold text-slate-900 mt-1">{bp.title}</h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setExpandedId(expanded ? null : bp.id)}
                      aria-label={expanded ? `Collapse ${bp.title}` : `Expand ${bp.title}`}
                      className="p-1.5 text-slate-500 hover:text-slate-900 border border-slate-200 rounded-lg cursor-pointer"
                    >
                      {expanded ? (
                        <ChevronUp className="w-4 h-4" aria-hidden="true" />
                      ) : (
                        <ChevronDown className="w-4 h-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">{bp.summary}</p>
                  <p className="text-xs font-mono tabular-nums text-slate-700 pt-1">
                    Per box: {bp.caloriesPerServing} kcal ·{' '}
                    <span className="text-emerald-700 font-semibold">
                      {bp.proteinPerServing}g P
                    </span>{' '}
                    · {bp.carbsPerServing}g C · {bp.fatPerServing}g F
                  </p>
                </div>

                {expanded && (
                  <div className="pt-3 border-t border-slate-100 space-y-3">
                    <div>
                      <p className="text-xs font-semibold text-slate-800 mb-1.5">Prep Steps</p>
                      <ol className="space-y-1.5 text-xs text-slate-600 list-decimal pl-4">
                        {bp.steps.map((step) => (
                          <li key={step}>{step}</li>
                        ))}
                      </ol>
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-slate-800 mb-1.5">
                        Key Ingredients
                      </p>
                      <p className="text-xs text-slate-600">
                        {bp.ingredients.map((i) => `${i.item} (${i.quantity})`).join(' · ')}
                      </p>
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between gap-3 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setExpandedId(expanded ? null : bp.id)}
                    className="text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                  >
                    {expanded ? 'Hide steps' : 'View steps & ingredients'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onLogPrepServing(bp)}
                    className="px-3 py-1.5 text-xs font-medium text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                  >
                    + Log 1 Box Today
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Interactive Prep Checklist & Grocery List */}
      <section className="space-y-4">
        {/* Add New Task Form */}
        <form
          onSubmit={handleAdd}
          className="bg-white border border-slate-200 rounded-xl p-5 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
        >
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1">List</label>
            <select
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value as PrepCategory)}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
            >
              <option value="prep_batch">Prep Checklist</option>
              <option value="grocery">Grocery Item</option>
            </select>
          </div>
          <div className="sm:col-span-4">
            <label className="block text-xs font-medium text-slate-700 mb-1">Item / Task</label>
            <input
              type="text"
              required
              maxLength={120}
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="e.g. Marinate paneer cubes or Buy Greek yogurt"
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/30 focus:border-emerald-600"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1">Quantity</label>
            <input
              type="text"
              maxLength={60}
              value={newQty}
              onChange={(e) => setNewQty(e.target.value)}
              placeholder="4 boxes / 500g"
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/30 focus:border-emerald-600"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1">Category</label>
            <select
              value={newTag}
              onChange={(e) => setNewTag(e.target.value as PrepDietTag)}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
            >
              <option value="veg">Veg / Fresh</option>
              <option value="eggs">Eggs</option>
              <option value="pantry">Pantry / Dry</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={adding}
              className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              Add Item
            </button>
          </div>
        </form>

        {prepTasks.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-3">
            <p className="text-sm font-medium text-slate-900">Your weekly prep &amp; grocery list is empty</p>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Add your own items above or load our curated mostly-veg &amp; eggs weekly starter
              checklist.
            </p>
            <button
              type="button"
              disabled={loadingStarter}
              onClick={handleStarter}
              className="px-4 py-2 text-xs font-medium text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg cursor-pointer"
            >
              {loadingStarter ? 'Loading...' : 'Load Starter Veg + Egg Prep List'}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
            {/* Batch Cooking Checklist */}
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-900">Sunday Prep Checklist</h3>
                <span className="text-xs font-mono tabular-nums text-slate-500">
                  {batchTasks.filter((t) => t.completed).length}/{batchTasks.length} done
                </span>
              </div>
              <ul className="divide-y divide-slate-100">
                {batchTasks.map((task) => (
                  <li
                    key={task.id}
                    className="px-6 py-3 flex items-center justify-between gap-3 hover:bg-slate-50/70"
                  >
                    <button
                      type="button"
                      onClick={() => onToggleTask(task)}
                      className="flex items-center gap-3 text-left flex-1 min-w-0 cursor-pointer"
                    >
                      <span
                        className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                          task.completed
                            ? 'bg-emerald-600 border-emerald-600 text-white'
                            : 'border-slate-300 bg-white'
                        }`}
                      >
                        {task.completed && <Check className="w-3 h-3" aria-hidden="true" />}
                      </span>
                      <span className="min-w-0">
                        <span
                          className={`block text-sm truncate ${
                            task.completed ? 'line-through text-slate-400' : 'text-slate-900'
                          }`}
                        >
                          {task.title}
                        </span>
                        <span className="block text-xs text-slate-500">
                          {task.quantity} · {task.dietTag === 'eggs' ? 'Eggs' : task.dietTag === 'veg' ? 'Veg' : 'Pantry'}
                        </span>
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteTask(task.id)}
                      aria-label={`Remove ${task.title}`}
                      className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            {/* Grocery Shopping List */}
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-900">Weekly Grocery List</h3>
                <span className="text-xs font-mono tabular-nums text-slate-500">
                  {groceryTasks.filter((t) => t.completed).length}/{groceryTasks.length} in cart
                </span>
              </div>
              <ul className="divide-y divide-slate-100">
                {groceryTasks.map((task) => (
                  <li
                    key={task.id}
                    className="px-6 py-3 flex items-center justify-between gap-3 hover:bg-slate-50/70"
                  >
                    <button
                      type="button"
                      onClick={() => onToggleTask(task)}
                      className="flex items-center gap-3 text-left flex-1 min-w-0 cursor-pointer"
                    >
                      <span
                        className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                          task.completed
                            ? 'bg-emerald-600 border-emerald-600 text-white'
                            : 'border-slate-300 bg-white'
                        }`}
                      >
                        {task.completed && <Check className="w-3 h-3" aria-hidden="true" />}
                      </span>
                      <span className="min-w-0">
                        <span
                          className={`block text-sm truncate ${
                            task.completed ? 'line-through text-slate-400' : 'text-slate-900'
                          }`}
                        >
                          {task.title}
                        </span>
                        <span className="block text-xs text-slate-500">
                          {task.quantity} · {task.dietTag === 'eggs' ? 'Eggs' : task.dietTag === 'veg' ? 'Fresh Veg' : 'Pantry'}
                        </span>
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteTask(task.id)}
                      aria-label={`Remove ${task.title}`}
                      className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
