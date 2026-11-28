import * as THREE from 'three';

// ---------- utils ----------
const $ = (s, r = document) => r.querySelector(s);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ramp = (x, a, b) => clamp((x - a) / (b - a), 0, 1);
const smooth = t => t * t * (3 - 2 * t);
const rand = (a, b) => a + Math.random() * (b - a);
const randi = (a, b) => Math.floor(rand(a, b + 1));
const pick = a => a[Math.floor(Math.random() * a.length)];
function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const todayStr = (d = new Date()) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const IS_TOUCH = (window.matchMedia && matchMedia('(pointer:coarse)').matches) || ('ontouchstart' in window && navigator.maxTouchPoints > 0);

// ---------- game data ----------
const PLANTS = {
  carrot:     { ar: 'جزر', en: 'Carrot', far: 'جزرة', fen: 'Carrot', cost: 5, sell: 15, time: 10, lvl: 1, n: 3, regrow: false, rarity: 'common', ripe: 0xf2771a, unripe: 0xd8b27a, seed: 0xc9a36a, regG: 0 },
  tomato:     { ar: 'طماطم', en: 'Tomato', far: 'حبة طماطم', fen: 'Tomato', cost: 10, sell: 30, time: 20, lvl: 1, n: 3, regrow: true, rarity: 'common', ripe: 0xe0301e, unripe: 0x6aa83a, seed: 0xe8d9a0, regG: 0.58 },
  strawberry: { ar: 'فراولة', en: 'Strawberry', far: 'حبة فراولة', fen: 'Strawberry', cost: 20, sell: 60, time: 30, lvl: 2, n: 4, regrow: true, rarity: 'uncommon', ripe: 0xe3123b, unripe: 0xdfeab8, seed: 0xd6c27a, regG: 0.58 },
  cucumber:   { ar: 'خيار', en: 'Cucumber', far: 'خيارة', fen: 'Cucumber', cost: 30, sell: 90, time: 40, lvl: 3, n: 3, regrow: true, rarity: 'uncommon', ripe: 0x3b7a26, unripe: 0xa5d46a, seed: 0xf0e6c8, regG: 0.58 },
  corn:       { ar: 'ذرة', en: 'Corn', far: 'كوز ذرة', fen: 'Corn cob', cost: 40, sell: 120, time: 50, lvl: 4, n: 3, regrow: false, rarity: 'uncommon', ripe: 0xf7c52a, unripe: 0xe6e3a6, seed: 0xf3c53a, regG: 0 },
  watermelon: { ar: 'بطيخ', en: 'Watermelon', far: 'بطيخة', fen: 'Watermelon', cost: 60, sell: 180, time: 60, lvl: 5, n: 2, regrow: false, rarity: 'rare', ripe: 0x2f7d2f, unripe: 0x9ccc65, seed: 0x2b2018, regG: 0 },
  grapes:     { ar: 'عنب', en: 'Grapes', far: 'عنقود عنب', fen: 'Grape bunch', cost: 100, sell: 300, time: 90, lvl: 6, n: 3, regrow: true, rarity: 'rare', ripe: 0x5b1f6e, unripe: 0xa8d46f, seed: 0x7a5230, regG: 0.55 },
  apple:      { ar: 'شجرة تفاح', en: 'Apple Tree', far: 'تفاحة', fen: 'Apple', cost: 150, sell: 450, time: 120, lvl: 7, n: 6, regrow: true, rarity: 'epic', ripe: 0xd42a2a, unripe: 0x9ccc65, seed: 0x5a3a22, regG: 0.55 },
  mango:      { ar: 'شجرة مانجو', en: 'Mango Tree', far: 'مانجو', fen: 'Mango', cost: 250, sell: 750, time: 150, lvl: 8, n: 5, regrow: true, rarity: 'epic', ripe: 0xffa726, unripe: 0x7cb342, seed: 0xe0c9a0, regG: 0.55 },
  dragon:     { ar: 'فاكهة التنين', en: 'Dragon Fruit', far: 'فاكهة التنين', fen: 'Dragon fruit', cost: 500, sell: 1500, time: 180, lvl: 10, n: 3, regrow: true, rarity: 'legendary', ripe: 0xe9216b, unripe: 0x7cb342, seed: 0x111111, regG: 0.55 },
  golden:     { ar: 'التفاح الذهبي', en: 'Golden Apple', far: 'تفاحة ذهبية', fen: 'Golden apple', cost: 1000, sell: 3500, time: 240, lvl: 12, n: 5, regrow: true, rarity: 'mythic', ripe: 0xffc21a, unripe: 0xd9e8a0, seed: 0xffd54f, regG: 0.55 },
};
const PLANT_KEYS = Object.keys(PLANTS);
const MUTS = {
  rainbow: { ar: 'قوس قزح', en: 'Rainbow', mult: 10, chance: 0.008 },
  golden:  { ar: 'ذهبية', en: 'Golden', mult: 5, chance: 0.025 },
  glowing: { ar: 'متوهجة', en: 'Glowing', mult: 4, chance: 0.03 },
  giant:   { ar: 'عملاقة', en: 'Giant', mult: 3, chance: 0.05 },
};
const RARITY = { common: ['عادية', 'Common'], uncommon: ['مميزة', 'Uncommon'], rare: ['نادرة', 'Rare'], epic: ['ملحمية', 'Epic'], legendary: ['أسطورية', 'Legendary'], mythic: ['خرافية', 'Mythic'] };
const UPGRADES = {
  can:    [{ cost: 0 }, { cost: 300 }, { cost: 1200 }],
  basket: [{ cost: 0, cap: 30 }, { cost: 250, cap: 60 }, { cost: 900, cap: 150 }],
  shovel: [{ cost: 0 }, { cost: 200 }],
};
const PETS = {
  chicken: { ar: 'دجاجة', en: 'Chicken', cost: 200, lvl: 2, dar: 'تبيض بيضة كل دقيقة تقريباً (+20 عملة)', den: 'Lays an egg about every minute (+20 coins)' },
  rabbit:  { ar: 'أرنب', en: 'Rabbit', cost: 400, lvl: 3, dar: 'يسرّع نمو كل النباتات 15%', den: 'All plants grow 15% faster' },
  cat:     { ar: 'قطة', en: 'Cat', cost: 600, lvl: 5, dar: 'تزيد فرصة الثمار النادرة 50%', den: '+50% chance of rare fruit mutations' },
  dog:     { ar: 'كلب', en: 'Dog', cost: 800, lvl: 6, dar: 'يحفر ويجد بذوراً مجانية', den: 'Digs up free seeds' },
};
const EXPANSION_PRICES = [120, 300, 600, 1000, 1600, 2500];
const FERT_COST = 15, SPRINKLER_COST = 150, MAX_SPRINKLERS = 6;
const xpNeed = lvl => 50 * lvl;

// ---------- i18n ----------
const STR = {
  ar: {
    title: 'حديقة هاشم', titleSub: "Hashim's Garden", sub: 'ازرع، اسقِ، احصد، وبِع في سوق القرية!', start: 'ابدأ اللعب', loading: 'جارٍ تجهيز الحديقة…',
    shop: 'متجر البذور', market: 'السوق', basket: 'السلة', missions: 'المهام', settings: 'الإعدادات',
    level: 'المستوى', open: 'ادخل', openShop: 'افتح متجر البذور', openMarket: 'افتح السوق',
    seeds: 'البذور', tools: 'الأدوات', pets: 'الحيوانات', land: 'الأرض',
    buy: 'شراء', buy5: '×5', owned: 'لديك', price: 'السعر', grow: 'النمو', sellv: 'البيع', sec: 'ث', lvlReq: 'يُفتح في المستوى {n}',
    shopGreet: 'أهلاً يا هاشم! أنا العم سالم. ماذا تحب أن تزرع اليوم؟', marketGreet: 'مرحباً يا هاشم! أنا الخالة مريم. أشتري منك كل ثمارك الطازجة!',
    sellAll: 'بيع الكل', sell: 'بيع', total: 'المجموع', emptyBasket: 'السلة فارغة. اقطف بعض الثمار أولاً!', capacity: 'سعة السلة',
    yourSeeds: 'بذورك', noSeeds: 'لا توجد بذور. زر متجر البذور!',
    t_basket: 'سلة الحصاد', t_can: 'مرشّة الماء', t_shovel: 'المجرفة', t_fert: 'السماد', t_sprinkler: 'رشاش آلي',
    d_basket: 'اقطف الثمار الناضجة', d_can: 'تسقي النبتة فتنمو أسرع', d_shovel: 'تزيل النبتة غير المرغوبة', d_fert: 'يضاعف سرعة النمو لمدة دقيقة', d_sprinkler: 'يسقي النباتات القريبة تلقائياً',
    upCan: ['مرشّة بلاستيكية', 'مرشّة نحاسية: تسقي 9 أحواض', 'مرشّة ذهبية: سقاية أقوى وأطول'],
    upBasket: ['سلة صغيرة (30)', 'سلة كبيرة (60) وقطف كل الثمار بنقرة', 'عربة حصاد (150)'],
    upShovel: ['مجرفة حديدية', 'مجرفة ذهبية: تُرجع نصف ثمن البذرة'],
    upgrade: 'ترقية', maxed: 'أعلى مستوى', level_s: 'مستوى', fertBag: 'كيس سماد', sprinkler: 'رشاش ماء آلي',
    nextLand: 'توسعة الحديقة', landDesc: 'افتح {n} أحواض زراعة جديدة', plots: 'الأحواض المفتوحة', landFull: 'حديقتك بأكبر حجم! رائع!', expand: 'وسّع',
    forSale: 'أرض للبيع',
    missionsT: 'المهام', achievementsT: 'الإنجازات', dailyT: 'المكافأة اليومية', claim: 'استلم', claimed: 'تم الاستلام', comeBack: 'عد غداً لمكافأة جديدة!', day: 'اليوم {n}',
    m_plant: 'ازرع {n} بذور', m_harvest: 'احصد {n} من {t}', m_sell: 'بِع ثماراً بقيمة {n} عملة', m_water: 'اسقِ النباتات {n} مرات', m_fert: 'استخدم السماد {n} مرات', m_mut: 'احصل على ثمرة نادرة', m_any: 'احصد {n} ثمار',
    reward: 'المكافأة',
    lang: 'اللغة', sfx: 'المؤثرات الصوتية', music: 'الموسيقى', ambient: 'أصوات الطبيعة', quality: 'جودة الرسومات', q_low: 'منخفضة', q_med: 'متوسطة', q_high: 'عالية', reset: 'بدء لعبة جديدة', resetSure: 'متأكد؟ سيُحذف كل التقدم', yes: 'نعم، احذف', no: 'لا',
    controls: 'التحكم',
    help: '<b>الحاسوب:</b> <kbd>W A S D</kbd> أو الأسهم للمشي · اسحب بالفأرة لتدوير الكاميرا · العجلة للتقريب · انقر على التربة أو الثمار للتفاعل · <kbd>مسافة</kbd> أو <kbd>E</kbd> لاستخدام الأداة · <kbd>1-9</kbd> لاختيار الأداة<br><b>اللمس:</b> عصا التحكم للمشي · اسحب بإصبع لتدوير الكاميرا · قرّب بإصبعين · المس التربة أو الثمرة للتفاعل',
    w_clear: 'صافٍ', w_sunny: 'مشمس جداً', w_rain: 'ممطر', w_storm: 'عاصفة رعدية', w_rainbow: 'قوس قزح', night: 'ليل', dayT: 'نهار',
    weatherSunny: 'شمس ساطعة! النباتات تنمو أسرع', weatherRain: 'إنها تمطر! المطر يسقي كل النباتات', weatherStorm: 'عاصفة رعدية! قد تظهر ثمار متوهجة', weatherRainbow: 'ظهر قوس قزح! فرصة لثمار قوس قزح',
    goodJob: 'أحسنت يا هاشم!', grown: 'لقد نمت نبتتك!', harvestTime: 'حان وقت الحصاد!', rareFruit: 'لقد حصلت على ثمرة نادرة!', pro: 'أصبحت مزارعاً محترفاً!',
    levelUp: 'مستوى جديد!', unlockedSeed: 'بذور جديدة في المتجر: {t}', rareUnlock: 'بذرة نادرة جديدة: {t}!',
    noMoney: 'لا تملك عملات كافية', basketFull: 'السلة ممتلئة! اذهب إلى السوق لبيع الثمار', needLevel: 'تحتاج المستوى {n}',
    planted: 'زرعت {t}!', watered: 'سقيت النبتة', fertilized: 'أضفت السماد! النمو أسرع', removed: 'أزلت النبتة', shovelConfirm: 'انقر مرة أخرى لإزالة النبتة', noFert: 'لا يوجد سماد. اشترِ من المتجر', noSprinkler: 'لا يوجد رشاش. اشترِ من المتجر',
    sprinklerPlaced: 'وضعت رشاشاً آلياً!', sprinklerMax: 'وصلت للحد الأقصى من الرشاشات', sprinklerInside: 'ضع الرشاش داخل سور الحديقة',
    pickSeed: 'اختر بذرة من الشريط بالأسفل ثم انقر على التربة', growing: '{t}: {s} ({p}%)', notRipe: 'لم تنضج بعد',
    sold: 'بعت بـ {n} عملة!', bought: 'اشتريت {t}', expanded: 'توسعت حديقتك!', petBought: 'مرحباً بصديقك الجديد: {t}!', egg: 'وجدت بيضة! +20', dogSeed: 'الكلب وجد بذرة {t}!', seedDrop: 'وجدت بذرة نادرة: {t}!',
    missionDone: 'مهمة مكتملة! +{n}', achUnlocked: 'إنجاز جديد: {t}', dailyGot: 'استلمت مكافأة اليوم!',
    st_seed: 'بذرة', st_sprout: 'برعم', st_young: 'نبتة صغيرة', st_grown: 'نبتة كاملة', st_flower: 'مُزهرة', st_fruit: 'ثمار صغيرة', st_ripe: 'ناضجة', ready: 'جاهز!',
    tut1: 'اذهب إلى متجر البذور واشترِ بذور الجزر', tut2: 'اختر البذرة من الشريط بالأسفل وانقر على التربة لتزرع', tut3: 'اسقِ النبتة بالمرشّة لتنمو أسرع', tut4: 'عندما تنضج الثمار انقر عليها لتقطفها', tut5: 'اذهب إلى السوق وبِع ثمارك',
    size_s: 'صغيرة', size_m: 'متوسطة', size_l: 'كبيرة', each: 'للواحدة', perHarvest: 'لكل حصاد', regrows: 'تثمر مرة بعد مرة', once: 'حصاد واحد',
    abilities: 'القدرة', lvlNames: ['مزارع مبتدئ', 'مزارع صغير', 'مزارع نشيط', 'مزارع ماهر', 'مزارع محترف', 'خبير الحديقة', 'بطل المزرعة', 'أسطورة الحقول'],
  },
  en: {
    title: "Hashim's Garden", titleSub: 'حديقة هاشم', sub: 'Plant, water, harvest and sell at the village market!', start: 'Play', loading: 'Preparing the garden…',
    shop: 'Seed Shop', market: 'Market', basket: 'Basket', missions: 'Missions', settings: 'Settings',
    level: 'Level', open: 'Enter', openShop: 'Open Seed Shop', openMarket: 'Open Market',
    seeds: 'Seeds', tools: 'Tools', pets: 'Pets', land: 'Land',
    buy: 'Buy', buy5: '×5', owned: 'Owned', price: 'Price', grow: 'Grows', sellv: 'Sells', sec: 's', lvlReq: 'Unlocks at level {n}',
    shopGreet: "Hi Hashim! I'm Uncle Salem. What would you like to plant today?", marketGreet: "Hello Hashim! I'm Auntie Maryam. I'll buy all your fresh fruit!",
    sellAll: 'Sell all', sell: 'Sell', total: 'Total', emptyBasket: 'Your basket is empty. Pick some fruit first!', capacity: 'Basket space',
    yourSeeds: 'Your seeds', noSeeds: 'No seeds. Visit the Seed Shop!',
    t_basket: 'Harvest basket', t_can: 'Watering can', t_shovel: 'Shovel', t_fert: 'Fertilizer', t_sprinkler: 'Sprinkler',
    d_basket: 'Pick ripe fruit', d_can: 'Water plants so they grow faster', d_shovel: 'Remove unwanted plants', d_fert: 'Doubles growth speed for a minute', d_sprinkler: 'Waters nearby plants automatically',
    upCan: ['Plastic can', 'Copper can: waters 9 beds', 'Golden can: stronger, longer watering'],
    upBasket: ['Small basket (30)', 'Big basket (60) + pick whole plant', 'Harvest cart (150)'],
    upShovel: ['Iron shovel', 'Golden shovel: refunds half the seed price'],
    upgrade: 'Upgrade', maxed: 'Max level', level_s: 'Lv', fertBag: 'Fertilizer bag', sprinkler: 'Sprinkler',
    nextLand: 'Expand garden', landDesc: 'Unlock {n} new garden beds', plots: 'Beds unlocked', landFull: 'Your garden is at full size! Amazing!', expand: 'Expand',
    forSale: 'Land for sale',
    missionsT: 'Missions', achievementsT: 'Achievements', dailyT: 'Daily reward', claim: 'Claim', claimed: 'Claimed', comeBack: 'Come back tomorrow for a new reward!', day: 'Day {n}',
    m_plant: 'Plant {n} seeds', m_harvest: 'Harvest {n} {t}', m_sell: 'Sell fruit worth {n} coins', m_water: 'Water plants {n} times', m_fert: 'Use fertilizer {n} times', m_mut: 'Get a rare mutated fruit', m_any: 'Harvest {n} fruits',
    reward: 'Reward',
    lang: 'Language', sfx: 'Sound effects', music: 'Music', ambient: 'Nature sounds', quality: 'Graphics', q_low: 'Low', q_med: 'Medium', q_high: 'High', reset: 'New game', resetSure: 'Sure? All progress will be deleted', yes: 'Yes, delete', no: 'No',
    controls: 'Controls',
    help: '<b>Computer:</b> <kbd>W A S D</kbd> or arrows to walk · drag the mouse to turn the camera · wheel to zoom · click soil or fruit to interact · <kbd>Space</kbd> or <kbd>E</kbd> to use your tool · <kbd>1-9</kbd> to pick a tool<br><b>Touch:</b> joystick to walk · drag one finger to turn the camera · pinch to zoom · tap soil or fruit to interact',
    w_clear: 'Clear', w_sunny: 'Sunshine', w_rain: 'Rain', w_storm: 'Thunderstorm', w_rainbow: 'Rainbow', night: 'Night', dayT: 'Day',
    weatherSunny: 'Bright sunshine! Plants grow faster', weatherRain: "It's raining! Rain waters every plant", weatherStorm: 'Thunderstorm! Glowing fruit may appear', weatherRainbow: 'A rainbow! Chance of rainbow fruit',
    goodJob: 'Well done, Hashim!', grown: 'Your plant has grown!', harvestTime: 'Time to harvest!', rareFruit: 'You got a rare fruit!', pro: "You're a pro farmer now!",
    levelUp: 'Level up!', unlockedSeed: 'New seeds in the shop: {t}', rareUnlock: 'New rare seed: {t}!',
    noMoney: 'Not enough coins', basketFull: 'Basket full! Go sell at the Market', needLevel: 'Needs level {n}',
    planted: 'Planted {t}!', watered: 'Watered the plant', fertilized: 'Fertilized! Faster growth', removed: 'Plant removed', shovelConfirm: 'Click again to remove the plant', noFert: 'No fertilizer. Buy some at the shop', noSprinkler: 'No sprinklers. Buy one at the shop',
    sprinklerPlaced: 'Sprinkler placed!', sprinklerMax: 'Sprinkler limit reached', sprinklerInside: 'Place the sprinkler inside the garden fence',
    pickSeed: 'Pick a seed from the bar below, then click the soil', growing: '{t}: {s} ({p}%)', notRipe: 'Not ripe yet',
    sold: 'Sold for {n} coins!', bought: 'Bought {t}', expanded: 'Your garden got bigger!', petBought: 'Say hi to your new friend: {t}!', egg: 'Found an egg! +20', dogSeed: 'The dog found a {t} seed!', seedDrop: 'Found a rare seed: {t}!',
    missionDone: 'Mission complete! +{n}', achUnlocked: 'Achievement: {t}', dailyGot: "Today's reward claimed!",
    st_seed: 'Seed', st_sprout: 'Sprout', st_young: 'Young plant', st_grown: 'Grown plant', st_flower: 'Flowering', st_fruit: 'Small fruit', st_ripe: 'Ripe', ready: 'Ready!',
    tut1: 'Go to the Seed Shop and buy carrot seeds', tut2: 'Pick the seed from the bar below and click the soil to plant', tut3: 'Water the plant with the can so it grows faster', tut4: 'When fruit is ripe, click it to pick it', tut5: 'Go to the Market and sell your fruit',
    size_s: 'Small', size_m: 'Medium', size_l: 'Large', each: 'each', perHarvest: 'per harvest', regrows: 'Fruits again and again', once: 'Single harvest',
    abilities: 'Ability', lvlNames: ['Beginner farmer', 'Little farmer', 'Busy farmer', 'Skilled farmer', 'Pro farmer', 'Garden expert', 'Farm hero', 'Field legend'],
  },
};
let LANG = 'ar';
function t(k, v) { let s = (STR[LANG] && STR[LANG][k]) ?? STR.ar[k] ?? k; if (v && typeof s === 'string') for (const x in v) s = s.replace('{' + x + '}', v[x]); return s; }
const pname = k => LANG === 'ar' ? PLANTS[k].ar : PLANTS[k].en;
const fname = k => LANG === 'ar' ? PLANTS[k].far : PLANTS[k].fen;
const mname = k => LANG === 'ar' ? MUTS[k].ar : MUTS[k].en;
const fmt = n => Math.round(n).toLocaleString(LANG === 'ar' ? 'ar-EG' : 'en-US');

// ---------- audio (synthesised, no files) ----------
const Sound = (() => {
  let ctx = null, master, sfxG, musG, ambG, rainG, noiseBuf, musicTimer = null, birdTimer = null, beat = 0;
  const vol = { sfx: 0.8, music: 0.35, ambient: 0.6 };
  let envState = { day: true, rain: 0 };
  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    master = ctx.createGain(); master.gain.value = 0.9; master.connect(ctx.destination);
    sfxG = ctx.createGain(); sfxG.connect(master);
    musG = ctx.createGain(); musG.connect(master);
    ambG = ctx.createGain(); ambG.connect(master);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // rain loop
    const src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1600;
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 350;
    rainG = ctx.createGain(); rainG.gain.value = 0;
    src.connect(lp).connect(hp).connect(rainG).connect(ambG); src.start();
    apply(); startMusic(); birdLoop();
  }
  function apply() { if (!ctx) return; sfxG.gain.value = vol.sfx; musG.gain.value = vol.music * 0.6; ambG.gain.value = vol.ambient; }
  function setVol(k, v) { vol[k] = v; apply(); }
  function tone(f, d, o = {}) {
    if (!ctx) return; const { type = 'sine', v = 0.2, a = 0.006, slide = 0, delay = 0, dest = sfxG } = o;
    const t0 = ctx.currentTime + delay, osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(f, t0); if (slide) osc.frequency.exponentialRampToValueAtTime(slide, t0 + d);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(v, t0 + a); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
    osc.connect(g).connect(dest); osc.start(t0); osc.stop(t0 + d + 0.05);
  }
  function noise(d, o = {}) {
    if (!ctx) return; const { f = 1000, q = 1, type = 'bandpass', v = 0.2, a = 0.01, delay = 0, dest = sfxG, fEnd = 0 } = o;
    const t0 = ctx.currentTime + delay, s = ctx.createBufferSource(); s.buffer = noiseBuf;
    const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.setValueAtTime(f, t0); fl.Q.value = q; if (fEnd) fl.frequency.exponentialRampToValueAtTime(fEnd, t0 + d);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(v, t0 + a); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
    s.connect(fl).connect(g).connect(dest); s.start(t0, Math.random()); s.stop(t0 + d + 0.05);
  }
  const fx = {
    click() { tone(880, 0.06, { type: 'triangle', v: 0.08 }); },
    plant() { noise(0.25, { f: 300, type: 'lowpass', v: 0.35 }); tone(320, 0.18, { slide: 560, v: 0.18, delay: 0.08 }); },
    water() { noise(0.9, { f: 2400, q: 0.8, v: 0.22, a: 0.08, fEnd: 1200 }); noise(0.5, { f: 5000, q: 2, v: 0.05, delay: 0.1 }); },
    harvest() { tone(520, 0.12, { type: 'triangle', slide: 980, v: 0.22 }); tone(1300, 0.1, { v: 0.08, delay: 0.07 }); },
    coin() { tone(988, 0.09, { type: 'square', v: 0.06 }); tone(1319, 0.35, { type: 'square', v: 0.06, delay: 0.08 }); },
    coins() { for (let i = 0; i < 5; i++) { tone(988 + i * 60, 0.08, { type: 'square', v: 0.05, delay: i * 0.07 }); tone(1319 + i * 60, 0.2, { type: 'square', v: 0.05, delay: i * 0.07 + 0.05 }); } },
    rare() { [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, 0.5, { type: 'sine', v: 0.14, delay: i * 0.08 })); noise(1.2, { f: 8000, q: 3, v: 0.05, delay: 0.2 }); },
    levelup() { [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, 0.4, { type: 'triangle', v: 0.16, delay: i * 0.11 })); tone(1047, 0.9, { type: 'sine', v: 0.12, delay: 0.6 }); },
    error() { tone(220, 0.18, { type: 'triangle', v: 0.12, slide: 160 }); },
    dig() { noise(0.3, { f: 500, type: 'lowpass', v: 0.4 }); noise(0.25, { f: 400, type: 'lowpass', v: 0.3, delay: 0.25 }); },
    fert() { noise(0.6, { f: 3500, q: 0.6, v: 0.12, a: 0.05 }); tone(660, 0.3, { slide: 990, v: 0.08, delay: 0.2 }); },
    pop() { tone(700, 0.08, { slide: 1100, v: 0.12 }); },
    ripe() { tone(1047, 0.2, { v: 0.08 }); tone(1568, 0.3, { v: 0.07, delay: 0.1 }); },
    thunder() { noise(3.2, { f: 180, type: 'lowpass', v: 0.7, a: 0.05, dest: ambG }); noise(1.2, { f: 900, type: 'lowpass', v: 0.25, a: 0.01, dest: ambG }); },
    chirp() {
      if (!ctx) return; const base = rand(2600, 3800), n = randi(2, 5);
      for (let i = 0; i < n; i++) tone(base * rand(0.9, 1.1), 0.09, { slide: base * rand(1.2, 1.5), v: 0.05, delay: i * 0.13, dest: ambG });
    },
    cricket() { for (let i = 0; i < 3; i++) tone(4400, 0.04, { type: 'triangle', v: 0.018, delay: i * 0.06, dest: ambG }); },
    cluck() { tone(520, 0.08, { type: 'square', v: 0.04, slide: 380 }); tone(560, 0.1, { type: 'square', v: 0.04, slide: 400, delay: 0.12 }); },
    bark() { noise(0.12, { f: 700, q: 3, v: 0.25 }); tone(300, 0.12, { type: 'sawtooth', v: 0.05, slide: 200 }); },
    meow() { tone(700, 0.45, { type: 'triangle', v: 0.06, slide: 500 }); },
  };
  const NOTES = [261.6, 293.7, 329.6, 392, 440, 523.3, 587.3, 659.3, 784];
  const CHORDS = [[261.6, 329.6, 392], [220, 261.6, 329.6], [174.6, 220, 261.6], [196, 246.9, 293.7]];
  let lastNote = 4;
  function startMusic() {
    if (musicTimer) return;
    musicTimer = setInterval(() => {
      if (!ctx || vol.music <= 0 || ctx.state !== 'running') return;
      const bar = Math.floor(beat / 8) % 4;
      if (beat % 8 === 0) CHORDS[bar].forEach(f => tone(f / 2, 3.2, { type: 'sine', v: 0.05, a: 0.4, dest: musG }));
      if (Math.random() < 0.55) { lastNote = clamp(lastNote + randi(-2, 2), 0, NOTES.length - 1); tone(NOTES[lastNote] * (envState.day ? 1 : 0.5), 0.7, { type: 'triangle', v: 0.07, a: 0.02, dest: musG }); }
      beat++;
    }, 400);
  }
  function birdLoop() {
    clearTimeout(birdTimer);
    birdTimer = setTimeout(() => {
      if (ctx && vol.ambient > 0) { if (envState.day && envState.rain < 0.3) fx.chirp(); else if (!envState.day) fx.cricket(); }
      birdLoop();
    }, envState.day ? rand(2500, 7000) : rand(600, 1800));
  }
  function setEnv(day, rain) { envState.day = day; envState.rain = rain; if (rainG) rainG.gain.value = rain * 0.35; }
  return { init, fx, setVol, vol, setEnv, get ready() { return !!ctx; } };
})();
const sfx = n => { try { Sound.fx[n] && Sound.fx[n](); } catch (e) { } };

// ---------- procedural textures ----------
function canvasTex(w, h, draw, opts = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h);
  const tx = new THREE.CanvasTexture(c); tx.wrapS = tx.wrapT = THREE.RepeatWrapping;
  if (opts.repeat) tx.repeat.set(opts.repeat[0], opts.repeat[1]);
  if (opts.srgb !== false) tx.colorSpace = THREE.SRGBColorSpace;
  tx.anisotropy = 4; return tx;
}
const TEX = {};
function buildTextures() {
  const R = mulberry32(7);
  TEX.grass = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#5b9a35'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 60; i++) { g.fillStyle = `hsla(${90 + R() * 25},${40 + R() * 20}%,${30 + R() * 14}%,0.25)`; g.beginPath(); g.arc(R() * w, R() * h, 20 + R() * 60, 0, 7); g.fill(); }
    for (let i = 0; i < 14000; i++) {
      const x = R() * w, y = R() * h, l = 3 + R() * 7; g.strokeStyle = `hsl(${85 + R() * 30},${45 + R() * 25}%,${28 + R() * 26}%)`; g.lineWidth = 1 + R();
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 3, y - l); g.stroke();
    }
  }, { repeat: [70, 70] });
  TEX.soil = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#6e4a2e'; g.fillRect(0, 0, w, h);
    for (let r = 0; r < 6; r++) { const y = (r + 0.5) * h / 6; const gr = g.createLinearGradient(0, y - 21, 0, y + 21); gr.addColorStop(0, '#5a3a22'); gr.addColorStop(0.5, '#86603d'); gr.addColorStop(1, '#5a3a22'); g.fillStyle = gr; g.fillRect(0, y - 21, w, 42); }
    for (let i = 0; i < 4000; i++) { g.fillStyle = R() < 0.5 ? `rgba(40,24,12,${0.2 + R() * 0.4})` : `rgba(160,120,80,${0.15 + R() * 0.3})`; g.fillRect(R() * w, R() * h, 1 + R() * 2.5, 1 + R() * 2.5); }
    for (let i = 0; i < 40; i++) { g.fillStyle = `hsl(30,${10 + R() * 15}%,${45 + R() * 25}%)`; g.beginPath(); g.ellipse(R() * w, R() * h, 1.5 + R() * 3, 1 + R() * 2, R() * 3, 0, 7); g.fill(); }
  });
  TEX.wood = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#a06c3c'; g.fillRect(0, 0, w, h);
    for (let p = 0; p < 4; p++) { g.fillStyle = `hsl(28,${40 + R() * 15}%,${34 + R() * 10}%)`; g.fillRect(p * 64 + 1, 0, 62, h); }
    for (let i = 0; i < 260; i++) { g.strokeStyle = `rgba(60,35,15,${0.15 + R() * 0.3})`; g.lineWidth = 0.5 + R() * 1.5; const x = R() * w; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + (R() - 0.5) * 8, h / 3, x + (R() - 0.5) * 8, 2 * h / 3, x + (R() - 0.5) * 6, h); g.stroke(); }
    for (let p = 0; p <= 4; p++) { g.fillStyle = 'rgba(40,20,5,0.6)'; g.fillRect(p * 64 - 1, 0, 2, h); }
    for (let i = 0; i < 6; i++) { g.fillStyle = 'rgba(50,28,10,0.5)'; g.beginPath(); g.ellipse(R() * w, R() * h, 3 + R() * 4, 6 + R() * 6, 0, 0, 7); g.fill(); }
  });
  TEX.path = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#b89462'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 3000; i++) { g.fillStyle = R() < 0.5 ? `rgba(110,80,45,${0.2 + R() * 0.3})` : `rgba(225,200,160,${0.2 + R() * 0.3})`; g.fillRect(R() * w, R() * h, 1 + R() * 3, 1 + R() * 3); }
    for (let i = 0; i < 70; i++) { g.fillStyle = `hsl(35,${8 + R() * 12}%,${55 + R() * 25}%)`; g.beginPath(); g.ellipse(R() * w, R() * h, 2 + R() * 5, 2 + R() * 4, R() * 3, 0, 7); g.fill(); }
  }, { repeat: [1, 6] });
  TEX.straw = canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#e6c56b'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 6) for (let x = 0; x < w; x += 6) { g.fillStyle = ((x + y) / 6) % 2 ? '#d4ad4e' : '#f0d88a'; g.fillRect(x, y, 6, 6); }
  });
  TEX.hay = canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#d9b44a'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 500; i++) { g.strokeStyle = `hsl(${40 + R() * 12},${50 + R() * 20}%,${45 + R() * 25}%)`; g.beginPath(); const x = R() * w, y = R() * h; g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 30, y + (R() - 0.5) * 6); g.stroke(); }
  });
  TEX.leafRound = leafCardTex(['#3f8f2f', '#4fa33a', '#2f7a28', '#5db146', '#367f2c'], 1.0, 18);
  TEX.leafLong = leafCardTex(['#2f6e25', '#3b7f2c', '#275f20', '#4a8f36'], 2.2, 20);
  TEX.leafGold = leafCardTex(['#b9c936', '#d4d64a', '#9fb52e', '#e6d35a', '#c2c840'], 1.1, 18);
  TEX.leafPine = leafCardTex(['#24592a', '#2d6a32', '#1d4d24'], 3, 26);
  TEX.berrySeeds = canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
    for (let y = 6; y < h - 4; y += 11) for (let x = (y / 11 % 2) * 6; x < w; x += 12) { g.fillStyle = '#f2df7a'; g.beginPath(); g.ellipse(x, y, 1.6, 2.6, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(120,0,0,0.25)'; g.beginPath(); g.arc(x, y + 2, 2.5, 0, 7); g.fill(); }
  });
  TEX.melon = canvasTex(256, 128, (g, w, h) => {
    g.fillStyle = '#d8ecc0'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 16; i++) { const x0 = i * w / 16; g.fillStyle = '#3e5a2c'; g.beginPath(); g.moveTo(x0, 0); for (let y = 0; y <= h; y += 4) g.lineTo(x0 + 5 + Math.sin(y * 0.25 + i) * 3, y); for (let y = h; y >= 0; y -= 4) g.lineTo(x0 + 11 + Math.sin(y * 0.25 + i) * 3, y); g.fill(); }
  });
  TEX.cucumber = canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 16; i++) { g.fillStyle = 'rgba(210,235,170,0.8)'; g.fillRect(i * 8, 0, 3, h); }
    for (let i = 0; i < 160; i++) { g.fillStyle = 'rgba(230,240,200,0.9)'; g.beginPath(); g.arc(R() * w, R() * h, 1 + R() * 1.5, 0, 7); g.fill(); }
  });
  TEX.kernels = canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#b08a20'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 8) for (let x = 0; x < w; x += 8) { const gr = g.createRadialGradient(x + 3, y + 3, 1, x + 4, y + 4, 5); gr.addColorStop(0, '#fff'); gr.addColorStop(1, '#e7e0c0'); g.fillStyle = gr; g.beginPath(); g.ellipse(x + 4, y + 4, 3.6, 3.4, 0, 0, 7); g.fill(); }
  });
  TEX.glow = canvasTex(64, 64, (g, w, h) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(255,255,255,0.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  TEX.sparkle = canvasTex(64, 64, (g, w, h) => {
    g.translate(32, 32); const gr = g.createRadialGradient(0, 0, 0, 0, 0, 30); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr;
    g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = i % 2 ? 7 : 30; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.fill();
  });
}
function leafCardTex(cols, elong, count) {
  const R = mulberry32(count * 31 + Math.round(elong * 10));
  return canvasTex(256, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    for (let i = 0; i < count; i++) {
      const x = 40 + R() * 176, y = 40 + R() * 176, s = 26 + R() * 18, a = R() * Math.PI * 2;
      g.save(); g.translate(x, y); g.rotate(a);
      const L = s * Math.sqrt(elong), W = s / Math.sqrt(elong) * 0.55;
      const c = cols[Math.floor(R() * cols.length)];
      const gr = g.createLinearGradient(-W, 0, W, 0); gr.addColorStop(0, shade(c, -0.18)); gr.addColorStop(0.5, shade(c, 0.12)); gr.addColorStop(1, shade(c, -0.1));
      g.fillStyle = gr; g.beginPath(); g.moveTo(0, -L); g.quadraticCurveTo(W * 1.3, -L * 0.2, 0, L); g.quadraticCurveTo(-W * 1.3, -L * 0.2, 0, -L); g.fill();
      g.strokeStyle = shade(c, 0.35); g.lineWidth = 1.2; g.beginPath(); g.moveTo(0, -L * 0.9); g.lineTo(0, L); g.stroke();
      g.lineWidth = 0.6; for (let k = -3; k <= 3; k++) { g.beginPath(); g.moveTo(0, k * L / 4.5); g.lineTo(W * 0.8, k * L / 4.5 - L * 0.12); g.moveTo(0, k * L / 4.5); g.lineTo(-W * 0.8, k * L / 4.5 - L * 0.12); g.stroke(); }
      g.restore();
    }
  });
}
function shade(hex, p) { const c = new THREE.Color(hex); const hsl = {}; c.getHSL(hsl); c.setHSL(hsl.h, hsl.s, clamp(hsl.l + p * 0.5, 0, 1)); return '#' + c.getHexString(); }
function textTex(lines, opts = {}) {
  const { w = 512, h = 256, bg = '#8b5a2b', fg = '#fff', border = '#5e3a17', font = '"Baloo Bhaijaan 2", Tahoma, sans-serif', sizes = [96, 52] } = opts;
  return canvasTex(w, h, (g) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    if (opts.wood) { g.globalAlpha = 0.35; g.drawImage(TEX.wood.image, 0, 0, w, h); g.globalAlpha = 1; }
    g.strokeStyle = border; g.lineWidth = 16; g.strokeRect(8, 8, w - 16, h - 16);
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
    const n = lines.length; lines.forEach((l, i) => { g.font = `800 ${sizes[i] || sizes[sizes.length - 1]}px ${font}`; g.shadowColor = 'rgba(0,0,0,0.4)'; g.shadowOffsetY = 4; g.fillText(l, w / 2, h * (i + 1) / (n + 1) + (i === 0 && n > 1 ? 8 : 0)); });
  });
}
