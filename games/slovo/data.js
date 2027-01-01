// SLOVO — data pack: Russian flashcard word bank, dungeon levels, story and achievements.
// Language note: this pack is Russian (ru). A future Chinese pack can replace this file
// (or add data-zh.js) with the same shape: ru -> hanzi/pinyin, tr -> pinyin, etc.
(function () {
  const WORDS = [
    // ---------- Level 1 · Привет · Greetings ----------
    { id: "privet", lvl: 1, ru: "Привет", tr: "privet", en: "Hello", emoji: "👋", ex: "Привет! Как дела?", exEn: "Hello! How are you?", note: "Informal hello — for friends and people your own age." },
    { id: "spasibo", lvl: 1, ru: "Спасибо", tr: "spasibo", en: "Thank you", emoji: "🙏", ex: "Спасибо большое!", exEn: "Thank you very much!", note: "Say it when someone helps you." },
    { id: "pozhaluysta", lvl: 1, ru: "Пожалуйста", tr: "pozhaluysta", en: "Please", emoji: "✨", ex: "Пожалуйста, помоги мне.", exEn: "Please help me.", note: "Also means 'you're welcome'." },
    { id: "da", lvl: 1, ru: "Да", tr: "da", en: "Yes", emoji: "✅", ex: "Да, я готов!", exEn: "Yes, I am ready!", note: "Short and friendly." },
    { id: "net", lvl: 1, ru: "Нет", tr: "net", en: "No", emoji: "❌", ex: "Нет, спасибо.", exEn: "No, thank you.", note: "The 'e' sounds like 'ye' in 'yet'." },
    { id: "zdravstvuyte", lvl: 1, ru: "Здравствуйте", tr: "zdravstvuyte", en: "Hello (formal)", emoji: "🙇", ex: "Здравствуйте, меня зовут Кай.", exEn: "Hello, my name is Kai.", note: "Formal hello — for strangers, teachers and elders." },

    // ---------- Level 2 · Числа · Numbers ----------
    { id: "odin", lvl: 2, ru: "Один", tr: "odin", en: "One", emoji: "1️⃣", ex: "Один кот.", exEn: "One cat.", note: "Count: один, два, три..." },
    { id: "dva", lvl: 2, ru: "Два", tr: "dva", en: "Two", emoji: "2️⃣", ex: "Два яблока.", exEn: "Two apples.", note: "Pair it with a noun." },
    { id: "tri", lvl: 2, ru: "Три", tr: "tri", en: "Three", emoji: "3️⃣", ex: "Три друга.", exEn: "Three friends.", note: "Roll the 'r' a little." },
    { id: "chetyre", lvl: 2, ru: "Четыре", tr: "chetyre", en: "Four", emoji: "4️⃣", ex: "Четыре звезды.", exEn: "Four stars.", note: "Ч sounds like 'ch'." },
    { id: "pyat", lvl: 2, ru: "Пять", tr: "pyat'", en: "Five", emoji: "5️⃣", ex: "Пять книг.", exEn: "Five books.", note: "П sounds like 'p'; я sounds like 'ya'." },
    { id: "shest", lvl: 2, ru: "Шесть", tr: "shest'", en: "Six", emoji: "6️⃣", ex: "Шесть огней.", exEn: "Six lights.", note: "Ш sounds like 'sh'." },

    // ---------- Level 3 · Еда · Food ----------
    { id: "voda", lvl: 3, ru: "Вода", tr: "voda", en: "Water", emoji: "💧", ex: "Я пью воду.", exEn: "I drink water.", note: "В sounds like 'v'." },
    { id: "khleb", lvl: 3, ru: "Хлеб", tr: "khleb", en: "Bread", emoji: "🍞", ex: "Хлеб свежий.", exEn: "The bread is fresh.", note: "Х sounds like a throaty 'h'." },
    { id: "chay", lvl: 3, ru: "Чай", tr: "chay", en: "Tea", emoji: "🍵", ex: "Чашка чая.", exEn: "A cup of tea.", note: "Й is a short 'y' sound." },
    { id: "kofe", lvl: 3, ru: "Кофе", tr: "kofe", en: "Coffee", emoji: "☕", ex: "Кофе горячий.", exEn: "The coffee is hot.", note: "Кофе is masculine in Russian." },
    { id: "moloko", lvl: 3, ru: "Молоко", tr: "moloko", en: "Milk", emoji: "🥛", ex: "Дети пьют молоко.", exEn: "The children drink milk.", note: "All 'o' sounds are round." },
    { id: "yabloko", lvl: 3, ru: "Яблоко", tr: "yabloko", en: "Apple", emoji: "🍎", ex: "Красное яблоко.", exEn: "A red apple.", note: "Я sounds like 'ya'." },

    // ---------- Level 5 · Семья · People ----------
    { id: "mama", lvl: 5, ru: "Мама", tr: "mama", en: "Mom", emoji: "👩", ex: "Мама дома.", exEn: "Mom is at home.", note: "Easy — almost the same as English 'mama'." },
    { id: "papa", lvl: 5, ru: "Папа", tr: "papa", en: "Dad", emoji: "👨", ex: "Папа работает.", exEn: "Dad is working.", note: "Easy — 'papa'." },
    { id: "drug", lvl: 5, ru: "Друг", tr: "drug", en: "Friend", emoji: "🤝", ex: "Ты мой друг.", exEn: "You are my friend.", note: "Друг means friend — not 'drug'!" },
    { id: "brat", lvl: 5, ru: "Брат", tr: "brat", en: "Brother", emoji: "👦", ex: "Мой брат играет.", exEn: "My brother is playing.", note: "Брат = brother." },
    { id: "sestra", lvl: 5, ru: "Сестра", tr: "sestra", en: "Sister", emoji: "👧", ex: "Моя сестра поёт.", exEn: "My sister sings.", note: "Сестра = sister." },
    { id: "rebyonok", lvl: 5, ru: "Ребёнок", tr: "rebyonok", en: "Child", emoji: "🧒", ex: "Ребёнок спит.", exEn: "The child is sleeping.", note: "Ё sounds like 'yo'." },

    // ---------- Level 6 · Мир · World ----------
    { id: "solntse", lvl: 6, ru: "Солнце", tr: "solntse", en: "Sun", emoji: "☀️", ex: "Солнце яркое.", exEn: "The sun is bright.", note: "The 'л' is silent — say 'sontse'." },
    { id: "luna", lvl: 6, ru: "Луна", tr: "luna", en: "Moon", emoji: "🌙", ex: "Луна светит.", exEn: "The moon shines.", note: "Short and smooth." },
    { id: "zvezda", lvl: 6, ru: "Звезда", tr: "zvezda", en: "Star", emoji: "⭐", ex: "Я вижу звезду.", exEn: "I see a star.", note: "З sounds like a buzzing 'z'." },
    { id: "nebo", lvl: 6, ru: "Небо", tr: "nebo", en: "Sky", emoji: "🌌", ex: "Небо синее.", exEn: "The sky is blue.", note: "Небо = the sky." },
    { id: "more", lvl: 6, ru: "Море", tr: "more", en: "Sea", emoji: "🌊", ex: "Море тёплое.", exEn: "The sea is warm.", note: "Море = sea." },
    { id: "dom", lvl: 6, ru: "Дом", tr: "dom", en: "House", emoji: "🏠", ex: "Мой дом там.", exEn: "My house is there.", note: "Дом can mean home or house." },

    // ---------- Level 7 · Действия · Actions ----------
    { id: "idti", lvl: 7, ru: "Идти", tr: "idti", en: "To go", emoji: "🚶", ex: "Я иду домой.", exEn: "I am going home.", note: "Movement on foot." },
    { id: "yest", lvl: 7, ru: "Есть", tr: "yest'", en: "To eat", emoji: "🍽️", ex: "Я хочу есть.", exEn: "I want to eat.", note: "Also means 'there is / is'." },
    { id: "pit", lvl: 7, ru: "Пить", tr: "pit'", en: "To drink", emoji: "🥤", ex: "Я пью чай.", exEn: "I drink tea.", note: "The verb changes to пью for 'I drink'." },
    { id: "chitat", lvl: 7, ru: "Читать", tr: "chitat'", en: "To read", emoji: "📖", ex: "Я читаю книгу.", exEn: "I am reading a book.", note: "Ч = 'ch'." },
    { id: "govorit", lvl: 7, ru: "Говорить", tr: "govorit'", en: "To speak", emoji: "🗣️", ex: "Ты говоришь по-русски?", exEn: "Do you speak Russian?", note: "Useful for asking about Russian!" },
    { id: "lyubit", lvl: 7, ru: "Любить", tr: "lyubit'", en: "To love", emoji: "❤️", ex: "Я люблю музыку.", exEn: "I love music.", note: "Люблю = I love." },

    // ---------- Level 9 · Цвета · Colors & size ----------
    { id: "krasnyy", lvl: 9, ru: "Красный", tr: "krasnyy", en: "Red", emoji: "🔴", ex: "Красный цвет.", exEn: "The color red.", note: "Красный = red (also 'beautiful' long ago)." },
    { id: "siniy", lvl: 9, ru: "Синий", tr: "siniy", en: "Blue", emoji: "🔵", ex: "Синее небо.", exEn: "Blue sky.", note: "Deep blue; light blue is голубой." },
    { id: "belyy", lvl: 9, ru: "Белый", tr: "belyy", en: "White", emoji: "⚪", ex: "Белый снег.", exEn: "White snow.", note: "Белый = white." },
    { id: "chyornyy", lvl: 9, ru: "Чёрный", tr: "chyornyy", en: "Black", emoji: "⚫", ex: "Чёрная ночь.", exEn: "Black night.", note: "Ё = 'yo'." },
    { id: "bolshoy", lvl: 9, ru: "Большой", tr: "bol'shoy", en: "Big", emoji: "🐘", ex: "Большой дом.", exEn: "A big house.", note: "Большой = big / large." },
    { id: "malenkiy", lvl: 9, ru: "Маленький", tr: "malen'kiy", en: "Small", emoji: "🐜", ex: "Маленький кот.", exEn: "A small cat.", note: "Opposite of большой." },

    // ---------- Level 10 · Путешествие · Time & travel ----------
    { id: "segodnya", lvl: 10, ru: "Сегодня", tr: "segodnya", en: "Today", emoji: "📅", ex: "Сегодня пятница.", exEn: "Today is Friday.", note: "Today — right now." },
    { id: "zavtra", lvl: 10, ru: "Завтра", tr: "zavtra", en: "Tomorrow", emoji: "⏭️", ex: "Завтра будет дождь.", exEn: "Tomorrow it will rain.", note: "Tomorrow." },
    { id: "utro", lvl: 10, ru: "Утро", tr: "utro", en: "Morning", emoji: "🌅", ex: "Доброе утро!", exEn: "Good morning!", note: "Утро = morning." },
    { id: "noch", lvl: 10, ru: "Ночь", tr: "noch'", en: "Night", emoji: "🌃", ex: "Тихая ночь.", exEn: "Quiet night.", note: "Ч = 'ch'." },
    { id: "gorod", lvl: 10, ru: "Город", tr: "gorod", en: "City", emoji: "🏙️", ex: "Большой город.", exEn: "A big city.", note: "Город = city / town." },
    { id: "doroga", lvl: 10, ru: "Дорога", tr: "doroga", en: "Road", emoji: "🛣️", ex: "Дорога домой.", exEn: "The road home.", note: "Дорога = road / way." }
  ];

  const WORD_BY_ID = {};
  WORDS.forEach(w => { WORD_BY_ID[w.id] = w; });

  const ACTS = [
    { id: 1, name: "Act I · Gate of Echoes", sub: "Where the first words wake up." },
    { id: 2, name: "Act II · Prism Caverns", sub: "Deeper in, the words start to glow." },
    { id: 3, name: "Act III · Void Spire", sub: "The Void Emperor waits at the top." }
  ];

  // Levels are strictly sorted by `n` (level number). Boss levels use all words learned so far.
  const LEVELS = [
    {
      id: "l1", n: 1, act: 1, kind: "level", ru: "Привет", en: "Greetings", title: "Echo Gate",
      tagline: "Six forgotten greetings echo in the gate. Listen, flip, strike!",
      clearLine: "The Echo Gate falls silent. The first words are yours again.",
      words: ["privet", "spasibo", "pozhaluysta", "da", "net", "zdravstvuyte"], hp: 3, hand: 3,
      monster: { type: "slime", name: "Echo Slime", palette: { a: "#63f6ff", b: "#3a6bff", glow: "#b8fdff", eye: "#061026" } }
    },
    {
      id: "l2", n: 2, act: 1, kind: "level", ru: "Числа", en: "Numbers", title: "Cipher Vault",
      tagline: "Count the runes before the vault counts you out.",
      clearLine: "The Cipher Vault unlocks — numbers spin back into place.",
      words: ["odin", "dva", "tri", "chetyre", "pyat", "shest"], hp: 4, hand: 3,
      monster: { type: "drone", name: "Digit Drone", palette: { a: "#a9ff68", b: "#19c6a4", glow: "#e2ffb0", eye: "#062018" } }
    },
    {
      id: "l3", n: 3, act: 1, kind: "level", ru: "Еда", en: "Food", title: "Hunger Halls",
      tagline: "The Mimic is hungry for the right word. Feed it steel.",
      clearLine: "The Hunger Halls are quiet. Even the Mimic burps politely.",
      words: ["voda", "khleb", "chay", "kofe", "moloko", "yabloko"], hp: 5, hand: 4,
      monster: { type: "mimic", name: "Munch Mimic", palette: { a: "#ffc24a", b: "#ff6a3d", glow: "#ffe7a8", eye: "#271003" } }
    },
    {
      id: "b1", n: 4, act: 1, kind: "boss", ru: "Глюк-Дракон", en: "Glitch Dragon", title: "Boss · Glitch Dragon",
      tagline: "A boss made of every glitch — and every word from Act I.",
      clearLine: "The Glitch Dragon shatters into pixels. Act I is clear!",
      pool: ["l1", "l2", "l3"], bossHp: 10, hand: 4,
      monster: { type: "dragon", name: "Glitch Dragon", palette: { a: "#ff5ce1", b: "#6f4cff", glow: "#ffb8f4", eye: "#190a33" } }
    },
    {
      id: "l5", n: 5, act: 2, kind: "level", ru: "Семья", en: "People", title: "Kin Crypt",
      tagline: "A stone guardian remembers every face. Give the words back.",
      clearLine: "The Kin Crypt glows warm again. Names have power.",
      words: ["mama", "papa", "drug", "brat", "sestra", "rebyonok"], hp: 6, hand: 4,
      monster: { type: "golem", name: "Shadow Golem", palette: { a: "#9d8cff", b: "#4b3fd6", glow: "#d7ccff", eye: "#0e0930" } }
    },
    {
      id: "l6", n: 6, act: 2, kind: "level", ru: "Мир", en: "World", title: "Starfall Bay",
      tagline: "Sun, moon, sea and sky — the Wraith has swallowed them all.",
      clearLine: "Starfall Bay shines once more. The sky remembers its words.",
      words: ["solntse", "luna", "zvezda", "nebo", "more", "dom"], hp: 6, hand: 4,
      monster: { type: "wraith", name: "Star Wraith", palette: { a: "#67e8ff", b: "#7a5cff", glow: "#d6fbff", eye: "#0b0a2e" } }
    },
    {
      id: "l7", n: 7, act: 2, kind: "level", ru: "Действия", en: "Actions", title: "Pulse Foundry",
      tagline: "The foundry runs on verbs. Keep moving or get zapped.",
      clearLine: "The Pulse Foundry restarts — every action hums with new energy.",
      words: ["idti", "yest", "pit", "chitat", "govorit", "lyubit"], hp: 7, hand: 4,
      monster: { type: "imp", name: "Spark Imp", palette: { a: "#ffb04d", b: "#ff4f6d", glow: "#ffe4b0", eye: "#2a0713" } }
    },
    {
      id: "b2", n: 8, act: 2, kind: "boss", ru: "Пожиратель Эха", en: "Echo Devourer", title: "Boss · Echo Devourer",
      tagline: "It eats echoes and spits static. Every word you know is a weapon.",
      clearLine: "The Echo Devourer is silenced. Act II is clear!",
      pool: ["l1", "l2", "l3", "l5", "l6", "l7"], bossHp: 14, hand: 4,
      monster: { type: "serpent", name: "Echo Devourer", palette: { a: "#5cffc8", b: "#2a7dff", glow: "#c9fff0", eye: "#041a1d" } }
    },
    {
      id: "l9", n: 9, act: 3, kind: "level", ru: "Цвета", en: "Colors", title: "Prism Chasm",
      tagline: "A crystal jelly splits the light into missing colors.",
      clearLine: "Prism Chasm blazes with colour. Red, blue, white — all restored.",
      words: ["krasnyy", "siniy", "belyy", "chyornyy", "bolshoy", "malenkiy"], hp: 8, hand: 4,
      monster: { type: "jelly", name: "Prism Jelly", palette: { a: "#ff7ad9", b: "#57c7ff", glow: "#fff0b8", eye: "#141034" } }
    },
    {
      id: "l10", n: 10, act: 3, kind: "level", ru: "Путешествие", en: "Travel", title: "Rift Road",
      tagline: "A shadow stalks the road between today and tomorrow.",
      clearLine: "The Rift Road opens. Every journey starts with a single word.",
      words: ["segodnya", "zavtra", "utro", "noch", "gorod", "doroga"], hp: 9, hand: 4,
      monster: { type: "stalker", name: "Rift Stalker", palette: { a: "#ff5ce1", b: "#ffb04d", glow: "#ffe0f8", eye: "#1c0620" } }
    },
    {
      id: "b3", n: 11, act: 3, kind: "boss", ru: "Император Пустоты", en: "Void Emperor", title: "Boss · Void Emperor",
      tagline: "The master of the Glitch Dungeon. All 48 words stand with you now.",
      clearLine: "The Void Emperor dissolves into stardust. The Lexicon Core is whole. Novaya Zarya will speak again — thanks to you, Wordrunner!",
      pool: ["l1", "l2", "l3", "l5", "l6", "l7", "l9", "l10"], bossHp: 18, hand: 5,
      monster: { type: "emperor", name: "Void Emperor", palette: { a: "#a78bff", b: "#3b1cff", glow: "#ffe680", eye: "#06031c" } }
    }
  ];

  const BONUS_MONSTER = { type: "mimic", name: "Treasure Specter", palette: { a: "#ffe07a", b: "#ffb03a", glow: "#fff6c9", eye: "#2a1803" } };
  const BONUS_HP = 2;
  const BONUS_HAND = 4;
  const MAX_SWORD = 3;
  const MAX_ARMOR = 3;
  const BASE_HP = 5;

  const STORY = [
    {
      tag: "Chapter 1 · The Shattered Core",
      title: "Words are power.",
      text: "In the neon city of Novaya Zarya, the Lexicon Core kept every word alive. Tonight the Void Emperor shattered it — and the city is losing its voice.",
      glyph: "✦"
    },
    {
      tag: "Chapter 2 · The Neon Dungeon",
      title: "Enter the Wordrunner.",
      text: "You are a Wordrunner: a hero with a blade and a deck of living flashcards. Every Russian rune you flip becomes a spell — and every word you learn becomes a weapon.",
      glyph: "⚔"
    },
    {
      tag: "Chapter 3 · Learn. Slash. Rise.",
      title: "Fall, learn, return.",
      text: "Match the Russian card to the monster's demand and strike. A wrong flip costs a heart. Lose them all and you fall — but the words stay with you. Every fall makes the next run stronger.",
      glyph: "✧"
    }
  ];

  const ACHIEVEMENTS = [
    { id: "first_strike", icon: "⚔", name: "First Light", desc: "Defeat your first monster." },
    { id: "chain_5", icon: "⚡", name: "Chain Reaction", desc: "Reach a 5-hit combo." },
    { id: "chain_10", icon: "🌀", name: "Unstoppable", desc: "Reach a 10-hit combo." },
    { id: "untouched", icon: "🛡", name: "Untouched", desc: "Clear a level without losing a heart." },
    { id: "fallen", icon: "💫", name: "Fallen, Not Forgotten", desc: "Fall in the dungeon for the first time. Every fall teaches." },
    { id: "boss_slayer", icon: "🐉", name: "Dragon Slayer", desc: "Defeat the Glitch Dragon." },
    { id: "collector_10", icon: "📚", name: "Word Collector", desc: "Answer 10 different Russian words correctly." },
    { id: "collector_25", icon: "🔮", name: "Rune Scholar", desc: "Answer 25 different Russian words correctly." },
    { id: "collector_all", icon: "🌌", name: "Living Lexicon", desc: "Answer all 48 Russian words correctly at least once." },
    { id: "armed", icon: "🎁", name: "Armed & Ready", desc: "Win a bonus fight and claim a reward." },
    { id: "blade_3", icon: "🗡", name: "Neon Blade Master", desc: "Upgrade your sword to level 3." },
    { id: "aegis_3", icon: "🛡", name: "Iron Will", desc: "Upgrade your armor to level 3." },
    { id: "star_gazer", icon: "🌟", name: "Star Gazer", desc: "Earn 3 stars on 5 different levels." },
    { id: "void_breaker", icon: "👑", name: "Void Breaker", desc: "Defeat the Void Emperor and clear the dungeon." }
  ];

  window.SLOVO_DATA = {
    lang: "ru",
    langLabel: "Russian",
    futureNote: "Russian pack active. A Chinese (zh) pack can be added later with the same data shape.",
    WORDS, WORD_BY_ID, ACTS, LEVELS, BONUS_MONSTER, BONUS_HP, BONUS_HAND,
    MAX_SWORD, MAX_ARMOR, BASE_HP, STORY, ACHIEVEMENTS,
    levelById(id) { return LEVELS.find(l => l.id === id) || null; }
  };
})();
