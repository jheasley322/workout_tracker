// Static catalogs: exercises, cardio types, starter routines, shop, badges.

// kind: 'w' weight x reps | 'pair' weight is per hand, so volume counts twice
//       'bw' bodyweight (+ added lb) | 'assist' less weight is harder | 'time' reps field holds seconds
const E = (group, kind, names) => names.map(name => ({ id: slug(name), name, group, kind }));
export function slug(s) { return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }

export const EXERCISES = [
  ...E('Chest', 'w', ['Chest Press (Machine)', 'Incline Chest Press (Machine)', 'Chest Fly (Machine)', 'Cable Fly Crossovers', 'Bench Press (Barbell)', 'Bench Press (Smith Machine)']),
  ...E('Chest', 'pair', ['Bench Press (Dumbbell)', 'Incline Bench Press (Dumbbell)']),
  ...E('Chest', 'bw', ['Push Up', 'Chest Dip']),
  ...E('Back', 'w', ['Lat Pulldown (Cable)', 'Lat Pulldown (Machine)', 'Seated Cable Row', 'Seated Row (Machine)', 'Straight Arm Lat Pulldown (Cable)', 'Face Pull', 'Dumbbell Row']),
  ...E('Back', 'bw', ['Pull Up', 'Chin Up', 'Back Extension (Hyperextension)']),
  ...E('Back', 'assist', ['Pull Up (Assisted)']),
  ...E('Shoulders', 'w', ['Shoulder Press (Machine)', 'Lateral Raise (Machine)', 'Rear Delt Reverse Fly (Machine)', 'Lateral Raise (Cable)']),
  ...E('Shoulders', 'pair', ['Shoulder Press (Dumbbell)', 'Lateral Raise (Dumbbell)', 'Front Raise (Dumbbell)', 'Shrug (Dumbbell)']),
  ...E('Arms', 'w', ['Bicep Curl (Machine)', 'Bicep Curl (Cable)', 'Bicep Curl (Barbell)', 'Preacher Curl (Machine)', 'Triceps Pushdown', 'Triceps Rope Pushdown', 'Triceps Extension (Machine)']),
  ...E('Arms', 'pair', ['Bicep Curl (Dumbbell)', 'Hammer Curl (Dumbbell)']),
  ...E('Arms', 'assist', ['Triceps Dip (Assisted)']),
  ...E('Legs', 'w', ['Leg Press (Machine)', 'Leg Extension (Machine)', 'Seated Leg Curl (Machine)', 'Lying Leg Curl (Machine)', 'Hip Abduction (Machine)', 'Hip Adduction (Machine)', 'Calf Press (Machine)', 'Seated Calf Raise', 'Glute Kickback (Machine)', 'Hack Squat (Machine)', 'Squat (Smith Machine)', 'Squat (Barbell)', 'Goblet Squat', 'Deadlift (Barbell)']),
  ...E('Legs', 'pair', ['Lunge (Dumbbell)', 'Romanian Deadlift (Dumbbell)']),
  ...E('Legs', 'bw', ['Squat (Bodyweight)', 'Standing Calf Raise']),
  ...E('Core', 'w', ['Crunch (Machine)', 'Cable Crunch', 'Torso Rotation']),
  ...E('Core', 'bw', ['Crunch', 'Sit Up', 'Hanging Leg Raise', 'Russian Twist']),
  ...E('Core', 'time', ['Plank', 'Side Plank', 'Wall Sit']),
];
export const GROUPS = ['Chest', 'Back', 'Shoulders', 'Arms', 'Legs', 'Core', 'Other'];

// travel groups distance on the dashboard; level is the machine setting worth recording
export const CARDIO = [
  { id: 'treadmill-walk', name: 'Treadmill walk', travel: 'foot', level: 'Incline', levelUnit: '%', unit: 'mi' },
  { id: 'treadmill-run', name: 'Treadmill run', travel: 'foot', level: 'Incline', levelUnit: '%', unit: 'mi' },
  { id: 'row', name: 'Rowing machine', travel: 'row', level: 'Resistance', levelUnit: '', unit: 'm' },
  { id: 'bike', name: 'Exercise bike', travel: 'ride', level: 'Resistance', levelUnit: '', unit: 'mi' },
  { id: 'elliptical', name: 'Elliptical', travel: 'glide', level: 'Resistance', levelUnit: '', unit: 'mi' },
  { id: 'stairs', name: 'Stair climber', travel: 'stairs', level: 'Speed level', levelUnit: '', unit: 'floors' },
  { id: 'walk', name: 'Outdoor walk', travel: 'foot', unit: 'mi' },
  { id: 'run', name: 'Outdoor run', travel: 'foot', unit: 'mi' },
  { id: 'ride', name: 'Outdoor ride', travel: 'ride', unit: 'mi' },
];
export const TRAVEL = { foot: 'Walked / run', row: 'Rowed', ride: 'Ridden', glide: 'Elliptical', stairs: 'Climbed' };

const R = (id, name, list) => ({ id, name, updatedAt: 1, items: list.map(([ex, sets, reps]) => ({ ex: slug(ex), sets, reps, w: '' })) });
export const STARTER_ROUTINES = [
  R('r-start-a', 'Full Body A', [['Leg Press (Machine)', 3, 12], ['Chest Press (Machine)', 3, 12], ['Seated Row (Machine)', 3, 12], ['Shoulder Press (Machine)', 2, 12], ['Plank', 2, 30]]),
  R('r-start-b', 'Full Body B', [['Leg Extension (Machine)', 3, 12], ['Seated Leg Curl (Machine)', 3, 12], ['Lat Pulldown (Cable)', 3, 12], ['Chest Fly (Machine)', 2, 12], ['Bicep Curl (Dumbbell)', 2, 12], ['Triceps Pushdown', 2, 12]]),
];

const S = (slot, id, name, cost, level, extra = {}) => ({ slot, id, name, cost, level, ...extra });
export const SLOTS = { hat: 'Hats', eyes: 'Eyes', neck: 'Neck', hand: 'Hands', shirt: 'Shirts', pet: 'Pets', bg: 'Places' };
export const SHOP = [
  S('hat', 'hat_sweatband', 'Sweatband', 100, 1), S('hat', 'hat_cap', 'Blue Cap', 250, 2), S('hat', 'hat_beanie', 'Beanie', 400, 3),
  S('hat', 'hat_ninja', 'Ninja Mask', 700, 4), S('hat', 'hat_viking', 'Viking Helm', 1200, 6), S('hat', 'hat_wizard', 'Wizard Hat', 1500, 7),
  S('hat', 'hat_astro', 'Astro Helmet', 2000, 9), S('hat', 'hat_crown', 'Royal Crown', 3000, 11), S('hat', 'hat_laurel', 'Flame Laurel', 5000, 14),
  S('eyes', 'eyes_shades', 'Shades', 300, 2), S('eyes', 'eyes_goggles', 'Ski Goggles', 600, 4), S('eyes', 'eyes_visor', 'Cyber Visor', 1400, 8),
  S('neck', 'neck_whistle', 'Coach Whistle', 150, 1), S('neck', 'neck_medal', 'Gold Medal', 800, 5), S('neck', 'neck_chain', 'Gold Chain', 1600, 8),
  S('hand', 'hand_shaker', 'Shaker', 200, 1), S('hand', 'hand_dumbbell', 'Dumbbell', 450, 3), S('hand', 'hand_trophy', 'Trophy', 1800, 9),
  S('shirt', 'shirt_red', 'Red Tank', 150, 1, { color: '#ef4444' }), S('shirt', 'shirt_blue', 'Blue Tank', 150, 1, { color: '#3b82f6' }),
  S('shirt', 'shirt_black', 'Blackout Tank', 350, 3, { color: '#4b5563' }), S('shirt', 'shirt_purple', 'Purple Tank', 350, 3, { color: '#a855f7' }),
  S('shirt', 'shirt_gold', 'Gold Tank', 1500, 7, { color: '#fbbf24' }), S('shirt', 'shirt_galaxy', 'Galaxy Tank', 2500, 10, { color: '#6d4bd8', stars: true }),
  S('pet', 'pet_cat', 'Tabby', 900, 4), S('pet', 'pet_dog', 'Bulldog', 1200, 6), S('pet', 'pet_robot', 'Spotter Bot', 2400, 9), S('pet', 'pet_dragon', 'Dragon', 4500, 13),
  S('bg', 'bg_jungle', 'Jungle Temple', 1000, 5), S('bg', 'bg_moon', 'Moon Base', 2800, 10),
];
export const STAGES = [{ level: 1, name: 'Rookie' }, { level: 5, name: 'Athlete' }, { level: 12, name: 'Silverback' }];

const n0 = n => Math.round(n).toLocaleString('en-US');
// stat is a key in compute().totals
export const BADGES = [
  { id: 'dumbbell', name: 'Showing Up', stat: 'workouts', tiers: [1, 10, 25, 50, 100], text: n => `Finish ${n0(n)} workout${n > 1 ? 's' : ''}` },
  { id: 'elephant', name: 'Heavy Lifter', stat: 'volume', tiers: [10000, 50000, 150000, 500000, 1000000], text: n => `Lift ${n0(n)} lb in total` },
  { id: 'flame', name: 'On Fire', stat: 'bestStreak', tiers: [2, 4, 8, 16, 30], text: n => `Hit your weekly goal ${n} weeks in a row` },
  { id: 'plates', name: 'Set Machine', stat: 'sets', tiers: [50, 250, 750, 1500, 3000], text: n => `Complete ${n0(n)} sets` },
  { id: 'bolt', name: 'Level Breaker', stat: 'bests', tiers: [1, 10, 25, 50, 100], text: n => `Set ${n} new best${n > 1 ? 's' : ''}` },
  { id: 'sneaker', name: 'Road Runner', stat: 'footMi', tiers: [1, 10, 26.2, 50, 100], text: n => `Walk or run ${n} mile${n > 1 ? 's' : ''}` },
  { id: 'oar', name: 'Captain', stat: 'rowM', tiers: [1000, 5000, 20000, 42195, 100000], text: n => `Row ${n0(n)} meters` },
  { id: 'wheel', name: 'Road Warrior', stat: 'rideMi', tiers: [5, 25, 50, 100, 250], text: n => `Ride ${n} miles` },
  { id: 'heart', name: 'Big Engine', stat: 'cardioMin', tiers: [30, 120, 300, 750, 1500], text: n => `Do ${n0(n)} minutes of cardio` },
  { id: 'compass', name: 'Explorer', stat: 'variety', tiers: [5, 10, 20, 30], text: n => `Try ${n} different exercises` },
  { id: 'target', name: 'Goal Getter', stat: 'goalsDone', tiers: [1, 3, 5, 10], text: n => `Reach ${n} goal${n > 1 ? 's' : ''}` },
  { id: 'sun', name: 'Early Bird', stat: 'early', tiers: [1, 5, 15], text: n => `Start ${n} workout${n > 1 ? 's' : ''} before 8 AM` },
  { id: 'boot', name: 'Never Skip Leg Day', stat: 'legDays', tiers: [3, 10, 25, 50], text: n => `Train legs on ${n} days` },
  { id: 'backpack', name: 'Gear Head', stat: 'gear', tiers: [1, 5, 12, 25], text: n => `Own ${n} piece${n > 1 ? 's' : ''} of buddy gear` },
  { id: 'medal', name: 'Double Threat', stat: 'hybrid', tiers: [1, 10, 30], text: n => `Lift and do cardio on the same day${n > 1 ? `, ${n} times` : ''}` },
  { id: 'stopwatch', name: 'Time Keeper', stat: 'hours', tiers: [5, 20, 50, 100], text: n => `Train for ${n} hours` },
];
export const TIER_NAMES = ['Bronze', 'Silver', 'Gold', 'Platinum', 'Legend'];
export const TIER_XP = [50, 100, 200, 350, 500];

// For "you lifted a ..." comparisons, lightest first
export const HEAVY = [[200, 'a baby elephant'], [400, 'a lion'], [700, 'a grizzly bear'], [1200, 'a grand piano'], [2000, 'a great white shark'], [3000, 'a small car'], [5000, 'a hippo'], [8000, 'a pickup truck'], [12000, 'an elephant'], [25000, 'a school bus'], [60000, 'a humpback whale'], [100000, 'a loaded semi truck'], [300000, 'a blue whale'], [900000, 'a jumbo jet'], [4400000, 'a space shuttle at liftoff']];
