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

    // ---------- Level 4 · Дом · Home ----------
    { id: "okno", lvl: 4, ru: "Окно", tr: "okno", en: "Window", emoji: "🪟", ex: "Окно открыто.", exEn: "The window is open.", note: "Stress the last syllable: ok-NO." },
    { id: "dver", lvl: 4, ru: "Дверь", tr: "dver'", en: "Door", emoji: "🚪", ex: "Закрой дверь, пожалуйста.", exEn: "Close the door, please.", note: "Дверь is feminine; ь softens the 'r'." },
    { id: "stol", lvl: 4, ru: "Стол", tr: "stol", en: "Table", emoji: "🍽️", ex: "Стол у окна.", exEn: "The table is by the window.", note: "Стол can mean table or desk." },
    { id: "stul", lvl: 4, ru: "Стул", tr: "stul", en: "Chair", emoji: "🪑", ex: "Стул стоит у стола.", exEn: "The chair stands by the table.", note: "Стул = chair." },
    { id: "komnata", lvl: 4, ru: "Комната", tr: "komnata", en: "Room", emoji: "🛏️", ex: "Моя комната большая.", exEn: "My room is big.", note: "Комната = a room inside a home." },
    { id: "klyuch", lvl: 4, ru: "Ключ", tr: "klyuch", en: "Key", emoji: "🔑", ex: "Где мой ключ?", exEn: "Where is my key?", note: "Ч sounds like 'ch'; the final sound is soft." },

    // ---------- Level 6 · Семья · People (after Boss 1) ----------
    { id: "mama", lvl: 6, ru: "Мама", tr: "mama", en: "Mom", emoji: "👩", ex: "Мама дома.", exEn: "Mom is at home.", note: "Easy — almost the same as English 'mama'." },
    { id: "papa", lvl: 6, ru: "Папа", tr: "papa", en: "Dad", emoji: "👨", ex: "Папа работает.", exEn: "Dad is working.", note: "Easy — 'papa'." },
    { id: "drug", lvl: 6, ru: "Друг", tr: "drug", en: "Friend", emoji: "🤝", ex: "Ты мой друг.", exEn: "You are my friend.", note: "Друг means friend — not 'drug'!" },
    { id: "brat", lvl: 6, ru: "Брат", tr: "brat", en: "Brother", emoji: "👦", ex: "Мой брат играет.", exEn: "My brother is playing.", note: "Брат = brother." },
    { id: "sestra", lvl: 6, ru: "Сестра", tr: "sestra", en: "Sister", emoji: "👧", ex: "Моя сестра поёт.", exEn: "My sister sings.", note: "Сестра = sister." },
    { id: "rebyonok", lvl: 6, ru: "Ребёнок", tr: "rebyonok", en: "Child", emoji: "🧒", ex: "Ребёнок спит.", exEn: "The child is sleeping.", note: "Ё sounds like 'yo'." },

    // ---------- Level 7 · Мир · World ----------
    { id: "solntse", lvl: 7, ru: "Солнце", tr: "solntse", en: "Sun", emoji: "☀️", ex: "Солнце яркое.", exEn: "The sun is bright.", note: "The 'л' is silent — say 'sontse'." },
    { id: "luna", lvl: 7, ru: "Луна", tr: "luna", en: "Moon", emoji: "🌙", ex: "Луна светит.", exEn: "The moon shines.", note: "Short and smooth." },
    { id: "zvezda", lvl: 7, ru: "Звезда", tr: "zvezda", en: "Star", emoji: "⭐", ex: "Я вижу звезду.", exEn: "I see a star.", note: "З sounds like a buzzing 'z'." },
    { id: "nebo", lvl: 7, ru: "Небо", tr: "nebo", en: "Sky", emoji: "🌌", ex: "Небо синее.", exEn: "The sky is blue.", note: "Небо = the sky." },
    { id: "more", lvl: 7, ru: "Море", tr: "more", en: "Sea", emoji: "🌊", ex: "Море тёплое.", exEn: "The sea is warm.", note: "Море = sea." },
    { id: "dom", lvl: 7, ru: "Дом", tr: "dom", en: "House", emoji: "🏠", ex: "Мой дом там.", exEn: "My house is there.", note: "Дом can mean home or house." },

    // ---------- Level 8 · Действия · Actions ----------
    { id: "idti", lvl: 8, ru: "Идти", tr: "idti", en: "To go", emoji: "🚶", ex: "Я иду домой.", exEn: "I am going home.", note: "Movement on foot." },
    { id: "yest", lvl: 8, ru: "Есть", tr: "yest'", en: "To eat", emoji: "🍽️", ex: "Я хочу есть.", exEn: "I want to eat.", note: "Also means 'there is / is'." },
    { id: "pit", lvl: 8, ru: "Пить", tr: "pit'", en: "To drink", emoji: "🥤", ex: "Я пью чай.", exEn: "I drink tea.", note: "The verb changes to пью for 'I drink'." },
    { id: "chitat", lvl: 8, ru: "Читать", tr: "chitat'", en: "To read", emoji: "📖", ex: "Я читаю книгу.", exEn: "I am reading a book.", note: "Ч = 'ch'." },
    { id: "govorit", lvl: 8, ru: "Говорить", tr: "govorit'", en: "To speak", emoji: "🗣️", ex: "Ты говоришь по-русски?", exEn: "Do you speak Russian?", note: "Useful for asking about Russian!" },
    { id: "lyubit", lvl: 8, ru: "Любить", tr: "lyubit'", en: "To love", emoji: "❤️", ex: "Я люблю музыку.", exEn: "I love music.", note: "Люблю = I love." },

    // ---------- Level 9 · Вопросы · Questions (after Boss 2) ----------
    { id: "kto", lvl: 9, ru: "Кто", tr: "kto", en: "Who", emoji: "❓", ex: "Кто это?", exEn: "Who is this?", note: "Кто asks about a person." },
    { id: "chto", lvl: 9, ru: "Что", tr: "chto", en: "What", emoji: "❔", ex: "Что это?", exEn: "What is this?", note: "Что sounds like 'shto' in speech." },
    { id: "gde", lvl: 9, ru: "Где", tr: "gde", en: "Where", emoji: "📍", ex: "Где дом?", exEn: "Where is the house?", note: "Где = where (location)." },
    { id: "kogda", lvl: 9, ru: "Когда", tr: "kogda", en: "When", emoji: "⏰", ex: "Когда урок?", exEn: "When is the lesson?", note: "Когда = when (time)." },
    { id: "pochemu", lvl: 9, ru: "Почему", tr: "pochemu", en: "Why", emoji: "🤔", ex: "Почему дождь?", exEn: "Why is it raining?", note: "Почему = why; потому = because..." },
    { id: "kak", lvl: 9, ru: "Как", tr: "kak", en: "How", emoji: "🎯", ex: "Как дела?", exEn: "How are you?", note: "Как = how; also in 'Как вас зовут?' (What is your name?)." },

    // ---------- Level 11 · Цвета · Colors & size (after Boss 2, Act III) ----------
    { id: "krasnyy", lvl: 11, ru: "Красный", tr: "krasnyy", en: "Red", emoji: "🔴", ex: "Красный цвет.", exEn: "The color red.", note: "Красный = red (also 'beautiful' long ago)." },
    { id: "siniy", lvl: 11, ru: "Синий", tr: "siniy", en: "Blue", emoji: "🔵", ex: "Синее небо.", exEn: "Blue sky.", note: "Deep blue; light blue is голубой." },
    { id: "belyy", lvl: 11, ru: "Белый", tr: "belyy", en: "White", emoji: "⚪", ex: "Белый снег.", exEn: "White snow.", note: "Белый = white." },
    { id: "chyornyy", lvl: 11, ru: "Чёрный", tr: "chyornyy", en: "Black", emoji: "⚫", ex: "Чёрная ночь.", exEn: "Black night.", note: "Ё = 'yo'." },
    { id: "bolshoy", lvl: 11, ru: "Большой", tr: "bol'shoy", en: "Big", emoji: "🐘", ex: "Большой дом.", exEn: "A big house.", note: "Большой = big / large." },
    { id: "malenkiy", lvl: 11, ru: "Маленький", tr: "malen'kiy", en: "Small", emoji: "🐜", ex: "Маленький кот.", exEn: "A small cat.", note: "Opposite of большой." },

    // ---------- Level 12 · Путешествие · Time & travel ----------
    { id: "segodnya", lvl: 12, ru: "Сегодня", tr: "segodnya", en: "Today", emoji: "📅", ex: "Сегодня пятница.", exEn: "Today is Friday.", note: "Today — right now." },
    { id: "zavtra", lvl: 12, ru: "Завтра", tr: "zavtra", en: "Tomorrow", emoji: "⏭️", ex: "Завтра будет дождь.", exEn: "Tomorrow it will rain.", note: "Tomorrow." },
    { id: "utro", lvl: 12, ru: "Утро", tr: "utro", en: "Morning", emoji: "🌅", ex: "Доброе утро!", exEn: "Good morning!", note: "Утро = morning." },
    { id: "noch", lvl: 12, ru: "Ночь", tr: "noch'", en: "Night", emoji: "🌃", ex: "Тихая ночь.", exEn: "Quiet night.", note: "Ч = 'ch'." },
    { id: "gorod", lvl: 12, ru: "Город", tr: "gorod", en: "City", emoji: "🏙️", ex: "Большой город.", exEn: "A big city.", note: "Город = city / town." },
    { id: "doroga", lvl: 12, ru: "Дорога", tr: "doroga", en: "Road", emoji: "🛣️", ex: "Дорога домой.", exEn: "The road home.", note: "Дорога = road / way." },

    // ---------- Level 13 · Тело · Body ----------
    { id: "golova", lvl: 13, ru: "Голова", tr: "golova", en: "Head", emoji: "🧠", ex: "Голова болит.", exEn: "My head hurts.", note: "Голова = head." },
    { id: "ruka", lvl: 13, ru: "Рука", tr: "ruka", en: "Hand / Arm", emoji: "✋", ex: "Дай руку.", exEn: "Give me your hand.", note: "Рука covers both hand and arm." },
    { id: "noga", lvl: 13, ru: "Нога", tr: "noga", en: "Leg / Foot", emoji: "🦵", ex: "Нога устала.", exEn: "My leg is tired.", note: "Нога covers both leg and foot." },
    { id: "glaz", lvl: 13, ru: "Глаз", tr: "glaz", en: "Eye", emoji: "👁️", ex: "Один глаз.", exEn: "One eye.", note: "Plural глаза (eyes) is irregular." },
    { id: "serdtse", lvl: 13, ru: "Сердце", tr: "serdtse", en: "Heart", emoji: "❤️", ex: "Сердце бьётся.", exEn: "The heart beats.", note: "The д is silent — say 'sertse'." },
    { id: "litso", lvl: 13, ru: "Лицо", tr: "litso", en: "Face", emoji: "😊", ex: "У тебя доброе лицо.", exEn: "You have a kind face.", note: "Лицо = face; plural лица." },

    // ---------- Level 14 · Одежда · Clothes ----------
    { id: "rubashka", lvl: 14, ru: "Рубашка", tr: "rubashka", en: "Shirt", emoji: "👔", ex: "Белая рубашка.", exEn: "A white shirt.", note: "Рубашка = shirt." },
    { id: "plate", lvl: 14, ru: "Платье", tr: "plat'ye", en: "Dress", emoji: "👗", ex: "Красное платье.", exEn: "A red dress.", note: "Платье has a soft sign: plat-ye." },
    { id: "obuv", lvl: 14, ru: "Обувь", tr: "obuv'", en: "Shoes", emoji: "👟", ex: "Моя обувь новая.", exEn: "My shoes are new.", note: "Обувь = footwear / shoes; feminine." },
    { id: "shapka", lvl: 14, ru: "Шапка", tr: "shapka", en: "Hat", emoji: "🧢", ex: "Тёплая шапка.", exEn: "A warm hat.", note: "Ш sounds like 'sh'." },
    { id: "kurtka", lvl: 14, ru: "Куртка", tr: "kurtka", en: "Jacket", emoji: "🧥", ex: "Куртка на стуле.", exEn: "The jacket is on the chair.", note: "Куртка = jacket / coat." },
    { id: "palto", lvl: 14, ru: "Пальто", tr: "pal'to", en: "Coat", emoji: "🥼", ex: "Длинное пальто.", exEn: "A long coat.", note: "Пальто never changes form — it is indeclinable." },

    // ---------- Level 16 · Животные · Animals (Act IV) ----------
    { id: "kot", lvl: 16, ru: "Кот", tr: "kot", en: "Cat", emoji: "🐱", ex: "Кот спит.", exEn: "The cat is sleeping.", note: "Кот = male cat; кошка = cat." },
    { id: "sobaka", lvl: 16, ru: "Собака", tr: "sobaka", en: "Dog", emoji: "🐶", ex: "Собака бежит.", exEn: "The dog is running.", note: "Собака = dog." },
    { id: "ptitsa", lvl: 16, ru: "Птица", tr: "ptitsa", en: "Bird", emoji: "🐦", ex: "Птица поёт.", exEn: "The bird sings.", note: "Птица = bird." },
    { id: "ryba", lvl: 16, ru: "Рыба", tr: "ryba", en: "Fish", emoji: "🐟", ex: "Рыба в воде.", exEn: "The fish is in the water.", note: "Рыба = fish (animal and food)." },
    { id: "loshad", lvl: 16, ru: "Лошадь", tr: "loshad'", en: "Horse", emoji: "🐴", ex: "Лошадь белая.", exEn: "The horse is white.", note: "Лошадь is feminine; ь is soft." },
    { id: "medved", lvl: 16, ru: "Медведь", tr: "medved'", en: "Bear", emoji: "🐻", ex: "Медведь большой.", exEn: "The bear is big.", note: "Медведь literally means 'honey-eater'." },

    // ---------- Level 17 · Школа · School & work ----------
    { id: "kniga", lvl: 17, ru: "Книга", tr: "kniga", en: "Book", emoji: "📖", ex: "Книга на столе.", exEn: "The book is on the table.", note: "Книга = book." },
    { id: "slovo", lvl: 17, ru: "Слово", tr: "slovo", en: "Word", emoji: "💬", ex: "Новое слово.", exEn: "A new word.", note: "Слово = word; plural слова." },
    { id: "urok", lvl: 17, ru: "Урок", tr: "urok", en: "Lesson", emoji: "🎓", ex: "Урок начинается.", exEn: "The lesson begins.", note: "Урок = lesson / class." },
    { id: "rabota", lvl: 17, ru: "Работа", tr: "rabota", en: "Work / Job", emoji: "💼", ex: "Работа важна.", exEn: "Work is important.", note: "Работа = work or job." },
    { id: "uchitel", lvl: 17, ru: "Учитель", tr: "uchitel'", en: "Teacher", emoji: "👩‍🏫", ex: "Учитель добрый.", exEn: "The teacher is kind.", note: "Учитель = teacher; учительница = female teacher." },
    { id: "yazyk", lvl: 17, ru: "Язык", tr: "yazyk", en: "Language / Tongue", emoji: "🗣️", ex: "Русский язык.", exEn: "The Russian language.", note: "Язык means both language and tongue." },

    // ---------- Level 18 · Погода · Weather ----------
    { id: "dozhd", lvl: 18, ru: "Дождь", tr: "dozhd'", en: "Rain", emoji: "🌧️", ex: "Идёт дождь.", exEn: "It is raining.", note: "Дождь = rain; ж sounds like 'zh'." },
    { id: "sneg", lvl: 18, ru: "Снег", tr: "sneg", en: "Snow", emoji: "❄️", ex: "Белый снег.", exEn: "White snow.", note: "Снег = snow." },
    { id: "veter", lvl: 18, ru: "Ветер", tr: "veter", en: "Wind", emoji: "🌬️", ex: "Тёплый ветер.", exEn: "A warm wind.", note: "Ветер = wind." },
    { id: "oblako", lvl: 18, ru: "Облако", tr: "oblako", en: "Cloud", emoji: "☁️", ex: "Облако в небе.", exEn: "A cloud in the sky.", note: "Облако = cloud; plural облака." },
    { id: "tyoplyy", lvl: 18, ru: "Тёплый", tr: "tyoplyy", en: "Warm", emoji: "🌤️", ex: "Тёплый вечер.", exEn: "A warm evening.", note: "Ё sounds like 'yo'." },
    { id: "kholodnyy", lvl: 18, ru: "Холодный", tr: "kholodnyy", en: "Cold", emoji: "🥶", ex: "Холодный ветер.", exEn: "A cold wind.", note: "Холодный = cold (adjective)." },

    // ---------- Level 19 · Чувства · Feelings ----------
    { id: "schastye", lvl: 19, ru: "Счастье", tr: "schast'ye", en: "Happiness", emoji: "🌈", ex: "Счастье есть.", exEn: "Happiness exists.", note: "Счастье = happiness; сч sounds like 'shch'." },
    { id: "grustnyy", lvl: 19, ru: "Грустный", tr: "grustnyy", en: "Sad", emoji: "😢", ex: "Грустный фильм.", exEn: "A sad movie.", note: "Грустный = sad." },
    { id: "vesyolyy", lvl: 19, ru: "Весёлый", tr: "vesyolyy", en: "Cheerful", emoji: "😄", ex: "Весёлый друг.", exEn: "A cheerful friend.", note: "Ё sounds like 'yo'." },
    { id: "ustalyy", lvl: 19, ru: "Усталый", tr: "ustalyy", en: "Tired", emoji: "😴", ex: "Я усталый.", exEn: "I am tired.", note: "Усталый = tired; устал = (I am) tired." },
    { id: "strakh", lvl: 19, ru: "Страх", tr: "strakh", en: "Fear", emoji: "😨", ex: "Без страха.", exEn: "Without fear.", note: "Х sounds like a throaty 'h'." },
    { id: "mechta", lvl: 19, ru: "Мечта", tr: "mechta", en: "Dream", emoji: "💭", ex: "Моя мечта.", exEn: "My dream.", note: "Мечта = dream / wish." }
  ];

  const WORD_BY_ID = {};
  WORDS.forEach(w => { WORD_BY_ID[w.id] = w; });

  const ACTS = [
    { id: 1, name: "Act I · Gate of Echoes", sub: "Where the first words wake up." },
    { id: 2, name: "Act II · Prism Caverns", sub: "Deeper in, the words start to glow." },
    { id: 3, name: "Act III · Void Spire", sub: "The Void Emperor waits at the top." },
    { id: 4, name: "Act IV · Silent Citadel", sub: "Above the storm, the last words are waiting." }
  ];

  // Levels are strictly sorted by `n` (level number). Boss levels use all words learned so far.
  // For normal levels `hp` is the number of correct flips/questions (6..13); the real monster HP
  // is scaled by the hero's weapon damage so all six words in the level still appear.
  // Boss HP is the number of questions: every correct flip deals exactly 1 damage in boss fights.
  const LEVELS = [
    {
      id: "l1", n: 1, act: 1, kind: "level", ru: "Привет", en: "Greetings", title: "Echo Gate",
      tagline: "Six forgotten greetings echo in the gate. Listen, flip, strike!",
      clearLine: "The Echo Gate falls silent. The first words are yours again.",
      words: ["privet", "spasibo", "pozhaluysta", "da", "net", "zdravstvuyte"], hp: 6, hand: 3,
      monster: { type: "slime", name: "Echo Slime", palette: { a: "#63f6ff", b: "#3a6bff", glow: "#b8fdff", eye: "#061026" } }
    },
    {
      id: "l2", n: 2, act: 1, kind: "level", ru: "Числа", en: "Numbers", title: "Cipher Vault",
      tagline: "Count the runes before the vault counts you out.",
      clearLine: "The Cipher Vault unlocks — numbers spin back into place.",
      words: ["odin", "dva", "tri", "chetyre", "pyat", "shest"], hp: 6, hand: 3,
      monster: { type: "drone", name: "Digit Drone", palette: { a: "#a9ff68", b: "#19c6a4", glow: "#e2ffb0", eye: "#062018" } }
    },
    {
      id: "l3", n: 3, act: 1, kind: "level", ru: "Еда", en: "Food", title: "Hunger Halls",
      tagline: "The Mimic is hungry for the right word. Feed it steel.",
      clearLine: "The Hunger Halls are quiet. Even the Mimic burps politely.",
      words: ["voda", "khleb", "chay", "kofe", "moloko", "yabloko"], hp: 7, hand: 4,
      monster: { type: "mimic", name: "Munch Mimic", palette: { a: "#ffc24a", b: "#ff6a3d", glow: "#ffe7a8", eye: "#271003" } }
    },
    {
      id: "l4", n: 4, act: 1, kind: "level", ru: "Дом", en: "Home", title: "Hall of Keys",
      tagline: "Doors slam and keys rattle — name the things in the room to pass.",
      clearLine: "Every lock clicks open. The Hall of Keys is quiet again.",
      words: ["okno", "dver", "stol", "stul", "komnata", "klyuch"], hp: 7, hand: 4,
      monster: { type: "imp", name: "Latch Imp", palette: { a: "#ffd166", b: "#ff7a3d", glow: "#fff0c2", eye: "#2a1204" } }
    },
    {
      id: "b1", n: 5, act: 1, kind: "boss", ru: "Глюк-Дракон", en: "Glitch Dragon", title: "Boss · Glitch Dragon",
      tagline: "A boss made of every glitch — and every word from Act I. Its armor turns each right flip into one hit, so its HP is the number of questions you must answer.",
      clearLine: "The Glitch Dragon shatters into pixels. Act I is clear!",
      pool: ["l1", "l2", "l3", "l4"], bossHp: 10, hand: 4,
      monster: { type: "dragon", name: "Glitch Dragon", palette: { a: "#ff5ce1", b: "#6f4cff", glow: "#ffb8f4", eye: "#190a33" } }
    },
    {
      id: "l5", n: 6, act: 2, kind: "level", ru: "Семья", en: "People", title: "Kin Crypt",
      tagline: "A stone guardian remembers every face. Give the words back.",
      clearLine: "The Kin Crypt glows warm again. Names have power.",
      words: ["mama", "papa", "drug", "brat", "sestra", "rebyonok"], hp: 8, hand: 4,
      monster: { type: "golem", name: "Shadow Golem", palette: { a: "#9d8cff", b: "#4b3fd6", glow: "#d7ccff", eye: "#0e0930" } }
    },
    {
      id: "l6", n: 7, act: 2, kind: "level", ru: "Мир", en: "World", title: "Starfall Bay",
      tagline: "Sun, moon, sea and sky — the Wraith has swallowed them all.",
      clearLine: "Starfall Bay shines once more. The sky remembers its words.",
      words: ["solntse", "luna", "zvezda", "nebo", "more", "dom"], hp: 8, hand: 4,
      monster: { type: "wraith", name: "Star Wraith", palette: { a: "#67e8ff", b: "#7a5cff", glow: "#d6fbff", eye: "#0b0a2e" } }
    },
    {
      id: "l7", n: 8, act: 2, kind: "level", ru: "Действия", en: "Actions", title: "Pulse Foundry",
      tagline: "The foundry runs on verbs. Keep moving or get zapped.",
      clearLine: "The Pulse Foundry restarts — every action hums with new energy.",
      words: ["idti", "yest", "pit", "chitat", "govorit", "lyubit"], hp: 9, hand: 4,
      monster: { type: "imp", name: "Spark Imp", palette: { a: "#ffb04d", b: "#ff4f6d", glow: "#ffe4b0", eye: "#2a0713" } }
    },
    {
      id: "l8", n: 9, act: 2, kind: "level", ru: "Вопросы", en: "Questions", title: "Riddle Array",
      tagline: "A humming drone answers every question with another question.",
      clearLine: "The Riddle Array settles. Who, what, where, when, why, how — all yours.",
      words: ["kto", "chto", "gde", "kogda", "pochemu", "kak"], hp: 9, hand: 4,
      monster: { type: "drone", name: "Riddle Drone", palette: { a: "#b6ff7a", b: "#20c9a0", glow: "#e8ffc4", eye: "#052018" } }
    },
    {
      id: "b2", n: 10, act: 2, kind: "boss", ru: "Пожиратель Эха", en: "Echo Devourer", title: "Boss · Echo Devourer",
      tagline: "It eats echoes and spits static. Every word you know is a weapon — and every right flip is one hit.",
      clearLine: "The Echo Devourer is silenced. Act II is clear!",
      pool: ["l1", "l2", "l3", "l4", "l5", "l6", "l7", "l8"], bossHp: 14, hand: 4,
      monster: { type: "serpent", name: "Echo Devourer", palette: { a: "#5cffc8", b: "#2a7dff", glow: "#c9fff0", eye: "#041a1d" } }
    },
    {
      id: "l9", n: 11, act: 3, kind: "level", ru: "Цвета", en: "Colors", title: "Prism Chasm",
      tagline: "A crystal jelly splits the light into missing colors.",
      clearLine: "Prism Chasm blazes with colour. Red, blue, white — all restored.",
      words: ["krasnyy", "siniy", "belyy", "chyornyy", "bolshoy", "malenkiy"], hp: 10, hand: 4,
      monster: { type: "jelly", name: "Prism Jelly", palette: { a: "#ff7ad9", b: "#57c7ff", glow: "#fff0b8", eye: "#141034" } }
    },
    {
      id: "l10", n: 12, act: 3, kind: "level", ru: "Путешествие", en: "Travel", title: "Rift Road",
      tagline: "A shadow stalks the road between today and tomorrow.",
      clearLine: "The Rift Road opens. Every journey starts with a single word.",
      words: ["segodnya", "zavtra", "utro", "noch", "gorod", "doroga"], hp: 10, hand: 4,
      monster: { type: "stalker", name: "Rift Stalker", palette: { a: "#ff5ce1", b: "#ffb04d", glow: "#ffe0f8", eye: "#1c0620" } }
    },
    {
      id: "l11", n: 13, act: 3, kind: "level", ru: "Тело", en: "Body", title: "Bone Cloister",
      tagline: "A pale guardian made of parts asks you to name them all.",
      clearLine: "The Bone Cloister bows. Head, hand, heart — the words fit together.",
      words: ["golova", "ruka", "noga", "glaz", "serdtse", "litso"], hp: 11, hand: 4,
      monster: { type: "golem", name: "Bone Golem", palette: { a: "#d8e6c8", b: "#5d8f8a", glow: "#f5fff0", eye: "#081713" } }
    },
    {
      id: "l12", n: 14, act: 3, kind: "level", ru: "Одежда", en: "Clothes", title: "Thread Wraith's Wardrobe",
      tagline: "Coats and hats float in the dark. Pick the right word before it unravels.",
      clearLine: "The Thread Wraith stitches itself back together and lets you pass.",
      words: ["rubashka", "plate", "obuv", "shapka", "kurtka", "palto"], hp: 11, hand: 4,
      monster: { type: "wraith", name: "Thread Wraith", palette: { a: "#ff8bd8", b: "#6a4bff", glow: "#ffe0f8", eye: "#180832" } }
    },
    {
      id: "b3", n: 15, act: 3, kind: "boss", ru: "Император Пустоты", en: "Void Emperor", title: "Boss · Void Emperor",
      tagline: "The master of the Void Spire. All 72 words stand with you now — each right flip is one hit against its 18 HP.",
      clearLine: "The Void Emperor dissolves into stardust. Act III is clear — but a colder silence waits above.",
      pool: ["l1", "l2", "l3", "l4", "l5", "l6", "l7", "l8", "l9", "l10", "l11", "l12"], bossHp: 18, hand: 5,
      monster: { type: "emperor", name: "Void Emperor", palette: { a: "#a78bff", b: "#3b1cff", glow: "#ffe680", eye: "#06031c" } }
    },
    {
      id: "l13", n: 16, act: 4, kind: "level", ru: "Животные", en: "Animals", title: "Wild Warren",
      tagline: "Eyes glint between the roots. Name the creatures to calm them.",
      clearLine: "The Wild Warren settles. Cats purr, birds sing, the bear wanders off.",
      words: ["kot", "sobaka", "ptitsa", "ryba", "loshad", "medved"], hp: 12, hand: 4,
      monster: { type: "stalker", name: "Wild Stalker", palette: { a: "#a8ff6a", b: "#e08b2d", glow: "#f4ffd0", eye: "#14200a" } }
    },
    {
      id: "l14", n: 17, act: 4, kind: "level", ru: "Школа", en: "School & work", title: "Ink Library",
      tagline: "A slime has swallowed the lesson book. Flip the words back out.",
      clearLine: "The Ink Library is legible again. Class is in session.",
      words: ["kniga", "slovo", "urok", "rabota", "uchitel", "yazyk"], hp: 12, hand: 4,
      monster: { type: "slime", name: "Ink Slime", palette: { a: "#6ac8ff", b: "#3d5cff", glow: "#e0f4ff", eye: "#06102a" } }
    },
    {
      id: "l15", n: 18, act: 4, kind: "level", ru: "Погода", en: "Weather", title: "Storm Terrace",
      tagline: "Rain, snow and wind hammer the terrace. A storm jelly crackles above.",
      clearLine: "The storm passes and the clouds part. The terrace is warm again.",
      words: ["dozhd", "sneg", "veter", "oblako", "tyoplyy", "kholodnyy"], hp: 13, hand: 4,
      monster: { type: "jelly", name: "Storm Jelly", palette: { a: "#7de8ff", b: "#8b6cff", glow: "#eafcff", eye: "#0b0c2e" } }
    },
    {
      id: "l16", n: 19, act: 4, kind: "level", ru: "Чувства", en: "Feelings", title: "Hall of Hearts",
      tagline: "A dream serpent coils around the last door, tasting every feeling.",
      clearLine: "The Hall of Hearts glows softly. Every feeling has a name now.",
      words: ["schastye", "grustnyy", "vesyolyy", "ustalyy", "strakh", "mechta"], hp: 13, hand: 4,
      monster: { type: "serpent", name: "Dream Serpent", palette: { a: "#c79cff", b: "#ff6fae", glow: "#f3e4ff", eye: "#180a2e" } }
    },
    {
      id: "b4", n: 20, act: 4, kind: "boss", ru: "Король Тишины", en: "The Silent King", title: "Boss · The Silent King",
      tagline: "The last silence at the top of the Citadel. Every word you have learned answers the call — 24 HP means 24 questions.",
      clearLine: "The Silent King falls and every word rings out at once. The Lexicon Core is whole — Novaya Zarya will speak again, thanks to you, Wordrunner!",
      pool: ["l1", "l2", "l3", "l4", "l5", "l6", "l7", "l8", "l9", "l10", "l11", "l12", "l13", "l14", "l15", "l16"], bossHp: 24, hand: 5,
      monster: { type: "emperor", name: "The Silent King", palette: { a: "#d7ecff", b: "#4a6cff", glow: "#ffffff", eye: "#040a20" } }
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
      text: "You are a Wordrunner: a hero with a weapon and a deck of living flashcards. Every Russian rune you flip becomes a spell — and every word you learn becomes a weapon.",
      glyph: "⚔"
    },
    {
      tag: "Chapter 3 · Learn. Slash. Rise.",
      title: "Fall, learn, return.",
      text: "Match the Russian card to the monster's demand and strike. A wrong flip costs a heart. Lose them all and you fall — but the words stay with you. Four acts, four bosses, and a silent king await at the top of the Citadel.",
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
    { id: "collector_all", icon: "🌌", name: "Living Lexicon", desc: "Answer all 96 Russian words correctly at least once." },
    { id: "armed", icon: "🎁", name: "Armed & Ready", desc: "Win a bonus fight and claim a reward." },
    { id: "blade_3", icon: "🗡", name: "Weapon Master", desc: "Upgrade your weapon to level 3." },
    { id: "aegis_3", icon: "🛡", name: "Iron Will", desc: "Upgrade your armor to level 3." },
    { id: "star_gazer", icon: "🌟", name: "Star Gazer", desc: "Earn 3 stars on 5 different levels." },
    { id: "void_breaker", icon: "👑", name: "Void Breaker", desc: "Defeat the Void Emperor and clear Act III." },
    { id: "silent_breaker", icon: "🏆", name: "Silence Broken", desc: "Defeat the Silent King and clear the Citadel." }
  ];

  window.SLOVO_DATA = {
    lang: "ru",
    langLabel: "Russian",
    APP_VERSION: "1.0.0",
    APP_UPDATED: "2 Jan 2027, 11:02AM",
    futureNote: "Russian pack active. A Chinese (zh) pack can be added later with the same data shape.",
    WORDS, WORD_BY_ID, ACTS, LEVELS, BONUS_MONSTER, BONUS_HP, BONUS_HAND,
    MAX_SWORD, MAX_ARMOR, BASE_HP, STORY, ACHIEVEMENTS,
    levelById(id) { return LEVELS.find(l => l.id === id) || null; }
  };
})();
