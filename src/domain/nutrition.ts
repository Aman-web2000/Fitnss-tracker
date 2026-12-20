/**
 * Food and activity catalogs for the free-text diary (separate from the
 * meal-plan FOODS table, which is pinned by the parity test).
 *
 * Food values are approximate per serving, home-style Indian cooking, based on
 * IFCT 2017 and common label values. `g` is grams (or ml) in one serving;
 * `pc` is grams per piece when a serving is not a single piece; `d` is the
 * quantity assumed when none is written.
 */

export type Unit =
  | "katori" | "plate" | "glass" | "cup" | "piece" | "slice" | "scoop" | "tsp" | "tbsp"
  | "g" | "kg" | "ml" | "l" | "handful" | "packet" | "serving" | "bottle" | "can" | "peg" | "egg";

export interface Food {
  n: string;
  a: string[];
  s: Unit;
  g: number;
  p: number;
  c: number;
  f: number;
  fb: number;
  k: number;
  pc?: number;
  d?: number;
}

/** Grams (ml) in one of each unit, used when the unit differs from the food's own serving. */
export const UNIT_G: Record<Unit, number> = {
  katori: 150, plate: 300, glass: 250, cup: 150, piece: 50, slice: 25, scoop: 30, tsp: 5, tbsp: 15,
  g: 1, kg: 1000, ml: 1, l: 1000, handful: 30, packet: 50, serving: 100, bottle: 500, can: 330, peg: 30, egg: 50,
};

/** Words people write for each unit. */
export const UNIT_WORDS: Record<string, Unit> = {
  katori: "katori", katoris: "katori", katora: "katori", bowl: "katori", bowls: "katori", vati: "katori",
  plate: "plate", plates: "plate", glass: "glass", glasses: "glass", cup: "cup", cups: "cup", mug: "cup",
  piece: "piece", pieces: "piece", pc: "piece", pcs: "piece", nos: "piece",
  slice: "slice", slices: "slice", scoop: "scoop", scoops: "scoop",
  tsp: "tsp", teaspoon: "tsp", teaspoons: "tsp", spoon: "tsp", spoons: "tsp", chammach: "tsp",
  tbsp: "tbsp", tablespoon: "tbsp", tablespoons: "tbsp",
  g: "g", gm: "g", gms: "g", gram: "g", grams: "g", gr: "g", kg: "kg", ml: "ml", l: "l", litre: "l", liter: "l", litres: "l",
  handful: "handful", handfuls: "handful", mutthi: "handful", packet: "packet", packets: "packet", pack: "packet",
  serving: "serving", servings: "serving", portion: "serving", portions: "serving",
  bottle: "bottle", bottles: "bottle", can: "can", cans: "can", peg: "peg", pegs: "peg",
};

const F = (n: string, a: string, s: Unit, g: number, p: number, c: number, f: number, fb: number, k: number, extra: Partial<Food> = {}): Food => ({
  n,
  a: a ? a.split("|") : [],
  s,
  g,
  p,
  c,
  f,
  fb,
  k,
  ...extra,
});

export const NUTRI: Record<string, Food> = {
  // ---- breads
  roti: F("Roti", "chapati|chapatti|phulka|fulka|rotli|wheat roti", "piece", 40, 3.5, 21, 0.5, 3, 100),
  paratha: F("Plain paratha", "parantha|parotha|plain paratha|tawa paratha", "piece", 60, 5, 30, 8, 4, 210),
  alooparatha: F("Aloo paratha", "aloo parantha|alu paratha|aloo paratha|potato paratha", "piece", 120, 6, 40, 10, 4, 280),
  gobiparatha: F("Gobi paratha", "gobhi paratha|gobi paratha|mooli paratha|methi paratha", "piece", 110, 6, 36, 9, 4, 250),
  paneerparatha: F("Paneer paratha", "paneer parantha|paneer paratha", "piece", 120, 11, 35, 12, 3, 300),
  parotta: F("Kerala parotta", "porotta|kerala parotta|malabar parotta|lachha paratha", "piece", 80, 5, 38, 10, 1.5, 260),
  puri: F("Puri", "poori|puris|pooris", "piece", 25, 1.5, 10, 5, 1, 90),
  naan: F("Naan", "nan|plain naan", "piece", 90, 8, 45, 6, 2, 260),
  butternaan: F("Butter naan", "butter naan|garlic naan", "piece", 95, 8, 45, 12, 2, 315),
  tandooriroti: F("Tandoori roti", "tandoori roti|tandoori rotti", "piece", 60, 5, 30, 1, 4, 150),
  missiroti: F("Missi roti", "missi roti", "piece", 60, 6, 25, 4, 4, 160),
  makkiroti: F("Makki roti", "makki roti|makki di roti|makke ki roti|makki ki roti", "piece", 60, 3, 28, 4, 3, 160),
  bajraroti: F("Bajra roti", "bajra roti|bajra rotla|bajre ki roti", "piece", 50, 3, 24, 2, 3, 130),
  jowarroti: F("Jowar roti", "jowar roti|jowar bhakri|bhakri", "piece", 50, 3, 25, 1, 3, 120),
  thepla: F("Thepla", "theplas|methi thepla", "piece", 40, 3, 17, 4, 2, 120),
  bhatura: F("Bhatura", "bhature|bhaturas", "piece", 80, 6, 40, 14, 2, 310),
  kulcha: F("Kulcha", "amritsari kulcha|kulche", "piece", 90, 6, 40, 5, 2, 230),
  bread: F("White bread", "white bread|bread|toast|sandwich bread", "slice", 25, 2, 13, 1, 0.6, 67),
  brownbread: F("Brown bread", "brown bread|wheat bread|multigrain bread|atta bread", "slice", 25, 3.5, 13, 1, 2, 75),
  pav: F("Pav", "pao|bun|ladi pav", "piece", 40, 3, 20, 1.5, 1, 110),

  eggparatha: F("Egg paratha", "egg paratha|anda paratha|egg parantha|anda parantha|mughlai paratha", "piece", 130, 12, 32, 14, 3, 300),
  // ---- rice
  rice: F("Rice", "chawal|plain rice|steamed rice|white rice|boiled rice|basmati rice|cooked rice", "katori", 150, 4, 42, 0.5, 0.6, 195),
  jeerarice: F("Jeera rice", "jeera rice|zeera rice", "katori", 150, 4, 42, 4, 0.8, 220),
  brownrice: F("Brown rice", "brown rice", "katori", 150, 4, 35, 1.5, 2.5, 170),
  pulao: F("Veg pulao", "pulav|pilaf|veg pulao|veg pulav|matar pulao", "katori", 150, 4, 35, 6, 2, 215),
  vegbiryani: F("Veg biryani", "veg biryani|veg biriyani|vegetable biryani", "plate", 250, 7, 50, 12, 3, 340),
  biryani: F("Chicken biryani", "biryani|biriyani|chicken biryani|chicken biriyani", "plate", 300, 22, 55, 15, 2, 450),
  muttonbiryani: F("Mutton biryani", "mutton biryani|mutton biriyani", "plate", 300, 24, 55, 20, 2, 500),
  eggbiryani: F("Egg biryani", "egg biryani|anda biryani", "plate", 300, 15, 55, 13, 2, 400),
  khichdi: F("Khichdi", "khichri|khichadi|kichdi|dal khichdi", "katori", 200, 7, 32, 4, 3, 190),
  curdrice: F("Curd rice", "curd rice|dahi chawal|thayir sadam|dahi rice", "katori", 200, 6, 35, 5, 1, 210),
  lemonrice: F("Lemon rice", "lemon rice|chitranna|tamarind rice|puliyogare", "katori", 150, 4, 40, 6, 1, 230),
  friedrice: F("Fried rice", "fried rice|veg fried rice|egg fried rice", "plate", 250, 7, 55, 10, 2, 340),

  // ---- dals and veg curries (1 katori = 150 g)
  dal: F("Dal", "daal|dhal|dhaal|toor dal|arhar dal|moong dal|masoor dal|yellow dal|plain dal|lentils|lentil", "katori", 150, 7, 18, 0.5, 4, 105),
  daltadka: F("Dal tadka", "dal tadka|dal fry|tadka dal|daal fry|daal tadka", "katori", 150, 7, 18, 5, 4, 150),
  dalmakhani: F("Dal makhani", "dal makhani|daal makhani|maa ki dal|kali dal", "katori", 150, 9, 20, 12, 6, 230),
  chanadal: F("Chana dal", "chana dal|chana daal", "katori", 150, 9, 22, 4, 6, 160),
  rajma: F("Rajma", "rajmah|kidney beans|rajma curry|rajma masala", "katori", 150, 9, 24, 4, 7, 170),
  chole: F("Chole", "chhole|chana masala|chickpea curry|chana|kabuli chana|chickpeas|chole masala", "katori", 150, 9, 27, 6, 8, 200),
  sambar: F("Sambar", "sambhar", "katori", 150, 4, 13, 2.5, 3, 90),
  rasam: F("Rasam", "saaru", "katori", 150, 1, 6, 1, 1, 40),
  kadhi: F("Kadhi", "kadi|kadhi pakora|kadhi chawal", "katori", 150, 5, 10, 6, 1, 120),
  sabzi: F("Mixed veg sabzi", "sabji|sabjee|subzi|sabzee|subji|mix veg|mixed veg|veg curry|vegetable|vegetables|sukhi sabzi|veggies|cabbage|patta gobi|beans|karela|tinda|parwal|capsicum", "katori", 150, 2.5, 10, 4, 3, 85),
  lightveg: F("Lauki / tori sabzi", "lauki|ghiya|bottle gourd|tori|turai|tauri|pumpkin|kaddu|petha", "katori", 150, 1.5, 7, 3, 2, 60),
  aloogobi: F("Aloo gobi", "aloo gobi|aloo gobhi|alu gobi|gobi|gobhi|cauliflower", "katori", 150, 3, 15, 6, 3, 125),
  aloo: F("Aloo sabzi", "aloo sabzi|aloo sabji|potato sabzi|aloo ki sabzi|jeera aloo|aloo jeera|aloo fry|aloo|alu|potato|potatoes|dum aloo", "katori", 150, 2.5, 22, 6, 2.5, 150),
  aloomatar: F("Aloo matar", "aloo matar|alu matar|aloo mutter|matar|peas", "katori", 150, 4, 20, 6, 4, 150),
  bhindi: F("Bhindi", "bhindi masala|bhindi fry|okra|lady finger|ladyfinger", "katori", 150, 2.5, 9, 7, 4, 105),
  baingan: F("Baingan bharta", "baingan bharta|bharta|baingan|brinjal|eggplant|vangi", "katori", 150, 2.5, 10, 7, 4, 110),
  saag: F("Sarson ka saag", "sarson ka saag|saag|sarson|palak|spinach|methi", "katori", 150, 4, 8, 8, 4, 120),
  mushroom: F("Mushroom masala", "mushroom|mushrooms|mushroom masala|mushroom curry", "katori", 150, 4, 8, 8, 2, 120),
  soyacurry: F("Soya chunks curry", "soya chunks|soya|soyabean|nutrela|meal maker|soya curry", "katori", 150, 16, 12, 5, 4, 160),
  palakpaneer: F("Palak paneer", "palak paneer|saag paneer", "katori", 150, 11, 8, 16, 3, 220),
  paneermasala: F("Paneer butter masala", "paneer butter masala|paneer makhani|butter paneer|shahi paneer|paneer curry|paneer masala", "katori", 150, 12, 10, 22, 2, 290),
  matarpaneer: F("Matar paneer", "matar paneer|mutter paneer", "katori", 150, 10, 12, 14, 4, 220),
  kadaipaneer: F("Kadai paneer", "kadai paneer|karahi paneer|chilli paneer", "katori", 150, 12, 9, 18, 2, 250),
  paneerbhurji: F("Paneer bhurji", "paneer bhurji|paneer ki bhurji", "katori", 100, 14, 5, 17, 1, 230),
  eggcurry: F("Egg curry", "egg curry|anda curry|egg masala", "katori", 150, 13, 6, 15, 1, 210),
  chickencurry: F("Chicken curry", "chicken curry|chicken masala|murgh curry|chicken gravy|kadai chicken|chicken korma", "katori", 150, 22, 6, 12, 1, 220),
  butterchicken: F("Butter chicken", "butter chicken|murgh makhani|chicken makhani|chicken tikka masala", "katori", 150, 20, 8, 20, 1, 290),
  chickentikka: F("Chicken tikka", "chicken tikka|chicken tika|tikka|malai tikka|chicken kebab|seekh kebab|kebab|kabab", "serving", 150, 36, 4, 10, 0, 250, { pc: 25 }),
  tandoorichicken: F("Tandoori chicken", "tandoori chicken|tandoori", "serving", 200, 40, 3, 14, 0, 300),
  chicken: F("Chicken breast", "chicken breast|grilled chicken|boiled chicken|chicken|roast chicken|murgh|murga|murg|murgi|chicken leg|chicken thigh", "g", 100, 31, 0, 3.6, 0, 165, { d: 100 }),
  mutton: F("Mutton curry", "mutton curry|mutton|gosht|rogan josh|lamb curry|lamb", "katori", 150, 20, 5, 18, 1, 260),
  keema: F("Keema", "kheema|mutton keema|chicken keema|keema matar", "katori", 150, 20, 6, 16, 2, 250),
  fishcurry: F("Fish curry", "fish curry|machli|machhli|machhi|macchi|macchli|macher jhol|fish|machli curry", "katori", 150, 18, 5, 10, 1, 180),
  fishfry: F("Fish fry", "fish fry|fried fish|fish tawa fry", "piece", 100, 20, 8, 12, 0.5, 220),

  prawns: F("Prawn curry", "prawn|prawns|prawn curry|jhinga|jhinga curry|shrimp|shrimps|prawn masala", "katori", 150, 20, 6, 10, 1, 200),
  chillichicken: F("Chilli chicken", "chilli chicken|chili chicken|chicken 65|dragon chicken|chicken manchurian|chicken lollipop|chicken lollipops", "serving", 150, 25, 12, 18, 1, 310),
  lobia: F("Lobia curry", "lobia|lobhia|chawli|black eyed peas|rongi", "katori", 150, 8, 22, 5, 6, 165),
  malaikofta: F("Malai kofta", "malai kofta|kofta|kofta curry|lauki kofta", "katori", 150, 7, 18, 25, 2, 320),
  // ---- eggs and dairy
  egg: F("Egg", "eggs|boiled egg|boiled eggs|anda|ande|ubla anda|ubla hua anda|ubale ande|anda fry|egg fry|desi anda|whole egg|whole eggs|poached egg|fried egg|half fry", "piece", 50, 6, 0.5, 5, 0, 70),
  eggwhite: F("Egg white", "egg white|egg whites", "piece", 33, 3.6, 0.2, 0, 0, 17),
  omelette: F("Egg omelette", "omelet|masala omelette|amlet|omlet|egg omelette|egg omelet|omelettes", "egg", 60, 6, 1, 7.5, 0.3, 95, { d: 2 }),
  eggbhurji: F("Egg bhurji", "egg bhurji|anda bhurji|bhurji|ande ki bhurji|scrambled egg|scrambled eggs|egg scramble", "egg", 60, 6, 1, 7.5, 0.3, 95, { d: 2 }),
  breadomelette: F("Bread omelette", "bread omelette|bread omelet|bread anda", "serving", 160, 15, 28, 14, 1.5, 300),
  milk: F("Milk (toned)", "doodh|toned milk|milk", "glass", 250, 8, 12, 7.5, 0, 148),
  fullmilk: F("Full cream milk", "full cream milk|full fat milk|whole milk|buffalo milk", "glass", 250, 8, 12, 15, 0, 215),
  skimmilk: F("Skimmed milk", "skim milk|skimmed milk|double toned milk|low fat milk", "glass", 250, 8.5, 12, 1.5, 0, 95),
  curd: F("Curd", "dahi|yogurt|yoghurt|plain curd|curds", "katori", 150, 5, 7, 4.5, 0, 90),
  greekyogurt: F("Greek yogurt", "greek yogurt|greek yoghurt|hung curd", "katori", 150, 15, 6, 3, 0, 110),
  raita: F("Raita", "boondi raita|cucumber raita|veg raita", "katori", 150, 4, 8, 4, 1, 85),
  lassi: F("Lassi", "sweet lassi|mango lassi|lassi", "glass", 250, 8, 35, 6, 0, 230),
  chaas: F("Chaas", "chhach|chaach|buttermilk|mattha|masala chaas", "glass", 250, 3, 5, 1.5, 0, 45),
  paneer: F("Paneer", "cottage cheese|raw paneer", "g", 100, 18, 3, 20, 0, 265, { pc: 25, d: 100 }),
  paneertikka: F("Paneer tikka", "paneer tikka|paneer tika", "serving", 150, 25, 8, 25, 2, 360, { pc: 25 }),
  tofu: F("Tofu", "tofu", "g", 100, 8, 2, 4.8, 0.3, 76, { d: 100 }),
  cheese: F("Cheese slice", "cheese|cheese slice|cheese slices", "slice", 20, 4, 1, 5, 0, 65),
  butter: F("Butter", "makhan|amul butter", "tsp", 5, 0, 0, 4, 0, 36),
  ghee: F("Ghee", "desi ghee", "tsp", 5, 0, 0, 5, 0, 45),
  oil: F("Oil", "tel|olive oil|mustard oil|cooking oil", "tsp", 5, 0, 0, 5, 0, 45),

  // ---- breakfast
  poha: F("Poha", "pohe|kanda poha|aval|chivda poha", "plate", 150, 5, 42, 7, 2.5, 250),
  upma: F("Upma", "uppittu|rava upma|suji upma|sooji upma", "plate", 180, 6, 38, 9, 3, 255),
  idli: F("Idli", "idly|idlis|idlies|rava idli|rawa idli", "piece", 40, 2, 12, 0.2, 0.6, 58),
  dosa: F("Plain dosa", "dosai|plain dosa|sada dosa|dosas", "piece", 80, 3.5, 28, 5, 1, 170),
  masaladosa: F("Masala dosa", "masala dosa|masala dosai", "piece", 180, 6, 50, 12, 3, 340),
  ravadosa: F("Rava dosa", "rava dosa|onion dosa|set dosa|neer dosa", "piece", 100, 4, 30, 8, 1, 210),
  uttapam: F("Uttapam", "uthappam|uttappa|uttapa", "piece", 120, 6, 35, 6, 2, 220),
  vada: F("Vada", "medu vada|vadai|wada|vadas|sambar vada", "piece", 50, 4, 15, 8, 2, 150),
  vadapav: F("Vada pav", "vada pav|wada pav|vadapav", "piece", 130, 6, 40, 12, 2, 290),
  chilla: F("Besan chilla", "cheela|chilla|besan cheela|besan chilla|moong chilla|moong dal chilla", "piece", 70, 7, 13, 5, 3, 125),
  dhokla: F("Dhokla", "khaman|khaman dhokla|dhoklas", "piece", 30, 2, 6, 1.5, 0.5, 45),
  oats: F("Oats", "oatmeal|porridge|rolled oats|oats porridge|masala oats|daliya|dalia", "serving", 40, 5, 27, 3, 4, 150),
  proteinoats: F("Protein oats", "protein oats|protein oatmeal|oats with whey|overnight oats", "serving", 450, 37, 46, 11, 5, 430),
  muesli: F("Muesli", "granola|muesli", "katori", 50, 5, 33, 4, 4, 190),
  cornflakes: F("Cornflakes", "corn flakes|cornflakes|cereal|chocos", "katori", 30, 2, 25, 0.3, 1, 110),
  sandwich: F("Veg sandwich", "sandwich|veg sandwich|grilled sandwich|bombay sandwich|paneer sandwich|cheese sandwich", "piece", 150, 6, 30, 8, 3, 220),
  eggsandwich: F("Egg sandwich", "egg sandwich|anda sandwich", "piece", 160, 14, 28, 10, 2, 260),
  peanutbutter: F("Peanut butter", "peanut butter|pb", "tbsp", 16, 4, 3, 8, 1, 95),
  jam: F("Jam", "jam|fruit jam", "tbsp", 20, 0, 13, 0, 0.2, 55),
  noodles: F("Instant noodles", "maggi|instant noodles|noodles|yippee", "packet", 70, 6, 45, 14, 2, 330),
  chowmein: F("Chowmein", "chow mein|hakka noodles|chowmin|chowmein", "plate", 200, 8, 45, 12, 3, 320),

  // ---- snacks and street food
  samosa: F("Samosa", "samosas|samose|samosaa", "piece", 80, 4, 28, 17, 2, 270),
  kachori: F("Kachori", "kachoris|kachauri", "piece", 60, 4, 25, 14, 2, 240),
  pakora: F("Pakora", "pakoda|pakode|pakore|pakodas|pakoras|bhajji|bhaji|bhajiya|bhajiyas|pakodi", "plate", 100, 6, 25, 16, 3, 260, { pc: 20 }),
  bhel: F("Bhel puri", "bhel|bhelpuri|bhel puri|sev puri|jhalmuri", "plate", 150, 5, 35, 8, 3, 230),
  panipuri: F("Pani puri", "golgappa|golgappe|gol gappe|puchka|panipuri|pani puri|gupchup", "plate", 150, 4, 35, 8, 2, 230, { pc: 25 }),
  pavbhaji: F("Pav bhaji", "pav bhaji|pao bhaji", "plate", 350, 11, 60, 18, 7, 450),
  cholebhature: F("Chole bhature", "chole bhature|chhole bhature|chole bhatura", "plate", 400, 18, 95, 35, 12, 780),
  dahivada: F("Dahi vada", "dahi vada|dahi bhalla|dahi bhalle|dahi wada", "plate", 200, 8, 30, 9, 2, 240),
  tikki: F("Aloo tikki", "aloo tikki|tikki|tikkis|cutlet|cutlets", "piece", 60, 2, 20, 7, 2, 150),
  momos: F("Momos", "momo|dumplings|veg momos|chicken momos", "plate", 180, 12, 40, 8, 2, 280, { pc: 30 }),
  namkeen: F("Namkeen", "bhujia|mixture|chivda|namkeen|aloo bhujia|sev", "katori", 30, 4, 13, 11, 2, 165),
  biscuit: F("Biscuit", "biscuits|cookie|cookies|parle g|marie|digestive", "piece", 8, 0.6, 5.5, 1.6, 0.2, 38),
  rusk: F("Rusk", "rusks|toast rusk", "piece", 10, 1.2, 7, 0.8, 0.3, 40),
  chips: F("Chips", "potato chips|lays|wafers|kurkure", "packet", 50, 3, 26, 17, 2, 270),
  makhana: F("Makhana", "fox nuts|lotus seeds|phool makhana|roasted makhana", "katori", 25, 2.5, 19, 0.2, 2, 90),
  roastedchana: F("Roasted chana", "bhuna chana|roasted chana|roasted chickpeas|bhune chane|chana jor", "katori", 30, 6, 18, 1.5, 5, 110),
  sprouts: F("Sprouts", "moong sprouts|sprout salad|ankurit|sprouted moong|sprout", "katori", 100, 7, 15, 0.5, 4, 95),
  peanuts: F("Peanuts", "moongfali|mungfali|groundnuts|peanut|groundnut|moongphali", "handful", 30, 7.5, 5, 15, 2.5, 170),
  almonds: F("Almonds", "badam|almond", "handful", 20, 4.2, 4, 10, 2.5, 115, { pc: 1.2 }),
  cashews: F("Cashews", "kaju|cashew|cashew nuts", "handful", 20, 3.5, 6, 9, 0.7, 110, { pc: 1.5 }),
  walnuts: F("Walnuts", "akhrot|walnut", "handful", 20, 3, 3, 13, 1.4, 130, { pc: 4 }),
  nuts: F("Mixed nuts", "dry fruits|dry fruit|nuts|mixed nuts|trail mix", "handful", 30, 6, 6, 15, 2.5, 180),
  dates: F("Dates", "khajur|date|khajoor", "piece", 8, 0.2, 6, 0, 0.6, 23),

  khandvi: F("Khandvi", "khandvi|khandavi", "plate", 100, 6, 15, 7, 1.5, 150),
  misalpav: F("Misal pav", "misal|misal pav|misal pao", "plate", 300, 15, 60, 18, 9, 460),
  breadpakora: F("Bread pakora", "bread pakora|bread pakoda|bread pakode", "piece", 80, 5, 25, 12, 1.5, 230),
  manchurian: F("Veg manchurian", "manchurian|veg manchurian|gobi manchurian|gobhi manchurian", "plate", 200, 6, 30, 16, 3, 290),
  chaat: F("Papdi chaat", "chaat|papdi chaat|aloo chaat|samosa chaat|dahi puri|raj kachori", "plate", 200, 7, 40, 12, 4, 300),
  appam: F("Appam", "appams|palappam", "piece", 50, 1.5, 20, 1.5, 0.5, 100),
  puttu: F("Puttu", "puttu kadala", "piece", 100, 3, 38, 1, 2, 175),
  raisins: F("Raisins", "kishmish|raisin|kismis|munakka", "handful", 20, 0.6, 16, 0.1, 0.8, 60),
  // ---- fruit
  banana: F("Banana", "kela|bananas|kele", "piece", 118, 1.3, 27, 0.4, 3, 105),
  apple: F("Apple", "seb|apples", "piece", 180, 0.5, 25, 0.3, 4.4, 95),
  orange: F("Orange", "santra|kinnow|mosambi|sweet lime|oranges|narangi", "piece", 130, 1.2, 15, 0.2, 3, 62),
  mango: F("Mango", "aam|mangoes|mangos", "piece", 200, 1.6, 30, 0.8, 3, 120),
  papaya: F("Papaya", "papita", "katori", 150, 0.7, 16, 0.4, 2.5, 65),
  guava: F("Guava", "amrood|amrud|guavas", "piece", 100, 2.5, 14, 1, 5, 68),
  watermelon: F("Watermelon", "tarbooz|tarbuj", "katori", 150, 0.9, 11, 0.2, 0.6, 45),
  grapes: F("Grapes", "angoor|grape", "katori", 100, 0.7, 18, 0.2, 1, 69),
  pomegranate: F("Pomegranate", "anar|pomegranates", "katori", 100, 1.7, 19, 1.2, 4, 83),
  chikoo: F("Chikoo", "sapota|chiku|cheeku", "piece", 85, 0.4, 17, 1, 4.5, 70),
  pineapple: F("Pineapple", "ananas", "katori", 150, 0.8, 19, 0.2, 2, 75),
  pear: F("Pear", "nashpati|pears", "piece", 180, 0.6, 27, 0.2, 5.5, 100),
  fruit: F("Fruit", "fruits|fruit bowl|fruit salad|seasonal fruit|fruit plate", "katori", 150, 0.8, 22, 0.3, 3, 90),

  // ---- drinks
  chai: F("Chai", "tea|masala chai|cutting chai|adrak chai|milk tea|chai tea|ginger tea|elaichi chai", "cup", 150, 2.5, 11, 2.5, 0, 75),
  coffee: F("Coffee with milk", "coffee|filter coffee|milk coffee|cappuccino|latte|nescafe", "cup", 150, 3, 11, 3, 0, 80),
  blackcoffee: F("Black coffee", "black coffee|americano|espresso", "cup", 150, 0.3, 0, 0, 0, 3),
  greentea: F("Green tea", "green tea|black tea|herbal tea|lemon tea", "cup", 150, 0, 0.5, 0, 0, 2),
  coldcoffee: F("Cold coffee", "cold coffee|iced coffee", "glass", 250, 7, 30, 7, 0, 210),
  whey: F("Whey protein", "whey|whey protein|protein shake|protein|protein powder|whey shake", "scoop", 30, 24, 3, 1.5, 0, 120),
  juice: F("Fruit juice", "juice|orange juice|fruit juice|mosambi juice|apple juice|sugarcane juice|ganne ka ras", "glass", 250, 1, 27, 0.3, 0.5, 115),
  coconutwater: F("Coconut water", "nariyal pani|coconut water|tender coconut|nariyal paani", "glass", 250, 1.7, 9, 0.5, 2.5, 45),
  softdrink: F("Soft drink", "coke|pepsi|cola|soda|cold drink|sprite|thums up|fanta|limca|soft drink", "glass", 250, 0, 27, 0, 0, 105),
  nimbupani: F("Nimbu pani", "nimbu pani|lemonade|shikanji|lemon water|nimbu paani", "glass", 250, 0, 15, 0, 0, 60),
  beer: F("Beer", "beers", "can", 330, 1.5, 13, 0, 0, 150),
  spirits: F("Whisky / rum", "whisky|whiskey|rum|vodka|gin|daru", "peg", 30, 0, 0, 0, 0, 70),
  sugar: F("Sugar", "cheeni|shakkar|chini", "tsp", 4, 0, 4, 0, 0, 16),
  jaggery: F("Jaggery", "gud|gur", "piece", 10, 0, 9.5, 0, 0, 38),
  honey: F("Honey", "shahad|shehad", "tsp", 7, 0, 6, 0, 0, 21),

  sattu: F("Sattu drink", "sattu sharbat|sattu drink|chane ka sattu", "glass", 250, 6, 18, 2, 5, 115),
  // ---- sweets
  gulabjamun: F("Gulab jamun", "gulab jamun|gulabjamun|gulab jamuns|jamun", "piece", 40, 2, 22, 7, 0.3, 150),
  rasgulla: F("Rasgulla", "rasgolla|rosogolla|rasgullas|rasmalai|ras malai", "piece", 50, 2, 25, 2, 0, 125),
  jalebi: F("Jalebi", "jalebis|jilebi|imarti", "piece", 30, 0.5, 18, 4, 0, 110),
  ladoo: F("Ladoo", "laddu|laddoo|besan ladoo|motichoor|motichoor ladoo|ladoos|laddus", "piece", 40, 3, 22, 9, 1, 180),
  barfi: F("Barfi", "burfi|kaju katli|katli|peda|sandesh|mithai|sweet|sweets", "piece", 30, 3, 15, 6, 0.3, 130),
  halwa: F("Halwa", "sooji halwa|suji halwa|gajar halwa|sheera|gajar ka halwa|moong dal halwa|halva", "katori", 100, 4, 40, 15, 2, 300),
  kheer: F("Kheer", "payasam|rice kheer|seviyan|sewaiyan|phirni", "katori", 150, 6, 35, 8, 0.5, 235),
  icecream: F("Ice cream", "icecream|ice cream|kulfi", "scoop", 70, 2.5, 17, 7, 0.3, 140),
  chocolate: F("Chocolate", "dairy milk|choco|chocolate bar|kitkat|snickers", "piece", 40, 3, 24, 12, 1.5, 215),
  cake: F("Cake", "pastry|cake slice|brownie|muffin", "slice", 80, 3, 40, 14, 0.5, 300),

  // ---- fast food and meals
  pizza: F("Pizza", "pizzas|pizza slice", "slice", 100, 11, 30, 10, 2, 260),
  burger: F("Burger", "veg burger|chicken burger|aloo tikki burger|burgers", "piece", 180, 13, 40, 14, 2, 340),
  fries: F("French fries", "fries|french fries|finger chips", "serving", 110, 3.5, 40, 17, 3.5, 320),
  roll: F("Kathi roll", "roll|frankie|wrap|egg roll|anda roll|chicken roll|kathi roll|paneer roll|shawarma", "piece", 200, 15, 40, 15, 3, 370),
  pasta: F("Pasta", "white sauce pasta|red sauce pasta|macaroni|spaghetti", "plate", 250, 10, 55, 12, 3, 370),
  thali: F("Veg thali", "veg thali|thali", "plate", 700, 20, 110, 30, 15, 800),
  salad: F("Salad", "kachumber|green salad|cucumber|kheera|kakdi|tomato|onion salad|salad bowl", "katori", 100, 1, 6, 0.2, 2, 30),
  soup: F("Soup", "tomato soup|veg soup|sweet corn soup|manchow soup|chicken soup|soups", "katori", 200, 3, 10, 3, 2, 80),
  papad: F("Papad", "papadum|papar|papads|appalam", "piece", 15, 3, 7, 0.5, 1.5, 45),
  pickle: F("Pickle", "achar|achaar|aachar", "tsp", 10, 0, 0.5, 2, 0.3, 25),
  chutney: F("Chutney", "green chutney|coconut chutney|pudina chutney|imli chutney|tomato chutney", "tbsp", 15, 0.5, 2, 1.5, 0.5, 25),
};

export interface Activity {
  n: string;
  a: string[];
  /** MET for timed activities. */
  met?: number;
  /** kcal per rep for a 70 kg person, for rep-counted exercises. */
  rep?: number;
  /** Typical speed, to turn a distance into minutes. */
  kmh?: number;
  /** Minutes assumed when none are written. */
  min?: number;
  gym?: true;
  football?: true;
}

const A = (n: string, a: string, x: Omit<Activity, "n" | "a">): Activity => ({ n, a: a.split("|"), ...x });

export const ACTIVITIES: Record<string, Activity> = {
  walk: A("Walking", "walk|walked|walking|stroll|evening walk|morning walk|post dinner walk|treadmill walk", { met: 3.5, kmh: 5, min: 30 }),
  briskwalk: A("Brisk walk", "brisk walk|brisk walking|power walk|fast walk", { met: 4.3, kmh: 6, min: 30 }),
  jog: A("Jogging", "jog|jogged|jogging", { met: 7, kmh: 8, min: 30 }),
  run: A("Running", "run|ran|running|sprint|sprints|sprinting", { met: 9.8, kmh: 10, min: 30 }),
  cycle: A("Cycling", "cycle|cycled|cycling|bike|biking|bicycle|bike ride|spin class|spinning", { met: 7, kmh: 18, min: 30 }),
  swim: A("Swimming", "swim|swam|swimming", { met: 7, min: 30 }),
  gym: A("Gym / weights", "gym|workout|weights|weight training|lifting|strength training|push day|pull day|leg day|legs day|chest day|back day|arm day|arms day|shoulder day|upper body|lower body|full body", { met: 5, min: 60, gym: true }),
  football: A("Football", "football|soccer|futsal", { met: 7, min: 60, football: true }),
  cricket: A("Cricket", "cricket|nets", { met: 5, min: 60 }),
  badminton: A("Badminton", "badminton|shuttle", { met: 5.5, min: 45 }),
  tennis: A("Tennis", "tennis|lawn tennis", { met: 7.3, min: 45 }),
  tabletennis: A("Table tennis", "table tennis|tt|ping pong", { met: 4, min: 30 }),
  basketball: A("Basketball", "basketball", { met: 6.5, min: 45 }),
  volleyball: A("Volleyball", "volleyball", { met: 4, min: 45 }),
  kabaddi: A("Kabaddi", "kabaddi|kho kho", { met: 6, min: 30 }),
  hiit: A("HIIT", "hiit|circuit|crossfit|tabata|bootcamp|functional training", { met: 8, min: 30 }),
  yoga: A("Yoga", "yoga|pranayama|asanas", { met: 2.5, min: 30 }),
  stretch: A("Stretching", "stretch|stretching|mobility|foam rolling", { met: 2.3, min: 15 }),
  skipping: A("Skipping", "skipping|skip rope|jump rope|rope skipping", { met: 11, min: 15 }),
  dance: A("Dance", "dance|dancing|zumba|aerobics", { met: 5, min: 30 }),
  stairs: A("Stair climbing", "stairs|stair climbing|staircase|stair", { met: 8, min: 10 }),
  elliptical: A("Elliptical", "elliptical|cross trainer|treadmill|stepper", { met: 5, min: 30 }),
  rowing: A("Rowing", "rowing|rower|row machine", { met: 7, min: 20 }),
  hike: A("Hiking", "hike|hiking|trek|trekking", { met: 6, kmh: 4, min: 120 }),
  core: A("Core / abs", "abs|core|abs workout|core workout|plank|planks", { met: 3.8, min: 15 }),
  pilates: A("Pilates", "pilates", { met: 3, min: 30 }),
  boxing: A("Boxing", "boxing|kickboxing|martial arts|karate|mma", { met: 7.8, min: 45 }),
  housework: A("Housework", "housework|cleaning|jhadu pocha|gardening", { met: 3, min: 30 }),
  pushups: A("Push-ups", "pushups|push ups|pushup|push up|dand", { rep: 0.4 }),
  squats: A("Squats", "squats|squat|baithak|bodyweight squats|air squats", { rep: 0.35 }),
  burpees: A("Burpees", "burpees|burpee", { rep: 1 }),
  situps: A("Sit-ups / crunches", "situps|sit ups|situp|sit up|crunches|crunch", { rep: 0.3 }),
  pullups: A("Pull-ups", "pullups|pull ups|pullup|pull up|chin ups|chinups", { rep: 1 }),
  lunges: A("Lunges", "lunges|lunge", { rep: 0.4 }),
  jacks: A("Jumping jacks", "jumping jacks|jumping jack|star jumps", { rep: 0.2 }),
  dips: A("Dips", "dips|dip", { rep: 0.5 }),
  suryanamaskar: A("Surya namaskar", "surya namaskar|surya namaskars|sun salutation|sun salutations|suryanamaskar", { rep: 3.5 }),
};

/** Servings of a food for a written quantity and unit. */
export function servings(food: Food, q: number, u: Unit | null): number {
  if (u === "serving" || (u === food.s && u !== "g" && u !== "ml")) return q;
  if (!u) return food.pc ? (q * food.pc) / food.g : q;
  const g = u === "piece" || u === "slice" ? (food.pc ?? food.g) : u === "packet" ? food.g : UNIT_G[u];
  return (q * g) / food.g;
}

export interface FoodItem {
  /** Row id once saved. */
  id?: string;
  /** Catalog id, or `x:<uuid>` for a food from an outside database. */
  f: string;
  /** Name snapshot, set for outside foods only. */
  n?: string;
  q: number;
  u: Unit | null;
  /** Meal label, e.g. "Breakfast" or "Meal 2". */
  ml: string;
  sv: number;
  p: number;
  c: number;
  fat: number;
  fb: number;
  k: number;
}

export interface ActItem {
  id?: string;
  a: string;
  min: number | null;
  reps: number | null;
}

const r1 = (x: number) => Math.round(x * 10) / 10;

/** A food line with macros from the catalog (never from the client). */
export function foodItem(f: string, q: number, u: Unit | null, ml: string): FoodItem {
  const food = NUTRI[f];
  const sv = servings(food, q, u);
  return { f, q, u, ml, sv: r1(sv), p: r1(food.p * sv), c: r1(food.c * sv), fat: r1(food.f * sv), fb: r1(food.fb * sv), k: Math.round(food.k * sv) };
}

/** "2 roti", "1.5 katori rice", "200 g paneer". */
export function itemText(i: Pick<FoodItem, "f" | "q" | "u" | "n">): string {
  const q = Math.round(i.q * 100) / 100;
  if (isExtRef(i.f)) return `${q} ${i.u ?? "serving"} ${i.n ?? "food"}`;
  const food = NUTRI[i.f];
  const u = i.u ?? (food.pc ? null : food.s);
  return `${q}${u && u !== "piece" && u !== "egg" ? " " + u : ""} ${food.n.toLowerCase()}`;
}

// ---------------------------------------------------------------- outside foods

/** A food from an outside database (Open Food Facts), with macros per 100 g. */
export interface ExtFood {
  n: string;
  brand: string | null;
  /** Grams in one serving, when the label gives one. */
  servingG: number | null;
  k: number;
  p: number;
  c: number;
  f: number;
  fb: number;
}

export const isExtRef = (f: string) => f.startsWith("x:");

const numIn = (v: unknown, lo: number, hi: number): number | null => {
  const n = typeof v === "string" ? Number(v) : v;
  return typeof n === "number" && Number.isFinite(n) && n >= lo && n <= hi ? n : null;
};

/**
 * Double-check one Open Food Facts product before anyone can log it: a name,
 * per-100 g values in range, and macros that add up to the calories
 * (4/4/9 rule, ±25 %). Anything that fails is dropped, never shown.
 */
export function verifyExternal(raw: unknown): (ExtFood & { code: string }) | null {
  if (!raw || typeof raw !== "object") return null;
  const x = raw as Record<string, unknown>;
  const nm = (x.nutriments ?? {}) as Record<string, unknown>;
  const code = typeof x.code === "string" && /^\d{6,14}$/.test(x.code) ? x.code : null;
  const n = typeof x.product_name === "string" ? x.product_name.trim().replace(/\s+/g, " ").slice(0, 80) : "";
  const k = numIn(nm["energy-kcal_100g"], 0, 900);
  const p = numIn(nm.proteins_100g, 0, 100);
  const c = numIn(nm.carbohydrates_100g, 0, 100);
  const f = numIn(nm.fat_100g, 0, 100);
  const fb = numIn(nm.fiber_100g ?? 0, 0, 100);
  if (!code || n.length < 2 || k == null || p == null || c == null || f == null || fb == null) return null;
  if (p + c + f > 105) return null;
  if (Math.abs(4 * p + 4 * c + 9 * f - k) > Math.max(0.25 * k, 20)) return null;
  const servingG = x.serving_quantity == null || x.serving_quantity === "" ? null : numIn(x.serving_quantity, 1, 2000);
  // `brands` is a list of tags ("xx:Amul") from the search API, or a comma list from the product API.
  const b: unknown = Array.isArray(x.brands) ? x.brands[0] : typeof x.brands === "string" ? x.brands.split(",")[0] : null;
  const brand = typeof b === "string" && b.trim() ? b.replace(/^[a-z]{2}:/, "").trim().slice(0, 40) : null;
  return { code, n, brand, servingG, k, p, c, f, fb };
}

/** Grams for a written amount of an outside food. */
export function extGrams(ext: Pick<ExtFood, "servingG">, q: number, u: Unit | null): number {
  if (!u || u === "serving" || u === "piece" || u === "packet") return q * (ext.servingG ?? 100);
  return q * UNIT_G[u];
}

/** A food line for an outside food; macros come from the verified per-100 g values. */
export function extFoodItem(ref: string, ext: ExtFood, q: number, u: Unit | null, ml: string): FoodItem {
  const g = extGrams(ext, q, u);
  const m = g / 100;
  return { f: ref, n: ext.n, q, u, ml, sv: r1(g / (ext.servingG ?? 100)), p: r1(ext.p * m), c: r1(ext.c * m), fat: r1(ext.f * m), fb: r1(ext.fb * m), k: Math.round(ext.k * m) };
}
