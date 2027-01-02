// The apps shown on the home page. Each app has a to-do list inside it.
// To add or change something, edit this file (or just ask Claude).
// done: true  = finished,  done: false = still to do
window.APPS = [
  {
    id: "enpa",
    title: "ENPA",
    desc: "Learn Non-Profit Organization accounts with the Chess Club example: play the editable HTML edition — Mix & Match games for Subscription, Trading, Income & Expenditure and Statement of Financial Position.",
    link: "apps/enpa/index.html",
    linkLabel: "Open",
    items: [
      { t: "Editable HTML edition recreating the original Construct 3 lesson screen-for-screen (same layouts, typewriter text, sounds, pop-ups)", done: true },
      { t: "Editable HTML launcher and ZIP export", done: true },
      { t: "Mix & Match drag-and-drop games: Subscription, Trading, Income & Expenditure, Statement of Financial Position, with CHECK ANSWERS scoring", done: true },
      { t: "All wording, menu links and answer keys editable in apps/enpa/html/content.js", done: true },
      { t: "Built-in Quiz and Exercise menu buttons point to the real quiz/exercise pages (currently external placeholder links)", done: false },
      { t: "Test the full lesson flow on a real phone and tablet", done: false }
    ]
  },
  {
    id: "mainpage",
    title: "Main Page",
    desc: "A page of tiles (image, title, link) that you edit yourself in Settings. Shared for everyone through Firebase.",
    link: "main.html",
    linkLabel: "Open",
    items: [
      { t: "Main page showing tiles with image, title and link", done: true },
      { t: "Settings page with password: add, edit, reorder, delete tiles, upload image", done: true },
      { t: "Publish firebase.rules.json in the Firebase console (universal rules)", done: false },
      { t: "Change the temporary password (saraapp-main)", done: false }
    ]
  },
  {
    id: "chess",
    title: "Chess Coach",
    desc: "Adaptive chess coach: play the AI with move-by-move feedback, learn openings step by step and solve tactics puzzles. Your skills grow as you train.",
    link: "games/chess/index.html",
    items: [
      { t: "Adaptive coach dashboard: skill profile, welcome onboarding and daily plan", done: true },
      { t: "Play vs coach (Pawn / Knight / Bishop / Queen) with hint, undo, flip and move feedback", done: true },
      { t: "Opening lab: 7 openings with move explanations, key ideas and practice mode", done: true },
      { t: "13 puzzles in Mate in 1, Tactics and Endgames packs with hints and solutions", done: true },
      { t: "Online progress sync with a 4-letter code (Firebase)", done: true },
      { t: "Test the online sync with two real devices", done: false },
      { t: "Add more openings and puzzles", done: false }
    ]
  },
  {
    id: "planner",
    title: "Event Plan Maker",
    desc: "Plan a committee event: timeline with buffer, checklist, emcee script, deco notes and feedback form.",
    link: "planner.html",
    linkLabel: "Open",
    items: [
      { t: "Timeline with auto start/end times, buffer, PIC and description", done: true },
      { t: "Checklist (book place, food, goodies) with progress bar", done: true },
      { t: "Emcee script generated from the timeline", done: true },
      { t: "Deco items with PIC and notes", done: true },
      { t: "Feedback tab: Microsoft Form link, to-do and suggested questions", done: true },
      { t: "Info (suggestion) buttons for things we might forget", done: true },
      { t: "Bootstrap light design", done: true },
      { t: "Share one plan between phones (now saved per browser only)", done: false },
      { t: "Export the timeline as PDF or image", done: false }
    ]
  },
  {
    id: "tanam",
    title: "Tanam Tanam",
    desc: "A planting game. Pick a plant and learn how to grow it, from seed to harvest.",
    link: "games/tanam/index.html",
    items: [
      { t: "Main menu with a little plant and Play button", done: true },
      { t: "Pilih Tanaman screen with picture cards", done: true },
      { t: "How-to page with seed, growing stages and final result", done: true },
      { t: "Works in portrait and landscape", done: true },
      { t: "Plants that grow inside the dirt (carrot, sweet potato)", done: true },
      { t: "More plants: bayam, lobak merah, ubi keledek", done: true },
      { t: "Belajar Menanam: 8 chapters x 4 tahap (lesson + 5-question quiz), stars, unlocking, plant grows", done: true },
      { t: "Kuiz 2 Pemain: choose a plant AND a tahap (next step)", done: false },
      { t: "Kuiz 2 Pemain: plants grow with each right answer", done: true },
      { t: "Kuiz: one level per plant + Asas Menanam + Campuran Semua (9 levels), 20 questions each, 8 picked at random every game", done: true },
      { t: "Kuiz admin page: list of all 160 questions and answers, filter and search, password lock, opened from the gear (Tetapan) on Tanam Tanam", done: true },
      { t: "Change the admin password from the temporary one", done: false },
      { t: "Check the quiz questions for accuracy and wording", done: false },
      { t: "Kuiz: play side by side on one device (upright phone: face to face)", done: true },
      { t: "Kuiz online: create / join a room; see your friend's question, right or wrong, and plant (not their answers)", done: true },
      { t: "Firebase rules updated for the quiz (tanamRooms)", done: true },
      { t: "Test Kuiz online on two real devices", done: true },
      { t: "Edit questions from the admin page (needs a login so only you can change them)", done: false },
      { t: "Replace code-drawn pictures with Canva images", done: false },
      { t: "Add more plants (timun, terung, pandan)", done: false },
      { t: "Sound effects (menu, plant cards, watering, growing, harvest, lessons, quiz)", done: true },
      { t: "Background music", done: false },
      { t: "Save which plants the player already grew", done: false },
      { t: "English language option", done: false }
    ]
  },
  {
    id: "lari",
    title: "Lari Lari",
    desc: "A fast two-player reading race. Read the clue, tap the answer and jump past obstacles to the finish line!",
    link: "games/lari/index.html",
    items: [
      { t: "Menu with animated hero and 3 modes: Quick Game, Search Lobby, 2 Players 1 Screen", done: true },
      { t: "32 early-reader picture/word questions with 2-3 big buttons, read-aloud speaker and keyboard keys", done: true },
      { t: "Local 2-player split screen; face-to-face flipped layout on upright phones", done: true },
      { t: "Quick Game online auto-match (no room code) with synced 3-2-1 countdown", done: true },
      { t: "Search Lobby: live open-room list, Join, Open a Room, cancel and disconnect cleanup", done: true },
      { t: "Online race: opponent on top, you below, live progress bars, ranks and same winner on both screens", done: true },
      { t: "Wrong answers knock off a random leg or hand (label + hidden part); the 5th miss loses the ears and the race — local + online", done: true },
      { t: "Obstacle pop / jump / stumble animations, sound effects, confetti and result modal", done: true },
      { t: "Saved friendly player names for online races (no typing needed)", done: true },
      { t: "Replace code-drawn runners, obstacles and menu hero with Canva illustrations", done: false },
      { t: "Record voice-over for questions (more reliable than browser speech)", done: false },
      { t: "Background music", done: false },
      { t: "More question packs (Bahasa Melayu, phonics, colours) and a question editor", done: false },
      { t: "Clean up old lariRooms automatically", done: false }
    ]
  },
  {
    id: "lari3d",
    title: "Lari Lari 3D",
    desc: "The Lari Lari reading race in full 3D! Sprint along a tropical sunset boardwalk with bloom, reflections and streamed scenery — Quick Game, Search Lobby or 2 players on one screen.",
    link: "games/lari3d/index.html",
    items: [
      { t: "Procedural WebGL2 world: no 3D library, no model/texture files", done: true },
      { t: "Procedural animated runners (bunny Mimo, fox Kiko) and 10 obstacle models", done: true },
      { t: "Procedural textures, baked vertex lighting, emissive glow, exponential fog", done: true },
      { t: "Planar water reflections, HDR bloom, motion blur, ACES color grade & vignette", done: true },
      { t: "GPU instancing for railings, lights, reeds, fireflies, confetti and shadows", done: true },
      { t: "Ahead-only chunk streaming: build ahead, free GPU buffers behind the camera", done: true },
      { t: "FX panel with effect toggles, quality presets and live render stats", done: true },
      { t: "Same 3 modes as 2D: Quick Game, Search Lobby, 2 Players 1 Screen (flipped on upright phones)", done: true },
      { t: "Online race over lari3dRooms: synced countdown, live progress, winner on both screens", done: true },
      { t: "WebGL2 fallback card linking to the 2D game", done: true },
      { t: "Test online on two real devices", done: false },
      { t: "Background music / recorded voice-over", done: false },
      { t: "Optional: custom Canva art to replace procedural characters", done: false }
    ]
  },
  {
    id: "slovo",
    title: "Слово (Slovo) · Russian Word Dungeon",
    desc: "A neon flashcard dungeon adventure for learning Russian: choose a hero, awaken your sword, flip the right card to slash monsters, skip straight to Boss 5, and beat bosses in order to unlock the levels around them across eight acts (each boss pulls every word you have learned). Flawless clears unlock bonus fights that forge sword or armor upgrades.",
    link: "games/slovo/index.html",
    items: [
      { t: "Flashcard controls everywhere: Left/Right change card, Space flips (plus click/tap and on-screen buttons; no self-report)", done: true },
      { t: "Story intro (3 chapters), choose 1 of 6 heroes with different weapons (sword, staff, longbow, hammer, tome, daggers), weapon awakening scene, then the dungeon map", done: true },
      { t: "32 titled word levels + 8 bosses across 8 acts (Acts VII Astral Archive and VIII The Last Page added; bosses pull all previous words; boss HP = 1 damage per correct flip)", done: true },
      { t: "Boss-gated + sequential map: Level 1 and Boss 5 start open; clearing a level opens the next level in line; beating a boss unlocks the regular levels below it, the next level after it, and the next boss (Boss 5 -> Levels 2-4, 6 + Boss 10; Boss 10 -> Levels 6-9, 11 + Boss 15; ...)", done: true },
      { t: "192 Russian words with pronunciation, emoji, example sentence and memory note; Study / Word Codex popup (like Duels, from the map toolbar) sorted by titled levels with topic + title labels; Слово = Word explained in story, Study and Help", done: true },
      { t: "Battle: monster demands the English meaning, flip the matching Russian card to cast; wrong flip reveals the word and costs a heart; normal monster HP scales with weapon damage so every level still asks all 6 words", done: true },
      { t: "Randomized slash FX (5 variants) with sparks, shock rings, damage pops, combo callouts, low-HP enrage cue and monster dissolve; lively random sky (shooting stars, birds, butterflies, wind)", done: true },
      { t: "1-3 star ratings, death is okay (encouraging retry + 'words to remember'), levels replayable", done: true },
      { t: "Bonus fights after flawless clears reward sword (+damage) or armor (+hearts) upgrades, one reward per level", done: true },
      { t: "19 achievements with unlock toasts and a Little Victories gallery; progress saved in the browser; optional named Firebase leaderboard", done: true },
      { t: "Phone no-scroll layout, fullscreen button and installable PWA (manifest + service worker)", done: true },
      { t: "Reset hidden in Help → Settings → Danger zone with typed phrase + final confirm; Story and Reset removed from map toolbar", done: true },
      { t: "Semi-transparent glass panels and flip cards so the starry sky shows through", done: true },
      { t: "Help (?) modal shows app version and last-updated date at the bottom", done: true },
      { t: "Online turn-based Word Duels: 4-char room code, both connected players vote for the level (random tie-break), fixed own-hero + smaller rival beside/behind you in the arena, presence/rejoin, rematch and disconnect handling (Firebase slovoDuelRooms)", done: true },
      { t: "Duel level voting includes All levels (all 192 words mixed, 5-card hands, 14 HP, Lexicon Dragon) for both online rooms and Byte Bot; Quick Play bot offer opens a level vote picker with preview, rematch keeps the level, and Change level returns to the picker", done: true },
      { t: "Romanized words setting (show “Slovo” with «слово» on cards/word chips and map level titles like Привет · privet · Greetings; saved and kept across reset)", done: true },
      { t: "Performance pass: light low-power sky/FX, no backdrop blur, cleaner map/study renders, snappier battle turns and cache-first service worker", done: true },
      { t: "Flat neon UI with solid panels and buttons plus a subtle top reflection (gradients removed from decorative surfaces)", done: true },
      { t: "Add the Chinese (中文 / pinyin) language pack next", done: false },
      { t: "Optional: more word levels / packs and a pack switcher", done: false },
      { t: "Optional: background music and recorded Russian pronunciation", done: false },
      { t: "Optional: cloud progress sync and daily review mode (Firebase)", done: false },
      { t: "Test on real phones in portrait and landscape", done: false }
    ]
  },
  {
    id: "pets",
    title: "Pet Puzzle Battle",
    desc: "Two players, two pets. Take turns matching blocks. Match your pet's colour to hit the enemy.",
    link: "games/pets/index.html",
    items: [
      { t: "6x6 match-3 board with big blocks and swipe", done: true },
      { t: "P1 vs P2 turn by turn", done: true },
      { t: "Only your pet's colour does damage", done: true },
      { t: "Health bars, attack animation and winner screen", done: true },
      { t: "Players choose their own pet and colour (5 pets)", done: true },
      { t: "Power-ups: match 4 makes a Bomb (clears 3x3), match 5 makes a Star (clears a whole colour)", done: true },
      { t: "More power-ups (heal, shield, freeze)", done: false },
      { t: "Play the computer on Easy, Medium or Hard", done: true },
      { t: "Smarter Hard computer that also guesses what blocks will fall", done: false },
      { t: "Sound effects, particles, screen shake and intro animation", done: true },
      { t: "Online multiplayer: 2 devices with a 4-letter room code, rematch, and friend-left message", done: true },
      { t: "Reconnect after a reload or after switching apps (Rejoin room button)", done: true },
      { t: "Clean up old rooms automatically", done: false },
      { t: "Quick match with a stranger (no code)", done: false },
      { t: "Music", done: false }
    ]
  },
  {
    id: "zuma",
    title: "Zuma Duo",
    desc: "Two players, one chain. P1 uses the keyboard on the left, P2 uses the mouse on the right.",
    link: "games/zuma/index.html",
    items: [
      { t: "Curvy path with a skull hole", done: true },
      { t: "P1 keyboard shooter on the left (arrows)", done: true },
      { t: "P2 mouse shooter on the right", done: true },
      { t: "Shared chain with separate scores", done: true },
      { t: "5 levels with different path styles and themes (jungle, desert spiral, ice switchbacks, candy heart, ocean waves)", done: true },
      { t: "Touch: hold to aim, release to shoot", done: true },
      { t: "Streak bonus: every 3 matches in a row or a chain reaction rolls the chain back (-2s)", done: true },
      { t: "8 levels (Level 1 to 8) with Next level after a win; all levels open for now", done: true },
      { t: "Turn level locking back on (set ALL_LEVELS_OPEN to false in zuma.js)", done: false },
      { t: "New paths: Zigzag Canyon, Bamboo Columns (straight up and down), Square Spiral", done: true },
      { t: "Many balls rush out at the start, plus a bar showing how many balls are out", done: true },
      { t: "A shot that does not match pushes the chain forward; only a match moves it back", done: true },
      { t: "Save the best score for each level", done: false },
      { t: "Power-ups (slow, reverse, bomb)", done: false },
      { t: "Main menu and a choice of controls (keyboard + mouse, or touch + touch)", done: true },
      { t: "Touch controls: left half for P1, right half for P2, with a highlighted zone at the start", done: true },
      { t: "Sound effects, particles, shake, zoom intro and better graphics", done: true },
      { t: "Online multiplayer: the room creator is the host (P1), the friend joins with a 4-letter code (P2)", done: true },
      { t: "Online: let the host rejoin after a reload (right now the host's game is lost)", done: false },
      { t: "Music", done: false },
      { t: "High score list", done: false }
    ]
  },
  {
    id: "elements",
    title: "Elements",
    desc: "A glowing card carousel inspired by your video. Fire, lotus bloom, sun rays and swirling wind.",
    link: "apps/elements/index.html",
    linkLabel: "Open",
    items: [
      { t: "Card carousel with 4 elements (Ember, Bloom, Solar, Breeze)", done: true },
      { t: "Live effects: flames, lotus petals, sun rays, wind swirls", done: true },
      { t: "Tap, swipe, arrow keys and mouse wheel; auto-demo; sounds; floor reflection", done: true },
      { t: "More elements (water, earth, lightning, shadow)", done: false },
      { t: "Use this card style as the pet picker in Pet Puzzle Battle (pet colour = element)", done: false },
      { t: "Use it as the plant picker in Tanam Tanam", done: false },
      { t: "Firefox: add a fallback for the floor reflection", done: false }
    ]
  },
  {
    id: "bingo",
    title: "Online Bingo",
    desc: "Play bingo together on phones. The host draws numbers, everyone gets their own card, and BINGO is checked automatically.",
    link: "bingo/index.html",
    linkLabel: "Play",
    items: [
      { t: "Host creates a room with a 4-letter code; players join with their name", done: true },
      { t: "Host draws numbers 1-75 (button or auto every few seconds), optional read aloud", done: true },
      { t: "Each player gets a random 5x5 card with a free centre and taps to mark", done: true },
      { t: "BINGO button checks rows, columns and diagonals and shows the winner to everyone", done: true },
      { t: "New game button for another round in the same room", done: true },
      { t: "Test with two real phones", done: false },
      { t: "Picture bingo (festival pictures instead of numbers)", done: false }
    ]
  },
  {
    id: "battleship",
    title: "Battleship",
    desc: "Two players, two phones. Hide your fleet and take turns firing. Sink every ship to win.",
    link: "games/battleship/index.html",
    items: [
      { t: "Online room with a 4-letter code (host and guest)", done: true },
      { t: "Place your fleet by hand or with Random", done: true },
      { t: "Take turns firing; a hit keeps your turn; sunk ships and a winner", done: true },
      { t: "Test with two real devices", done: false },
      { t: "Add the real game pictures (put them in games/battleship/assets.js)", done: false },
      { t: "Sound effects", done: false }
    ]
  },
  {
    id: "kadkahwin",
    title: "Kad Kahwin Designer",
    desc: "Design a wedding invitation (Jawi/Rumi, fonts, guest list, Google Maps QR), download PNG/PDF or JSON, and save/share via Firebase (Guest, Public list, Secret codes).",
    link: "apps/kadkahwin/index.html",
    linkLabel: "Open",
    items: [
      { t: "Live card preview with Jawi/Rumi header and 4 couple-name fonts", done: true },
      { t: "Khas Untuk guest name, senarai jemputan (add, tick sent, click to auto-fill)", done: true },
      { t: "Google Maps QR code and link", done: true },
      { t: "Download PNG and PDF, local JSON save/import", done: true },
      { t: "Firebase shared Guest card (anyone can change)", done: true },
      { t: "Save as Public (shown in Public list) and Secret code (optional password)", done: true },
      { t: "Test public/secret codes and guest editing on two phones", done: false }
    ]
  },
  {
    id: "puzzlecar",
    title: "Puzzle Car",
    desc: "Slide the cars out of the way and free the red car. Play alone or race a friend on the same puzzle.",
    link: "games/puzzlecar/index.html",
    items: [
      { t: "Sliding-car puzzles made from a seed, always solvable (Easy / Medium / Hard)", done: true },
      { t: "Play alone with a 'best possible moves' hint", done: true },
      { t: "Race a friend online with a 4-letter code (only move counts are sent)", done: true },
      { t: "Test the race with two real devices", done: false },
      { t: "Add the real car pictures (put them in games/puzzlecar/assets.js)", done: false },
      { t: "Your own hand-made levels", done: false }
    ]
  },
];
