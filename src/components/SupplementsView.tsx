import { useMemo } from 'react';
import { Check, Info } from 'lucide-react';
import { WEEKLY_WORKOUT_PLAN } from '../data/fitnessData';
import type {
  DailyLog,
  MealEntry,
  SupplementVerdict,
  UserProfile,
} from '../types/fitness';
import { getDayIndexFromDateKey } from '../utils/dateUtils';
import { evaluateSupplements } from '../utils/supplementsEngine';

interface SupplementsViewProps {
  selectedDate: string;
  profile: UserProfile;
  dailyLog: DailyLog;
  mealsToday: MealEntry[];
  onToggleSupplement: (suppId: string) => void;
  onUpdateFlags: (flags: {
    lowSunExposure: boolean;
    highTrainingVolume: boolean;
    poorSleepRecently: boolean;
    crampingOrHeavySweat: boolean;
  }) => Promise<void>;
}

const VERDICT_META: Record<
  SupplementVerdict,
  { label: string; textClass: string }
> = {
  recommended: { label: 'Worth taking today', textClass: 'text-emerald-700 font-semibold' },
  optional: { label: 'Optional / Situational', textClass: 'text-amber-700 font-medium' },
  skip: { label: 'Skip today — food covers it', textClass: 'text-slate-500' },
};

export function SupplementsView({
  selectedDate,
  profile,
  dailyLog,
  mealsToday,
  onToggleSupplement,
  onUpdateFlags,
}: SupplementsViewProps) {
  const dayIndex = getDayIndexFromDateKey(selectedDate);
  const plan =
    WEEKLY_WORKOUT_PLAN.find((p) => p.dayIndex === dayIndex) || WEEKLY_WORKOUT_PLAN[0];

  const loggedProtein = mealsToday.reduce((sum, m) => sum + m.protein, 0);
  const proteinGap = Math.max(0, profile.proteinTarget - loggedProtein);

  const recommendations = useMemo(
    () =>
      evaluateSupplements({
        profile,
        mealsToday,
        isTrainingDay: plan.intensity !== 'Rest',
        workoutCompleted: dailyLog.workoutCompleted,
      }),
    [profile, mealsToday, plan.intensity, dailyLog.workoutCompleted],
  );

  const recommendedCount = recommendations.filter((r) => r.verdict === 'recommended').length;
  const skipCount = recommendations.filter((r) => r.verdict === 'skip').length;

  function toggleFlag(
    key:
      | 'lowSunExposure'
      | 'highTrainingVolume'
      | 'poorSleepRecently'
      | 'crampingOrHeavySweat',
  ) {
    onUpdateFlags({
      lowSunExposure: profile.lowSunExposure,
      highTrainingVolume: profile.highTrainingVolume,
      poorSleepRecently: profile.poorSleepRecently,
      crampingOrHeavySweat: profile.crampingOrHeavySweat,
      [key]: !profile[key],
    });
  }

  return (
    <div className="space-y-8">
      {/* Header & Context Toggles */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1 max-w-2xl">
            <p className="text-xs font-medium text-slate-500">
              Food-First Conditional Guide · Updates live from your macros &amp; lifestyle
            </p>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Supplements — Only When You Actually Need Them
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              Every recommendation below depends on today’s logged protein gap (
              <span className="font-mono tabular-nums text-slate-900 font-medium">
                {proteinGap}g left
              </span>
              ), your mostly-vegetarian + eggs diet profile, and the 4 daily conditions below.
            </p>
          </div>
          <div className="text-right font-mono tabular-nums">
            <p className="text-xs text-slate-500">Today’s Verdict</p>
            <p className="text-lg font-semibold text-slate-900">
              {recommendedCount} needed · {skipCount} skip
            </p>
          </div>
        </div>

        {/* 4 Interactive Lifestyle Condition Toggles */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-4 border-t border-slate-100">
          {[
            {
              key: 'lowSunExposure' as const,
              title: 'Mostly indoors / low sun',
              subtitle: 'Triggers Vitamin D3 check',
              active: profile.lowSunExposure,
            },
            {
              key: 'highTrainingVolume' as const,
              title: '5+ hard workouts / week',
              subtitle: 'Prioritizes Creatine & Magnesium',
              active: profile.highTrainingVolume,
            },
            {
              key: 'poorSleepRecently' as const,
              title: 'Restless sleep / high stress',
              subtitle: 'Flags Magnesium Glycinate',
              active: profile.poorSleepRecently,
            },
            {
              key: 'crampingOrHeavySweat' as const,
              title: 'Heavy sweat or cramps',
              subtitle: 'Flags workout Electrolytes',
              active: profile.crampingOrHeavySweat,
            },
          ].map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => toggleFlag(item.key)}
              aria-pressed={item.active}
              className={`p-4 rounded-xl border text-left transition-colors cursor-pointer ${
                item.active
                  ? 'bg-emerald-50/70 border-emerald-300'
                  : 'bg-slate-50/50 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-900">{item.title}</span>
                <span
                  className={`text-[11px] font-mono ${
                    item.active ? 'text-emerald-700 font-semibold' : 'text-slate-400'
                  }`}
                >
                  {item.active ? 'ON' : 'OFF'}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1">{item.subtitle}</p>
            </button>
          ))}
        </div>
      </section>

      {/* Conditional Supplement Evaluation Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900">
            Personalized Stack Assessment
          </h2>
          <span className="text-xs font-mono tabular-nums text-slate-500">
            {dailyLog.takenSupplementIds.length} logged today
          </span>
        </div>

        <div className="divide-y divide-slate-100">
          {recommendations.map((supp) => {
            const taken = dailyLog.takenSupplementIds.includes(supp.id);
            const meta = VERDICT_META[supp.verdict];
            return (
              <div
                key={supp.id}
                className="p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5 hover:bg-slate-50/50 transition-colors"
              >
                <div className="space-y-1.5 flex-1 min-w-0">
                  <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                    <h3 className="text-base font-semibold text-slate-900">{supp.name}</h3>
                    <span className="text-xs text-slate-400" aria-hidden="true">
                      ·
                    </span>
                    <span className={`text-xs ${meta.textClass}`}>{meta.label}</span>
                  </div>
                  <p className="text-xs font-mono text-slate-600">
                    Dose: {supp.dosage} · Timing: {supp.timing}
                  </p>
                  <p className="text-sm text-slate-700 leading-relaxed max-w-3xl">
                    {supp.reason}
                  </p>
                  <p className="text-xs text-slate-500">
                    <strong className="font-medium text-slate-700">Whole-food alternative:</strong>{' '}
                    {supp.foodAlternative} ·{' '}
                    <strong className="font-medium text-slate-700">Note:</strong> {supp.caution}
                  </p>
                </div>

                <div className="shrink-0">
                  <button
                    type="button"
                    onClick={() => onToggleSupplement(supp.id)}
                    className={`inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap min-w-[140px] cursor-pointer ${
                      taken
                        ? 'bg-emerald-700 border-emerald-700 text-white hover:bg-emerald-800'
                        : supp.verdict === 'skip'
                          ? 'bg-slate-50 border-slate-200 text-slate-500 hover:text-slate-800'
                          : 'bg-white border-slate-300 text-slate-900 hover:bg-slate-50'
                    }`}
                  >
                    {taken && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
                    {taken ? 'Taken Today' : 'Log Taken'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Evidence & Bloodwork Reminder */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 flex items-start gap-3">
        <Info className="w-4 h-4 text-slate-500 mt-0.5 shrink-0" aria-hidden="true" />
        <p className="text-xs text-slate-600 leading-relaxed">
          <strong className="font-semibold text-slate-900">Bloodwork beats guessing:</strong>{' '}
          Before buying ongoing vitamins on a mostly-vegetarian diet, ask your doctor for a simple
          annual check of 25-OH Vitamin D, Serum B12, and Ferritin/Iron. Supplements fill verified
          gaps—they never replace consistent sleep, protein, and strength training.
        </p>
      </section>
    </div>
  );
}
