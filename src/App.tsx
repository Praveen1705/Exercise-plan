import { useCallback, useState } from 'react';
import {
  CalendarCheck2,
  ChefHat,
  ChevronLeft,
  ChevronRight,
  Dumbbell,
  LogIn,
  LogOut,
  Menu,
  Pill,
  Plus,
  Utensils,
  X,
} from 'lucide-react';
import { ExercisePlanView } from './components/ExercisePlanView';
import { LogMealModal } from './components/LogMealModal';
import { MealPrepView } from './components/MealPrepView';
import { NutritionMacrosView } from './components/NutritionMacrosView';
import { SupplementsView } from './components/SupplementsView';
import { TodayOverview } from './components/TodayOverview';
import { useFitnessStore } from './hooks/useFitnessStore';
import type {
  FoodSuggestion,
  MealPrepBlueprint,
  NavSection,
} from './types/fitness';
import {
  formatDisplayDate,
  getTodayDateKey,
  shiftDateKey,
} from './utils/dateUtils';

const NAV_ITEMS: { id: NavSection; label: string; icon: typeof CalendarCheck2 }[] = [
  { id: 'today', label: 'Today', icon: CalendarCheck2 },
  { id: 'exercise', label: 'Exercise Plan', icon: Dumbbell },
  { id: 'nutrition', label: 'Food & Macros', icon: Utensils },
  { id: 'meal_prep', label: 'Meal Prep', icon: ChefHat },
  { id: 'supplements', label: 'Supplements', icon: Pill },
];

const SECTION_TITLES: Record<NavSection, string> = {
  today: 'Today',
  exercise: 'Exercise Plan',
  nutrition: 'Food & Macros',
  meal_prep: 'Meal Prep',
  supplements: 'Supplements',
};

export default function App() {
  const [activeSection, setActiveSection] = useState<NavSection>('today');
  const [selectedDate, setSelectedDate] = useState<string>(() => getTodayDateKey());
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [logMealOpen, setLogMealOpen] = useState(false);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  const store = useFitnessStore(selectedDate);
  const todayKey = getTodayDateKey();
  const isToday = selectedDate === todayKey;

  const showFeedback = useCallback((message: string) => {
    setFeedbackMessage(message);
    window.setTimeout(() => {
      setFeedbackMessage((curr) => (curr === message ? null : curr));
    }, 2600);
  }, []);

  const handleQuickLogFood = useCallback(
    async (food: FoodSuggestion) => {
      await store.addMealEntry({
        name: food.name,
        mealSlot: food.mealSlot,
        dietTag: food.dietTag,
        calories: food.calories,
        protein: food.protein,
        carbs: food.carbs,
        fat: food.fat,
        servings: 1,
      });
      showFeedback(`Logged ${food.name} (+${food.protein}g protein)`);
    },
    [store, showFeedback],
  );

  const handleLogPrepServing = useCallback(
    async (bp: MealPrepBlueprint) => {
      await store.addMealEntry({
        name: `${bp.title} (Prepped Box)`,
        mealSlot: 'lunch',
        dietTag: bp.dietTag === 'eggs' ? 'eggs' : 'veg',
        calories: bp.caloriesPerServing,
        protein: bp.proteinPerServing,
        carbs: bp.carbsPerServing,
        fat: bp.fatPerServing,
        servings: 1,
      });
      showFeedback(`Logged 1 box of ${bp.title} (+${bp.proteinPerServing}g protein)`);
    },
    [store, showFeedback],
  );

  function selectSection(section: NavSection) {
    setActiveSection(section);
    setMobileNavOpen(false);
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 bg-white border-r border-slate-200 sticky top-0 h-screen">
        <div className="h-16 px-6 flex items-center border-b border-slate-100">
          <a
            href="#today"
            onClick={(e) => {
              e.preventDefault();
              selectSection('today');
            }}
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Verve Daily
          </a>
        </div>

        <nav className="flex-1 px-3 py-5 space-y-1" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => selectSection(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'bg-emerald-50 text-emerald-800'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    isActive ? 'text-emerald-700' : 'text-slate-400'
                  }`}
                  aria-hidden="true"
                />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Account / Cloud Sync Footer */}
        <div className="p-4 border-t border-slate-100 space-y-3">
          {store.user ? (
            <div className="space-y-2.5">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-900 truncate">
                  {store.user.displayName || 'Signed-in Account'}
                </p>
                <p className="text-[11px] text-slate-500 truncate">
                  {store.user.email || 'Cloud sync enabled'}
                </p>
              </div>
              <button
                type="button"
                disabled={store.authBusy}
                onClick={store.handleSignOut}
                className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                Sign Out
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              <p className="text-xs text-slate-500 leading-relaxed">
                Sign in with Google to save your daily workouts, macros, and meal prep to the cloud.
              </p>
              <button
                type="button"
                disabled={store.authBusy}
                onClick={store.handleSignIn}
                className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
                {store.authBusy ? 'Signing in...' : 'Sign in with Google'}
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* Mobile Drawer Navigation */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/40"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative z-10 w-64 max-w-[80vw] bg-white h-full flex flex-col border-r border-slate-200">
            <div className="h-14 px-5 flex items-center justify-between border-b border-slate-100">
              <span
                className="text-base font-bold tracking-tight text-slate-900 whitespace-nowrap"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Verve Daily
              </span>
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                aria-label="Close navigation menu"
                className="p-1.5 text-slate-500 hover:text-slate-900 cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            <nav className="flex-1 px-3 py-4 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => selectSection(item.id)}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium rounded-lg transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-emerald-50 text-emerald-800'
                        : 'text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-slate-100">
              {store.user ? (
                <button
                  type="button"
                  onClick={store.handleSignOut}
                  className="w-full py-2 px-3 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg cursor-pointer"
                >
                  Sign Out ({store.user.displayName || 'Account'})
                </button>
              ) : (
                <button
                  type="button"
                  onClick={store.handleSignIn}
                  className="w-full py-2 px-3 text-xs font-medium text-white bg-slate-900 rounded-lg cursor-pointer"
                >
                  Sign in with Google
                </button>
              )}
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar Contract: 3 clean zones separated by gap-8 */}
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-8 sticky top-0 z-30">
          {/* Zone 1: Breadcrumb / Mobile Trigger */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900 rounded-lg cursor-pointer"
            >
              <Menu className="w-5 h-5" aria-hidden="true" />
            </button>
            <div className="flex items-center gap-2 text-sm truncate">
              <span className="hidden sm:inline text-slate-400">Verve Daily</span>
              <span className="hidden sm:inline text-slate-300" aria-hidden="true">
                /
              </span>
              <span className="font-semibold text-slate-900 truncate">
                {SECTION_TITLES[activeSection]}
              </span>
            </div>
          </div>

          {/* Zone 2: Date Navigation */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSelectedDate((d) => shiftDateKey(d, -1))}
              aria-label="Previous day"
              className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            </button>
            <span className="text-xs sm:text-sm font-mono tabular-nums font-medium text-slate-800 whitespace-nowrap px-1">
              {formatDisplayDate(selectedDate)}
            </span>
            <button
              type="button"
              onClick={() => setSelectedDate((d) => shiftDateKey(d, 1))}
              aria-label="Next day"
              className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
            {!isToday && (
              <button
                type="button"
                onClick={() => setSelectedDate(todayKey)}
                className="hidden sm:inline-block ml-1 text-xs font-medium text-emerald-700 hover:text-emerald-800 whitespace-nowrap cursor-pointer"
              >
                Today
              </button>
            )}
          </div>

          {/* Zone 3: Single Primary Action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => setLogMealOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              Log Meal
            </button>
          </div>
        </header>

        {/* Sync Error Banner if any */}
        {store.syncError && (
          <div className="bg-amber-50 border-b border-amber-200 px-6 py-2.5 text-xs text-amber-900">
            {store.syncError}
          </div>
        )}

        {/* Active Viewport */}
        <main className="flex-1 w-full max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {activeSection === 'today' && (
            <TodayOverview
              selectedDate={selectedDate}
              profile={store.profile}
              dailyLog={store.dailyLog}
              mealsToday={store.mealsToday}
              customExercises={store.customExercises}
              onNavigate={setActiveSection}
              onToggleExercise={store.toggleExerciseComplete}
              onQuickLogFood={handleQuickLogFood}
              onDeleteMeal={store.deleteMealEntry}
              onToggleSupplement={store.toggleSupplementTaken}
              onUpdateHydration={store.updateHydrationAndSteps}
              onOpenLogMealModal={() => setLogMealOpen(true)}
            />
          )}

          {activeSection === 'exercise' && (
            <ExercisePlanView
              selectedDate={selectedDate}
              dailyLog={store.dailyLog}
              customExercises={store.customExercises}
              onToggleExercise={store.toggleExerciseComplete}
              onSaveNotes={store.saveWorkoutNotes}
              onAddExercise={store.addCustomExercise}
              onDeleteExercise={store.deleteCustomExercise}
            />
          )}

          {activeSection === 'nutrition' && (
            <NutritionMacrosView
              profile={store.profile}
              mealsToday={store.mealsToday}
              onQuickLogFood={handleQuickLogFood}
              onDeleteMeal={store.deleteMealEntry}
              onOpenLogMealModal={() => setLogMealOpen(true)}
              onUpdateTargets={store.updateProfileTargets}
            />
          )}

          {activeSection === 'meal_prep' && (
            <MealPrepView
              prepTasks={store.prepTasks}
              onToggleTask={store.togglePrepTask}
              onAddTask={store.addPrepTask}
              onDeleteTask={store.deletePrepTask}
              onLoadStarterList={store.loadStarterPrepList}
              onLogPrepServing={handleLogPrepServing}
            />
          )}

          {activeSection === 'supplements' && (
            <SupplementsView
              selectedDate={selectedDate}
              profile={store.profile}
              dailyLog={store.dailyLog}
              mealsToday={store.mealsToday}
              onToggleSupplement={store.toggleSupplementTaken}
              onUpdateFlags={store.updateSupplementFlags}
            />
          )}
        </main>
      </div>

      {/* Log Meal Modal */}
      <LogMealModal
        open={logMealOpen}
        onClose={() => setLogMealOpen(false)}
        onSubmit={async (payload) => {
          await store.addMealEntry(payload);
          showFeedback(`Logged ${payload.name} (+${payload.protein}g protein)`);
        }}
      />

      {/* Action Confirmation Toast */}
      {feedbackMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white text-xs font-medium px-4 py-2.5 rounded-lg shadow-sm"
        >
          {feedbackMessage}
        </div>
      )}
    </div>
  );
}
