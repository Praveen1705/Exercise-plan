import { useMemo } from 'react';
import {
  ArrowRight,
  Check,
  Droplets,
  Footprints,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  FOOD_SUGGESTIONS,
  ROTATOR_CUFF_PROTOCOL,
  VISUAL_ASSETS,
  WEEKLY_WORKOUT_PLAN,
} from '../data/fitnessData';
import type {
  DailyLog,
  ExerciseItem,
  FoodSuggestion,
  MealEntry,
  NavSection,
  UserProfile,
} from '../types/fitness';
import { getDayIndexFromDateKey } from '../utils/dateUtils';
import { evaluateSupplements } from '../utils/supplementsEngine';
import { SafeImage } from './SafeImage';

interface TodayOverviewProps {
  selectedDate: string;
  profile: UserProfile;
  dailyLog: DailyLog;
  mealsToday: MealEntry[];
  customExercises: ExerciseItem[];
  onNavigate: (section: NavSection) => void;
  onToggleExercise: (exerciseId: string, totalCount: number) => void;
  onQuickLogFood: (food: FoodSuggestion) => void;
  onDeleteMeal: (entryId: string) => void;
  onToggleSupplement: (suppId: string) => void;
  onUpdateHydration: (waterLiters: number, stepsCount: number) => void;
  onOpenLogMealModal: () => void;
}

const DIET_TAG_LABEL: Record<MealEntry['dietTag'], string> = {
  veg: 'Vegetarian',
  eggs: 'Eggetarian',
  non_veg_outside: 'Non-Veg Outside',
};

export function TodayOverview({
  selectedDate,
  profile,
  dailyLog,
  mealsToday,
  customExercises,
  onNavigate,
  onToggleExercise,
  onQuickLogFood,
  onDeleteMeal,
  onToggleSupplement,
  onUpdateHydration,
  onOpenLogMealModal,
}: TodayOverviewProps) {
  const dayIndex = getDayIndexFromDateKey(selectedDate);
  const basePlan =
    WEEKLY_WORKOUT_PLAN.find((p) => p.dayIndex === dayIndex) || WEEKLY_WORKOUT_PLAN[0];

  const todayExercises = useMemo(() => {
    const customForDay = customExercises.filter((e) => e.dayIndex === dayIndex);
    return [...basePlan.exercises, ...customForDay];
  }, [basePlan.exercises, customExercises, dayIndex]);

  const completedCount = todayExercises.filter((e) =>
    dailyLog.completedExerciseIds.includes(e.id),
  ).length;
  const cuffDoneCount = ROTATOR_CUFF_PROTOCOL.filter((d) =>
    dailyLog.completedExerciseIds.includes(d.id),
  ).length;
  const workoutPct =
    todayExercises.length > 0
      ? Math.round((completedCount / todayExercises.length) * 100)
      : 0;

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

  const caloriesRemaining = profile.calorieTarget - totals.calories;
  const proteinRemaining = Math.max(0, profile.proteinTarget - totals.protein);

  // Pick 3 smart food suggestions tailored to remaining protein & diet preference
  const smartSuggestions = useMemo(() => {
    const allowed = FOOD_SUGGESTIONS.filter((item) => {
      if (profile.dietMode === 'veg_only') return item.dietTag === 'veg';
      if (profile.dietMode === 'eggetarian') return item.dietTag !== 'non_veg_outside';
      return true;
    });
    const sorted = [...allowed].sort((a, b) => {
      if (proteinRemaining >= 25) return b.protein - a.protein;
      return Math.abs(a.calories - Math.max(300, caloriesRemaining)) -
        Math.abs(b.calories - Math.max(300, caloriesRemaining));
    });
    return sorted.slice(0, 3);
  }, [profile.dietMode, proteinRemaining, caloriesRemaining]);

  const supplements = useMemo(
    () =>
      evaluateSupplements({
        profile,
        mealsToday,
        isTrainingDay: basePlan.intensity !== 'Rest',
        workoutCompleted: dailyLog.workoutCompleted,
      }),
    [profile, mealsToday, basePlan.intensity, dailyLog.workoutCompleted],
  );

  const recommendedSupps = supplements.filter((s) => s.verdict === 'recommended');

  return (
    <div className="space-y-8">
      {/* Hero Split: Focal Macro Check + Today's Training Anchor */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-medium text-slate-500">
                Daily Macro Check · {profile.goalType === 'recomp' ? 'Body Recomposition' : profile.goalType === 'fat_loss' ? 'Fat Loss' : 'Lean Bulk'}
              </p>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                {caloriesRemaining >= 0
                  ? `${caloriesRemaining.toLocaleString()} kcal left today`
                  : `${Math.abs(caloriesRemaining).toLocaleString()} kcal over target`}
              </h1>
              <p className="text-sm text-slate-600">
                {proteinRemaining > 0
                  ? `Prioritize ${proteinRemaining}g more protein across your next meals.`
                  : 'Protein target reached for today.'}
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenLogMealModal}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              Log Meal
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 pt-2 border-t border-slate-100">
            {[
              {
                label: 'Protein',
                current: totals.protein,
                target: profile.proteinTarget,
                unit: 'g',
                barColor: 'bg-emerald-600',
              },
              {
                label: 'Carbs',
                current: totals.carbs,
                target: profile.carbsTarget,
                unit: 'g',
                barColor: 'bg-slate-800',
              },
              {
                label: 'Fats',
                current: totals.fat,
                target: profile.fatTarget,
                unit: 'g',
                barColor: 'bg-amber-600',
              },
            ].map((macro) => {
              const pct = Math.min(100, Math.round((macro.current / macro.target) * 100));
              const isOver = macro.current > macro.target;
              return (
                <div key={macro.label} className="space-y-2">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-sm font-medium text-slate-700">{macro.label}</span>
                    <span
                      className={`text-xs font-mono tabular-nums ${
                        isOver ? 'text-amber-700 font-semibold' : 'text-slate-500'
                      }`}
                    >
                      {macro.current}/{macro.target}
                      {macro.unit}
                    </span>
                  </div>
                  <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-200 ${
                        isOver ? 'bg-amber-600' : macro.barColor
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <p className="text-xs text-slate-500 font-mono tabular-nums">
                    {isOver
                      ? `+${macro.current - macro.target}${macro.unit} over`
                      : `${macro.target - macro.current}${macro.unit} remaining`}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
          <div className="relative h-44 lg:h-48 w-full shrink-0">
            <SafeImage
              src={VISUAL_ASSETS.workoutStudio}
              alt="Minimalist sunlit strength training studio"
              fallbackTitle="Daily Training Session"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/30 to-transparent" />
            <div className="absolute bottom-4 left-5 right-5 text-white">
              <p className="text-xs text-slate-200">
                {basePlan.dayLabel} · {basePlan.intensity} · {basePlan.durationMin} min
              </p>
              <h2 className="text-lg font-semibold leading-snug mt-0.5">
                {basePlan.focusTitle}
              </h2>
            </div>
          </div>
          <div className="p-5 flex-1 flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-600">Session Progress</span>
              <span className="font-mono tabular-nums font-semibold text-slate-900">
                {completedCount}/{todayExercises.length} done ({workoutPct}%)
              </span>
            </div>
            <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-emerald-600 rounded-full transition-all duration-200"
                style={{ width: `${workoutPct}%` }}
              />
            </div>
            <button
              type="button"
              onClick={() => onNavigate('exercise')}
              className="inline-flex items-center justify-between w-full px-3.5 py-2 text-sm font-medium text-slate-900 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors cursor-pointer"
            >
              <span>Open Full Workout Plan</span>
              <ArrowRight className="w-4 h-4 text-slate-500" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      {/* 4-Column Daily Vital Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-1">
          <p className="text-xs text-slate-500">Calories Logged</p>
          <p className="text-2xl font-mono tabular-nums font-semibold text-slate-900">
            {totals.calories.toLocaleString()}
            <span className="text-xs font-normal text-slate-500 ml-1">
              / {profile.calorieTarget.toLocaleString()}
            </span>
          </p>
          <p className="text-xs text-slate-500">{mealsToday.length} meals logged today</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-xs text-slate-500">Hydration</p>
            <Droplets className="w-4 h-4 text-slate-400" aria-hidden="true" />
          </div>
          <div className="flex items-center justify-between gap-2">
            <p className="text-2xl font-mono tabular-nums font-semibold text-slate-900">
              {dailyLog.waterLiters.toFixed(1)}L
              <span className="text-xs font-normal text-slate-500 ml-1">
                / {profile.waterTargetLiters}L
              </span>
            </p>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() =>
                  onUpdateHydration(Math.max(0, dailyLog.waterLiters - 0.5), dailyLog.stepsCount)
                }
                aria-label="Remove 0.5 liters water"
                className="w-7 h-7 rounded-md border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-medium cursor-pointer"
              >
                -
              </button>
              <button
                type="button"
                onClick={() =>
                  onUpdateHydration(dailyLog.waterLiters + 0.5, dailyLog.stepsCount)
                }
                aria-label="Add 0.5 liters water"
                className="w-7 h-7 rounded-md border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-medium cursor-pointer"
              >
                +
              </button>
            </div>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-xs text-slate-500">Daily Steps</p>
            <Footprints className="w-4 h-4 text-slate-400" aria-hidden="true" />
          </div>
          <div className="flex items-center justify-between gap-2">
            <p className="text-2xl font-mono tabular-nums font-semibold text-slate-900">
              {dailyLog.stepsCount.toLocaleString()}
            </p>
            <button
              type="button"
              onClick={() =>
                onUpdateHydration(dailyLog.waterLiters, dailyLog.stepsCount + 1000)
              }
              className="px-2.5 py-1 text-xs font-medium text-slate-700 border border-slate-200 rounded-md hover:bg-slate-50 whitespace-nowrap cursor-pointer"
            >
              +1,000
            </button>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-1">
          <p className="text-xs text-slate-500">Supplements Needed Today</p>
          <p className="text-2xl font-mono tabular-nums font-semibold text-slate-900">
            {dailyLog.takenSupplementIds.length}
            <span className="text-xs font-normal text-slate-500 ml-1">
              / {recommendedSupps.length} flagged
            </span>
          </p>
          <button
            type="button"
            onClick={() => onNavigate('supplements')}
            className="text-xs font-medium text-emerald-700 hover:text-emerald-800 cursor-pointer"
          >
            Review conditional stack
          </button>
        </div>
      </section>

      {/* Main Workspace Two-Column Split: Today's Exercises + Today's Food Log */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Today's Exercise Checklist + Left Rotator Cuff Pre-Hab */}
        <div className="lg:col-span-6 space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900">Today’s Exercise Checklist</h2>
                <p className="text-xs text-slate-500 mt-0.5">{basePlan.focusTitle}</p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('exercise')}
                className="text-xs font-medium text-emerald-700 hover:text-emerald-800 whitespace-nowrap cursor-pointer"
              >
                Edit split
              </button>
            </div>
            <ul className="divide-y divide-slate-100">
              {todayExercises.map((ex) => {
                const done = dailyLog.completedExerciseIds.includes(ex.id);
                return (
                  <li key={ex.id} className="px-6 py-3.5 flex items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors">
                    <button
                      type="button"
                      onClick={() => onToggleExercise(ex.id, todayExercises.length)}
                      className="flex items-start gap-3 text-left flex-1 min-w-0 cursor-pointer"
                    >
                      <span
                        className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                          done
                            ? 'bg-emerald-600 border-emerald-600 text-white'
                            : 'border-slate-300 bg-white'
                        }`}
                      >
                        {done && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
                      </span>
                      <span className="min-w-0">
                        <span
                          className={`block text-sm font-medium truncate ${
                            done ? 'line-through text-slate-400' : 'text-slate-900'
                          }`}
                        >
                          {ex.name}
                        </span>
                        <span className="block text-xs text-slate-500 mt-0.5">
                          {ex.muscleGroup} · Rest {ex.restSeconds}s
                        </span>
                      </span>
                    </button>
                    <span className="text-xs font-mono tabular-nums text-slate-600 whitespace-nowrap shrink-0">
                      {ex.sets} × {ex.reps}
                      {ex.weightKg > 0 ? ` · ${ex.weightKg}kg` : ''}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Left Rotator Cuff Strengthening Quick-Check */}
          <div className="bg-white border border-slate-200 rounded-xl">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Left Rotator Cuff Care
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {cuffDoneCount}/{ROTATOR_CUFF_PROTOCOL.length} strengthening drills done today · Pain-free light load
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('exercise')}
                className="text-xs font-medium text-emerald-700 hover:text-emerald-800 whitespace-nowrap cursor-pointer"
              >
                Full protocol
              </button>
            </div>
            <ul className="divide-y divide-slate-100">
              {ROTATOR_CUFF_PROTOCOL.slice(0, 3).map((drill) => {
                const done = dailyLog.completedExerciseIds.includes(drill.id);
                return (
                  <li
                    key={drill.id}
                    className="px-6 py-3 flex items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => onToggleExercise(drill.id, todayExercises.length)}
                      className="flex items-start gap-3 text-left flex-1 min-w-0 cursor-pointer"
                    >
                      <span
                        className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                          done
                            ? 'bg-emerald-600 border-emerald-600 text-white'
                            : 'border-slate-300 bg-white'
                        }`}
                      >
                        {done && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
                      </span>
                      <span className="min-w-0">
                        <span
                          className={`block text-sm font-medium truncate ${
                            done ? 'line-through text-slate-400' : 'text-slate-900'
                          }`}
                        >
                          {drill.name}
                        </span>
                        <span className="block text-xs text-slate-500 mt-0.5">
                          {drill.target}
                        </span>
                      </span>
                    </button>
                    <span className="text-xs font-mono tabular-nums text-slate-600 whitespace-nowrap shrink-0">
                      {drill.setsReps}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>

        {/* Right: Logged Meals + Quick Suggestions */}
        <div className="lg:col-span-6 space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900">Logged Meals</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Mostly veg, eggs at home, or non-veg outside
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenLogMealModal}
                className="text-xs font-medium text-emerald-700 hover:text-emerald-800 whitespace-nowrap cursor-pointer"
              >
                + Add custom
              </button>
            </div>
            {mealsToday.length === 0 ? (
              <div className="px-6 py-8 text-center space-y-3">
                <p className="text-sm text-slate-600">No meals logged for this date yet.</p>
                <button
                  type="button"
                  onClick={onOpenLogMealModal}
                  className="px-4 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg cursor-pointer"
                >
                  Log First Meal
                </button>
              </div>
            ) : (
              <ul className="divide-y divide-slate-100">
                {mealsToday.map((meal) => (
                  <li
                    key={meal.id}
                    className="px-6 py-3.5 flex items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 truncate">{meal.name}</p>
                      <p className="text-xs text-slate-500 mt-0.5 capitalize">
                        {meal.mealSlot} · {DIET_TAG_LABEL[meal.dietTag]}
                      </p>
                    </div>
                    <div className="flex items-center gap-4 shrink-0">
                      <div className="text-right font-mono tabular-nums">
                        <p className="text-xs font-semibold text-slate-900">{meal.calories} kcal</p>
                        <p className="text-[11px] text-slate-500">
                          P {meal.protein}g · C {meal.carbs}g · F {meal.fat}g
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onDeleteMeal(meal.id)}
                        aria-label={`Remove ${meal.name}`}
                        className="p-1.5 text-slate-400 hover:text-red-600 rounded-md transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Smart Next-Meal Suggestions */}
          <div className="bg-white border border-slate-200 rounded-xl">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Suggested Next Meals
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Matched to your remaining {proteinRemaining}g protein goal
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('nutrition')}
                className="text-xs font-medium text-emerald-700 hover:text-emerald-800 whitespace-nowrap cursor-pointer"
              >
                Browse all
              </button>
            </div>
            <ul className="divide-y divide-slate-100">
              {smartSuggestions.map((item) => (
                <li
                  key={item.id}
                  className="px-6 py-3.5 flex items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">{item.name}</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {DIET_TAG_LABEL[item.dietTag]} · {item.calories} kcal ·{' '}
                      <span className="font-mono tabular-nums text-emerald-700 font-medium">
                        {item.protein}g protein
                      </span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onQuickLogFood(item)}
                    className="px-3 py-1.5 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-emerald-50 hover:text-emerald-800 border border-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    + Log
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Conditional Supplements Strip */}
      {recommendedSupps.length > 0 && (
        <section className="bg-white border border-slate-200 rounded-xl">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Today’s Flagged Supplements (Conditional)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Only items warranted by today’s macro gap, veg-forward diet, or lifestyle toggles
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('supplements')}
              className="text-xs font-medium text-emerald-700 hover:text-emerald-800 whitespace-nowrap cursor-pointer"
            >
              Adjust criteria
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-slate-100">
            {recommendedSupps.slice(0, 3).map((supp) => {
              const taken = dailyLog.takenSupplementIds.includes(supp.id);
              return (
                <div key={supp.id} className="p-5 flex flex-col justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-slate-900">{supp.name}</p>
                      <span className="text-xs font-mono text-slate-500 shrink-0">
                        {supp.dosage.split(' ')[0]}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">{supp.reason}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onToggleSupplement(supp.id)}
                    className={`w-full py-2 px-3 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                      taken
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {taken ? 'Logged as taken' : 'Mark taken today'}
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
