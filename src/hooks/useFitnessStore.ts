import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
  signInWithGoogle,
  signOutUser,
} from '../lib/firebase';
import {
  DEFAULT_PROFILE,
  INITIAL_PREP_TASKS,
} from '../data/fitnessData';
import type {
  DailyLog,
  DietMode,
  ExerciseItem,
  GoalType,
  MealDietTag,
  MealEntry,
  MealSlot,
  PrepCategory,
  PrepDietTag,
  PrepTask,
  UserProfile,
} from '../types/fitness';
import { getTodayDateKey } from '../utils/dateUtils';

const LOCAL_STORAGE_KEY = 'verve_daily_guest_state_v1';

interface GuestSnapshot {
  profile: UserProfile;
  dailyLogs: Record<string, DailyLog>;
  meals: MealEntry[];
  customExercises: ExerciseItem[];
  prepTasks: PrepTask[];
}

function clamp(n: number, min: number, max: number): number {
  if (!Number.isFinite(n)) return min;
  return Math.min(max, Math.max(min, n));
}

function sanitizeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  const ts = Date.now().toString(36);
  return `${prefix}_${ts}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
}

function createEmptyDailyLog(ownerId: string, dateKey: string): DailyLog {
  return {
    ownerId,
    dateKey,
    completedExerciseIds: [],
    takenSupplementIds: [],
    waterLiters: 0,
    stepsCount: 0,
    workoutNotes: '',
    workoutCompleted: false,
  };
}

function buildInitialGuestState(): GuestSnapshot {
  const today = getTodayDateKey();
  return {
    profile: { ...DEFAULT_PROFILE },
    dailyLogs: {
      [today]: {
        ownerId: 'local',
        dateKey: today,
        completedExerciseIds: [],
        takenSupplementIds: ['supp-creatine'],
        waterLiters: 1.5,
        stepsCount: 4200,
        workoutNotes: '',
        workoutCompleted: false,
      },
    },
    meals: [
      {
        id: 'guest_meal_1',
        ownerId: 'local',
        dateKey: today,
        name: '3-Egg Spinach & Feta Omelette + Sourdough',
        mealSlot: 'breakfast',
        dietTag: 'eggs',
        calories: 410,
        protein: 28,
        carbs: 26,
        fat: 20,
        servings: 1,
      },
      {
        id: 'guest_meal_2',
        ownerId: 'local',
        dateKey: today,
        name: 'Seared Paneer & Soft-Boiled Egg Quinoa Bowl',
        mealSlot: 'lunch',
        dietTag: 'eggs',
        calories: 510,
        protein: 36,
        carbs: 42,
        fat: 21,
        servings: 1,
      },
    ],
    customExercises: [],
    prepTasks: INITIAL_PREP_TASKS.map((t) => ({ ...t, ownerId: 'local' })),
  };
}

function loadGuestState(): GuestSnapshot {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return buildInitialGuestState();
    const parsed = JSON.parse(raw) as Partial<GuestSnapshot>;
    return {
      profile: { ...DEFAULT_PROFILE, ...(parsed.profile || {}) },
      dailyLogs: parsed.dailyLogs || {},
      meals: Array.isArray(parsed.meals) ? parsed.meals : [],
      customExercises: Array.isArray(parsed.customExercises) ? parsed.customExercises : [],
      prepTasks: Array.isArray(parsed.prepTasks)
        ? parsed.prepTasks
        : INITIAL_PREP_TASKS.map((t) => ({ ...t, ownerId: 'local' })),
    };
  } catch {
    return buildInitialGuestState();
  }
}

export function useFitnessStore(selectedDate: string) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [cloudReady, setCloudReady] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);

  const [guestState, setGuestState] = useState<GuestSnapshot>(() => loadGuestState());

  // Cloud state
  const [cloudProfile, setCloudProfile] = useState<UserProfile | null>(null);
  const [cloudDailyLog, setCloudDailyLog] = useState<DailyLog | null>(null);
  const cloudDailyLogExistsRef = useRef(false);
  const [cloudMeals, setCloudMeals] = useState<MealEntry[]>([]);
  const [cloudCustomExercises, setCloudCustomExercises] = useState<ExerciseItem[]>([]);
  const [cloudPrepTasks, setCloudPrepTasks] = useState<PrepTask[]>([]);

  // Persist guest state locally when signed out
  useEffect(() => {
    if (!user) {
      try {
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(guestState));
      } catch {
        // Ignore storage quota errors in guest mode
      }
    }
  }, [guestState, user]);

  // Auth listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (!firebaseUser) {
        setCloudReady(false);
        setCloudProfile(null);
        setCloudDailyLog(null);
        cloudDailyLogExistsRef.current = false;
        setCloudMeals([]);
        setCloudCustomExercises([]);
        setCloudPrepTasks([]);
      }
    });
    return unsubscribe;
  }, []);

  // Ensure parent /users/{uid} exists before attaching subcollection listeners (Master Gate)
  useEffect(() => {
    if (!authReady || !user) return;
    let cancelled = false;
    const uid = user.uid;
    const userPath = `users/${uid}`;

    async function initUserProfile() {
      setSyncError(null);
      try {
        const userRef = doc(db, 'users', uid);
        const snap = await getDoc(userRef);
        if (cancelled) return;
        if (!snap.exists()) {
          const initialPayload = {
            ...DEFAULT_PROFILE,
            ownerId: uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          await setDoc(userRef, initialPayload);
          if (!cancelled) {
            setCloudProfile({ ...DEFAULT_PROFILE, ownerId: uid });
            setCloudReady(true);
          }
        } else {
          const data = snap.data() as Partial<UserProfile>;
          setCloudProfile({
            ...DEFAULT_PROFILE,
            ...data,
            ownerId: uid,
          });
          setCloudReady(true);
        }
      } catch (error) {
        if (!cancelled) {
          setSyncError(
            error instanceof Error ? error.message : 'Unable to initialize cloud profile.',
          );
          handleFirestoreError(error, OperationType.WRITE, userPath);
        }
      }
    }

    initUserProfile();
    return () => {
      cancelled = true;
    };
  }, [authReady, user]);

  // Subscribe to cloud dailyLog + mealEntries for selectedDate
  useEffect(() => {
    if (!authReady || !user || !cloudReady) return;
    const uid = user.uid;

    const dailyLogPath = `users/${uid}/dailyLogs/${selectedDate}`;
    const dailyLogRef = doc(db, 'users', uid, 'dailyLogs', selectedDate);
    const unsubDaily = onSnapshot(
      dailyLogRef,
      (snap) => {
        if (snap.exists()) {
          cloudDailyLogExistsRef.current = true;
          const d = snap.data() as Partial<DailyLog>;
          setCloudDailyLog({
            ...createEmptyDailyLog(uid, selectedDate),
            ...d,
            ownerId: uid,
            dateKey: selectedDate,
          });
        } else {
          cloudDailyLogExistsRef.current = false;
          setCloudDailyLog(createEmptyDailyLog(uid, selectedDate));
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, dailyLogPath);
      },
    );

    const mealsPath = `users/${uid}/mealEntries`;
    const mealsQuery = query(
      collection(db, 'users', uid, 'mealEntries'),
      where('ownerId', '==', uid),
      where('dateKey', '==', selectedDate),
      limit(40),
    );
    const unsubMeals = onSnapshot(
      mealsQuery,
      (snap) => {
        const list: MealEntry[] = snap.docs.map((docSnap) => {
          const data = docSnap.data();
          return {
            id: docSnap.id,
            ownerId: uid,
            dateKey: String(data.dateKey || selectedDate),
            name: String(data.name || ''),
            mealSlot: (data.mealSlot as MealSlot) || 'lunch',
            dietTag: (data.dietTag as MealDietTag) || 'veg',
            calories: Number(data.calories || 0),
            protein: Number(data.protein || 0),
            carbs: Number(data.carbs || 0),
            fat: Number(data.fat || 0),
            servings: Number(data.servings || 1),
          };
        });
        setCloudMeals(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, mealsPath);
      },
    );

    return () => {
      unsubDaily();
      unsubMeals();
    };
  }, [authReady, user, cloudReady, selectedDate]);

  // Subscribe to cloud customExercises + prepTasks
  useEffect(() => {
    if (!authReady || !user || !cloudReady) return;
    const uid = user.uid;

    const exercisesPath = `users/${uid}/customExercises`;
    const exercisesQuery = query(
      collection(db, 'users', uid, 'customExercises'),
      where('ownerId', '==', uid),
      limit(50),
    );
    const unsubEx = onSnapshot(
      exercisesQuery,
      (snap) => {
        const items: ExerciseItem[] = snap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            dayIndex: Number(d.dayIndex ?? 1),
            name: String(d.name || ''),
            muscleGroup: String(d.muscleGroup || ''),
            sets: Number(d.sets ?? 3),
            reps: String(d.reps || '10'),
            weightKg: Number(d.weightKg ?? 0),
            restSeconds: Number(d.restSeconds ?? 60),
            notes: String(d.notes || ''),
            isCustom: true,
          };
        });
        setCloudCustomExercises(items);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, exercisesPath);
      },
    );

    const prepPath = `users/${uid}/prepTasks`;
    const prepQuery = query(
      collection(db, 'users', uid, 'prepTasks'),
      where('ownerId', '==', uid),
      limit(60),
    );
    const unsubPrep = onSnapshot(
      prepQuery,
      (snap) => {
        const tasks: PrepTask[] = snap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            ownerId: uid,
            category: (d.category as PrepCategory) || 'prep_batch',
            title: String(d.title || ''),
            quantity: String(d.quantity || '1'),
            dietTag: (d.dietTag as PrepDietTag) || 'veg',
            completed: Boolean(d.completed),
          };
        });
        setCloudPrepTasks(tasks);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, prepPath);
      },
    );

    return () => {
      unsubEx();
      unsubPrep();
    };
  }, [authReady, user, cloudReady]);

  // Unified selectors
  const isCloud = Boolean(user && cloudReady);
  const profile: UserProfile = isCloud
    ? cloudProfile || { ...DEFAULT_PROFILE, ownerId: user!.uid }
    : guestState.profile;

  const dailyLog: DailyLog = useMemo(() => {
    if (isCloud) {
      return cloudDailyLog || createEmptyDailyLog(user!.uid, selectedDate);
    }
    return guestState.dailyLogs[selectedDate] || createEmptyDailyLog('local', selectedDate);
  }, [isCloud, cloudDailyLog, user, selectedDate, guestState.dailyLogs]);

  const mealsToday: MealEntry[] = useMemo(() => {
    if (isCloud) return cloudMeals;
    return guestState.meals.filter((m) => m.dateKey === selectedDate);
  }, [isCloud, cloudMeals, guestState.meals, selectedDate]);

  const customExercises: ExerciseItem[] = isCloud
    ? cloudCustomExercises
    : guestState.customExercises;

  const prepTasks: PrepTask[] = isCloud ? cloudPrepTasks : guestState.prepTasks;

  // Auth actions
  const handleSignIn = useCallback(async () => {
    setAuthBusy(true);
    setSyncError(null);
    try {
      await signInWithGoogle();
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Sign-in cancelled.';
      if (!msg.includes('popup-closed-by-user')) {
        setSyncError(msg);
      }
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const handleSignOut = useCallback(async () => {
    setAuthBusy(true);
    try {
      await signOutUser();
    } finally {
      setAuthBusy(false);
    }
  }, []);

  // Mutation: Update macro & diet targets
  const updateProfileTargets = useCallback(
    async (updates: {
      calorieTarget: number;
      proteinTarget: number;
      carbsTarget: number;
      fatTarget: number;
      waterTargetLiters: number;
      dietMode: DietMode;
      goalType: GoalType;
    }) => {
      const sanitized = {
        calorieTarget: Math.round(clamp(updates.calorieTarget, 1000, 6000)),
        proteinTarget: Math.round(clamp(updates.proteinTarget, 40, 350)),
        carbsTarget: Math.round(clamp(updates.carbsTarget, 20, 700)),
        fatTarget: Math.round(clamp(updates.fatTarget, 20, 250)),
        waterTargetLiters: Number(clamp(updates.waterTargetLiters, 1, 10).toFixed(1)),
        dietMode: updates.dietMode,
        goalType: updates.goalType,
      };

      if (!isCloud || !user) {
        setGuestState((prev) => ({
          ...prev,
          profile: { ...prev.profile, ...sanitized },
        }));
        return;
      }

      const path = `users/${user.uid}`;
      try {
        await updateDoc(doc(db, 'users', user.uid), {
          ...sanitized,
          updatedAt: serverTimestamp(),
        });
        setCloudProfile((prev) => (prev ? { ...prev, ...sanitized } : null));
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    },
    [isCloud, user],
  );

  // Mutation: Update supplement context toggles
  const updateSupplementFlags = useCallback(
    async (updates: {
      lowSunExposure: boolean;
      highTrainingVolume: boolean;
      poorSleepRecently: boolean;
      crampingOrHeavySweat: boolean;
    }) => {
      if (!isCloud || !user) {
        setGuestState((prev) => ({
          ...prev,
          profile: { ...prev.profile, ...updates },
        }));
        return;
      }

      const path = `users/${user.uid}`;
      try {
        await updateDoc(doc(db, 'users', user.uid), {
          ...updates,
          updatedAt: serverTimestamp(),
        });
        setCloudProfile((prev) => (prev ? { ...prev, ...updates } : null));
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    },
    [isCloud, user],
  );

  // Helper to write DailyLog respecting create vs action-scoped update rules
  const persistDailyLogAction = useCallback(
    async (
      nextLog: DailyLog,
      actionType: 'workout' | 'supplements' | 'hydration',
    ) => {
      if (!isCloud || !user) {
        setGuestState((prev) => ({
          ...prev,
          dailyLogs: {
            ...prev.dailyLogs,
            [selectedDate]: nextLog,
          },
        }));
        return;
      }

      const uid = user.uid;
      const path = `users/${uid}/dailyLogs/${selectedDate}`;
      const ref = doc(db, 'users', uid, 'dailyLogs', selectedDate);
      const safeCompleted = nextLog.completedExerciseIds.slice(0, 25);
      const safeSupps = nextLog.takenSupplementIds.slice(0, 15);
      const safeNotes = nextLog.workoutNotes.slice(0, 500);
      const safeWater = Number(clamp(nextLog.waterLiters, 0, 15).toFixed(2));
      const safeSteps = Math.round(clamp(nextLog.stepsCount, 0, 100000));

      try {
        if (!cloudDailyLogExistsRef.current) {
          await setDoc(ref, {
            ownerId: uid,
            dateKey: selectedDate,
            completedExerciseIds: safeCompleted,
            takenSupplementIds: safeSupps,
            waterLiters: safeWater,
            stepsCount: safeSteps,
            workoutNotes: safeNotes,
            workoutCompleted: Boolean(nextLog.workoutCompleted),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          cloudDailyLogExistsRef.current = true;
        } else if (actionType === 'workout') {
          await updateDoc(ref, {
            completedExerciseIds: safeCompleted,
            workoutCompleted: Boolean(nextLog.workoutCompleted),
            workoutNotes: safeNotes,
            updatedAt: serverTimestamp(),
          });
        } else if (actionType === 'supplements') {
          await updateDoc(ref, {
            takenSupplementIds: safeSupps,
            updatedAt: serverTimestamp(),
          });
        } else {
          await updateDoc(ref, {
            waterLiters: safeWater,
            stepsCount: safeSteps,
            updatedAt: serverTimestamp(),
          });
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, path);
      }
    },
    [isCloud, user, selectedDate],
  );

  const toggleExerciseComplete = useCallback(
    async (exerciseId: string, totalExercisesForDay: number) => {
      const exists = dailyLog.completedExerciseIds.includes(exerciseId);
      const nextIds = exists
        ? dailyLog.completedExerciseIds.filter((id) => id !== exerciseId)
        : [...dailyLog.completedExerciseIds, exerciseId].slice(0, 25);
      const mainCompletedCount = nextIds.filter((id) => !id.startsWith('rc-')).length;
      const nextCompleted =
        totalExercisesForDay > 0 && mainCompletedCount >= totalExercisesForDay;
      await persistDailyLogAction(
        {
          ...dailyLog,
          completedExerciseIds: nextIds,
          workoutCompleted: nextCompleted,
        },
        'workout',
      );
    },
    [dailyLog, persistDailyLogAction],
  );

  const saveWorkoutNotes = useCallback(
    async (notes: string) => {
      const trimmed = notes.slice(0, 500);
      if (trimmed === dailyLog.workoutNotes) return;
      await persistDailyLogAction(
        { ...dailyLog, workoutNotes: trimmed },
        'workout',
      );
    },
    [dailyLog, persistDailyLogAction],
  );

  const toggleSupplementTaken = useCallback(
    async (supplementId: string) => {
      const exists = dailyLog.takenSupplementIds.includes(supplementId);
      const nextIds = exists
        ? dailyLog.takenSupplementIds.filter((id) => id !== supplementId)
        : [...dailyLog.takenSupplementIds, supplementId].slice(0, 15);
      await persistDailyLogAction(
        { ...dailyLog, takenSupplementIds: nextIds },
        'supplements',
      );
    },
    [dailyLog, persistDailyLogAction],
  );

  const updateHydrationAndSteps = useCallback(
    async (waterLiters: number, stepsCount: number) => {
      await persistDailyLogAction(
        {
          ...dailyLog,
          waterLiters: Number(clamp(waterLiters, 0, 15).toFixed(2)),
          stepsCount: Math.round(clamp(stepsCount, 0, 100000)),
        },
        'hydration',
      );
    },
    [dailyLog, persistDailyLogAction],
  );

  // Mutation: Meal entries
  const addMealEntry = useCallback(
    async (input: {
      name: string;
      mealSlot: MealSlot;
      dietTag: MealDietTag;
      calories: number;
      protein: number;
      carbs: number;
      fat: number;
      servings?: number;
    }) => {
      const cleanName = input.name.trim().slice(0, 120);
      if (!cleanName) return;
      const entryId = sanitizeId('meal');
      const servings = Number(clamp(input.servings ?? 1, 0.25, 10).toFixed(2));
      const payload = {
        dateKey: selectedDate,
        name: cleanName,
        mealSlot: input.mealSlot,
        dietTag: input.dietTag,
        calories: Math.round(clamp(input.calories, 0, 3500)),
        protein: Math.round(clamp(input.protein, 0, 250)),
        carbs: Math.round(clamp(input.carbs, 0, 400)),
        fat: Math.round(clamp(input.fat, 0, 200)),
        servings,
      };

      if (!isCloud || !user) {
        setGuestState((prev) => ({
          ...prev,
          meals: [...prev.meals, { id: entryId, ownerId: 'local', ...payload }],
        }));
        return;
      }

      const uid = user.uid;
      const path = `users/${uid}/mealEntries/${entryId}`;
      try {
        await setDoc(doc(db, 'users', uid, 'mealEntries', entryId), {
          ownerId: uid,
          ...payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    },
    [isCloud, user, selectedDate],
  );

  const deleteMealEntry = useCallback(
    async (entryId: string) => {
      if (!isCloud || !user) {
        setGuestState((prev) => ({
          ...prev,
          meals: prev.meals.filter((m) => m.id !== entryId),
        }));
        return;
      }
      const path = `users/${user.uid}/mealEntries/${entryId}`;
      try {
        await deleteDoc(doc(db, 'users', user.uid, 'mealEntries', entryId));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, path);
      }
    },
    [isCloud, user],
  );

  // Mutation: Custom Exercises
  const addCustomExercise = useCallback(
    async (input: {
      dayIndex: number;
      name: string;
      muscleGroup: string;
      sets: number;
      reps: string;
      weightKg: number;
      restSeconds: number;
      notes: string;
    }) => {
      const cleanName = input.name.trim().slice(0, 100);
      if (!cleanName) return;
      const exerciseId = sanitizeId('ex');
      const payload = {
        dayIndex: Math.round(clamp(input.dayIndex, 0, 6)),
        name: cleanName,
        muscleGroup: (input.muscleGroup.trim() || 'Full Body').slice(0, 60),
        sets: Math.round(clamp(input.sets, 1, 12)),
        reps: (input.reps.trim() || '10').slice(0, 30),
        weightKg: Number(clamp(input.weightKg, 0, 500).toFixed(1)),
        restSeconds: Math.round(clamp(input.restSeconds, 15, 300)),
        notes: input.notes.trim().slice(0, 240),
      };

      if (!isCloud || !user) {
        setGuestState((prev) => ({
          ...prev,
          customExercises: [
            ...prev.customExercises,
            { id: exerciseId, ...payload, isCustom: true },
          ],
        }));
        return;
      }

      const uid = user.uid;
      const path = `users/${uid}/customExercises/${exerciseId}`;
      try {
        await setDoc(doc(db, 'users', uid, 'customExercises', exerciseId), {
          ownerId: uid,
          ...payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    },
    [isCloud, user],
  );

  const deleteCustomExercise = useCallback(
    async (exerciseId: string) => {
      if (!isCloud || !user) {
        setGuestState((prev) => ({
          ...prev,
          customExercises: prev.customExercises.filter((e) => e.id !== exerciseId),
        }));
        return;
      }
      const path = `users/${user.uid}/customExercises/${exerciseId}`;
      try {
        await deleteDoc(doc(db, 'users', user.uid, 'customExercises', exerciseId));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, path);
      }
    },
    [isCloud, user],
  );

  // Mutation: Meal Prep & Grocery Tasks
  const addPrepTask = useCallback(
    async (input: {
      category: PrepCategory;
      title: string;
      quantity: string;
      dietTag: PrepDietTag;
    }) => {
      const cleanTitle = input.title.trim().slice(0, 120);
      if (!cleanTitle) return;
      const taskId = sanitizeId('prep');
      const payload = {
        category: input.category,
        title: cleanTitle,
        quantity: (input.quantity.trim() || '1 batch').slice(0, 60),
        dietTag: input.dietTag,
        completed: false,
      };

      if (!isCloud || !user) {
        setGuestState((prev) => ({
          ...prev,
          prepTasks: [...prev.prepTasks, { id: taskId, ownerId: 'local', ...payload }],
        }));
        return;
      }

      const uid = user.uid;
      const path = `users/${uid}/prepTasks/${taskId}`;
      try {
        await setDoc(doc(db, 'users', uid, 'prepTasks', taskId), {
          ownerId: uid,
          ...payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    },
    [isCloud, user],
  );

  const togglePrepTask = useCallback(
    async (task: PrepTask) => {
      const nextCompleted = !task.completed;
      if (!isCloud || !user) {
        setGuestState((prev) => ({
          ...prev,
          prepTasks: prev.prepTasks.map((t) =>
            t.id === task.id ? { ...t, completed: nextCompleted } : t,
          ),
        }));
        return;
      }
      const path = `users/${user.uid}/prepTasks/${task.id}`;
      try {
        await updateDoc(doc(db, 'users', user.uid, 'prepTasks', task.id), {
          completed: nextCompleted,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    },
    [isCloud, user],
  );

  const deletePrepTask = useCallback(
    async (taskId: string) => {
      if (!isCloud || !user) {
        setGuestState((prev) => ({
          ...prev,
          prepTasks: prev.prepTasks.filter((t) => t.id !== taskId),
        }));
        return;
      }
      const path = `users/${user.uid}/prepTasks/${taskId}`;
      try {
        await deleteDoc(doc(db, 'users', user.uid, 'prepTasks', taskId));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, path);
      }
    },
    [isCloud, user],
  );

  // Explicit user action to load starter weekly prep & grocery list (<= 10 docs for quota efficiency)
  const loadStarterPrepList = useCallback(async () => {
    const starterSlice = INITIAL_PREP_TASKS.slice(0, 10);
    if (!isCloud || !user) {
      setGuestState((prev) => ({
        ...prev,
        prepTasks: INITIAL_PREP_TASKS.map((t) => ({ ...t, ownerId: 'local' })),
      }));
      return;
    }

    const uid = user.uid;
    const path = `users/${uid}/prepTasks`;
    try {
      const batch = writeBatch(db);
      for (const item of starterSlice) {
        const ref = doc(db, 'users', uid, 'prepTasks', item.id);
        batch.set(ref, {
          ownerId: uid,
          category: item.category,
          title: item.title,
          quantity: item.quantity,
          dietTag: item.dietTag,
          completed: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  }, [isCloud, user]);

  return {
    user,
    authReady,
    isCloud,
    authBusy,
    syncError,
    profile,
    dailyLog,
    mealsToday,
    customExercises,
    prepTasks,
    handleSignIn,
    handleSignOut,
    updateProfileTargets,
    updateSupplementFlags,
    toggleExerciseComplete,
    saveWorkoutNotes,
    toggleSupplementTaken,
    updateHydrationAndSteps,
    addMealEntry,
    deleteMealEntry,
    addCustomExercise,
    deleteCustomExercise,
    addPrepTask,
    togglePrepTask,
    deletePrepTask,
    loadStarterPrepList,
  };
}
