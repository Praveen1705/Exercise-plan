import type {
  MealEntry,
  SupplementRecommendation,
  UserProfile,
} from '../types/fitness';

export interface SupplementContextInput {
  profile: UserProfile;
  mealsToday: MealEntry[];
  isTrainingDay: boolean;
  workoutCompleted: boolean;
}

export function evaluateSupplements({
  profile,
  mealsToday,
  isTrainingDay,
  workoutCompleted,
}: SupplementContextInput): SupplementRecommendation[] {
  const loggedProtein = mealsToday.reduce((sum, m) => sum + m.protein, 0);
  const proteinRemaining = Math.max(0, Math.round(profile.proteinTarget - loggedProtein));
  const hasEggOrNonVegToday = mealsToday.some(
    (m) => m.dietTag === 'eggs' || m.dietTag === 'non_veg_outside',
  );
  const hasFishOrNonVegToday = mealsToday.some(
    (m) => m.dietTag === 'non_veg_outside' && m.name.toLowerCase().includes('fish'),
  );

  // 1. Protein Powder (Strictly conditional on macro gap)
  const proteinVerdict: SupplementRecommendation['verdict'] =
    proteinRemaining >= 35
      ? 'recommended'
      : proteinRemaining >= 18
        ? 'optional'
        : 'skip';

  const proteinReason =
    proteinRemaining >= 35
      ? `You still have ${proteinRemaining}g protein left to reach your ${profile.proteinTarget}g target. One scoop closes the gap without extra oil or calories.`
      : proteinRemaining >= 18
        ? `Only ${proteinRemaining}g protein remaining today. Use a shake only if your next whole-food meal won’t cover it.`
        : `You are within ${proteinRemaining}g of your ${profile.proteinTarget}g protein goal from food alone—no powder needed today.`;

  // 2. Creatine Monohydrate (High value for mostly-veg lifters)
  const creatineVerdict: SupplementRecommendation['verdict'] =
    profile.highTrainingVolume || profile.goalType !== 'fat_loss'
      ? 'recommended'
      : 'optional';

  const creatineReason =
    profile.dietMode === 'veg_only' || profile.dietMode === 'veg_eggs_flex'
      ? 'Mostly vegetarian diets naturally provide very little dietary creatine. 3–5g daily supports strength retention, lean muscle, and recovery.'
      : 'Helps maintain strength output across weekly resistance sessions.';

  // 3. Vitamin B12 (Key check for mostly-veg diets)
  const b12Verdict: SupplementRecommendation['verdict'] =
    profile.dietMode === 'veg_only' || (!hasEggOrNonVegToday && mealsToday.length >= 2)
      ? 'recommended'
      : 'optional';

  const b12Reason =
    profile.dietMode === 'veg_only'
      ? 'Plant foods do not reliably contain Vitamin B12. Important to cover consistently or verify with a blood test.'
      : hasEggOrNonVegToday
        ? 'You logged eggs or non-veg today, which helps—keep a low-dose B12 on hand on pure vegetarian days.'
        : 'No eggs or non-veg logged yet today. Worth including on mostly-vegetarian weeks to protect energy levels.';

  // 4. Vitamin D3 (Conditional on sun exposure)
  const vitDVerdict: SupplementRecommendation['verdict'] = profile.lowSunExposure
    ? 'recommended'
    : 'skip';

  const vitDReason = profile.lowSunExposure
    ? 'Flagged indoor schedule / low midday sun exposure. Take with a meal containing healthy fats (eggs, paneer, or avocado).'
    : 'You indicated regular sun exposure. Skip unless recent lab work showed low 25-OH Vitamin D.';

  // 5. Omega-3 (Algae DHA/EPA or Fish Oil)
  const omegaVerdict: SupplementRecommendation['verdict'] = hasFishOrNonVegToday
    ? 'skip'
    : profile.dietMode === 'veg_only' || profile.highTrainingVolume
      ? 'optional'
      : 'optional';

  const omegaReason = hasFishOrNonVegToday
    ? 'Covered by grilled fish logged today—skip the capsule.'
    : 'Mostly vegetarian meals give ALA (chia/walnuts) but minimal direct EPA/DHA. Consider algae-based omega-3 3–4 days per week if you rarely eat fatty fish outside.';

  // 6. Magnesium Glycinate (Strictly conditional on sleep or heavy load)
  const magVerdict: SupplementRecommendation['verdict'] =
    profile.poorSleepRecently || profile.highTrainingVolume ? 'recommended' : 'skip';

  const magReason = profile.poorSleepRecently
    ? 'Flagged restless sleep recently—magnesium glycinate 45 min before bed can aid sleep quality and nervous system relaxation.'
    : profile.highTrainingVolume
      ? 'High weekly training volume increases magnesium turnover; useful for evening muscle recovery.'
      : 'Sleep and training load look steady. Leafy greens, pumpkin seeds, and lentils cover baseline needs today.';

  // 7. Electrolytes (Strictly conditional on sweat / training)
  const electroVerdict: SupplementRecommendation['verdict'] =
    profile.crampingOrHeavySweat && (isTrainingDay || workoutCompleted)
      ? 'recommended'
      : profile.crampingOrHeavySweat
        ? 'optional'
        : 'skip';

  const electroReason =
    profile.crampingOrHeavySweat && (isTrainingDay || workoutCompleted)
      ? 'Heavy sweat / cramping flagged on a training day. Add a pinch of salt + lemon or sugar-free electrolyte mix to your workout bottle.'
      : 'Plain water and salted home meals are plenty today—no packaged electrolyte mix needed.';

  return [
    {
      id: 'supp-protein',
      name: 'Whey Isolate or Pea-Rice Protein',
      dosage: '1 scoop (24–26g protein)',
      timing: 'Post-workout or afternoon gap',
      verdict: proteinVerdict,
      reason: proteinReason,
      foodAlternative: '150g paneer, 200g Greek yogurt, or 4 egg whites + 1 whole egg',
      caution: 'Choose unflavored or low-sugar isolate if sensitive to lactose.',
    },
    {
      id: 'supp-creatine',
      name: 'Creatine Monohydrate',
      dosage: '3g – 5g daily',
      timing: 'Any time of day with water or a meal',
      verdict: creatineVerdict,
      reason: creatineReason,
      foodAlternative: 'Found mostly in red meat/fish; hard to hit 3g on a mostly-veg diet',
      caution: 'Expect 0.5–1kg healthy intracellular water gain in the first 2 weeks; stay hydrated.',
    },
    {
      id: 'supp-b12',
      name: 'Vitamin B12 (Methylcobalamin)',
      dosage: '250–500 mcg (3x/week) or 50 mcg/day',
      timing: 'With breakfast',
      verdict: b12Verdict,
      reason: b12Reason,
      foodAlternative: '2 whole eggs + dairy/fortified nutritional yeast, or grilled fish outside',
      caution: 'Verify baseline serum B12 during your annual blood panel.',
    },
    {
      id: 'supp-vitd',
      name: 'Vitamin D3 (+ K2)',
      dosage: '1,000 – 2,000 IU',
      timing: 'With largest fat-containing meal',
      verdict: vitDVerdict,
      reason: vitDReason,
      foodAlternative: '15–25 min midday sunlight + egg yolks',
      caution: 'Fat-soluble—avoid megadosing without a 25(OH)D blood test.',
    },
    {
      id: 'supp-omega3',
      name: 'Algae Omega-3 (EPA + DHA)',
      dosage: '500 – 1,000 mg combined EPA/DHA',
      timing: 'With lunch or dinner',
      verdict: omegaVerdict,
      reason: omegaReason,
      foodAlternative: 'Chia seeds, walnuts (ALA), or grilled salmon/fish when eating out',
      caution: 'Algae oil gives the same marine EPA/DHA while staying 100% vegetarian.',
    },
    {
      id: 'supp-magnesium',
      name: 'Magnesium Glycinate',
      dosage: '200 – 300 mg elemental',
      timing: '45 min before sleep',
      verdict: magVerdict,
      reason: magReason,
      foodAlternative: 'Spinach, pumpkin seeds, black beans, and dark chocolate',
      caution: 'Use glycinate or citrate; avoid magnesium oxide which absorbs poorly.',
    },
    {
      id: 'supp-electrolytes',
      name: 'Sodium & Potassium Electrolytes',
      dosage: '500mg Na + 200mg K in 750ml water',
      timing: 'During high-sweat training only',
      verdict: electroVerdict,
      reason: electroReason,
      foodAlternative: 'Pinch of sea salt + lemon juice + coconut water or banana',
      caution: 'Skip high-sodium mixes if you already eat restaurant meals that day.',
    },
  ];
}
