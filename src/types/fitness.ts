export type DietMode = 'veg_eggs_flex' | 'veg_only' | 'eggetarian';
export type GoalType = 'recomp' | 'fat_loss' | 'lean_bulk';
export type MealSlot = 'breakfast' | 'lunch' | 'dinner' | 'snack';
export type MealDietTag = 'veg' | 'eggs' | 'non_veg_outside';
export type PrepCategory = 'prep_batch' | 'grocery';
export type PrepDietTag = 'veg' | 'eggs' | 'pantry';

export type NavSection = 'today' | 'exercise' | 'nutrition' | 'meal_prep' | 'supplements';

export interface UserProfile {
  ownerId: string;
  calorieTarget: number;
  proteinTarget: number;
  carbsTarget: number;
  fatTarget: number;
  waterTargetLiters: number;
  dietMode: DietMode;
  goalType: GoalType;
  lowSunExposure: boolean;
  highTrainingVolume: boolean;
  poorSleepRecently: boolean;
  crampingOrHeavySweat: boolean;
}

export interface DailyLog {
  ownerId: string;
  dateKey: string;
  completedExerciseIds: string[];
  takenSupplementIds: string[];
  waterLiters: number;
  stepsCount: number;
  workoutNotes: string;
  workoutCompleted: boolean;
}

export interface MealEntry {
  id: string;
  ownerId: string;
  dateKey: string;
  name: string;
  mealSlot: MealSlot;
  dietTag: MealDietTag;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  servings: number;
}

export interface ExerciseItem {
  id: string;
  dayIndex: number; // 0 = Sun, 1 = Mon ... 6 = Sat
  name: string;
  muscleGroup: string;
  sets: number;
  reps: string;
  weightKg: number;
  restSeconds: number;
  notes: string;
  isCustom?: boolean;
}

export interface DayWorkoutPlan {
  dayIndex: number;
  dayLabel: string;
  shortLabel: string;
  focusTitle: string;
  durationMin: number;
  intensity: 'Strength' | 'Conditioning' | 'Active Recovery' | 'Rest';
  summary: string;
  exercises: ExerciseItem[];
}

export interface RotatorCuffDrill {
  id: string;
  name: string;
  target: string;
  setsReps: string;
  tempoCue: string;
  flareUpSafe: boolean;
}

export interface FoodSuggestion {
  id: string;
  name: string;
  mealSlot: MealSlot;
  dietTag: MealDietTag;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  prepTimeMin: number;
  highlight: string;
  ingredients: string[];
  imageUrl?: string;
}

export interface MealPrepBlueprint {
  id: string;
  title: string;
  dietTag: 'veg' | 'eggs';
  servings: number;
  prepTimeMin: number;
  keepsDays: number;
  caloriesPerServing: number;
  proteinPerServing: number;
  carbsPerServing: number;
  fatPerServing: number;
  summary: string;
  steps: string[];
  ingredients: { item: string; quantity: string; tag: PrepDietTag }[];
}

export interface PrepTask {
  id: string;
  ownerId: string;
  category: PrepCategory;
  title: string;
  quantity: string;
  dietTag: PrepDietTag;
  completed: boolean;
}

export type SupplementVerdict = 'recommended' | 'optional' | 'skip';

export interface SupplementRecommendation {
  id: string;
  name: string;
  dosage: string;
  timing: string;
  verdict: SupplementVerdict;
  reason: string;
  foodAlternative: string;
  caution: string;
}
