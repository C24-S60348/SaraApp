// Chess Coach content: onboarding, openings, puzzles and coach messages.
// Edit this file to change wording, lesson lines or puzzle positions.
const CHESS_DATA = {
  // Starting skill profiles for the welcome screen.
  onboarding: [
    { id: "new", title: "I'm new to chess", desc: "Just learning how the pieces move.", level: "pawn",
      skills: { tactics: 8, openings: 5, endgame: 5, play: 8 } },
    { id: "basics", title: "I know the rules", desc: "I can play, but I still blunder pieces.", level: "pawn",
      skills: { tactics: 22, openings: 15, endgame: 12, play: 20 } },
    { id: "casual", title: "I play casually", desc: "I know tactics and a few openings.", level: "knight",
      skills: { tactics: 42, openings: 35, endgame: 28, play: 40 } },
    { id: "club", title: "I play at club level", desc: "I want sharper tactics and a deeper repertoire.", level: "bishop",
      skills: { tactics: 65, openings: 60, endgame: 50, play: 62 } }
  ],

  playLevels: [
    { id: "pawn",   title: "Pawn",   desc: "Learns with you — makes mistakes on purpose.", emoji: "♙" },
    { id: "knight", title: "Knight", desc: "Sees one move ahead and punishes loose pieces.", emoji: "♘" },
    { id: "bishop", title: "Bishop", desc: "Looks two moves ahead — a solid club opponent.", emoji: "♗" },
    { id: "queen",  title: "Queen",  desc: "Strong tactical search. Bring your best game!", emoji: "♕" }
  ],

  // Coach feedback after each of your moves in a game.
  feedback: {
    brilliant: { label: "Brilliant!", cls: "best", tip: "A forced checkmate — spotless calculation!" },
    best:      { label: "Best move",  cls: "best", tip: "Exactly what the position needed. Keep it up!" },
    good:      { label: "Good move",  cls: "good", tip: "A sensible move. Look for an even more active idea next time." },
    inaccuracy:{ label: "Inaccuracy", cls: "warn", tip: "Playable, but there was something better. Check your checks, captures and threats." },
    mistake:   { label: "Mistake",    cls: "bad",  tip: "Something stronger existed. Before moving, ask: what does my opponent threaten?" },
    blunder:   { label: "Blunder",    cls: "bad",  tip: "Ouch — that loses material or allows a big attack. Slow down and scan every check and capture." }
  },

  // Small coaching reminders shown on the dashboard.
  basics: [
    { title: "Opening rules", icon: "♟️", text: "Fight for the centre with a pawn, develop knights and bishops, castle early, and don't move the same piece twice without a reason." },
    { title: "Tactics radar", icon: "⚡", text: "Every move, scan for Checks, Captures and Threats (CCT). Most games below 1500 are decided by simple forks, pins and loose pieces." },
    { title: "Endgame habits", icon: "👑", text: "Activate your king, push passed pawns, and promote to a queen. Cut the enemy king off with your rook before delivering mate." }
  ],

  openings: [
    {
      id: "italian", name: "Italian Game", eco: "C50", side: "white", level: "Start here",
      summary: "The oldest and friendliest opening: develop fast, aim a bishop at f7 and build a big centre with c3 and d4.",
      moves: "e2e4 e7e5 g1f3 b8c6 f1c4 f8c5 c2c3 g8f6 d2d4 e5d4 c3d4".split(" "),
      notes: [
        "1. e4 — Claim the centre and open lines for your bishop and queen.",
        "1... e5 — Black grabs an equal share of the centre.",
        "2. Nf3 — Develop a knight and attack the e5 pawn.",
        "2... Nc6 — Defends e5 and develops a piece.",
        "3. Bc4 — The Italian bishop aims at f7, the weakest square in Black's camp.",
        "3... Bc5 — Black copies: the bishop eyes f2.",
        "4. c3 — Prepares d4 to build a big centre. (4.d3 is the quiet Giuoco Pianissimo.)",
        "4... Nf6 — Develops and attacks e4.",
        "5. d4 — Strike in the centre while Black's king is still in the middle.",
        "5... exd4 — Black opens the position; 5...Bb6 is also played.",
        "6. cxd4 — Recapture with the pawn and enjoy a space advantage."
      ],
      ideas: [
        "Put a pawn on e4 and a knight on f3",
        "Develop the bishop to c4 to pressure f7",
        "Play c3 and d4 to build a strong centre",
        "Castle early and bring a rook to e1"
      ],
      trap: "If you leave e4 undefended, watch out for ...Nxe4 tricks."
    },
    {
      id: "ruy", name: "Ruy Lopez", eco: "C60", side: "white", level: "Classical",
      summary: "The Spanish Game: pressure the knight on c6 that defends e5, castle quickly and build a long-term squeeze.",
      moves: "e2e4 e7e5 g1f3 b8c6 f1b5 a7a6 b5a4 g8f6 e1g1 f8e7 f1e1 b7b5 a4b3 d7d6 c2c3 e8g8".split(" "),
      notes: [
        "1. e4 — Take the centre.",
        "1... e5 — Symmetric reply.",
        "2. Nf3 — Attacks e5.",
        "2... Nc6 — Defends e5.",
        "3. Bb5 — The Ruy Lopez: pressure the knight that defends e5.",
        "3... a6 — The Morphy Defence, asking the bishop a question.",
        "4. Ba4 — Keep the bishop on the pinning diagonal.",
        "4... Nf6 — Develops and threatens ...Nxe4.",
        "5. O-O — King safety first; castling is the book move.",
        "5... Be7 — Prepares to castle.",
        "6. Re1 — Protects e4 and puts the rook on the open file.",
        "6... b5 — Chases the bishop and gains space on the queenside.",
        "7. Bb3 — Keeps the bishop aimed at f7.",
        "7... d6 — Solidifies e5 and opens the c8 bishop.",
        "8. c3 — Prepares d4, building the big centre.",
        "8... O-O — Black castles safely. A rich, long-term game follows."
      ],
      ideas: [
        "Bb5 attacks the defender of e5",
        "Castle quickly and put a rook on e1",
        "Keep the bishop on the a4-b3 diagonal aiming at f7",
        "Play c3 and d4 to build the centre"
      ],
      trap: "After ...a6, don't retreat to c4 too early — ...Nxe4 can win a pawn."
    },
    {
      id: "sicilian", name: "Sicilian Defense", eco: "B50", side: "black", level: "Sharp",
      summary: "The most popular reply to 1.e4. Trade your c-pawn for White's d-pawn and fight for the centre from the side.",
      moves: "e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4 g8f6 b1c3 a7a6 f1e2 e7e5 d4b3 f8e7 e1g1 e8g8".split(" "),
      notes: [
        "1. e4 — White takes the centre.",
        "1... c5 — The Sicilian! Fight for the centre from the side and unbalance the game.",
        "2. Nf3 — White develops and prepares d4.",
        "2... d6 — Supports a future ...cxd4 and controls e5.",
        "3. d4 — White opens the centre.",
        "3... cxd4 — Trade the c-pawn for White's d-pawn.",
        "4. Nxd4 — Recapture with the knight.",
        "4... Nf6 — Attacks e4 and develops.",
        "5. Nc3 — Defends e4.",
        "5... a6 — The Najdorf-style move: stops Nb5 and prepares ...b5.",
        "6. Be2 — Solid development.",
        "6... e5 — Gains space and kicks the knight.",
        "7. Nb3 — The knight retreats.",
        "7... Be7 — Develops and prepares to castle.",
        "8. O-O — White castles.",
        "8... O-O — Black castles too. Fight on with ...Be6 and ...a5."
      ],
      ideas: [
        "Trade the c-pawn for White's d-pawn",
        "Control d4 with ...Nf6 and ...e5",
        "Develop with ...a6, ...Be7 and castle",
        "Attack the queenside with ...b5 and ...a5"
      ],
      trap: "Don't play ...e5 too early if White can jump into d5 with tempo."
    },
    {
      id: "french", name: "French Defense", eco: "C02", side: "black", level: "Solid",
      summary: "A rock-solid defence: challenge d4 with ...d5 and ...c5, then solve the c8 bishop with ...Bd7.",
      moves: "e2e4 e7e6 d2d4 d7d5 e4e5 c7c5 c2c3 b8c6 g1f3 c8d7 f1d3".split(" "),
      notes: [
        "1. e4 — White starts in the centre.",
        "1... e6 — The French: solid, but the c8 bishop needs a plan.",
        "2. d4 — White builds a big centre.",
        "2... d5 — Strike at the centre immediately.",
        "3. e5 — White gains space and fixes the pawn structure.",
        "3... c5 — Attack d4 from the side — the main idea against the Advance French.",
        "4. c3 — Defends d4.",
        "4... Nc6 — Adds pressure to d4.",
        "5. Nf3 — Defends d4 and develops.",
        "5... Bd7 — Solves the bishop problem by preparing ...Bb5 or ...Ne7-f5.",
        "6. Bd3 — Develops and supports e5. Next, Black can play ...cxd4 or ...Qb6."
      ],
      ideas: [
        "Challenge d4 with ...c5 and ...Nc6",
        "Develop the c8 bishop with ...Bd7",
        "Keep your pawn chain solid",
        "Be ready to castle queenside or kingside"
      ],
      trap: "The c8 bishop is your problem piece — don't forget to develop it."
    },
    {
      id: "qgd", name: "Queen's Gambit", eco: "D37", side: "white", level: "Positional",
      summary: "Offer the c-pawn to distract Black from the centre, develop with Nc3 and Bg5, and keep a small space advantage.",
      moves: "d2d4 d7d5 c2c4 e7e6 b1c3 g8f6 c1g5 f8e7 e2e3 e8g8 g1f3 h7h6 g5h4 b7b6".split(" "),
      notes: [
        "1. d4 — Take the centre with the queen's pawn.",
        "1... d5 — Black mirrors.",
        "2. c4 — The Queen's Gambit: offer a pawn to distract Black from the centre.",
        "2... e6 — The Orthodox Defence; Black keeps the pawn but blocks the bishop.",
        "3. Nc3 — Develops and adds pressure to d5.",
        "3... Nf6 — Develops and protects d5.",
        "4. Bg5 — Pins the knight to the queen and pressures d5.",
        "4... Be7 — Breaks the pin.",
        "5. e3 — Opens the f1 bishop and supports d4.",
        "5... O-O — Black castles.",
        "6. Nf3 — Develops towards the centre.",
        "6... h6 — Asks the bishop a question.",
        "7. Bh4 — Keeps the pin.",
        "7... b6 — Fianchettoes the c8 bishop. White can now play cxd5 and build a small plus."
      ],
      ideas: [
        "Offer the c-pawn to grab the centre",
        "Develop with Nc3, Bg5, e3 and Nf3",
        "Pressure d5 with your pieces",
        "Castle early and keep space"
      ],
      trap: "If Black plays ...dxc4, don't rush to take it back — first stop ...b5."
    },
    {
      id: "london", name: "London System", eco: "D02", side: "white", level: "Easy setup",
      summary: "A simple system you can play against almost anything: d4, Bf4, e3, Nf3, Bd3, Nbd2 and castle.",
      moves: "d2d4 g8f6 c1f4 e7e6 e2e3 d7d5 g1f3 f8e7 f1d3 e8g8 b1d2 c7c5 c2c3 b8c6".split(" "),
      notes: [
        "1. d4 — Solid centre.",
        "1... Nf6 — Develops and stops e4 for now.",
        "2. Bf4 — The London bishop: develops outside the pawn chain.",
        "2... e6 — Opens the f8 bishop.",
        "3. e3 — Builds the pyramid and opens f1.",
        "3... d5 — Black grabs space.",
        "4. Nf3 — Develops and supports d4.",
        "4... Be7 — Prepares to castle.",
        "5. Bd3 — Aims the bishop at h7.",
        "5... O-O — Black castles.",
        "6. Nbd2 — The London knight: supports e4 and c4 ideas.",
        "6... c5 — Attacks d4 from the side.",
        "7. c3 — Keeps the centre firm.",
        "7... Nc6 — Develops with pressure on d4. White can now play Ne5 or dxc5."
      ],
      ideas: [
        "Set up d4 + Bf4 + e3 + Nf3",
        "Develop the f1 bishop to d3 aiming at h7",
        "Put the b1 knight on d2 — its best square",
        "Castle and look for the Ne5 break"
      ],
      trap: "Don't leave d4 hanging when Black attacks it with ...c5 and ...Nc6."
    },
    {
      id: "caro", name: "Caro-Kann Defense", eco: "B12", side: "black", level: "Solid",
      summary: "A super-solid defence to 1.e4: prepare ...d5 with ...c6 and develop the light bishop to f5 before ...e6.",
      moves: "e2e4 c7c6 d2d4 d7d5 b1c3 d5e4 c3e4 c8f5 e4g3 f5g6 g1f3 b8d7 f1c4 e7e6".split(" "),
      notes: [
        "1. e4 — White starts in the centre.",
        "1... c6 — The Caro-Kann: prepare ...d5 with a solid pawn.",
        "2. d4 — White builds a centre.",
        "2... d5 — Challenge e4.",
        "3. Nc3 — The main line; 3.Nd2 and 3.exd5 are alternatives.",
        "3... dxe4 — Trade in the centre.",
        "4. Nxe4 — White recaptures with the knight.",
        "4... Bf5 — Develop the light bishop before playing ...e6.",
        "5. Ng3 — Attacks the bishop and gains a tempo.",
        "5... Bg6 — Keeps the bishop safe.",
        "6. Nf3 — Develops.",
        "6... Nd7 — Prepares ...Ngf6 to trade pieces.",
        "7. Bc4 — Aims at f7.",
        "7... e6 — Blunts the bishop's diagonal and prepares ...Ngf6."
      ],
      ideas: [
        "Play ...d5 to challenge e4",
        "Develop the c8 bishop to f5 before ...e6",
        "Play ...Nd7 and ...Ngf6 to trade pieces",
        "Castle kingside and aim for a solid endgame"
      ],
      trap: "After 5.Ng3, make sure ...Bg6 is safe — don't drop the bishop to h4 tricks."
    }
  ],

  // Puzzle packs. Each puzzle has a FEN, the winning move in UCI, a hint and an explanation.
  // mate: true means any move that delivers checkmate is accepted.
  packs: [
    {
      id: "mate", title: "Mate in 1", desc: "Spot the finishing blow — five quick checkmates.", icon: "♟️",
      puzzles: [
        { id: "m1", name: "Back-rank mate", fen: "6k1/5ppp/8/8/8/8/5PPP/4R1K1 w - - 0 1", sol: "e1e8", mate: true,
          hint: "The black king is trapped behind its own pawns. Which piece can reach the 8th rank?",
          explain: "Re8#! The rook slides to the back rank. The king's own pawns take away f7, g7 and h7, and the rook covers the whole 8th rank." },
        { id: "m2", name: "Queen finishes", fen: "6k1/8/6K1/3Q4/8/8/8/8 w - - 0 1", sol: "d5d8", mate: true,
          hint: "Your king already controls the escape squares around the black king.",
          explain: "Qd8# (Qa8# also works). The queen checks along the 8th rank while your king guards f7, g7 and h7." },
        { id: "m3", name: "Scholar's mate", fen: "r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4", sol: "h5f7", mate: true,
          hint: "The black king is boxed in; look at the pawn on f7 that only the king defends.",
          explain: "Qxf7#! The queen captures the pawn with check, protected by the bishop on c4. The king has no squares and cannot take the queen." },
        { id: "m4", name: "Smothered mate", fen: "6rk/5ppp/3N4/8/8/8/8/7K w - - 0 1", sol: "d6f7", mate: true,
          hint: "A knight check can reach a king surrounded by its own pieces.",
          explain: "Nf7#! The knight checks the king on h8. Its own rook and pawns block every escape square, and nothing can capture the knight." },
        { id: "m5", name: "Ladder mate", fen: "7k/R7/1R6/8/8/8/8/6K1 w - - 0 1", sol: "b6b8", mate: true,
          hint: "Use the two rooks together on the 8th rank.",
          explain: "Rb8#! One rook covers the 8th rank and checks, while the other rook on a7 cuts off the 7th rank." }
      ]
    },
    {
      id: "tactics", title: "Tactics", desc: "Forks, pins and skewers — win material.", icon: "⚡",
      puzzles: [
        { id: "t1", name: "Knight fork", fen: "r3k3/5ppp/8/1N6/8/8/5PPP/6K1 w - - 0 1", sol: "b5c7", mate: false,
          hint: "Find a knight check that also attacks the rook on a8.",
          explain: "Nc7+ forks the king on e8 and the rook on a8. After the king moves, Nxa8 wins the rook." },
        { id: "t2", name: "Royal fork", fen: "2q3k1/6p1/6N1/8/8/8/5PPP/6K1 w - - 0 1", sol: "g6e7", mate: false,
          hint: "Can your knight check the king and attack the queen on c8 at once?",
          explain: "Ne7+! A royal fork: the knight checks the king on g8 and attacks the queen on c8. Next move you win the queen." },
        { id: "t3", name: "Fork the queen", fen: "6k1/3q1p1p/8/7N/8/8/5PPP/6K1 w - - 0 1", sol: "h5f6", mate: false,
          hint: "Check the king on g8 and hit the queen on d7 at the same time.",
          explain: "Nf6+! The knight forks the king and queen. After the king moves, Nxd7 wins the queen." },
        { id: "t4", name: "Pinned knight", fen: "4k3/pp1p1ppp/2n5/1B1P4/8/8/5PPP/6K1 w - - 0 1", sol: "d5c6", mate: false,
          hint: "The knight on c6 cannot move because your bishop pins it to the king. Attack it again.",
          explain: "dxc6! The knight is pinned by the bishop on b5, so the d5 pawn takes it. If bxc6, you simply won a knight for a pawn." },
        { id: "t5", name: "Bishop skewer", fen: "7q/8/8/4k3/8/8/8/2B3K1 w - - 0 1", sol: "c1b2", mate: false,
          hint: "Give check on the diagonal so the queen on h8 is behind the king.",
          explain: "Bb2+! The bishop checks the king on e5 and lines up the queen on h8. When the king moves, Bxh8 wins the queen." }
      ]
    },
    {
      id: "endgame", title: "Endgames", desc: "Promote, capture and finish the game.", icon: "👑",
      puzzles: [
        { id: "e1", name: "Promote to win", fen: "4k3/P7/8/8/8/8/8/4K3 w - - 0 1", sol: "a7a8q", mate: false,
          hint: "Push the pawn to the last rank. Which piece is best?",
          explain: "a8=Q+! Promote to a queen with check. A queen makes it easy to force checkmate with your king." },
        { id: "e2", name: "Rook mates", fen: "6k1/8/6K1/8/8/8/8/R7 w - - 0 1", sol: "a1a8", mate: true,
          hint: "Your king already controls the escape squares. Bring the rook to the 8th rank.",
          explain: "Ra8#! Your king on g6 guards f7, g7 and h7; the rook covers the whole 8th rank." },
        { id: "e3", name: "Capture the attacker", fen: "4k3/8/8/8/8/8/4K3/4R2r w - - 0 1", sol: "e1h1", mate: false,
          hint: "Your rook is under attack, but it can turn the tables.",
          explain: "Rxh1! The white rook captures the black rook. The endgame is now a simple win with your extra rook." }
      ]
    }
  ]
};
if (typeof module !== "undefined") module.exports = CHESS_DATA;
if (typeof window !== "undefined") window.CHESS_DATA = CHESS_DATA;
