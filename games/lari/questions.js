// Lari Lari question bank. Every question is deliberately short and uses
// everyday pictures + a one-word label, for children who are just learning to read.
// Each option with ok:true is the right answer; the game shuffles options and questions.
window.LARI_QUESTIONS = [
  // Animals
  {
    q: "Which one is a cat?",
    opts: [
      { label: "cat", art: "🐱", ok: true },
      { label: "dog", art: "🐶" },
      { label: "cow", art: "🐮" }
    ]
  },
  {
    q: "Which one says moo?",
    opts: [
      { label: "cow", art: "🐮", ok: true },
      { label: "cat", art: "🐱" },
      { label: "fish", art: "🐟" }
    ]
  },
  {
    q: "Which one can fly?",
    opts: [
      { label: "bird", art: "🐦", ok: true },
      { label: "turtle", art: "🐢" },
      { label: "elephant", art: "🐘" }
    ]
  },
  {
    q: "Which one lives in water?",
    opts: [
      { label: "fish", art: "🐟", ok: true },
      { label: "rabbit", art: "🐰" }
    ]
  },
  {
    q: "Which one is big?",
    opts: [
      { label: "elephant", art: "🐘", ok: true },
      { label: "ant", art: "🐜" },
      { label: "mouse", art: "🐭" }
    ]
  },
  {
    q: "Which one is a pet?",
    opts: [
      { label: "dog", art: "🐶", ok: true },
      { label: "lion", art: "🦁" },
      { label: "crocodile", art: "🐊" }
    ]
  },
  {
    q: "Which one is a bird?",
    opts: [
      { label: "duck", art: "🦆", ok: true },
      { label: "frog", art: "🐸" }
    ]
  },
  // Fruits & food
  {
    q: "Which one is a fruit?",
    opts: [
      { label: "apple", art: "🍎", ok: true },
      { label: "carrot", art: "🥕" },
      { label: "potato", art: "🥔" }
    ]
  },
  {
    q: "Which one is yellow?",
    opts: [
      { label: "banana", art: "🍌", ok: true },
      { label: "apple", art: "🍎" },
      { label: "grape", art: "🍇" }
    ]
  },
  {
    q: "Which one do we drink?",
    opts: [
      { label: "milk", art: "🥛", ok: true },
      { label: "bread", art: "🍞" }
    ]
  },
  {
    q: "Which one is round?",
    opts: [
      { label: "ball", art: "⚽", ok: true },
      { label: "book", art: "📕" },
      { label: "pencil", art: "✏️" }
    ]
  },
  {
    q: "Which one is a vegetable?",
    opts: [
      { label: "carrot", art: "🥕", ok: true },
      { label: "cake", art: "🍰" },
      { label: "banana", art: "🍌" }
    ]
  },
  // Colours & shapes
  {
    q: "Which one is red?",
    opts: [
      { label: "red", art: "❤️", ok: true },
      { label: "blue", art: "💙" },
      { label: "yellow", art: "💛" }
    ]
  },
  {
    q: "Which one is blue?",
    opts: [
      { label: "blue", art: "💙", ok: true },
      { label: "red", art: "❤️" },
      { label: "green", art: "💚" }
    ]
  },
  {
    q: "Which one is green?",
    opts: [
      { label: "green", art: "💚", ok: true },
      { label: "orange", art: "🧡" }
    ]
  },
  {
    q: "Which shape is a star?",
    opts: [
      { label: "star", art: "⭐", ok: true },
      { label: "square", art: "🟦" },
      { label: "triangle", art: "🔺" }
    ]
  },
  {
    q: "Which shape is a circle?",
    opts: [
      { label: "circle", art: "🔵", ok: true },
      { label: "square", art: "🟨" }
    ]
  },
  // Letters & numbers
  {
    q: "Find the letter A.",
    say: "Find the letter A.",
    opts: [
      { label: "A", art: '<span class="art-letter">A</span>', ok: true },
      { label: "B", art: '<span class="art-letter">B</span>' },
      { label: "C", art: '<span class="art-letter">C</span>' }
    ]
  },
  {
    q: "Find the letter M.",
    say: "Find the letter M.",
    opts: [
      { label: "M", art: '<span class="art-letter">M</span>', ok: true },
      { label: "N", art: '<span class="art-letter">N</span>' },
      { label: "W", art: '<span class="art-letter">W</span>' }
    ]
  },
  {
    q: "Find the letter S.",
    say: "Find the letter S.",
    opts: [
      { label: "S", art: '<span class="art-letter">S</span>', ok: true },
      { label: "T", art: '<span class="art-letter">T</span>' }
    ]
  },
  {
    q: "How many apples? 🍎 🍎",
    say: "How many apples?",
    opts: [
      { label: "2", art: '<span class="art-letter">2</span>', ok: true },
      { label: "3", art: '<span class="art-letter">3</span>' },
      { label: "1", art: '<span class="art-letter">1</span>' }
    ]
  },
  {
    q: "How many stars? ⭐ ⭐ ⭐",
    say: "How many stars?",
    opts: [
      { label: "3", art: '<span class="art-letter">3</span>', ok: true },
      { label: "2", art: '<span class="art-letter">2</span>' },
      { label: "4", art: '<span class="art-letter">4</span>' }
    ]
  },
  {
    q: "What comes next? 1, 2, __",
    say: "What number comes next? 1, 2...",
    opts: [
      { label: "3", art: '<span class="art-letter">3</span>', ok: true },
      { label: "4", art: '<span class="art-letter">4</span>' },
      { label: "1", art: '<span class="art-letter">1</span>' }
    ]
  },
  // Everyday ideas
  {
    q: "Which one is hot?",
    opts: [
      { label: "fire", art: "🔥", ok: true },
      { label: "ice", art: "🧊" },
      { label: "snow", art: "❄️" }
    ]
  },
  {
    q: "Which one is cold?",
    opts: [
      { label: "ice", art: "🧊", ok: true },
      { label: "fire", art: "🔥" },
      { label: "sun", art: "☀️" }
    ]
  },
  {
    q: "Which way is up?",
    opts: [
      { label: "up", art: "⬆️", ok: true },
      { label: "down", art: "⬇️" }
    ]
  },
  {
    q: "Which one has wheels?",
    opts: [
      { label: "car", art: "🚗", ok: true },
      { label: "chair", art: "🪑" },
      { label: "book", art: "📚" }
    ]
  },
  {
    q: "Which one do you wear?",
    opts: [
      { label: "shirt", art: "👕", ok: true },
      { label: "apple", art: "🍎" },
      { label: "ball", art: "⚽" }
    ]
  },
  {
    q: "Which one shines at night?",
    opts: [
      { label: "moon", art: "🌙", ok: true },
      { label: "sun", art: "☀️" }
    ]
  },
  {
    q: "Which one can you read?",
    opts: [
      { label: "book", art: "📖", ok: true },
      { label: "ball", art: "⚽" },
      { label: "spoon", art: "🥄" }
    ]
  },
  {
    q: "Which one is a vehicle?",
    opts: [
      { label: "bus", art: "🚌", ok: true },
      { label: "banana", art: "🍌" },
      { label: "shoe", art: "👟" }
    ]
  },
  {
    q: "Which one do you write with?",
    opts: [
      { label: "pencil", art: "✏️", ok: true },
      { label: "spoon", art: "🥄" }
    ]
  }
];
