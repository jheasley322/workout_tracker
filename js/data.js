// Static catalogs: exercises, cardio types, starter routines, shop, badges.

// kind: 'w' weight x reps | 'pair' weight is per hand, so volume counts twice
//       'bw' bodyweight (+ added lb) | 'assist' less weight is harder | 'time' reps field holds seconds
const E = (group, kind, names) => names.map(name => ({ id: slug(name), name, group, kind }));
export function slug(s) { return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }

export const EXERCISES = [
  ...E('Chest', 'w', ['Chest Press (Machine)', 'Incline Chest Press (Machine)', 'Chest Fly (Machine)', 'Butterfly (Pec Deck)', 'Cable Fly Crossovers', 'Bench Press (Barbell)', 'Bench Press (Smith Machine)']),
  ...E('Chest', 'pair', ['Bench Press (Dumbbell)', 'Incline Bench Press (Dumbbell)']),
  ...E('Chest', 'bw', ['Push Up', 'Chest Dip']),
  ...E('Back', 'w', ['Lat Pulldown (Cable)', 'Lat Pulldown (Machine)', 'Seated Cable Row', 'Seated Row (Machine)', 'Straight Arm Lat Pulldown (Cable)', 'Back Extension (Machine)', 'Face Pull', 'Dumbbell Row']),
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
// The ids match what a Hevy import would create, so importing later can't make doubles
export const STARTER_ROUTINES = [
  R('h-r-day-a', 'Day A', [['Lat Pulldown (Machine)', 3, 12], ['Seated Row (Machine)', 3, 12], ['Rear Delt Reverse Fly (Machine)', 3, 12], ['Bicep Curl (Machine)', 3, 12], ['Back Extension (Machine)', 3, 12]]),
  R('h-r-day-b', 'Day B', [['Chest Press (Machine)', 3, 12], ['Butterfly (Pec Deck)', 3, 12], ['Triceps Pushdown', 3, 12], ['Torso Rotation', 4, 12], ['Crunch (Machine)', 3, 12]]),
  R('h-r-day-c', 'Day C', [['Seated Leg Curl (Machine)', 3, 12], ['Leg Extension (Machine)', 3, 12], ['Hip Abduction (Machine)', 3, 12], ['Hip Adduction (Machine)', 3, 12]]),
];
export const OLD_SAMPLES = ['r-start-a', 'r-start-b']; // removed from phones that never edited them

const S = (slot, id, name, cost = 0, level = 1, extra = {}) => ({ slot, id, name, cost, level, ...extra });
const C = (...colors) => ({ colors }), P = (pattern, ...colors) => ({ pattern, colors });
export const SLOTS = { model: 'Character', skin: 'Body color', shirt: 'Shirts', hat: 'Hats', eyes: 'Eyes', back: 'Back', hand: 'Hands', neck: 'Neck', aura: 'Auras', emote: 'Emotes', pet: 'Pets', bg: 'Places' };
// cost 0 = free from day one
export const SHOP = [
  S('model', 'model_gorilla', 'Gorilla'), S('model', 'model_wolf', 'Wolf'), S('model', 'model_shark', 'Shark'), S('model', 'model_robot', 'Robot'), S('model', 'model_skeleton', 'Skeleton'), S('model', 'model_ninja', 'Ninja'),

  S('skin', 'skin_blue', 'Deep Blue', 0, 1, C('#3b82c4')), S('skin', 'skin_brown', 'Cocoa', 0, 1, C('#8b5e3c')), S('skin', 'skin_red', 'Crimson', 0, 1, C('#c2413b')), S('skin', 'skin_grey', 'Storm', 0, 1, C('#7c8796')),
  S('skin', 'skin_toxic', 'Toxic', 400, 2, C('#65c93a')), S('skin', 'skin_arctic', 'Arctic', 500, 3, C('#dbeafe')), S('skin', 'skin_pink', 'Bubblegum', 500, 3, C('#f472b6')), S('skin', 'skin_shadow', 'Shadow', 900, 5, C('#3b3552')),
  S('skin', 'skin_camo', 'Woodland', 1200, 6, P('camo', '#5b7042', '#7d6b45', '#39482c')), S('skin', 'skin_tiger', 'Tiger', 1500, 7, P('stripes', '#f59332', '#f59332', '#3a2a22')), S('skin', 'skin_sunset', 'Sunset', 1800, 8, P('fade', '#f9a03f', '#b0368c')),
  S('skin', 'skin_ice', 'Frostbite', 2400, 10, P('fade', '#e0f7ff', '#2b8fd6')), S('skin', 'skin_lava', 'Magma', 3500, 12, P('camo', '#3a2622', '#ff6a1f', '#4a2a24', '#ffb02e')), S('skin', 'skin_galaxy', 'Galaxy', 4500, 14, P('stars', '#5b3fc4')),
  S('skin', 'skin_gold', 'Solid Gold', 6500, 17, C('#f5b921')), S('skin', 'skin_rainbow', 'Prismatic', 8000, 20, P('rainbow', '#ffffff')),

  S('shirt', 'shirt_red', 'Red', 0, 1, C('#ef4444')), S('shirt', 'shirt_blue', 'Blue', 0, 1, C('#3b82f6')), S('shirt', 'shirt_black', 'Blackout', 0, 1, C('#4b5563')), S('shirt', 'shirt_white', 'Fresh White', 0, 1, C('#f1f5f9')), S('shirt', 'shirt_orange', 'Orange', 0, 1, C('#fb923c')),
  S('shirt', 'shirt_purple', 'Purple', 200, 1, C('#a855f7')), S('shirt', 'shirt_pink', 'Hot Pink', 200, 1, C('#ff3fa4')), S('shirt', 'shirt_stripes', 'Rugby', 400, 2, P('stripes', '#2563eb', '#f1f5f9')), S('shirt', 'shirt_bee', 'Hornet', 600, 3, P('stripes', '#facc15', '#2f2f36')),
  S('shirt', 'shirt_check', 'Checkered', 800, 4, P('check', '#f1f5f9', '#3b3f48')), S('shirt', 'shirt_camo', 'Camo', 1000, 5, P('camo', '#6b7f4e', '#8a7a52', '#46553a')), S('shirt', 'shirt_flame', 'Flame', 1600, 7, P('fade', '#fde047', '#dc2626')),
  S('shirt', 'shirt_vapor', 'Vaporwave', 1800, 8, P('fade', '#22d3ee', '#ec4899')), S('shirt', 'shirt_gold', 'Gold', 2200, 9, C('#fbbf24')), S('shirt', 'shirt_galaxy', 'Galaxy', 2800, 10, P('stars', '#6d4bd8')), S('shirt', 'shirt_rainbow', 'Rainbow', 3500, 12, P('rainbow', '#ffffff')),

  S('hat', 'hat_sweatband', 'Sweatband'), S('hat', 'hat_cap', 'Blue Cap'), S('hat', 'hat_beanie', 'Beanie', 250, 1), S('hat', 'hat_snapback', 'Snapback', 300, 2), S('hat', 'hat_headset', 'Gamer Headset', 500, 3), S('hat', 'hat_ninja', 'Ninja Mask', 700, 4),
  S('hat', 'hat_tophat', 'Top Hat', 800, 4), S('hat', 'hat_mohawk', 'Neon Mohawk', 1000, 5), S('hat', 'hat_pirate', 'Pirate Captain', 1200, 6), S('hat', 'hat_viking', 'Viking Helm', 1400, 6), S('hat', 'hat_wizard', 'Wizard Hat', 1600, 7), S('hat', 'hat_knight', 'Knight Helm', 2000, 8),
  S('hat', 'hat_astro', 'Astro Helmet', 2200, 9), S('hat', 'hat_halo', 'Halo', 2600, 10), S('hat', 'hat_crown', 'Royal Crown', 3200, 11), S('hat', 'hat_ice', 'Ice Crown', 3600, 12), S('hat', 'hat_samurai', 'Golden Samurai', 4500, 14), S('hat', 'hat_laurel', 'Flame Laurel', 5500, 16),

  S('eyes', 'eyes_shades', 'Shades'), S('eyes', 'eyes_3d', '3D Glasses', 250, 1), S('eyes', 'eyes_patch', 'Eye Patch', 350, 2), S('eyes', 'eyes_goggles', 'Ski Goggles', 600, 3), S('eyes', 'eyes_pixel', 'Pixel Shades', 900, 5),
  S('eyes', 'eyes_star', 'Superstar', 1200, 6), S('eyes', 'eyes_steampunk', 'Steampunk', 1500, 7), S('eyes', 'eyes_visor', 'Cyber Visor', 1900, 8), S('eyes', 'eyes_flame', 'Flame Shades', 3200, 11),

  S('back', 'back_shell', 'Turtle Shell', 500, 3), S('back', 'back_cape', 'Hero Cape', 800, 4), S('back', 'back_swords', 'Foam Swords', 1100, 5), S('back', 'back_boombox', 'Boombox', 1500, 7), S('back', 'back_jetpack', 'Jetpack', 2400, 9),
  S('back', 'back_angel', 'Angel Wings', 3000, 11), S('back', 'back_dragon', 'Dragon Wings', 4000, 13), S('back', 'back_energy', 'Energy Wings', 5500, 16), S('back', 'back_phoenix', 'Phoenix Wings', 7500, 19),

  S('hand', 'hand_shaker', 'Shaker'), S('hand', 'hand_ball', 'Basketball', 250, 1), S('hand', 'hand_dumbbell', 'Dumbbell', 400, 2), S('hand', 'hand_kettlebell', 'Kettlebell', 500, 3), S('hand', 'hand_glove', 'Boxing Glove', 700, 4), S('hand', 'hand_guitar', 'Guitar', 1300, 6),
  S('hand', 'hand_trophy', 'Trophy', 1800, 8), S('hand', 'hand_staff', 'Crystal Staff', 2200, 9), S('hand', 'hand_hammer', 'War Hammer', 2800, 10), S('hand', 'hand_laser', 'Laser Sword', 3800, 13), S('hand', 'hand_bolt', 'Lightning Bolt', 5000, 15),

  S('neck', 'neck_whistle', 'Coach Whistle'), S('neck', 'neck_bandana', 'Bandana', 250, 1), S('neck', 'neck_phones', 'Headphones', 500, 3), S('neck', 'neck_medal', 'Gold Medal', 900, 5), S('neck', 'neck_chain', 'Gold Chain', 1800, 8), S('neck', 'neck_diamond', 'Diamond Drip', 3800, 12),

  S('aura', 'aura_bubbles', 'Bubbles', 600, 3), S('aura', 'aura_snow', 'Snowfall', 800, 4), S('aura', 'aura_confetti', 'Party', 1000, 5), S('aura', 'aura_toxic', 'Toxic Cloud', 1400, 7), S('aura', 'aura_embers', 'Embers', 2000, 8), S('aura', 'aura_stars', 'Star Power', 2600, 10),
  S('aura', 'aura_shadow', 'Dark Energy', 3400, 12), S('aura', 'aura_storm', 'Thunderstorm', 4500, 14), S('aura', 'aura_galaxy', 'Cosmic Orbit', 6000, 17), S('aura', 'aura_inferno', 'Inferno', 9000, 20),

  S('emote', 'emote_hop', 'Hype Hop'), S('emote', 'emote_flex', 'Flex'), S('emote', 'emote_step', 'Side Step', 300, 2), S('emote', 'emote_spin', 'Twister', 600, 3), S('emote', 'emote_robot', 'Glitch Bot', 900, 5), S('emote', 'emote_moonwalk', 'Moon Glide', 1200, 6),
  S('emote', 'emote_stomp', 'Earthquake', 1600, 7), S('emote', 'emote_backflip', 'Backflip', 2000, 8), S('emote', 'emote_cartwheel', 'Cartwheels', 2400, 9), S('emote', 'emote_headspin', 'Headspin', 3200, 11), S('emote', 'emote_giant', 'Mega Mode', 4000, 13), S('emote', 'emote_teleport', 'Teleport', 5500, 16),

  S('pet', 'pet_duck', 'Cool Duck', 700, 3), S('pet', 'pet_cat', 'Tabby', 900, 4), S('pet', 'pet_dog', 'Bulldog', 1200, 6), S('pet', 'pet_panda', 'Panda', 1600, 7), S('pet', 'pet_ghost', 'Boo', 2200, 9), S('pet', 'pet_robot', 'Spotter Bot', 2800, 10), S('pet', 'pet_dragon', 'Dragon', 4800, 14), S('pet', 'pet_phoenix', 'Baby Phoenix', 7000, 18),

  S('bg', 'bg_gym', 'Night Gym'), S('bg', 'bg_beach', 'Sunset Beach', 700, 3), S('bg', 'bg_jungle', 'Jungle Temple', 1000, 5), S('bg', 'bg_city', 'Neon City', 1800, 8), S('bg', 'bg_moon', 'Moon Base', 2800, 10), S('bg', 'bg_volcano', 'Volcano', 3600, 12), S('bg', 'bg_stadium', 'Championship', 5000, 15),
];
export const RARITY = [[0, 'Free', '#9fb0c2'], [1, 'Common', '#b8c4d0'], [500, 'Uncommon', '#5fd35f'], [1200, 'Rare', '#4ea8ff'], [2200, 'Epic', '#c27bff'], [3500, 'Legendary', '#ffa23e'], [6000, 'Mythic', '#ffe04a']];
export const rarity = item => RARITY.filter(r => item.cost >= r[0]).pop();
export const STAGES = [{ level: 1, name: 'Rookie' }, { level: 5, name: 'Athlete' }, { level: 12, name: 'Champion' }];
const FINAL = { model_gorilla: 'Silverback', model_wolf: 'Alpha Wolf', model_shark: 'Great White', model_robot: 'Titan', model_skeleton: 'Bone King', model_ninja: 'Grandmaster' };
export const stageName = (i, model) => i === 2 ? FINAL[model] || FINAL.model_gorilla : STAGES[i].name;

const n0 = n => Math.round(n).toLocaleString('en-US');
// stat is a key in compute().totals
// text = how to earn it, say = what the buddy says when handing it over
export const BADGES = [
  { id: 'bump', name: 'Bump Up', stat: 'bumpDays', tiers: [1, 5, 15, 30, 60], text: n => n > 1 ? `Go up in weight on ${n} different days` : 'Go up in weight on any machine', say: 'More weight than last time. That is how you get strong!' },
  { id: 'flag', name: 'Finisher', stat: 'finishes', tiers: [1, 5, 15, 40, 100], text: n => `Finish every set in a routine${n > 1 ? `, ${n} times` : ''}`, say: 'You did not quit. Every. Single. Set.' },
  { id: 'mountain', name: 'Long Haul', stat: 'longCardio', tiers: [10, 20, 30, 45, 60], text: n => `Go ${n} minutes in one cardio session`, say: 'You kept going when it got boring. Legend.' },
  { id: 'star', name: 'Iron Will', stat: 'longDays', tiers: [1, 5, 15, 40, 80], text: n => `Train 45 minutes or more in a day${n > 1 ? `, ${n} times` : ''}`, say: 'A full session. No shortcuts. I respect that.' },
  { id: 'dumbbell', name: 'Showing Up', stat: 'workouts', tiers: [1, 10, 25, 50, 100], text: n => `Finish ${n0(n)} workout${n > 1 ? 's' : ''}`, say: 'Showing up is the hardest part, and you did it.' },
  { id: 'flame', name: 'On Fire', stat: 'bestStreak', tiers: [2, 4, 8, 16, 30], text: n => `Hit your weekly goal ${n} weeks in a row`, say: 'Week after week. You are on fire!' },
  { id: 'heart', name: 'Big Engine', stat: 'cardioMin', tiers: [30, 120, 300, 750, 1500], text: n => `Do ${n0(n)} minutes of cardio in total`, say: 'Your heart is getting seriously strong.' },
  { id: 'bolt', name: 'Level Breaker', stat: 'bests', tiers: [1, 10, 25, 50, 100], text: n => `Set ${n} new all-time best${n > 1 ? 's' : ''}`, say: 'You just beat the strongest you have ever been!' },
  { id: 'elephant', name: 'Heavy Lifter', stat: 'volume', tiers: [10000, 50000, 150000, 500000, 1000000], text: n => `Lift ${n0(n)} lb in total`, say: 'Add it all up and it is a ridiculous amount of weight.' },
  { id: 'plates', name: 'Set Machine', stat: 'sets', tiers: [50, 250, 750, 1500, 3000], text: n => `Complete ${n0(n)} sets`, say: 'Set after set after set. You are a machine.' },
  { id: 'sneaker', name: 'Road Runner', stat: 'footMi', tiers: [1, 10, 26.2, 50, 100], text: n => `Walk or run ${n} mile${n > 1 ? 's' : ''} in total`, say: 'Look how far those feet have taken you!' },
  { id: 'oar', name: 'Captain', stat: 'rowM', tiers: [1000, 5000, 20000, 42195, 100000], text: n => `Row ${n0(n)} meters in total`, say: 'Aye aye, Captain! That is a lot of rowing.' },
  { id: 'wheel', name: 'Road Warrior', stat: 'rideMi', tiers: [5, 25, 50, 100, 250], text: n => `Ride ${n} miles in total`, say: 'Those wheels have been spinning!' },
  { id: 'stopwatch', name: 'Time Keeper', stat: 'hours', tiers: [5, 20, 50, 100, 200], text: n => `Train for ${n} hours in total`, say: 'Hours in the bank. It all counts.' },
  { id: 'medal', name: 'Double Threat', stat: 'hybrid', tiers: [1, 10, 30, 75], text: n => `Lift and do cardio on the same day${n > 1 ? `, ${n} times` : ''}`, say: 'Weights AND cardio. Nobody can stop you.' },
  { id: 'boot', name: 'Never Skip Leg Day', stat: 'legDays', tiers: [3, 10, 25, 50], text: n => `Train legs on ${n} days`, say: 'Most people skip legs. Not you.' },
  { id: 'compass', name: 'Explorer', stat: 'variety', tiers: [5, 10, 20, 30], text: n => `Try ${n} different exercises`, say: 'Trying new things is how you find your favorites.' },
  { id: 'target', name: 'Goal Getter', stat: 'goalsDone', tiers: [1, 3, 5, 10], text: n => `Reach ${n} goal${n > 1 ? 's' : ''}`, say: 'You called your shot and you hit it.' },
  { id: 'sun', name: 'Early Bird', stat: 'early', tiers: [1, 5, 15], text: n => `Start ${n} workout${n > 1 ? 's' : ''} before 8 AM`, say: 'Training while everyone else is asleep!' },
  { id: 'backpack', name: 'Drip Lord', stat: 'gear', tiers: [1, 5, 15, 30, 60], text: n => `Buy ${n} piece${n > 1 ? 's' : ''} of gear`, say: 'We are looking GOOD.' },
];
export const TIER_NAMES = ['Bronze', 'Silver', 'Gold', 'Platinum', 'Legend'];
export const TIER_XP = [50, 100, 200, 350, 500];

// For "you lifted a ..." comparisons, lightest first
export const HEAVY = [[200, 'a baby elephant'], [400, 'a lion'], [700, 'a grizzly bear'], [1200, 'a grand piano'], [2000, 'a great white shark'], [3000, 'a small car'], [5000, 'a hippo'], [8000, 'a pickup truck'], [12000, 'an elephant'], [25000, 'a school bus'], [60000, 'a humpback whale'], [100000, 'a loaded semi truck'], [300000, 'a blue whale'], [900000, 'a jumbo jet'], [4400000, 'a space shuttle at liftoff']];
