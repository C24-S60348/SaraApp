/* =========================================================================
   ENPA — EDITABLE CONTENT
   -------------------------------------------------------------------------
   This is the ONE file to edit for wording, links and Mix & Match answers.

   The layout (1920 x 1080), positions, colours, sounds, typewriter timing,
   drag-and-drop rules and question pop-ups are rebuilt from the original
   Construct 3 project in ../export/ so the "Start" edition now looks and
   behaves like the original "Start with Original File".

   Screen keys and their original Construct layout names:
     title        -> Layout 1   (cover)
     ask          -> Layout 2   (Do you know about ...?)
     intro        -> Layout 3   (Introduction)
     menu         -> Layout 4   (Select your option)
     question     -> Layout 5   (Question - Chess Club Receipt & Payment)
     subscription -> Layout 6   (Game - Subscription Account)
     trading      -> Layout 7   (Game - Trading Account)
     income       -> Layout 8   (Game - Income & Expenditure Account)
     sfp          -> Layout 9   (Statement of Financial Position — 2-step game)
     end          -> Layout End (THANK YOU)

   settings.flow
     "full"     = default. Keeps every original screen and game, but repairs
                  the export's unfinished game chain:
                    Subscription -> Trading -> Income & Expenditure ->
                    Statement of Financial Position -> Thank You.
                  Score totals also use the real number of answers per game.
     "original" = mirror the Construct export's flow: Trading and the other
                  unfinished screens' arrows return to Introduction, so only
                  Subscription and Trading are reachable in that path.
   ========================================================================= */
window.ENPA_CONTENT = {
  settings: {
    flow: "full"            // "full" (default, all four games + Thank You) or "original" (export's 6 -> 7 -> intro path)
  },

  /* ---------- CHECK ANSWERS pop-up wording ---------- */
  messages: {
    checkTitle: "Check Answers",
    checkPerfectTitle: "Perfect!",
    checkPerfectMsg: "All answers are correct — press the arrow to continue.",
    checkTryMsg: "Green chips are correct. Red chips need fixing — drag them to the right slots, then check again.",
    checkOk: "OK"
  },

  /* ---------- Layout 1: cover ---------- */
  title: {
    main: "eNPA",
    subtitle: "NON-PROFIT ORGANIZATION ACCOUNT",
    authors: "MUHAMMAD ZAKI BIN AB. MULUK\nZARIYAH BINTI ABDULLAH"
  },

  /* ---------- Layout 2: "Do you know about" ---------- */
  ask: {
    kicker: "DO YOU KNOW ABOUT ",
    heading: "NON-PROFIT ACCOUNT?"
  },

  /* ---------- Layout 3: Introduction ---------- */
  intro: {
    heading: "Introduction",
    subtitle: "A Non-Profit Organization Account",
    // On the Introduction screen the red subtitle and the black body text
    // form ONE flowing paragraph (app.js renders them as two inline spans),
    // so the typed black text continues directly after the red heading on
    // the same line: "A Non-Profit Organization Account refers to ...".
    paragraphs: [
      "refers to the accounting system used by organizations that operate to provide services and benefits to the public or their members rather than to earn profit. These organizations include charities, clubs, religious institutions, educational societies, and non-governmental organizations (NGOs).",
      "The main purpose of this accounting system is to record financial transactions accurately, ensure transparency and accountability, and show how funds such as donations, grants, sponsorships, and membership fees are utilized. Unlike business organizations, non-profit organizations do not distribute profits to owners or shareholders. Instead, any surplus earned is reinvested into the organization to support its activities and objectives.",
      "Non-profit organizations usually prepare several financial statements, including the Receipts and Payments Account, Income and Expenditure Account, and Balance Sheet or Statement of Financial Position. The Receipts and Payments Account records all cash received and paid during a specific period, while the Income and Expenditure Account determines whether the organization has a surplus or deficit. The Balance Sheet shows the organization\u2019s assets, liabilities, and accumulated funds.",
      "Proper accounting practices are important for non-profit organizations to maintain public trust, ensure responsible management of funds, and support effective decision-making for future programs and activities."
    ]
  },

  /* ---------- Layout 4: Menu ---------- */
  menu: {
    heading: "Select your option",
    options: [
      {
        label: "eBook Here",
        icon: "assets/btn-ebook.png",
        button: { x: 275, y: 533, w: 308, h: 320 },
        text: { x: 278, y: 785, w: 523.56, h: 139.43 },
        color: "#000000",
        // Original menu links: eBook opens Google, Game opens the question,
        // Quiz opens the author's GitHub site, Exercise opens YouTube.
        action: { type: "link", url: "https://www.google.com/" }
      },
      {
        label: "Game Here",
        icon: "assets/btn-game.png",
        button: { x: 730, y: 533, w: 318, h: 332 },
        text: { x: 737, y: 785, w: 523.56, h: 139.43 },
        color: "#ff0000",
        action: { type: "screen", screen: "question" }
      },
      {
        label: "Quiz Here",
        icon: "assets/btn-quiz.png",
        button: { x: 1192, y: 531, w: 322, h: 334 },
        text: { x: 1193, y: 785, w: 523.56, h: 139.43 },
        color: "#000000",
        action: { type: "link", url: "https://c24-s60348.github.io" }
      },
      {
        label: "Exercise Here",
        icon: "assets/btn-exercise.png",
        button: { x: 1649, y: 531, w: 326, h: 322 },
        text: { x: 1658, y: 785, w: 523.56, h: 139.43 },
        color: "#ff0000",
        action: { type: "link", url: "https://www.youtube.com/" }
      }
    ]
  },

  /* ---------- Layout 5: Question ---------- */
  question: {
    heading: "Question",
    receiptImage: "assets/question-receipt.png",   // Receipt and Payment Account
    infoImage: "assets/question-info.png",         // Additional information (a)-(d)
    // The two thumbnail/clue images used inside the games' pop-up layer (q1).
    // Frame 0 = receipt question, frame 1 = additional information.
    bigImages: [
      "assets/question-big-receipt.png",
      "assets/question-big-info.png"
    ]
  },

  /* ---------- Layouts 6-9: Mix & Match / Statement of Financial Position ---------- */
  games: {
    /* Layout 6 — Subscription Account */
    subscription: {
      heading: "Game",
      subheading: "Mix & Match",
      table: "assets/table-subscription.png",
      // Fixed texts printed on the table. size 22, Arial, centred.
      labels: [
        { text: "01/09/2023", x: 246, y: 441 },
        { text: "01/09/2023", x: 1000, y: 441 },
        { text: "31/08/2024", x: 246, y: 533 },
        { text: "31/08/2024", x: 1000, y: 532 },
        { text: "13,070", x: 774, y: 714 },
        { text: "13,070", x: 1568, y: 711 }
      ],
      decor: [{ src: "assets/puzzle-piece.png", x: 639, y: 277, w: 103.6, h: 99.4 }],
      thumbs: [
        { frame: 0, x: 360, y: 174, w: 589.6, h: 293.2 },
        { frame: 1, x: 1563, y: 165, w: 513.2, h: 315.2 }
      ],
      chips: [
        { frame: 0, text: "11,800", tone: "red", x: 471, y: 822, w: 264.66, h: 69.91 },
        { frame: 1, text: "Balance c/d", tone: "gray", x: 838, y: 824, w: 265.37, h: 69.91 },
        { frame: 2, text: "Balance b/d", tone: "red", x: 1199, y: 822, w: 265.37, h: 69.91 },
        { frame: 3, text: "Balance c/d", tone: "gray", x: 1542, y: 823, w: 265.37, h: 69.91 },
        { frame: 4, text: "Bank", tone: "gray2", x: 473, y: 915, w: 264.66, h: 69.91 },
        { frame: 5, text: "350", tone: "red", x: 838, y: 916, w: 265.37, h: 69.91 },
        { frame: 6, text: "790", tone: "gray2", x: 1199, y: 918, w: 264.66, h: 69.91 },
        { frame: 7, text: "480", tone: "red", x: 1542, y: 908, w: 265.37, h: 69.91 },
        { frame: 8, text: "600", tone: "red", x: 470, y: 1005, w: 265.37, h: 69.91 },
        { frame: 9, text: "12,120", tone: "gray2", x: 838, y: 1011, w: 264.66, h: 69.91 },
        { frame: 10, text: "Income & expenditure", tone: "red", x: 1199, y: 1007, w: 264.66, h: 69.91 },
        { frame: 11, text: "Balance b/d", tone: "gray2", x: 1542, y: 1007, w: 265.37, h: 69.91 }
      ],
      // Each slot is centred on (x, y). A chip may be dropped into a free slot;
      // after CHECK ANSWERS, `accept` lists which chip frames count as correct.
      slots: [
        { x: 482.75, y: 438, w: 291.5, h: 82, accept: [2, 11] },
        { x: 482.76, y: 528, w: 296.51, h: 82, accept: [10] },
        { x: 776.48, y: 437, w: 264.05, h: 82, accept: [5] },
        { x: 1249, y: 435, w: 322, h: 82, accept: [2, 11] },
        { x: 1571.5, y: 436, w: 315, h: 82, accept: [7] },
        { x: 486.26, y: 625, w: 296.51, h: 82, accept: [1, 3] },
        { x: 776.98, y: 529, w: 264.05, h: 82, accept: [9] },
        { x: 774.98, y: 621, w: 264.05, h: 82, accept: [8] },
        { x: 1571.5, y: 527, w: 307, h: 82, accept: [0] },
        { x: 1574, y: 621, w: 307, h: 82, accept: [6] },
        { x: 1248, y: 529, w: 322, h: 82, accept: [4] },
        { x: 1250, y: 622, w: 322, h: 82, accept: [1, 3] }
      ],
      // 12 chips, 12 slots. CHECK ANSWERS appears once 12 chips are placed.
      checkAfter: 12,
      scoreTotal: 12,
      checkButton: { x: 1707.3, y: 981.2, w: 357.4, h: 87.3 },
      score: { x: 1707, y: 901, w: 336.42, h: 96.31 },
      next: { x: 1818, y: 756, w: 198, h: 122 }
    },

    /* Layout 7 — Trading Account */
    trading: {
      heading: "Game",
      subheading: "Mix & Match",
      table: "assets/table-trading.png",
      // Shorter chips so they sit inside the table's thin rows.
      chipSize: { w: 240, h: 44 },
      labels: [],
      decor: [],
      thumbs: [
        { frame: 0, x: 318, y: 132, w: 462.4, h: 229.9 },
        { frame: 1, x: 1581, y: 132, w: 416.5, h: 255.8 }
      ],
      chips: [
        { frame: 13, text: "Sales", tone: "gray", x: 233, y: 822, w: 265.37, h: 69.91 },
        { frame: 14, text: "Opening stock", tone: "red", x: 600, y: 824, w: 264.66, h: 69.91 },
        { frame: 15, text: "Purchase", tone: "gray", x: 961, y: 822, w: 265.37, h: 69.91 },
        { frame: 16, text: "(-)Closing Stock", tone: "red", x: 1304, y: 823, w: 265.37, h: 69.91 },
        { frame: 17, text: "3490", tone: "red", x: 235, y: 915, w: 265.37, h: 69.91 },
        { frame: 18, text: "4088", tone: "red", x: 600, y: 916, w: 264.66, h: 69.91 },
        { frame: 19, text: "(2560)", tone: "gray2", x: 961, y: 918, w: 265.37, h: 69.91 },
        { frame: 20, text: "3490", tone: "red", x: 1304, y: 908, w: 265.37, h: 69.91 },
        { frame: 21, text: "2198", tone: "gray", x: 232, y: 1005, w: 265.37, h: 69.2 },
        { frame: 22, text: "Profit", tone: "red", x: 600, y: 1011, w: 264.66, h: 69.91 },
        { frame: 23, text: "Cost of sales", tone: "gray2", x: 961, y: 1007, w: 265.37, h: 69.2 },
        { frame: 24, text: "1528", tone: "red", x: 1304, y: 1007, w: 265.37, h: 69.91 },
        { frame: 25, text: "1962", tone: "gray2", x: 1590, y: 906, w: 265.37, h: 69.91 },
        { frame: 67, text: "1890", tone: "gray2", x: 1592, y: 821, w: 264.66, h: 69.91 }
      ],
      slots: [
        { x: 384, y: 413, w: 359.5, h: 48, accept: [14] },
        { x: 384, y: 464, w: 359.5, h: 48, accept: [15] },
        { x: 382, y: 568, w: 359.5, h: 48, accept: [16] },
        { x: 384, y: 625, w: 359.5, h: 48, accept: [23] },
        { x: 382, y: 676, w: 359.5, h: 48, accept: [22] },
        { x: 1179, y: 413, w: 359.5, h: 48, accept: [13] },
        { x: 777.5, y: 411, w: 420.5, h: 48, accept: [67] },
        { x: 777.5, y: 462, w: 420.5, h: 48, accept: [21] },
        { x: 775.5, y: 566, w: 420.5, h: 48, accept: [19] },
        { x: 777.5, y: 623, w: 420.5, h: 48, accept: [24] },
        { x: 775.5, y: 674, w: 420.5, h: 48, accept: [25] },
        { x: 780, y: 513, w: 420.5, h: 48, accept: [18] },
        { x: 1535.5, y: 415, w: 340.5, h: 48, accept: [17] }
      ],
      // 14 chips (one extra distractor, frame 20) and 13 answer slots.
      // The original export used a stale total of 12; this counts all 13 slots.
      checkAfter: 13,
      scoreTotal: 13,
      checkButton: { x: 1710, y: 1000, w: 357.4, h: 87.3 },
      score: { x: 1710, y: 920, w: 336.42, h: 96.31 },
      next: { x: 1802, y: 699, w: 198, h: 122 }
    },

    /* Layout 8 — Income and Expenditure Account */
    income: {
      heading: "Game",
      subheading: "Mix & Match",
      table: "assets/table-income.png",
      // Shorter chips so they sit inside the table's thin rows.
      chipSize: { w: 240, h: 44 },
      labels: [],
      decor: [],
      thumbs: [
        { frame: 0, x: 318, y: 132, w: 462.4, h: 229.9 },
        { frame: 1, x: 1599, y: 129, w: 373.4, h: 229.4 }
      ],
      chips: [
        { frame: 27, text: "Club worker salary", tone: "red", x: 166, y: 822, w: 264.66, h: 69.91 },
        { frame: 28, text: "Maintenance expense", tone: "gray", x: 443, y: 824, w: 265.37, h: 69.91 },
        { frame: 29, text: "Surplus", tone: "red", x: 719, y: 822, w: 265.37, h: 69.91 },
        { frame: 30, text: "Lockers rent", tone: "gray", x: 994, y: 823, w: 265.37, h: 69.91 },
        { frame: 31, text: "860", tone: "gray2", x: 168, y: 915, w: 265.37, h: 69.91 },
        { frame: 32, text: "Rental - hall", tone: "red", x: 443, y: 916, w: 265.37, h: 69.2 },
        { frame: 33, text: "Tournament fees", tone: "gray2", x: 719, y: 918, w: 265.37, h: 69.91 },
        { frame: 34, text: "Profit - drinks", tone: "red", x: 994, y: 908, w: 265.37, h: 69.91 },
        { frame: 35, text: "Utility", tone: "red", x: 165, y: 1005, w: 265.37, h: 69.91 },
        { frame: 36, text: "Trophies and prizes", tone: "gray2", x: 443, y: 1011, w: 265.37, h: 69.2 },
        { frame: 37, text: "Subscriptions", tone: "red", x: 719, y: 1007, w: 265.37, h: 69.91 },
        { frame: 38, text: "1300", tone: "gray2", x: 994, y: 1007, w: 265.37, h: 69.91 },
        { frame: 40, text: "9917", tone: "gray2", x: 1542, y: 766, w: 265.37, h: 69.91 },
        { frame: 39, text: "380", tone: "red", x: 1265, y: 768, w: 265.37, h: 69.91 },
        { frame: 42, text: "12120", tone: "red", x: 1542, y: 841, w: 265.37, h: 69.91 },
        { frame: 41, text: "1460", tone: "gray2", x: 1265, y: 843, w: 264.66, h: 69.91 },
        { frame: 44, text: "690", tone: "red", x: 1542, y: 921, w: 265.37, h: 69.91 },
        { frame: 43, text: "2000", tone: "red", x: 1265, y: 923, w: 264.66, h: 69.91 },
        { frame: 46, text: "1145", tone: "gray2", x: 1542, y: 1009, w: 265.37, h: 69.91 },
        { frame: 45, text: "1962", tone: "gray2", x: 1265, y: 1011, w: 265.37, h: 69.91 }
      ],
      slots: [
        { x: 427, y: 376, w: 463.5, h: 48, accept: [27] },
        { x: 432, y: 429, w: 463.5, h: 48, accept: [35] },
        { x: 434.5, y: 528, w: 463.5, h: 48, accept: [32] },
        { x: 436.5, y: 585, w: 463.5, h: 48, accept: [36] },
        { x: 434.5, y: 636, w: 463.5, h: 48, accept: [29] },
        { x: 785.5, y: 371, w: 218.5, h: 48, accept: [38] },
        { x: 785.5, y: 422, w: 218.5, h: 48, accept: [39] },
        { x: 783.5, y: 526, w: 218.5, h: 48, accept: [43] },
        { x: 785.5, y: 583, w: 218.5, h: 48, accept: [31] },
        { x: 783.5, y: 634, w: 218.5, h: 48, accept: [40] },
        { x: 787.5, y: 473, w: 218.5, h: 48, accept: [41] },
        { x: 435, y: 478, w: 463.5, h: 48, accept: [28] },
        { x: 1125, y: 376, w: 463.5, h: 48, accept: [33] },
        { x: 1130, y: 429, w: 463.5, h: 48, accept: [37] },
        { x: 1133, y: 528, w: 463.5, h: 48, accept: [34] },
        { x: 1135, y: 585, w: 463.5, h: 48, accept: [] },
        { x: 1133, y: 636, w: 463.5, h: 48, accept: [] },
        { x: 1133, y: 478, w: 463.5, h: 48, accept: [30] },
        { x: 1510, y: 376, w: 275.5, h: 48, accept: [44] },
        { x: 1515, y: 429, w: 275.5, h: 48, accept: [42] },
        { x: 1518, y: 528, w: 275.5, h: 48, accept: [45] },
        { x: 1520, y: 585, w: 275.5, h: 48, accept: [] },
        { x: 1518, y: 636, w: 275.5, h: 48, accept: [] },
        { x: 1518, y: 478, w: 275.5, h: 48, accept: [46] }
      ],
      // 20 chips and 20 correct answer slots (4 extra blank slots in the table).
      // The original export used a stale total of 12; this counts all 20 answers.
      checkAfter: 20,
      scoreTotal: 20,
      checkButton: { x: 1707, y: 981, w: 357.4, h: 87.3 },
      score: { x: 1707, y: 901, w: 336.42, h: 96.31 },
      next: { x: 1797, y: 654, w: 198, h: 122 }
    },

    /* Layout 9 — Statement of Financial Position
       The PPTX design puts the SFP table on one slide and all 19 answer
       chips on a following "continue" slide, because there are too many to
       fit around one table. So this final game is played in TWO STEPS on
       the same table (slot positions are measured from the table rows):
         Step 1 "Assets"              — 10 chips (labels + amounts)
         Step 2 "Equity & Liabilities" — 9 chips, then CHECK ANSWERS
       The arrow acts as Continue after Step 1 passes. A MAIN MENU button
       (drawn by app.js for stepped boards) sits in the right margin.
       Totals already printed on the table stay printed (13,277 / 47,777). */
    sfp: {
      heading: "",
      subheading: "",
      table: "assets/table-position.png",
      labels: [],
      decor: [],
      thumbs: [
        { frame: 0, x: 172.2, y: 59.5, w: 170.8, h: 84.9 },
        { frame: 1, x: 1749, y: 84, w: 233.6, h: 143.5 }
      ],
      next: { x: 1805, y: 720, w: 198, h: 122 },
      steps: [
        {
          label: "Assets",
          checkButton: { x: 1707, y: 981, w: 357.4, h: 87.3 },
          score: { x: 1707, y: 901, w: 336.42, h: 96.31 },
          checkAfter: 10,
          scoreTotal: 10,
          // Tray: two rows of 5 chips along the bottom of the screen.
          chips: [
            { frame: 50, text: "Cash", tone: "red", x: 320, y: 955, w: 250, h: 44 },
            { frame: 59, text: "34500", tone: "red", x: 585, y: 955, w: 250, h: 44 },
            { frame: 51, text: "Accrued lockers rent", tone: "gray", x: 850, y: 955, w: 250, h: 44 },
            { frame: 58, text: "2560", tone: "gray2", x: 1115, y: 955, w: 250, h: 44 },
            { frame: 48, text: "Sport equipment", tone: "red", x: 1380, y: 955, w: 250, h: 44 },
            { frame: 63, text: "9782", tone: "red", x: 320, y: 1035, w: 250, h: 44 },
            { frame: 49, text: "Closing stock", tone: "gray", x: 585, y: 1035, w: 250, h: 44 },
            { frame: 57, text: "145", tone: "red", x: 850, y: 1035, w: 250, h: 44 },
            { frame: 52, text: "Accrued subscription", tone: "red", x: 1115, y: 1035, w: 250, h: 44 },
            { frame: 62, text: "790", tone: "gray2", x: 1380, y: 1035, w: 250, h: 44 }
          ],
          // Slots measured from the table image (left 286, top 62, columns at
          // x 500 / 920 / 1348; rows every ~45px starting y 210).
          slots: [
            { x: 500, y: 210, w: 400, h: 44, accept: [48] },
            { x: 1348, y: 210, w: 380, h: 44, accept: [59] },
            { x: 500, y: 300, w: 400, h: 44, accept: [49] },
            { x: 920, y: 300, w: 280, h: 44, accept: [58] },
            { x: 500, y: 345, w: 400, h: 44, accept: [50] },
            { x: 920, y: 345, w: 280, h: 44, accept: [63] },
            { x: 500, y: 391, w: 400, h: 44, accept: [51] },
            { x: 920, y: 391, w: 280, h: 44, accept: [57] },
            { x: 500, y: 436, w: 400, h: 44, accept: [52] },
            { x: 920, y: 436, w: 280, h: 44, accept: [62] }
          ]
        },
        {
          label: "Equity &\nLiabilities",
          checkButton: { x: 1707, y: 981, w: 357.4, h: 87.3 },
          score: { x: 1707, y: 901, w: 336.42, h: 96.31 },
          checkAfter: 9,
          scoreTotal: 9,
          chips: [
            { frame: 66, text: "(+)surplus", tone: "gray2", x: 320, y: 955, w: 250, h: 44 },
            { frame: 54, text: "600", tone: "gray2", x: 585, y: 955, w: 250, h: 44 },
            { frame: 53, text: "Accumulated fund", tone: "gray2", x: 850, y: 955, w: 250, h: 44 },
            { frame: 61, text: "9917", tone: "red", x: 1115, y: 955, w: 250, h: 44 },
            { frame: 64, text: "Prepaid subscriptions", tone: "red", x: 1380, y: 955, w: 250, h: 44 },
            { frame: 55, text: "2300", tone: "red", x: 450, y: 1035, w: 250, h: 44 },
            { frame: 65, text: "Entrance subscriptions", tone: "gray2", x: 715, y: 1035, w: 250, h: 44 },
            { frame: 56, text: "34960", tone: "gray2", x: 980, y: 1035, w: 250, h: 44 },
            { frame: 60, text: "47177", tone: "gray2", x: 1245, y: 1035, w: 250, h: 44 }
          ],
          slots: [
            { x: 500, y: 617, w: 400, h: 44, accept: [53] },
            { x: 920, y: 617, w: 280, h: 44, accept: [56] },
            { x: 500, y: 662, w: 400, h: 44, accept: [66] },
            { x: 920, y: 662, w: 280, h: 44, accept: [61] },
            { x: 500, y: 708, w: 400, h: 44, accept: [65] },
            { x: 920, y: 708, w: 280, h: 44, accept: [55] },
            { x: 1348, y: 753, w: 380, h: 44, accept: [60] },
            { x: 500, y: 889, w: 400, h: 44, accept: [64] },
            { x: 920, y: 889, w: 280, h: 44, accept: [54] }
          ]
        }
      ]
    }
  },

  /* ---------- Layout End ---------- */
  end: {
    heading: "THANK YOU",
    subtitle: "NON-PROFIT ORGANIZATION ACCOUNT"
  },

  /* ---------- Screen flow ---------- */
  routes: {
    original: {
      title: "ask",
      ask: "intro",
      intro: "menu",
      question: "subscription",
      subscription: "trading",
      trading: "intro",
      income: "intro",
      sfp: "intro"
    },
    full: {
      title: "ask",
      ask: "intro",
      intro: "menu",
      question: "subscription",
      subscription: "trading",
      trading: "income",
      income: "sfp",
      sfp: "end"
    }
  }
};
