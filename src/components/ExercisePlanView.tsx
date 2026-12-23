import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Clock,
  Pause,
  Play,
  Plus,
  RotateCcw,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import {
  ROTATOR_CUFF_PROTOCOL,
  SHOULDER_SAFETY_GUIDELINES,
  VISUAL_ASSETS,
  WEEKLY_WORKOUT_PLAN,
} from '../data/fitnessData';
import type { DailyLog, ExerciseItem } from '../types/fitness';
import { getDayIndexFromDateKey } from '../utils/dateUtils';
import { SafeImage } from './SafeImage';

interface ExercisePlanViewProps {
  selectedDate: string;
  dailyLog: DailyLog;
  customExercises: ExerciseItem[];
  onToggleExercise: (exerciseId: string, totalCount: number) => void;
  onSaveNotes: (notes: string) => void;
  onAddExercise: (input: {
    dayIndex: number;
    name: string;
    muscleGroup: string;
    sets: number;
    reps: string;
    weightKg: number;
    restSeconds: number;
    notes: string;
  }) => Promise<void>;
  onDeleteExercise: (exerciseId: string) => Promise<void>;
}

export function ExercisePlanView({
  selectedDate,
  dailyLog,
  customExercises,
  onToggleExercise,
  onSaveNotes,
  onAddExercise,
  onDeleteExercise,
}: ExercisePlanViewProps) {
  const currentDateDayIndex = getDayIndexFromDateKey(selectedDate);
  const [activeDayIndex, setActiveDayIndex] = useState<number>(currentDateDayIndex);
  const [shoulderFlareUp, setShoulderFlareUp] = useState<boolean>(false);

  useEffect(() => {
    setActiveDayIndex(currentDateDayIndex);
  }, [currentDateDayIndex]);

  // Built-in rest timer
  const [timerSeconds, setTimerSeconds] = useState<number>(60);
  const [timerRunning, setTimerRunning] = useState<boolean>(false);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setTimerSeconds((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  // Workout notes draft (saved on blur/button click to avoid per-keystroke Firestore writes)
  const [notesDraft, setNotesDraft] = useState(dailyLog.workoutNotes);
  useEffect(() => {
    setNotesDraft(dailyLog.workoutNotes);
  }, [dailyLog.workoutNotes, selectedDate]);

  // Add custom exercise form
  const [showAddForm, setShowAddForm] = useState(false);
  const [exName, setExName] = useState('');
  const [exMuscle, setExMuscle] = useState('');
  const [exSets, setExSets] = useState('3');
  const [exReps, setExReps] = useState('10–12');
  const [exWeight, setExWeight] = useState('10');
  const [exRest, setExRest] = useState('60');
  const [exNotes, setExNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const activePlan =
    WEEKLY_WORKOUT_PLAN.find((p) => p.dayIndex === activeDayIndex) ||
    WEEKLY_WORKOUT_PLAN[0];

  const dayExercises = useMemo(() => {
    const customForDay = customExercises.filter((e) => e.dayIndex === activeDayIndex);
    return [...activePlan.exercises, ...customForDay];
  }, [activePlan.exercises, customExercises, activeDayIndex]);

  const isViewingSelectedDateDay = activeDayIndex === currentDateDayIndex;
  const completedCount = isViewingSelectedDateDay
    ? dayExercises.filter((e) => dailyLog.completedExerciseIds.includes(e.id)).length
    : 0;

  const visibleCuffDrills = useMemo(
    () =>
      shoulderFlareUp
        ? ROTATOR_CUFF_PROTOCOL.filter((d) => d.flareUpSafe)
        : ROTATOR_CUFF_PROTOCOL,
    [shoulderFlareUp],
  );
  const cuffCompletedCount = ROTATOR_CUFF_PROTOCOL.filter((d) =>
    dailyLog.completedExerciseIds.includes(d.id),
  ).length;

  async function handleCreateExercise(e: React.FormEvent) {
    e.preventDefault();
    if (!exName.trim()) return;
    setSubmitting(true);
    try {
      await onAddExercise({
        dayIndex: activeDayIndex,
        name: exName,
        muscleGroup: exMuscle || 'General Strength',
        sets: Number(exSets) || 3,
        reps: exReps || '10',
        weightKg: Number(exWeight) || 0,
        restSeconds: Number(exRest) || 60,
        notes: exNotes,
      });
      setExName('');
      setExMuscle('');
      setExNotes('');
      setShowAddForm(false);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-medium text-slate-500">
                7-Day Sustainable Split · {activePlan.intensity} · {activePlan.durationMin} min
              </p>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                {activePlan.dayLabel}: {activePlan.focusTitle}
              </h1>
              <p className="text-sm text-slate-600 max-w-2xl">{activePlan.summary}</p>
            </div>
            <button
              type="button"
              onClick={() => setShowAddForm((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              Add Exercise
            </button>
          </div>

          {/* 7-Day Segmented Selector */}
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto">
            {WEEKLY_WORKOUT_PLAN.map((day) => {
              const isSelected = day.dayIndex === activeDayIndex;
              const isTodayDay = day.dayIndex === currentDateDayIndex;
              return (
                <button
                  key={day.dayIndex}
                  type="button"
                  onClick={() => setActiveDayIndex(day.dayIndex)}
                  className={`flex-1 min-w-[68px] px-3 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    isSelected
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {day.shortLabel}
                  {isTodayDay ? ' · Active' : ''}
                </button>
              );
            })}
          </div>
        </div>

        {/* Rest Timer Panel */}
        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500">Set Rest Timer</p>
              <p className="text-3xl font-mono tabular-nums font-bold text-slate-900 mt-1">
                {String(Math.floor(timerSeconds / 60)).padStart(2, '0')}:
                {String(timerSeconds % 60).padStart(2, '0')}
              </p>
            </div>
            <Clock className="w-5 h-5 text-slate-400" aria-hidden="true" />
          </div>

          <div className="flex items-center gap-1.5">
            {[45, 60, 90, 120].map((sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => {
                  setTimerRunning(false);
                  setTimerSeconds(sec);
                }}
                className="flex-1 py-1.5 text-xs font-mono tabular-nums text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer"
              >
                {sec}s
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTimerRunning((r) => !r)}
              className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-4 text-xs font-medium text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors cursor-pointer"
            >
              {timerRunning ? (
                <>
                  <Pause className="w-3.5 h-3.5" aria-hidden="true" /> Pause
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5" aria-hidden="true" /> Start Rest
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                setTimerRunning(false);
                setTimerSeconds(60);
              }}
              aria-label="Reset rest timer"
              className="p-2 text-slate-600 border border-slate-200 hover:bg-slate-50 rounded-lg cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      {/* Add Custom Exercise Drawer */}
      {showAddForm && (
        <form
          onSubmit={handleCreateExercise}
          className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">
              Add Exercise to {activePlan.dayLabel}
            </h2>
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="text-xs text-slate-500 hover:text-slate-900 cursor-pointer"
            >
              Cancel
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Exercise Name
              </label>
              <input
                type="text"
                required
                maxLength={100}
                value={exName}
                onChange={(e) => setExName(e.target.value)}
                placeholder="e.g. Dumbbell Goblet Squat"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/30 focus:border-emerald-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Muscle Group
              </label>
              <input
                type="text"
                maxLength={60}
                value={exMuscle}
                onChange={(e) => setExMuscle(e.target.value)}
                placeholder="Quads & Glutes"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/30 focus:border-emerald-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Sets</label>
              <input
                type="number"
                min={1}
                max={12}
                value={exSets}
                onChange={(e) => setExSets(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/30 focus:border-emerald-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Reps</label>
              <input
                type="text"
                maxLength={30}
                value={exReps}
                onChange={(e) => setExReps(e.target.value)}
                placeholder="8–12"
                className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/30 focus:border-emerald-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Weight (kg)
              </label>
              <input
                type="number"
                min={0}
                max={500}
                step={0.5}
                value={exWeight}
                onChange={(e) => setExWeight(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/30 focus:border-emerald-600"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-6 gap-4 items-end">
            <div className="sm:col-span-1">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Rest (sec)
              </label>
              <input
                type="number"
                min={15}
                max={300}
                value={exRest}
                onChange={(e) => setExRest(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/30 focus:border-emerald-600"
              />
            </div>
            <div className="sm:col-span-4">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Form Cue / Notes
              </label>
              <input
                type="text"
                maxLength={240}
                value={exNotes}
                onChange={(e) => setExNotes(e.target.value)}
                placeholder="Tempo, machine seat number, or progression cue"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/30 focus:border-emerald-600"
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2 px-4 text-sm font-medium text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 rounded-lg transition-colors cursor-pointer"
            >
              {submitting ? 'Saving...' : 'Save Exercise'}
            </button>
          </div>
        </form>
      )}

      {/* Exercise Data Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <h2 className="text-base font-semibold text-slate-900">Exercise Sequence</h2>
            <span className="text-xs text-slate-500 font-mono tabular-nums">
              {isViewingSelectedDateDay
                ? `${completedCount} of ${dayExercises.length} completed`
                : `${dayExercises.length} movements scheduled`}
            </span>
          </div>
          {!isViewingSelectedDateDay && (
            <p className="text-xs text-slate-500">
              Previewing {activePlan.dayLabel} — switch date in top bar to log check-offs for this day
            </p>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 text-xs font-medium text-slate-500 bg-slate-50/70">
                <th className="py-3 pl-6 pr-3 w-12">Done</th>
                <th className="py-3 px-3">Movement &amp; Form Cue</th>
                <th className="py-3 px-3 whitespace-nowrap">Muscle Group</th>
                <th className="py-3 px-3 text-right whitespace-nowrap">Sets × Reps</th>
                <th className="py-3 px-3 text-right whitespace-nowrap">Load</th>
                <th className="py-3 pl-3 pr-6 text-right whitespace-nowrap">Rest</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {dayExercises.map((ex) => {
                const checked =
                  isViewingSelectedDateDay && dailyLog.completedExerciseIds.includes(ex.id);
                return (
                  <tr key={ex.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 pl-6 pr-3 align-top">
                      <button
                        type="button"
                        disabled={!isViewingSelectedDateDay}
                        onClick={() => onToggleExercise(ex.id, dayExercises.length)}
                        aria-label={`Mark ${ex.name} complete`}
                        className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center transition-colors ${
                          !isViewingSelectedDateDay
                            ? 'border-slate-200 bg-slate-50 opacity-50 cursor-not-allowed'
                            : checked
                              ? 'bg-emerald-600 border-emerald-600 text-white cursor-pointer'
                              : 'border-slate-300 bg-white hover:border-emerald-600 cursor-pointer'
                        }`}
                      >
                        {checked && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
                      </button>
                    </td>
                    <td className="py-3.5 px-3 align-top">
                      <div className="flex items-center gap-2">
                        <span
                          className={`font-medium ${
                            checked ? 'line-through text-slate-400' : 'text-slate-900'
                          }`}
                        >
                          {ex.name}
                        </span>
                        {ex.isCustom && (
                          <button
                            type="button"
                            onClick={() => onDeleteExercise(ex.id)}
                            aria-label={`Delete custom exercise ${ex.name}`}
                            className="text-slate-400 hover:text-red-600 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                      {ex.notes && (
                        <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">{ex.notes}</p>
                      )}
                    </td>
                    <td className="py-3.5 px-3 align-top text-xs text-slate-600 whitespace-nowrap">
                      {ex.muscleGroup}
                    </td>
                    <td className="py-3.5 px-3 align-top text-right font-mono tabular-nums text-slate-900 whitespace-nowrap">
                      {ex.sets} × {ex.reps}
                    </td>
                    <td className="py-3.5 px-3 align-top text-right font-mono tabular-nums text-slate-600 whitespace-nowrap">
                      {ex.weightKg > 0 ? `${ex.weightKg} kg` : 'Bodyweight'}
                    </td>
                    <td className="py-3.5 pl-3 pr-6 align-top text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => {
                          setTimerSeconds(ex.restSeconds);
                          setTimerRunning(true);
                        }}
                        className="text-xs font-mono tabular-nums text-emerald-700 hover:text-emerald-800 hover:underline cursor-pointer"
                      >
                        {ex.restSeconds}s
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Left Rotator Cuff Strengthening & Care Protocol */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-emerald-700">
                Left Shoulder Rehab &amp; Strengthening · 10 min · 3–4× / week
              </p>
              <h2 className="text-base font-semibold text-slate-900 mt-0.5">
                Left Rotator Cuff Strengthening Protocol
              </h2>
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => setShoulderFlareUp(false)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  !shoulderFlareUp
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Normal Strengthening
              </button>
              <button
                type="button"
                onClick={() => setShoulderFlareUp(true)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  shoulderFlareUp
                    ? 'bg-white text-amber-800 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Mild Discomfort Today
              </button>
            </div>
          </div>

          {shoulderFlareUp && (
            <div className="px-6 py-3 bg-amber-50/70 border-b border-amber-100 flex items-start gap-2.5 text-xs text-amber-900">
              <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                Flare-up filter active: showing gentle isometric &amp; scapular drills only. Skip
                heavy chest/shoulder pressing today and keep effort pain-free.
              </span>
            </div>
          )}

          <ul className="divide-y divide-slate-100">
            {visibleCuffDrills.map((drill) => {
              const checked = dailyLog.completedExerciseIds.includes(drill.id);
              return (
                <li
                  key={drill.id}
                  className="px-6 py-4 flex items-start justify-between gap-4 hover:bg-slate-50/70 transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => onToggleExercise(drill.id, dayExercises.length)}
                    className="flex items-start gap-3 text-left flex-1 min-w-0 cursor-pointer"
                  >
                    <span
                      className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                        checked
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : 'border-slate-300 bg-white hover:border-emerald-600'
                      }`}
                    >
                      {checked && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
                    </span>
                    <span className="min-w-0 space-y-1">
                      <span
                        className={`block text-sm font-medium ${
                          checked ? 'line-through text-slate-400' : 'text-slate-900'
                        }`}
                      >
                        {drill.name}
                      </span>
                      <span className="block text-xs text-slate-500">
                        {drill.target}
                        {drill.flareUpSafe ? ' · Gentle / Flare-up safe' : ' · Light resistance'}
                      </span>
                      <span className="block text-xs text-slate-600 leading-relaxed">
                        {drill.tempoCue}
                      </span>
                    </span>
                  </button>
                  <span className="text-xs font-mono tabular-nums text-slate-700 whitespace-nowrap shrink-0 pt-0.5">
                    {drill.setsReps}
                  </span>
                </li>
              );
            })}
          </ul>
          <div className="px-6 py-3 bg-slate-50/70 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>Do 2–3 drills as warm-up before upper-body days or full set on recovery days.</span>
            <span className="font-mono tabular-nums font-medium text-slate-700 whitespace-nowrap">
              {cuffCompletedCount}/{ROTATOR_CUFF_PROTOCOL.length} done today
            </span>
          </div>
        </div>

        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Left Shoulder Guardrails
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Your upper-body workouts above are already adapted with neutral grips and safer angles
            </p>
          </div>
          <div className="divide-y divide-slate-100">
            {SHOULDER_SAFETY_GUIDELINES.map((rule, idx) => (
              <div key={rule.title} className="py-3 first:pt-0 last:pb-0 space-y-1">
                <p className="text-xs font-semibold text-slate-900">
                  0{idx + 1}. {rule.title}
                </p>
                <p className="text-xs text-slate-600 leading-relaxed">{rule.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Session Notes + Studio Reference */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900">
              Session Notes &amp; Overload Log ({selectedDate})
            </h3>
            <button
              type="button"
              onClick={() => onSaveNotes(notesDraft)}
              className="px-3 py-1.5 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
            >
              Save Note
            </button>
          </div>
          <textarea
            rows={3}
            maxLength={500}
            value={notesDraft}
            onChange={(e) => setNotesDraft(e.target.value)}
            onBlur={() => onSaveNotes(notesDraft)}
            placeholder="Record energy level, weights increased, joint comfort, or reps to beat next week..."
            className="w-full px-3.5 py-2.5 text-sm text-slate-800 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/30 focus:border-emerald-600"
          />
        </div>

        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
          <div className="h-36 w-full">
            <SafeImage
              src={VISUAL_ASSETS.workoutStudio}
              alt="Clean modern strength studio"
              fallbackTitle="Progressive Overload Principle"
            />
          </div>
          <div className="p-4 text-xs text-slate-600 leading-relaxed">
            <strong className="text-slate-900 font-semibold">Progression rule:</strong> Once you hit
            the top of the rep range on all sets with clean form, increase dumbbell load by 1.25–2.5kg
            next week.
          </div>
        </div>
      </section>
    </div>
  );
}
