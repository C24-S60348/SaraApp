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
    { id: "slovo", lvl: 17, ru: "Слово", tr: "slovo", en: "Word", emoji: "💬", ex: "Новое слово.", exEn: "A new word.", note: "Слово = word — the game is named after it! Plural: слова." },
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
    { id: "mechta", lvl: 19, ru: "Мечта", tr: "mechta", en: "Dream", emoji: "💭", ex: "Моя мечта.", exEn: "My dream.", note: "Мечта = dream / wish." },

    // ---------- Level 21 · Технологии · Technology (Act V) ----------
    { id: "kompyuter", lvl: 21, ru: "Компьютер", tr: "komp'yuter", en: "Computer", emoji: "💻", ex: "Мой компьютер новый.", exEn: "My computer is new.", note: "Компьютер = computer; sounds like the English word." },
    { id: "telefon", lvl: 21, ru: "Телефон", tr: "telefon", en: "Phone", emoji: "📱", ex: "Телефон звонит.", exEn: "The phone is ringing.", note: "Телефон = phone / telephone." },
    { id: "internet", lvl: 21, ru: "Интернет", tr: "internet", en: "Internet", emoji: "🌐", ex: "Интернет быстрый.", exEn: "The internet is fast.", note: "Интернет = internet." },
    { id: "ekran", lvl: 21, ru: "Экран", tr: "ekran", en: "Screen", emoji: "🖥️", ex: "Экран яркий.", exEn: "The screen is bright.", note: "Экран = screen." },
    { id: "knopka", lvl: 21, ru: "Кнопка", tr: "knopka", en: "Button", emoji: "🔘", ex: "Нажми кнопку.", exEn: "Press the button.", note: "Кнопка = button." },
    { id: "parol", lvl: 21, ru: "Пароль", tr: "parol'", en: "Password", emoji: "🔐", ex: "Забудь пароль?", exEn: "Forgot your password?", note: "Пароль = password; masculine, soft final l." },

    // ---------- Level 22 · Распорядок · Daily routine (Act V) ----------
    { id: "vstavat", lvl: 22, ru: "Вставать", tr: "vstavat'", en: "To get up", emoji: "🌅", ex: "Я встаю рано.", exEn: "I get up early.", note: "Вставать = to get up; я встаю = I get up." },
    { id: "umyvatsya", lvl: 22, ru: "Умываться", tr: "umyvat'sya", en: "To wash up", emoji: "🧼", ex: "Я умываюсь утром.", exEn: "I wash up in the morning.", note: "Умываться = to wash oneself." },
    { id: "zavtrakat", lvl: 22, ru: "Завтракать", tr: "zavtrakat'", en: "To have breakfast", emoji: "🥣", ex: "Мы завтракаем вместе.", exEn: "We have breakfast together.", note: "Завтракать = to have breakfast." },
    { id: "speshit", lvl: 22, ru: "Спешить", tr: "speshit'", en: "To hurry", emoji: "🏃", ex: "Я спешу на работу.", exEn: "I am hurrying to work.", note: "Спешить = to hurry / be in a hurry." },
    { id: "otdykhat", lvl: 22, ru: "Отдыхать", tr: "otdykhat'", en: "To rest", emoji: "😌", ex: "Мы отдыхаем дома.", exEn: "We rest at home.", note: "Отдыхать = to rest / relax." },
    { id: "lozhitsya", lvl: 22, ru: "Ложиться", tr: "lozhit'sya", en: "To go to bed", emoji: "🛏️", ex: "Пора ложиться спать.", exEn: "It is time to go to bed.", note: "Ложиться спать = to go to bed." },

    // ---------- Level 23 · Природа · Nature (Act V) ----------
    { id: "derevo", lvl: 23, ru: "Дерево", tr: "derevo", en: "Tree", emoji: "🌳", ex: "Дерево высокое.", exEn: "The tree is tall.", note: "Дерево = tree; plural деревья." },
    { id: "tsvetok", lvl: 23, ru: "Цветок", tr: "tsvetok", en: "Flower", emoji: "🌸", ex: "Цветок красивый.", exEn: "The flower is beautiful.", note: "Цветок = flower; plural цветы." },
    { id: "trava", lvl: 23, ru: "Трава", tr: "trava", en: "Grass", emoji: "🌿", ex: "Трава зелёная.", exEn: "The grass is green.", note: "Трава = grass." },
    { id: "reka", lvl: 23, ru: "Река", tr: "reka", en: "River", emoji: "🏞️", ex: "Река широкая.", exEn: "The river is wide.", note: "Река = river." },
    { id: "gora", lvl: 23, ru: "Гора", tr: "gora", en: "Mountain", emoji: "⛰️", ex: "Гора высокая.", exEn: "The mountain is high.", note: "Гора = mountain." },
    { id: "les", lvl: 23, ru: "Лес", tr: "les", en: "Forest", emoji: "🌲", ex: "Лес шумит.", exEn: "The forest rustles.", note: "Лес = forest / woods." },

    // ---------- Level 24 · Профессии · Jobs (Act V) ----------
    { id: "vrach", lvl: 24, ru: "Врач", tr: "vrach", en: "Doctor", emoji: "🩺", ex: "Врач помогает людям.", exEn: "The doctor helps people.", note: "Врач = doctor; ends with a 'ch' sound." },
    { id: "povar", lvl: 24, ru: "Повар", tr: "povar", en: "Cook", emoji: "👨‍🍳", ex: "Повар готовит суп.", exEn: "The cook is making soup.", note: "Повар = cook / chef." },
    { id: "voditel", lvl: 24, ru: "Водитель", tr: "voditel'", en: "Driver", emoji: "🚗", ex: "Водитель ведёт автобус.", exEn: "The driver drives the bus.", note: "Водитель = driver." },
    { id: "inzhener", lvl: 24, ru: "Инженер", tr: "inzhener", en: "Engineer", emoji: "👷", ex: "Инженер строит мост.", exEn: "The engineer builds a bridge.", note: "Инженер = engineer." },
    { id: "khudozhnik", lvl: 24, ru: "Художник", tr: "khudozhnik", en: "Artist", emoji: "🎨", ex: "Художник рисует море.", exEn: "The artist paints the sea.", note: "Художник = artist / painter." },
    { id: "prodavets", lvl: 24, ru: "Продавец", tr: "prodavets", en: "Seller", emoji: "🛒", ex: "Продавец продаёт хлеб.", exEn: "The seller sells bread.", note: "Продавец = seller / shop assistant." },

    // ---------- Level 26 · Вкусы · Tastes (Act VI) ----------
    { id: "sladkiy", lvl: 26, ru: "Сладкий", tr: "sladkiy", en: "Sweet", emoji: "🍬", ex: "Сладкий шоколад.", exEn: "Sweet chocolate.", note: "Сладкий = sweet." },
    { id: "solyonyy", lvl: 26, ru: "Солёный", tr: "solyonyy", en: "Salty", emoji: "🧂", ex: "Солёный суп.", exEn: "Salty soup.", note: "Солёный = salty; ё sounds like 'yo'." },
    { id: "ostryy", lvl: 26, ru: "Острый", tr: "ostryy", en: "Spicy", emoji: "🌶️", ex: "Острый перец.", exEn: "A hot pepper.", note: "Острый = spicy / sharp." },
    { id: "svezhiy", lvl: 26, ru: "Свежий", tr: "svezhiy", en: "Fresh", emoji: "🥬", ex: "Свежий хлеб.", exEn: "Fresh bread.", note: "Свежий = fresh." },
    { id: "vkusnyy", lvl: 26, ru: "Вкусный", tr: "vkusnyy", en: "Tasty", emoji: "😋", ex: "Вкусный обед.", exEn: "A tasty lunch.", note: "Вкусный = tasty / delicious." },
    { id: "goryachiy", lvl: 26, ru: "Горячий", tr: "goryachiy", en: "Hot (temperature)", emoji: "♨️", ex: "Горячий чай.", exEn: "Hot tea.", note: "Горячий = hot to the touch; spicy is острый." },

    // ---------- Level 27 · Транспорт · Transport (Act VI) ----------
    { id: "mashina", lvl: 27, ru: "Машина", tr: "mashina", en: "Car", emoji: "🚙", ex: "Машина едет быстро.", exEn: "The car goes fast.", note: "Машина = car; also means machine." },
    { id: "avtobus", lvl: 27, ru: "Автобус", tr: "avtobus", en: "Bus", emoji: "🚌", ex: "Автобус ждёт нас.", exEn: "The bus is waiting for us.", note: "Автобус = bus." },
    { id: "poyezd", lvl: 27, ru: "Поезд", tr: "poyezd", en: "Train", emoji: "🚆", ex: "Поезд прибывает.", exEn: "The train is arriving.", note: "Поезд = train; 'е' after 'о' sounds like 'ye'." },
    { id: "samolyot", lvl: 27, ru: "Самолёт", tr: "samolyot", en: "Airplane", emoji: "✈️", ex: "Самолёт летит высоко.", exEn: "The plane flies high.", note: "Самолёт = airplane; literally 'self-flyer'." },
    { id: "velosiped", lvl: 27, ru: "Велосипед", tr: "velosiped", en: "Bicycle", emoji: "🚲", ex: "Я еду на велосипеде.", exEn: "I ride a bicycle.", note: "Велосипед = bicycle." },
    { id: "metro", lvl: 27, ru: "Метро", tr: "metro", en: "Metro", emoji: "🚇", ex: "Метро в центре города.", exEn: "The metro is in the city centre.", note: "Метро = metro / subway; never changes form." },

    // ---------- Level 28 · Общение · Communication (Act VI) ----------
    { id: "izvinite", lvl: 28, ru: "Извините", tr: "izvinite", en: "Excuse me", emoji: "🙇", ex: "Извините, где метро?", exEn: "Excuse me, where is the metro?", note: "Извините = excuse me / sorry (formal or plural)." },
    { id: "konechno", lvl: 28, ru: "Конечно", tr: "konechno", en: "Of course", emoji: "👌", ex: "Конечно, помогу!", exEn: "Of course, I'll help!", note: "Конечно = of course; 'ч' sounds like 'sh' here." },
    { id: "soglasen", lvl: 28, ru: "Согласен", tr: "soglasen", en: "I agree", emoji: "✅", ex: "Я согласен с тобой.", exEn: "I agree with you.", note: "Согласен = I agree (said by a man); согласна = by a woman." },
    { id: "vopros", lvl: 28, ru: "Вопрос", tr: "vopros", en: "Question", emoji: "❓", ex: "У меня вопрос.", exEn: "I have a question.", note: "Вопрос = question." },
    { id: "otvet", lvl: 28, ru: "Ответ", tr: "otvet", en: "Answer", emoji: "💡", ex: "Это правильный ответ.", exEn: "That is the right answer.", note: "Ответ = answer." },
    { id: "pravda", lvl: 28, ru: "Правда", tr: "pravda", en: "Truth / Really", emoji: "📰", ex: "Это правда?", exEn: "Is that true?", note: "Правда = truth; also 'really?' in conversation." },

    // ---------- Level 29 · Время · Time (Act VI) ----------
    { id: "chas", lvl: 29, ru: "Час", tr: "chas", en: "Hour", emoji: "🕐", ex: "Один час.", exEn: "One hour.", note: "Час = hour; plural часы can also mean a clock." },
    { id: "minuta", lvl: 29, ru: "Минута", tr: "minuta", en: "Minute", emoji: "⏱️", ex: "Подожди минуту.", exEn: "Wait a minute.", note: "Минута = minute." },
    { id: "nedelya", lvl: 29, ru: "Неделя", tr: "nedelya", en: "Week", emoji: "🗓️", ex: "На следующей неделе.", exEn: "Next week.", note: "Неделя = week." },
    { id: "mesyats", lvl: 29, ru: "Месяц", tr: "mesyats", en: "Month", emoji: "🌙", ex: "Месяц прошёл быстро.", exEn: "The month passed quickly.", note: "Месяц = month; also means moon." },
    { id: "god", lvl: 29, ru: "Год", tr: "god", en: "Year", emoji: "🎆", ex: "С Новым годом!", exEn: "Happy New Year!", note: "Год = year; plural годы." },
    { id: "seychas", lvl: 29, ru: "Сейчас", tr: "seychas", en: "Now", emoji: "⏳", ex: "Сделай это сейчас.", exEn: "Do it now.", note: "Сейчас = now / right now." },

    // ---------- Level 31 · Космос · Space (Act VII) ----------
    { id: "kosmos", lvl: 31, ru: "Космос", tr: "kosmos", en: "Space", emoji: "🌌", ex: "Космос полон звёзд.", exEn: "Space is full of stars.", note: "Космос = space / the cosmos." },
    { id: "planeta", lvl: 31, ru: "Планета", tr: "planeta", en: "Planet", emoji: "🪐", ex: "Наша планета — Земля.", exEn: "Our planet is Earth.", note: "Планета = planet." },
    { id: "raketa", lvl: 31, ru: "Ракета", tr: "raketa", en: "Rocket", emoji: "🚀", ex: "Ракета летит в космос.", exEn: "The rocket flies into space.", note: "Ракета = rocket." },
    { id: "sputnik", lvl: 31, ru: "Спутник", tr: "sputnik", en: "Satellite", emoji: "🛰️", ex: "Спутник летит над Землёй.", exEn: "The satellite flies over Earth.", note: "Спутник = satellite; also travelling companion." },
    { id: "kosmonavt", lvl: 31, ru: "Космонавт", tr: "kosmonavt", en: "Cosmonaut", emoji: "👨‍🚀", ex: "Космонавт видит Землю.", exEn: "The cosmonaut sees Earth.", note: "Космонавт = cosmonaut / astronaut (the Russian term)." },
    { id: "teleskop", lvl: 31, ru: "Телескоп", tr: "teleskop", en: "Telescope", emoji: "🔭", ex: "В телескоп видно луну.", exEn: "The moon is visible through the telescope.", note: "Телескоп = telescope." },

    // ---------- Level 32 · Музыка · Music (Act VII) ----------
    { id: "muzyka", lvl: 32, ru: "Музыка", tr: "muzyka", en: "Music", emoji: "🎵", ex: "Я слушаю музыку.", exEn: "I listen to music.", note: "Музыка = music." },
    { id: "pesnya", lvl: 32, ru: "Песня", tr: "pesnya", en: "Song", emoji: "🎤", ex: "Эта песня красивая.", exEn: "This song is beautiful.", note: "Песня = song." },
    { id: "gitara", lvl: 32, ru: "Гитара", tr: "gitara", en: "Guitar", emoji: "🎸", ex: "Он играет на гитаре.", exEn: "He plays the guitar.", note: "Гитара = guitar; играть на гитаре = to play the guitar." },
    { id: "baraban", lvl: 32, ru: "Барабан", tr: "baraban", en: "Drum", emoji: "🥁", ex: "Барабан громко звучит.", exEn: "The drum sounds loud.", note: "Барабан = drum." },
    { id: "skripka", lvl: 32, ru: "Скрипка", tr: "skripka", en: "Violin", emoji: "🎻", ex: "Скрипка поёт нежно.", exEn: "The violin sings softly.", note: "Скрипка = violin." },
    { id: "pianino", lvl: 32, ru: "Пианино", tr: "pianino", en: "Piano", emoji: "🎹", ex: "Пианино стоит в зале.", exEn: "The piano stands in the hall.", note: "Пианино = upright piano; its form never changes." },

    // ---------- Level 33 · Кухня · Kitchen (Act VII) ----------
    { id: "lozhka", lvl: 33, ru: "Ложка", tr: "lozhka", en: "Spoon", emoji: "🥄", ex: "Дай мне ложку.", exEn: "Give me a spoon.", note: "Ложка = spoon; ж sounds like the 's' in 'measure'." },
    { id: "vilka", lvl: 33, ru: "Вилка", tr: "vilka", en: "Fork", emoji: "🍴", ex: "Вилка лежит справа.", exEn: "The fork is on the right.", note: "Вилка = fork." },
    { id: "tarelka", lvl: 33, ru: "Тарелка", tr: "tarelka", en: "Plate", emoji: "🍽️", ex: "Тарелка стоит на столе.", exEn: "The plate is on the table.", note: "Тарелка = plate / dish." },
    { id: "chashka", lvl: 33, ru: "Чашка", tr: "chashka", en: "Cup", emoji: "☕", ex: "Чашка чая согреет.", exEn: "A cup of tea will warm you.", note: "Чашка = cup; ч sounds like 'ch'." },
    { id: "nozh", lvl: 33, ru: "Нож", tr: "nozh", en: "Knife", emoji: "🔪", ex: "Нож острый.", exEn: "The knife is sharp.", note: "Нож = knife; final ж sounds like the 's' in 'measure'." },
    { id: "sakhar", lvl: 33, ru: "Сахар", tr: "sakhar", en: "Sugar", emoji: "🍬", ex: "Сахар сладкий.", exEn: "Sugar is sweet.", note: "Сахар = sugar." },

    // ---------- Level 34 · Покупки · Shopping (Act VII) ----------
    { id: "magazin", lvl: 34, ru: "Магазин", tr: "magazin", en: "Shop", emoji: "🏪", ex: "Магазин открыт до восьми.", exEn: "The shop is open until eight.", note: "Магазин = shop / store." },
    { id: "dengi", lvl: 34, ru: "Деньги", tr: "dengi", en: "Money", emoji: "💰", ex: "У меня есть деньги.", exEn: "I have money.", note: "Деньги = money; always plural." },
    { id: "tsena", lvl: 34, ru: "Цена", tr: "tsena", en: "Price", emoji: "🏷️", ex: "Какая цена?", exEn: "What is the price?", note: "Цена = price; ц sounds like 'ts'." },
    { id: "kupit", lvl: 34, ru: "Купить", tr: "kupit'", en: "To buy", emoji: "🛒", ex: "Я хочу купить хлеб.", exEn: "I want to buy bread.", note: "Купить = to buy (perfective)." },
    { id: "prodavat", lvl: 34, ru: "Продавать", tr: "prodavat'", en: "To sell", emoji: "💱", ex: "Он продаёт машину.", exEn: "He is selling a car.", note: "Продавать = to sell (imperfective)." },
    { id: "dorogoy", lvl: 34, ru: "Дорогой", tr: "dorogoy", en: "Expensive", emoji: "💎", ex: "Этот телефон дорогой.", exEn: "This phone is expensive.", note: "Дорогой = expensive; also 'dear' when addressing someone." },

    // ---------- Level 36 · Сказки · Fairy tales (Act VIII) ----------
    { id: "zamok", lvl: 36, ru: "Замок", tr: "zamok", en: "Castle", emoji: "🏰", ex: "Замок стоит на горе.", exEn: "The castle stands on a mountain.", note: "За́мок = castle; замо́к = lock." },
    { id: "drakon", lvl: 36, ru: "Дракон", tr: "drakon", en: "Dragon", emoji: "🐉", ex: "Дракон охраняет замок.", exEn: "The dragon guards the castle.", note: "Дракон = dragon." },
    { id: "rytsar", lvl: 36, ru: "Рыцарь", tr: "rytsar'", en: "Knight", emoji: "⚔️", ex: "Рыцарь смелый и честный.", exEn: "The knight is brave and honest.", note: "Рыцарь = knight; ь makes the 'r' soft." },
    { id: "mech", lvl: 36, ru: "Меч", tr: "mech", en: "Sword", emoji: "🗡️", ex: "Меч блестит на солнце.", exEn: "The sword shines in the sun.", note: "Меч = sword; ч sounds like 'ch'." },
    { id: "korona", lvl: 36, ru: "Корона", tr: "korona", en: "Crown", emoji: "👑", ex: "На короле золотая корона.", exEn: "The king wears a golden crown.", note: "Корона = crown." },
    { id: "volshebnik", lvl: 36, ru: "Волшебник", tr: "volshebnik", en: "Wizard", emoji: "🧙", ex: "Волшебник знает заклинание.", exEn: "The wizard knows a spell.", note: "Волшебник = wizard / magician." },

    // ---------- Level 37 · Праздник · Celebration (Act VIII) ----------
    { id: "prazdnik", lvl: 37, ru: "Праздник", tr: "prazdnik", en: "Holiday", emoji: "🎉", ex: "Сегодня большой праздник.", exEn: "Today is a big holiday.", note: "Праздник = holiday / celebration; д is often silent — say 'PRAZ-nik'." },
    { id: "podarok", lvl: 37, ru: "Подарок", tr: "podarok", en: "Gift", emoji: "🎁", ex: "Это подарок для тебя.", exEn: "This gift is for you.", note: "Подарок = gift / present." },
    { id: "tort", lvl: 37, ru: "Торт", tr: "tort", en: "Cake", emoji: "🎂", ex: "Торт с кремом.", exEn: "A cake with cream.", note: "Торт = cake (a layered cake)." },
    { id: "svecha", lvl: 37, ru: "Свеча", tr: "svecha", en: "Candle", emoji: "🕯️", ex: "Свеча горит на торте.", exEn: "A candle burns on the cake.", note: "Свеча = candle." },
    { id: "tanets", lvl: 37, ru: "Танец", tr: "tanets", en: "Dance", emoji: "💃", ex: "Этот танец весёлый.", exEn: "This dance is cheerful.", note: "Танец = dance; ц sounds like 'ts'." },
    { id: "gost", lvl: 37, ru: "Гость", tr: "gost'", en: "Guest", emoji: "🙋", ex: "К нам пришёл гость.", exEn: "A guest has come to us.", note: "Гость = guest; ь softens the 't'." },

    // ---------- Level 38 · Спорт · Sport (Act VIII) ----------
    { id: "sport", lvl: 38, ru: "Спорт", tr: "sport", en: "Sport", emoji: "🏅", ex: "Спорт делает нас сильными.", exEn: "Sport makes us strong.", note: "Спорт = sport / sports." },
    { id: "futbol", lvl: 38, ru: "Футбол", tr: "futbol", en: "Football", emoji: "⚽", ex: "Мы играем в футбол.", exEn: "We play football.", note: "Футбол = football / soccer." },
    { id: "myach", lvl: 38, ru: "Мяч", tr: "myach", en: "Ball", emoji: "🏀", ex: "Мяч летит в ворота.", exEn: "The ball flies into the goal.", note: "Мяч = ball; я sounds like 'ya'." },
    { id: "plyvat", lvl: 38, ru: "Плавать", tr: "plyvat'", en: "To swim", emoji: "🏊", ex: "Я люблю плавать в море.", exEn: "I love to swim in the sea.", note: "Плавать = to swim (repeatedly or for fun)." },
    { id: "begat", lvl: 38, ru: "Бегать", tr: "begat'", en: "To run", emoji: "🏃", ex: "Дети любят бегать.", exEn: "Children love to run.", note: "Бегать = to run (repeatedly or for fun)." },
    { id: "komanda", lvl: 38, ru: "Команда", tr: "komanda", en: "Team", emoji: "👥", ex: "Наша команда выиграла.", exEn: "Our team won.", note: "Команда = team; also command." },

    // ---------- Level 39 · Характер · Character (Act VIII) ----------
    { id: "dobryy", lvl: 39, ru: "Добрый", tr: "dobryy", en: "Kind", emoji: "😊", ex: "Он очень добрый человек.", exEn: "He is a very kind person.", note: "Добрый = kind / good." },
    { id: "smelyy", lvl: 39, ru: "Смелый", tr: "smelyy", en: "Brave", emoji: "🦁", ex: "Смелый рыцарь не боится.", exEn: "A brave knight is not afraid.", note: "Смелый = brave / bold." },
    { id: "umnyy", lvl: 39, ru: "Умный", tr: "umnyy", en: "Clever", emoji: "🧠", ex: "Она умная и весёлая.", exEn: "She is clever and cheerful.", note: "Умный = smart / clever." },
    { id: "chestnyy", lvl: 39, ru: "Честный", tr: "chestnyy", en: "Honest", emoji: "⚖️", ex: "Честный ответ лучший.", exEn: "An honest answer is best.", note: "Честный = honest; т is silent in -стн- — say 'CHES-nyy'." },
    { id: "lenivyy", lvl: 39, ru: "Ленивый", tr: "lenivyy", en: "Lazy", emoji: "🛋️", ex: "Ленивый кот спит весь день.", exEn: "The lazy cat sleeps all day.", note: "Ленивый = lazy." },
    { id: "silnyy", lvl: 39, ru: "Сильный", tr: "silnyy", en: "Strong", emoji: "💪", ex: "Сильный ветер дует.", exEn: "A strong wind is blowing.", note: "Сильный = strong." }
  ];

  const WORD_BY_ID = {};
  WORDS.forEach(w => { WORD_BY_ID[w.id] = w; });

  const ACTS = [
    { id: 1, name: "Act I · Gate of Echoes", sub: "Where the first words wake up." },
    { id: 2, name: "Act II · Prism Caverns", sub: "Deeper in, the words start to glow." },
    { id: 3, name: "Act III · Void Spire", sub: "The Void Emperor waits at the top." },
    { id: 4, name: "Act IV · Silent Citadel", sub: "Above the storm, the last words are waiting." },
    { id: 5, name: "Act V · Aurora Heights", sub: "Higher still, the words of the waking world shine." },
    { id: 6, name: "Act VI · Lexicon Core", sub: "At the summit, every word leads to the First Word." },
    { id: 7, name: "Act VII · Astral Archive", sub: "Beyond the Core, unspoken words drift among the stars." },
    { id: 8, name: "Act VIII · The Last Page", sub: "At the edge of every word, the Last Word is waiting." }
  ];

  // Levels are strictly sorted by `n` (level number). Boss levels use all words learned so far.
  // For normal levels `hp` is the number of correct flips/questions (6..21); the real monster HP
  // is scaled by the hero's weapon damage so all six words in the level still appear.
  // Boss HP is the number of questions: every correct flip deals exactly 1 damage in boss fights.
  const LEVELS = [
    {
      id: "l1", n: 1, act: 1, kind: "level", ru: "Привет", tr: "privet", en: "Greetings", title: "Echo Gate",
      tagline: "Six forgotten greetings echo in the gate. Listen, flip, strike!",
      clearLine: "The Echo Gate falls silent. The first words are yours again.",
      words: ["privet", "spasibo", "pozhaluysta", "da", "net", "zdravstvuyte"], hp: 6, hand: 3,
      monster: { type: "slime", name: "Echo Slime", palette: { a: "#63f6ff", b: "#3a6bff", glow: "#b8fdff", eye: "#061026" } }
    },
    {
      id: "l2", n: 2, act: 1, kind: "level", ru: "Числа", tr: "chisla", en: "Numbers", title: "Cipher Vault",
      tagline: "Count the runes before the vault counts you out.",
      clearLine: "The Cipher Vault unlocks — numbers spin back into place.",
      words: ["odin", "dva", "tri", "chetyre", "pyat", "shest"], hp: 6, hand: 3,
      monster: { type: "drone", name: "Digit Drone", palette: { a: "#a9ff68", b: "#19c6a4", glow: "#e2ffb0", eye: "#062018" } }
    },
    {
      id: "l3", n: 3, act: 1, kind: "level", ru: "Еда", tr: "yeda", en: "Food", title: "Hunger Halls",
      tagline: "The Mimic is hungry for the right word. Feed it steel.",
      clearLine: "The Hunger Halls are quiet. Even the Mimic burps politely.",
      words: ["voda", "khleb", "chay", "kofe", "moloko", "yabloko"], hp: 7, hand: 4,
      monster: { type: "mimic", name: "Munch Mimic", palette: { a: "#ffc24a", b: "#ff6a3d", glow: "#ffe7a8", eye: "#271003" } }
    },
    {
      id: "l4", n: 4, act: 1, kind: "level", ru: "Дом", tr: "dom", en: "Home", title: "Hall of Keys",
      tagline: "Doors slam and keys rattle — name the things in the room to pass.",
      clearLine: "Every lock clicks open. The Hall of Keys is quiet again.",
      words: ["okno", "dver", "stol", "stul", "komnata", "klyuch"], hp: 7, hand: 4,
      monster: { type: "imp", name: "Latch Imp", palette: { a: "#ffd166", b: "#ff7a3d", glow: "#fff0c2", eye: "#2a1204" } }
    },
    {
      id: "b1", n: 5, act: 1, kind: "boss", ru: "Глюк-Дракон", tr: "glyuk-drakon", en: "Glitch Dragon", title: "Boss · Glitch Dragon",
      tagline: "A boss made of every glitch — and every word from Act I. Its armor turns each right flip into one hit, so its HP is the number of questions you must answer.",
      clearLine: "The Glitch Dragon shatters into pixels. Act I is clear!",
      pool: ["l1", "l2", "l3", "l4"], bossHp: 10, hand: 4,
      monster: { type: "dragon", name: "Glitch Dragon", palette: { a: "#ff5ce1", b: "#6f4cff", glow: "#ffb8f4", eye: "#190a33" } }
    },
    {
      id: "l5", n: 6, act: 2, kind: "level", ru: "Семья", tr: "sem'ya", en: "People", title: "Kin Crypt",
      tagline: "A stone guardian remembers every face. Give the words back.",
      clearLine: "The Kin Crypt glows warm again. Names have power.",
      words: ["mama", "papa", "drug", "brat", "sestra", "rebyonok"], hp: 8, hand: 4,
      monster: { type: "golem", name: "Shadow Golem", palette: { a: "#9d8cff", b: "#4b3fd6", glow: "#d7ccff", eye: "#0e0930" } }
    },
    {
      id: "l6", n: 7, act: 2, kind: "level", ru: "Мир", tr: "mir", en: "World", title: "Starfall Bay",
      tagline: "Sun, moon, sea and sky — the Wraith has swallowed them all.",
      clearLine: "Starfall Bay shines once more. The sky remembers its words.",
      words: ["solntse", "luna", "zvezda", "nebo", "more", "dom"], hp: 8, hand: 4,
      monster: { type: "wraith", name: "Star Wraith", palette: { a: "#67e8ff", b: "#7a5cff", glow: "#d6fbff", eye: "#0b0a2e" } }
    },
    {
      id: "l7", n: 8, act: 2, kind: "level", ru: "Действия", tr: "deystviya", en: "Actions", title: "Pulse Foundry",
      tagline: "The foundry runs on verbs. Keep moving or get zapped.",
      clearLine: "The Pulse Foundry restarts — every action hums with new energy.",
      words: ["idti", "yest", "pit", "chitat", "govorit", "lyubit"], hp: 9, hand: 4,
      monster: { type: "imp", name: "Spark Imp", palette: { a: "#ffb04d", b: "#ff4f6d", glow: "#ffe4b0", eye: "#2a0713" } }
    },
    {
      id: "l8", n: 9, act: 2, kind: "level", ru: "Вопросы", tr: "voprosy", en: "Questions", title: "Riddle Array",
      tagline: "A humming drone answers every question with another question.",
      clearLine: "The Riddle Array settles. Who, what, where, when, why, how — all yours.",
      words: ["kto", "chto", "gde", "kogda", "pochemu", "kak"], hp: 9, hand: 4,
      monster: { type: "drone", name: "Riddle Drone", palette: { a: "#b6ff7a", b: "#20c9a0", glow: "#e8ffc4", eye: "#052018" } }
    },
    {
      id: "b2", n: 10, act: 2, kind: "boss", ru: "Пожиратель Эха", tr: "pozhiratel' ekha", en: "Echo Devourer", title: "Boss · Echo Devourer",
      tagline: "It eats echoes and spits static. Every word you know is a weapon — and every right flip is one hit.",
      clearLine: "The Echo Devourer is silenced. Act II is clear!",
      pool: ["l1", "l2", "l3", "l4", "l5", "l6", "l7", "l8"], bossHp: 14, hand: 4,
      monster: { type: "serpent", name: "Echo Devourer", palette: { a: "#5cffc8", b: "#2a7dff", glow: "#c9fff0", eye: "#041a1d" } }
    },
    {
      id: "l9", n: 11, act: 3, kind: "level", ru: "Цвета", tr: "tsveta", en: "Colors", title: "Prism Chasm",
      tagline: "A crystal jelly splits the light into missing colors.",
      clearLine: "Prism Chasm blazes with colour. Red, blue, white — all restored.",
      words: ["krasnyy", "siniy", "belyy", "chyornyy", "bolshoy", "malenkiy"], hp: 10, hand: 4,
      monster: { type: "jelly", name: "Prism Jelly", palette: { a: "#ff7ad9", b: "#57c7ff", glow: "#fff0b8", eye: "#141034" } }
    },
    {
      id: "l10", n: 12, act: 3, kind: "level", ru: "Путешествие", tr: "puteshestviye", en: "Travel", title: "Rift Road",
      tagline: "A shadow stalks the road between today and tomorrow.",
      clearLine: "The Rift Road opens. Every journey starts with a single word.",
      words: ["segodnya", "zavtra", "utro", "noch", "gorod", "doroga"], hp: 10, hand: 4,
      monster: { type: "stalker", name: "Rift Stalker", palette: { a: "#ff5ce1", b: "#ffb04d", glow: "#ffe0f8", eye: "#1c0620" } }
    },
    {
      id: "l11", n: 13, act: 3, kind: "level", ru: "Тело", tr: "telo", en: "Body", title: "Bone Cloister",
      tagline: "A pale guardian made of parts asks you to name them all.",
      clearLine: "The Bone Cloister bows. Head, hand, heart — the words fit together.",
      words: ["golova", "ruka", "noga", "glaz", "serdtse", "litso"], hp: 11, hand: 4,
      monster: { type: "golem", name: "Bone Golem", palette: { a: "#d8e6c8", b: "#5d8f8a", glow: "#f5fff0", eye: "#081713" } }
    },
    {
      id: "l12", n: 14, act: 3, kind: "level", ru: "Одежда", tr: "odezhda", en: "Clothes", title: "Thread Wraith's Wardrobe",
      tagline: "Coats and hats float in the dark. Pick the right word before it unravels.",
      clearLine: "The Thread Wraith stitches itself back together and lets you pass.",
      words: ["rubashka", "plate", "obuv", "shapka", "kurtka", "palto"], hp: 11, hand: 4,
      monster: { type: "wraith", name: "Thread Wraith", palette: { a: "#ff8bd8", b: "#6a4bff", glow: "#ffe0f8", eye: "#180832" } }
    },
    {
      id: "b3", n: 15, act: 3, kind: "boss", ru: "Император Пустоты", tr: "imperator pustoty", en: "Void Emperor", title: "Boss · Void Emperor",
      tagline: "The master of the Void Spire. All 72 words stand with you now — each right flip is one hit against its 18 HP.",
      clearLine: "The Void Emperor dissolves into stardust. Act III is clear — but a colder silence waits above.",
      pool: ["l1", "l2", "l3", "l4", "l5", "l6", "l7", "l8", "l9", "l10", "l11", "l12"], bossHp: 18, hand: 5,
      monster: { type: "emperor", name: "Void Emperor", palette: { a: "#a78bff", b: "#3b1cff", glow: "#ffe680", eye: "#06031c" } }
    },
    {
      id: "l13", n: 16, act: 4, kind: "level", ru: "Животные", tr: "zhivotnyye", en: "Animals", title: "Wild Warren",
      tagline: "Eyes glint between the roots. Name the creatures to calm them.",
      clearLine: "The Wild Warren settles. Cats purr, birds sing, the bear wanders off.",
      words: ["kot", "sobaka", "ptitsa", "ryba", "loshad", "medved"], hp: 12, hand: 4,
      monster: { type: "stalker", name: "Wild Stalker", palette: { a: "#a8ff6a", b: "#e08b2d", glow: "#f4ffd0", eye: "#14200a" } }
    },
    {
      id: "l14", n: 17, act: 4, kind: "level", ru: "Школа", tr: "shkola", en: "School & work", title: "Ink Library",
      tagline: "A slime has swallowed the lesson book. Flip the words back out.",
      clearLine: "The Ink Library is legible again. Class is in session.",
      words: ["kniga", "slovo", "urok", "rabota", "uchitel", "yazyk"], hp: 12, hand: 4,
      monster: { type: "slime", name: "Ink Slime", palette: { a: "#6ac8ff", b: "#3d5cff", glow: "#e0f4ff", eye: "#06102a" } }
    },
    {
      id: "l15", n: 18, act: 4, kind: "level", ru: "Погода", tr: "pogoda", en: "Weather", title: "Storm Terrace",
      tagline: "Rain, snow and wind hammer the terrace. A storm jelly crackles above.",
      clearLine: "The storm passes and the clouds part. The terrace is warm again.",
      words: ["dozhd", "sneg", "veter", "oblako", "tyoplyy", "kholodnyy"], hp: 13, hand: 4,
      monster: { type: "jelly", name: "Storm Jelly", palette: { a: "#7de8ff", b: "#8b6cff", glow: "#eafcff", eye: "#0b0c2e" } }
    },
    {
      id: "l16", n: 19, act: 4, kind: "level", ru: "Чувства", tr: "chuvstva", en: "Feelings", title: "Hall of Hearts",
      tagline: "A dream serpent coils around the last door, tasting every feeling.",
      clearLine: "The Hall of Hearts glows softly. Every feeling has a name now.",
      words: ["schastye", "grustnyy", "vesyolyy", "ustalyy", "strakh", "mechta"], hp: 13, hand: 4,
      monster: { type: "serpent", name: "Dream Serpent", palette: { a: "#c79cff", b: "#ff6fae", glow: "#f3e4ff", eye: "#180a2e" } }
    },
    {
      id: "b4", n: 20, act: 4, kind: "boss", ru: "Король Тишины", tr: "korol' tishiny", en: "The Silent King", title: "Boss · The Silent King",
      tagline: "The last silence at the top of the Citadel. Every word you have learned answers the call — 24 HP means 24 questions.",
      clearLine: "The Silent King falls and every word rings out at once. The Citadel is clear — but above it, the Lexicon Core still waits.",
      pool: ["l1", "l2", "l3", "l4", "l5", "l6", "l7", "l8", "l9", "l10", "l11", "l12", "l13", "l14", "l15", "l16"], bossHp: 24, hand: 5,
      monster: { type: "emperor", name: "The Silent King", palette: { a: "#d7ecff", b: "#4a6cff", glow: "#ffffff", eye: "#040a20" } }
    },
    {
      id: "l17", n: 21, act: 5, kind: "level", ru: "Технологии", tr: "tekhnologii", en: "Technology", title: "Circuit Bazaar",
      tagline: "Neon cables hum in the market stalls. Name the gadgets to power the gate.",
      clearLine: "The Circuit Bazaar lights up. Every screen and button answers your call.",
      words: ["kompyuter", "telefon", "internet", "ekran", "knopka", "parol"], hp: 14, hand: 4,
      monster: { type: "drone", name: "Circuit Drone", palette: { a: "#7ff5ff", b: "#5b6cff", glow: "#e6fbff", eye: "#080b2e" } }
    },
    {
      id: "l18", n: 22, act: 5, kind: "level", ru: "Распорядок", tr: "rasporyadok", en: "Daily routine", title: "Clockwork Lane",
      tagline: "A clockwork imp races the hands around the lane. Keep pace with the day.",
      clearLine: "The Clockwork Lane clicks into rhythm. Your day is yours to command.",
      words: ["vstavat", "umyvatsya", "zavtrakat", "speshit", "otdykhat", "lozhitsya"], hp: 14, hand: 4,
      monster: { type: "imp", name: "Clockwork Imp", palette: { a: "#ffd166", b: "#ff7a3d", glow: "#fff1c4", eye: "#2a1204" } }
    },
    {
      id: "l19", n: 23, act: 5, kind: "level", ru: "Природа", tr: "priroda", en: "Nature", title: "Mosslight Grove",
      tagline: "Roots shift and flowers glow in the dark. A moss golem guards the grove.",
      clearLine: "The Mosslight Grove breathes easy again. Trees, river and mountain stand in harmony.",
      words: ["derevo", "tsvetok", "trava", "reka", "gora", "les"], hp: 15, hand: 4,
      monster: { type: "golem", name: "Moss Golem", palette: { a: "#8dffb0", b: "#2f9e6b", glow: "#e2ffe9", eye: "#061a10" } }
    },
    {
      id: "l20", n: 24, act: 5, kind: "level", ru: "Профессии", tr: "professii", en: "Jobs", title: "Guild of Makers",
      tagline: "The guild hall is loud with hammers and orders. A mimic has taken the workshop.",
      clearLine: "The Guild of Makers cheers. Every craftsman gets back to work.",
      words: ["vrach", "povar", "voditel", "inzhener", "khudozhnik", "prodavets"], hp: 15, hand: 4,
      monster: { type: "mimic", name: "Guild Mimic", palette: { a: "#ffb86b", b: "#b85cff", glow: "#ffe6d6", eye: "#1b0b2a" } }
    },
    {
      id: "b5", n: 25, act: 5, kind: "boss", ru: "Небесный Страж", tr: "nebesnyy strazh", en: "Sky Warden", title: "Boss · Sky Warden",
      tagline: "The warden of Aurora Heights spreads wings of crackling light. Every word from the first 20 levels is your weapon — 28 HP means 28 questions.",
      clearLine: "The Sky Warden's wings dissolve into a curtain of aurora. Act V is clear!",
      pool: ["l1", "l2", "l3", "l4", "l5", "l6", "l7", "l8", "l9", "l10", "l11", "l12", "l13", "l14", "l15", "l16", "l17", "l18", "l19", "l20"], bossHp: 28, hand: 5,
      monster: { type: "dragon", name: "Sky Warden", palette: { a: "#7ff5ff", b: "#ffd166", glow: "#fff7cc", eye: "#0b1a2e" } }
    },
    {
      id: "l21", n: 26, act: 6, kind: "level", ru: "Вкусы", tr: "vkusy", en: "Tastes", title: "Flavour Foundry",
      tagline: "Vats of salt, sugar and spice bubble around a hungry slime. Get the tastes right.",
      clearLine: "The Flavour Foundry settles. Sweet, salty, spicy, fresh — every taste has a name.",
      words: ["sladkiy", "solyonyy", "ostryy", "svezhiy", "vkusnyy", "goryachiy"], hp: 16, hand: 4,
      monster: { type: "slime", name: "Flavour Slime", palette: { a: "#ff9f6b", b: "#ff5c8a", glow: "#ffe0cc", eye: "#2b0714" } }
    },
    {
      id: "l22", n: 27, act: 6, kind: "level", ru: "Транспорт", tr: "transport", en: "Transport", title: "Magnetic Rails",
      tagline: "Cars, trains and planes loop along glowing rails. A stalker races you through the junction.",
      clearLine: "The Magnetic Rails spark and hum. Every route out of the Core is open.",
      words: ["mashina", "avtobus", "poyezd", "samolyot", "velosiped", "metro"], hp: 16, hand: 4,
      monster: { type: "stalker", name: "Rail Stalker", palette: { a: "#6be8ff", b: "#ff7ad9", glow: "#e9fbff", eye: "#0c0b2c" } }
    },
    {
      id: "l23", n: 28, act: 6, kind: "level", ru: "Общение", tr: "obshcheniye", en: "Communication", title: "Signal Spire",
      tagline: "A phantom jelly echoes every question with static. Answer clearly to break through.",
      clearLine: "The Signal Spire clears and the echoes turn into friendly voices.",
      words: ["izvinite", "konechno", "soglasen", "vopros", "otvet", "pravda"], hp: 17, hand: 4,
      monster: { type: "jelly", name: "Echo Jelly", palette: { a: "#b79cff", b: "#5cffc8", glow: "#efe6ff", eye: "#10092e" } }
    },
    {
      id: "l24", n: 29, act: 6, kind: "level", ru: "Время", tr: "vremya", en: "Time", title: "Chrono Crown",
      tagline: "Hours, weeks and years spiral around a wraith made of ticking clocks.",
      clearLine: "The Chrono Crown stops spinning and the final door opens. Only the First Word remains.",
      words: ["chas", "minuta", "nedelya", "mesyats", "god", "seychas"], hp: 17, hand: 4,
      monster: { type: "wraith", name: "Chrono Wraith", palette: { a: "#ffd98a", b: "#6f6cff", glow: "#fff4d6", eye: "#120e30" } }
    },
    {
      id: "b6", n: 30, act: 6, kind: "boss", ru: "Первое Слово", tr: "pervoye slovo", en: "The First Word", title: "Boss · The First Word",
      tagline: "The source of every word in the Lexicon Core. All 144 words answer your call — 30 HP means 30 questions.",
      clearLine: "The First Word falls — and the whole city speaks again. Слово means “word”, and every word in the Lexicon Core is yours, Wordrunner!",
      pool: ["l1", "l2", "l3", "l4", "l5", "l6", "l7", "l8", "l9", "l10", "l11", "l12", "l13", "l14", "l15", "l16", "l17", "l18", "l19", "l20", "l21", "l22", "l23", "l24"], bossHp: 30, hand: 5,
      monster: { type: "emperor", name: "The First Word", palette: { a: "#ffe680", b: "#5ff0ff", glow: "#ffffff", eye: "#0a0f2a" } }
    },
    {
      id: "l25", n: 31, act: 7, kind: "level", ru: "Космос", tr: "kosmos", en: "Space", title: "Starfall Observatory",
      tagline: "Comets trace silent letters across the dome. Name the cosmos to steady the sky.",
      clearLine: "The observatory dome swings open. Every star has a name again.",
      words: ["kosmos", "planeta", "raketa", "sputnik", "kosmonavt", "teleskop"], hp: 18, hand: 4,
      monster: { type: "drone", name: "Orbit Drone", palette: { a: "#9bb8ff", b: "#5c6cff", glow: "#e8edff", eye: "#070a2a" } }
    },
    {
      id: "l26", n: 32, act: 7, kind: "level", ru: "Музыка", tr: "muzyka", en: "Music", title: "Resonance Hall",
      tagline: "Notes hang in the air like fireflies. A jelly hums every tune at once.",
      clearLine: "The Resonance Hall settles into harmony. Every song has its name again.",
      words: ["muzyka", "pesnya", "gitara", "baraban", "skripka", "pianino"], hp: 18, hand: 4,
      monster: { type: "jelly", name: "Melody Jelly", palette: { a: "#ff9edb", b: "#8b6cff", glow: "#ffe6f7", eye: "#1c0a2e" } }
    },
    {
      id: "l27", n: 33, act: 7, kind: "level", ru: "Кухня", tr: "kukhnya", en: "Kitchen", title: "Sizzling Galley",
      tagline: "Pots clatter and steam curls through the galley. A mimic is raiding the pantry.",
      clearLine: "The kitchen quiets down. Every dish and spoon is back in its place.",
      words: ["lozhka", "vilka", "tarelka", "chashka", "nozh", "sakhar"], hp: 19, hand: 4,
      monster: { type: "mimic", name: "Pantry Mimic", palette: { a: "#ffcf70", b: "#ff7a4d", glow: "#fff0d2", eye: "#281203" } }
    },
    {
      id: "l28", n: 34, act: 7, kind: "level", ru: "Покупки", tr: "pokupki", en: "Shopping", title: "Market of Mirrors",
      tagline: "Stalls glitter with strange coins and mirrored signs. A golem guards the till.",
      clearLine: "The Market of Mirrors clears. Every price tag reads true again.",
      words: ["magazin", "dengi", "tsena", "kupit", "prodavat", "dorogoy"], hp: 19, hand: 4,
      monster: { type: "golem", name: "Coin Golem", palette: { a: "#ffd98a", b: "#b8843d", glow: "#fff3cc", eye: "#241505" } }
    },
    {
      id: "b7", n: 35, act: 7, kind: "boss", ru: "Звёздный Архивариус", tr: "zvyozdnyy arkhivarius", en: "The Star Archivist", title: "Boss · The Star Archivist",
      tagline: "The keeper of the Astral Archive opens every book you have ever studied. All 168 words answer your call — 32 HP means 32 questions.",
      clearLine: "The Star Archivist closes the great ledger. Act VII is clear — and one blank page still waits below.",
      pool: ["l1", "l2", "l3", "l4", "l5", "l6", "l7", "l8", "l9", "l10", "l11", "l12", "l13", "l14", "l15", "l16", "l17", "l18", "l19", "l20", "l21", "l22", "l23", "l24", "l25", "l26", "l27", "l28"], bossHp: 32, hand: 5,
      monster: { type: "wraith", name: "Star Archivist", palette: { a: "#c9d4ff", b: "#7a5cff", glow: "#f0f4ff", eye: "#0a0b2e" } }
    },
    {
      id: "l29", n: 36, act: 8, kind: "level", ru: "Сказки", tr: "skazki", en: "Fairy tales", title: "Everafter Keep",
      tagline: "Towers rise out of storybook mist. A dragon stirs above the castle walls.",
      clearLine: "The fairy tale ends happily. The keep's banners fly bright again.",
      words: ["zamok", "drakon", "rytsar", "mech", "korona", "volshebnik"], hp: 20, hand: 4,
      monster: { type: "dragon", name: "Storybook Dragon", palette: { a: "#ffb3c7", b: "#c05cff", glow: "#ffe4ef", eye: "#1a0826" } }
    },
    {
      id: "l30", n: 37, act: 8, kind: "level", ru: "Праздник", tr: "prazdnik", en: "Celebration", title: "Lantern Festival",
      tagline: "Paper lanterns bob over a crowded square. A mischievous imp snuffs the candles.",
      clearLine: "The Lantern Festival glows brighter than ever. Every guest has a seat.",
      words: ["prazdnik", "podarok", "tort", "svecha", "tanets", "gost"], hp: 20, hand: 4,
      monster: { type: "imp", name: "Lantern Imp", palette: { a: "#ffdd7a", b: "#ff6a8a", glow: "#fff2cc", eye: "#260c12" } }
    },
    {
      id: "l31", n: 38, act: 8, kind: "level", ru: "Спорт", tr: "sport", en: "Sport", title: "Champion's Colosseum",
      tagline: "The crowd roars as a trophy golem charges down the track. Keep your footing.",
      clearLine: "The colosseum erupts in cheers. The champion's cup is yours.",
      words: ["sport", "futbol", "myach", "plyvat", "begat", "komanda"], hp: 21, hand: 4,
      monster: { type: "golem", name: "Trophy Golem", palette: { a: "#ffe07a", b: "#ff9a3d", glow: "#fff6cf", eye: "#2a1603" } }
    },
    {
      id: "l32", n: 39, act: 8, kind: "level", ru: "Характер", tr: "kharakter", en: "Character", title: "Mirror of Selves",
      tagline: "A thousand reflections watch from the glass. A stalker wears your own face.",
      clearLine: "The mirrors clear and every reflection smiles back. You know who you are.",
      words: ["dobryy", "smelyy", "umnyy", "chestnyy", "lenivyy", "silnyy"], hp: 21, hand: 4,
      monster: { type: "stalker", name: "Mirror Stalker", palette: { a: "#a9f0ff", b: "#7f6cff", glow: "#eefcff", eye: "#0a0a2e" } }
    },
    {
      id: "b8", n: 40, act: 8, kind: "boss", ru: "Последнее Слово", tr: "posledneye slovo", en: "The Last Word", title: "Boss · The Last Word",
      tagline: "The final page turns and the Last Word rises. All 192 words answer your call — 36 HP means 36 questions.",
      clearLine: "The Last Word falls and every page in the dungeon belongs to you. You are the Living Lexicon, Wordrunner!",
      pool: ["l1", "l2", "l3", "l4", "l5", "l6", "l7", "l8", "l9", "l10", "l11", "l12", "l13", "l14", "l15", "l16", "l17", "l18", "l19", "l20", "l21", "l22", "l23", "l24", "l25", "l26", "l27", "l28", "l29", "l30", "l31", "l32"], bossHp: 36, hand: 5,
      monster: { type: "emperor", name: "The Last Word", palette: { a: "#ffe9c7", b: "#ff6ad5", glow: "#ffffff", eye: "#1a0626" } }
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
      text: "In the neon city of Novaya Zarya, the Lexicon Core kept every word alive. Its name, Слово (Slovo), simply means “word”. Tonight the Void Emperor shattered it — and the city is losing its voice.",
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
      text: "Match the Russian card to the monster's demand and strike. A wrong flip costs a heart. Lose them all and you fall — but the words stay with you. Eight acts, eight bosses, and the First Word await beyond the Lexicon Core.",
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
    { id: "collector_all", icon: "🌌", name: "Living Lexicon", desc: "Answer all 192 Russian words correctly at least once." },
    { id: "armed", icon: "🎁", name: "Armed & Ready", desc: "Win a bonus fight and claim a reward." },
    { id: "blade_3", icon: "🗡", name: "Weapon Master", desc: "Upgrade your weapon to level 3." },
    { id: "aegis_3", icon: "🛡", name: "Iron Will", desc: "Upgrade your armor to level 3." },
    { id: "star_gazer", icon: "🌟", name: "Star Gazer", desc: "Earn 3 stars on 5 different levels." },
    { id: "void_breaker", icon: "👑", name: "Void Breaker", desc: "Defeat the Void Emperor and clear Act III." },
    { id: "silent_breaker", icon: "🏆", name: "Silence Broken", desc: "Defeat the Silent King and clear the Citadel." },
    { id: "sky_breaker", icon: "🌤", name: "Sky Breaker", desc: "Defeat the Sky Warden and clear Act V." },
    { id: "first_word", icon: "📜", name: "The First Word", desc: "Defeat the First Word and clear the Lexicon Core." },
    { id: "star_archivist", icon: "🌠", name: "Star Archivist", desc: "Defeat the Star Archivist and clear the Astral Archive." },
    { id: "last_word", icon: "📖", name: "The Last Word", desc: "Defeat the Last Word and clear the final page." }
  ];

  window.SLOVO_DATA = {
    lang: "ru",
    langLabel: "Russian",
    APP_VERSION: "1.7.2",
    APP_UPDATED: "2 Jan 2027, 8:10PM",
    futureNote: "Russian pack active. A Chinese (zh) pack can be added later with the same data shape.",
    WORDS, WORD_BY_ID, ACTS, LEVELS, BONUS_MONSTER, BONUS_HP, BONUS_HAND,
    MAX_SWORD, MAX_ARMOR, BASE_HP, STORY, ACHIEVEMENTS,
    levelById(id) { return LEVELS.find(l => l.id === id) || null; }
  };
})();
