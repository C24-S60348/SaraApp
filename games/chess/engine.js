// Chess rules + AI engine (pure JS, no dependencies).
// Board index 0 = a8 (top-left), 63 = h1 (bottom-right). White pieces are UPPERCASE.
// Works in the browser as window.Chess and in Node via module.exports.
const Chess = (() => {
  const START_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
  const FILES = "abcdefgh";
  const MATE = 100000;
  const KNIGHT_D = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
  const KING_D = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
  const DIAG = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
  const ORTHO = [[-1, 0], [1, 0], [0, -1], [0, 1]];

  const LEVELS = {
    pawn:   { name: "Pawn",   rating: 500,  depth: 1, random: 0.45, topN: 3, time: 250 },
    knight: { name: "Knight", rating: 900,  depth: 1, random: 0.12, topN: 2, time: 300 },
    bishop: { name: "Bishop", rating: 1300, depth: 2, random: 0.04, topN: 2, time: 500 },
    queen:  { name: "Queen",  rating: 1800, depth: 3, random: 0,    topN: 1, time: 900 }
  };

  const colorOf = p => (p ? (p === p.toUpperCase() ? "w" : "b") : null);
  const sqName = i => FILES[i % 8] + (8 - Math.floor(i / 8));
  const sqIndex = s => (8 - parseInt(s[1], 10)) * 8 + FILES.indexOf(s[0]);
  const inBounds = (r, c) => r >= 0 && r < 8 && c >= 0 && c < 8;
  const other = c => (c === "w" ? "b" : "w");

  function parseFen(fen) {
    const parts = fen.trim().split(/\s+/);
    const board = new Array(64).fill(null);
    let r = 0, c = 0;
    for (const ch of parts[0]) {
      if (ch === "/") { r++; c = 0; }
      else if (/\d/.test(ch)) c += +ch;
      else board[r * 8 + c++] = ch;
    }
    const cs = parts[2] || "-";
    return {
      board,
      turn: parts[1] === "b" ? "b" : "w",
      castling: { K: cs.includes("K"), Q: cs.includes("Q"), k: cs.includes("k"), q: cs.includes("q") },
      ep: parts[3] && parts[3] !== "-" ? sqIndex(parts[3]) : -1,
      half: +(parts[4] || 0),
      full: +(parts[5] || 1)
    };
  }

  function cloneState(s) {
    return {
      board: s.board.slice(),
      turn: s.turn,
      castling: { K: s.castling.K, Q: s.castling.Q, k: s.castling.k, q: s.castling.q },
      ep: s.ep,
      half: s.half,
      full: s.full
    };
  }

  function isAttacked(state, sq, byColor) {
    const b = state.board;
    const r = Math.floor(sq / 8), c = sq % 8;
    // Pawns: a white pawn attacks upward, so it sits one row below the target (r + 1).
    const pr = byColor === "w" ? r + 1 : r - 1;
    if (pr >= 0 && pr < 8) {
      const pawn = byColor === "w" ? "P" : "p";
      if (c > 0 && b[pr * 8 + c - 1] === pawn) return true;
      if (c < 7 && b[pr * 8 + c + 1] === pawn) return true;
    }
    const kn = byColor === "w" ? "N" : "n";
    for (const [dr, dc] of KNIGHT_D) {
      const rr = r + dr, cc = c + dc;
      if (inBounds(rr, cc) && b[rr * 8 + cc] === kn) return true;
    }
    const kg = byColor === "w" ? "K" : "k";
    for (const [dr, dc] of KING_D) {
      const rr = r + dr, cc = c + dc;
      if (inBounds(rr, cc) && b[rr * 8 + cc] === kg) return true;
    }
    const q = byColor === "w" ? "Q" : "q";
    const rk = byColor === "w" ? "R" : "r";
    const bs = byColor === "w" ? "B" : "b";
    for (const [dr, dc] of ORTHO) {
      let rr = r + dr, cc = c + dc;
      while (inBounds(rr, cc)) {
        const p = b[rr * 8 + cc];
        if (p) { if (p === q || p === rk) return true; break; }
        rr += dr; cc += dc;
      }
    }
    for (const [dr, dc] of DIAG) {
      let rr = r + dr, cc = c + dc;
      while (inBounds(rr, cc)) {
        const p = b[rr * 8 + cc];
        if (p) { if (p === q || p === bs) return true; break; }
        rr += dr; cc += dc;
      }
    }
    return false;
  }

  function inCheck(state, color) {
    color = color || state.turn;
    const king = color === "w" ? "K" : "k";
    const sq = state.board.indexOf(king);
    if (sq < 0) return false;
    return isAttacked(state, sq, other(color));
  }

  function genPseudo(state, color) {
    color = color || state.turn;
    const out = [], b = state.board;
    for (let i = 0; i < 64; i++) {
      const p = b[i];
      if (!p || colorOf(p) !== color) continue;
      const r = Math.floor(i / 8), c = i % 8, t = p.toLowerCase();
      if (t === "p") {
        const dir = color === "w" ? -1 : 1;
        const startRow = color === "w" ? 6 : 1;
        const promoRow = color === "w" ? 0 : 7;
        const oneR = r + dir;
        if (inBounds(oneR, c) && !b[oneR * 8 + c]) {
          if (oneR === promoRow) {
            for (const pr of ["q", "r", "b", "n"]) out.push({ from: i, to: oneR * 8 + c, promo: pr });
          } else {
            out.push({ from: i, to: oneR * 8 + c });
            if (r === startRow && !b[(r + 2 * dir) * 8 + c]) out.push({ from: i, to: (r + 2 * dir) * 8 + c, double: true });
          }
        }
        for (const dc of [-1, 1]) {
          const cc = c + dc;
          if (!inBounds(oneR, cc)) continue;
          const to = oneR * 8 + cc;
          if (b[to] && colorOf(b[to]) !== color) {
            if (oneR === promoRow) {
              for (const pr of ["q", "r", "b", "n"]) out.push({ from: i, to, promo: pr });
            } else out.push({ from: i, to });
          } else if (!b[to] && to === state.ep) {
            out.push({ from: i, to, ep: true });
          }
        }
      } else if (t === "n" || t === "k") {
        const dirs = t === "n" ? KNIGHT_D : KING_D;
        for (const [dr, dc] of dirs) {
          const rr = r + dr, cc = c + dc;
          if (!inBounds(rr, cc)) continue;
          const to = rr * 8 + cc;
          if (!b[to] || colorOf(b[to]) !== color) out.push({ from: i, to });
        }
        if (t === "k") {
          const enemy = other(color);
          if (color === "w" && i === 60) {
            if (state.castling.K && b[63] === "R" && !b[61] && !b[62] && !isAttacked(state, 60, enemy) && !isAttacked(state, 61, enemy) && !isAttacked(state, 62, enemy)) out.push({ from: 60, to: 62, castle: "K" });
            if (state.castling.Q && b[56] === "R" && !b[59] && !b[58] && !b[57] && !isAttacked(state, 60, enemy) && !isAttacked(state, 59, enemy) && !isAttacked(state, 58, enemy)) out.push({ from: 60, to: 58, castle: "Q" });
          }
          if (color === "b" && i === 4) {
            if (state.castling.k && b[7] === "r" && !b[5] && !b[6] && !isAttacked(state, 4, enemy) && !isAttacked(state, 5, enemy) && !isAttacked(state, 6, enemy)) out.push({ from: 4, to: 6, castle: "k" });
            if (state.castling.q && b[0] === "r" && !b[1] && !b[2] && !b[3] && !isAttacked(state, 4, enemy) && !isAttacked(state, 3, enemy) && !isAttacked(state, 2, enemy)) out.push({ from: 4, to: 2, castle: "q" });
          }
        }
      } else {
        const dirs = t === "b" ? DIAG : t === "r" ? ORTHO : DIAG.concat(ORTHO);
        for (const [dr, dc] of dirs) {
          let rr = r + dr, cc = c + dc;
          while (inBounds(rr, cc)) {
            const to = rr * 8 + cc;
            if (!b[to]) out.push({ from: i, to });
            else {
              if (colorOf(b[to]) !== color) out.push({ from: i, to });
              break;
            }
            rr += dr; cc += dc;
          }
        }
      }
    }
    return out;
  }

  function applyMove(state, move) {
    const s = cloneState(state);
    const b = s.board;
    const p = b[move.from];
    const us = colorOf(p);
    const captured = b[move.to] || (move.ep ? (us === "w" ? "p" : "P") : null);
    b[move.from] = null;
    if (move.ep) b[move.to + (us === "w" ? 8 : -8)] = null;
    b[move.to] = move.promo ? (us === "w" ? move.promo.toUpperCase() : move.promo.toLowerCase()) : p;
    if (move.castle) {
      if (move.castle === "K") { b[63] = null; b[61] = "R"; }
      else if (move.castle === "Q") { b[56] = null; b[59] = "R"; }
      else if (move.castle === "k") { b[7] = null; b[5] = "r"; }
      else if (move.castle === "q") { b[0] = null; b[3] = "r"; }
    }
    if (p.toLowerCase() === "k") {
      if (us === "w") { s.castling.K = false; s.castling.Q = false; }
      else { s.castling.k = false; s.castling.q = false; }
    }
    if (move.from === 63 || move.to === 63) s.castling.K = false;
    if (move.from === 56 || move.to === 56) s.castling.Q = false;
    if (move.from === 7 || move.to === 7) s.castling.k = false;
    if (move.from === 0 || move.to === 0) s.castling.q = false;
    s.ep = move.double ? (move.from + move.to) / 2 : -1;
    s.half = (p.toLowerCase() === "p" || captured) ? 0 : s.half + 1;
    if (us === "b") s.full += 1;
    s.turn = other(us);
    return s;
  }

  function legalMoves(state) {
    const us = state.turn, king = us === "w" ? "K" : "k", enemy = other(us);
    const out = [];
    for (const m of genPseudo(state, us)) {
      const child = applyMove(state, m);
      const ksq = child.board.indexOf(king);
      if (ksq >= 0 && !isAttacked(child, ksq, enemy)) out.push(m);
    }
    return out;
  }

  function moveToUci(m) {
    return sqName(m.from) + sqName(m.to) + (m.promo || "");
  }

  function sameMove(a, b) {
    return a.from === b.from && a.to === b.to && (a.promo || "") === (b.promo || "");
  }

  function uciToMove(state, uci) {
    if (!uci) return null;
    const from = sqIndex(uci.slice(0, 2)), to = sqIndex(uci.slice(2, 4));
    const promo = uci[4] || "";
    const moves = legalMoves(state).filter(m => m.from === from && m.to === to && (m.promo || "") === promo);
    return moves[0] || null;
  }

  function getMove(state, from, to, promo) {
    const moves = legalMoves(state).filter(m => m.from === from && m.to === to);
    if (!moves.length) return null;
    if (moves[0].promo) {
      const want = promo || "q";
      return moves.find(m => m.promo === want) || moves[0];
    }
    return moves[0];
  }

  function moveToSan(state, move) {
    if (!move) return "";
    const p = state.board[move.from];
    if (!p) return "";
    if (move.castle) return move.castle === "K" || move.castle === "k" ? "O-O" : "O-O-O";
    const t = p.toLowerCase();
    const capture = !!state.board[move.to] || !!move.ep;
    let san = "";
    if (t === "p") {
      if (capture) san += FILES[move.from % 8] + "x";
      san += sqName(move.to);
      if (move.promo) san += "=" + move.promo.toUpperCase();
    } else {
      san += t.toUpperCase();
      const others = legalMoves(state).filter(m =>
        m.to === move.to && m.from !== move.from &&
        state.board[m.from] && state.board[m.from].toLowerCase() === t);
      if (others.length) {
        const sameFile = others.some(m => m.from % 8 === move.from % 8);
        const sameRank = others.some(m => Math.floor(m.from / 8) === Math.floor(move.from / 8));
        if (!sameFile) san += FILES[move.from % 8];
        else if (!sameRank) san += String(8 - Math.floor(move.from / 8));
        else san += sqName(move.from);
      }
      if (capture) san += "x";
      san += sqName(move.to);
    }
    const next = applyMove(state, move);
    if (inCheck(next, next.turn)) san += legalMoves(next).length ? "+" : "#";
    return san;
  }

  function sanOfUci(state, uci) {
    const m = uciToMove(state, uci);
    return m ? moveToSan(state, m) : uci;
  }

  function gameStatus(state) {
    const moves = legalMoves(state);
    const check = inCheck(state, state.turn);
    if (!moves.length) {
      if (check) return { over: true, result: "checkmate", winner: other(state.turn), check: true, moves };
      return { over: true, result: "stalemate", winner: null, check: false, moves };
    }
    const nonKings = state.board.filter(p => p && p.toLowerCase() !== "k");
    if (nonKings.length === 0 || (nonKings.length === 1 && (nonKings[0].toLowerCase() === "b" || nonKings[0].toLowerCase() === "n"))) {
      return { over: true, result: "insufficient", winner: null, check, moves };
    }
    if (state.half >= 100) return { over: true, result: "fifty", winner: null, check, moves };
    return { over: false, result: null, winner: null, check, moves };
  }

  // ---------- Evaluation ----------
  const VAL = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
  // Piece-square tables, row 0 = rank 8 (white's perspective). Black mirrors the board.
  const PST = {
    P: [ 0,  0,  0,  0,  0,  0,  0,  0,
        50, 50, 50, 50, 50, 50, 50, 50,
        10, 10, 20, 30, 30, 20, 10, 10,
         5,  5, 10, 25, 25, 10,  5,  5,
         0,  0,  0, 20, 20,  0,  0,  0,
         5, -5,-10,  0,  0,-10, -5,  5,
         5, 10, 10,-20,-20, 10, 10,  5,
         0,  0,  0,  0,  0,  0,  0,  0],
    N: [-50,-40,-30,-30,-30,-30,-40,-50,
        -40,-20,  0,  0,  0,  0,-20,-40,
        -30,  0, 10, 15, 15, 10,  0,-30,
        -30,  5, 15, 20, 20, 15,  5,-30,
        -30,  0, 15, 20, 20, 15,  0,-30,
        -30,  5, 10, 15, 15, 10,  5,-30,
        -40,-20,  0,  5,  5,  0,-20,-40,
        -50,-40,-30,-30,-30,-30,-40,-50],
    B: [-20,-10,-10,-10,-10,-10,-10,-20,
        -10,  0,  0,  0,  0,  0,  0,-10,
        -10,  0,  5, 10, 10,  5,  0,-10,
        -10,  5,  5, 10, 10,  5,  5,-10,
        -10,  0, 10, 10, 10, 10,  0,-10,
        -10, 10, 10, 10, 10, 10, 10,-10,
        -10,  5,  0,  0,  0,  0,  5,-10,
        -20,-10,-10,-10,-10,-10,-10,-20],
    R: [  0,  0,  0,  0,  0,  0,  0,  0,
          5, 10, 10, 10, 10, 10, 10,  5,
         -5,  0,  0,  0,  0,  0,  0, -5,
         -5,  0,  0,  0,  0,  0,  0, -5,
         -5,  0,  0,  0,  0,  0,  0, -5,
         -5,  0,  0,  0,  0,  0,  0, -5,
         -5,  0,  0,  0,  0,  0,  0, -5,
          0,  0,  0,  5,  5,  0,  0,  0],
    Q: [-20,-10,-10, -5, -5,-10,-10,-20,
        -10,  0,  0,  0,  0,  0,  0,-10,
        -10,  0,  5,  5,  5,  5,  0,-10,
         -5,  0,  5,  5,  5,  5,  0, -5,
          0,  0,  5,  5,  5,  5,  0, -5,
        -10,  5,  5,  5,  5,  5,  0,-10,
        -10,  0,  5,  0,  0,  0,  0,-10,
        -20,-10,-10, -5, -5,-10,-10,-20],
    K: [-30,-40,-40,-50,-50,-40,-40,-30,
        -30,-40,-40,-50,-50,-40,-40,-30,
        -30,-40,-40,-50,-50,-40,-40,-30,
        -30,-40,-40,-50,-50,-40,-40,-30,
        -20,-30,-30,-40,-40,-30,-30,-20,
        -10,-20,-20,-20,-20,-20,-20,-10,
         20, 20,  0,  0,  0,  0, 20, 20,
         20, 30, 10,  0,  0, 10, 30, 20],
    KE: [-50,-40,-30,-20,-20,-30,-40,-50,
        -30,-20,-10,  0,  0,-10,-20,-30,
        -30,-10, 20, 30, 30, 20,-10,-30,
        -30,-10, 30, 40, 40, 30,-10,-30,
        -30,-10, 30, 40, 40, 30,-10,-30,
        -30,-10, 20, 30, 30, 20,-10,-30,
        -30,-30,  0,  0,  0,  0,-30,-30,
        -50,-30,-30,-30,-30,-30,-30,-50]
  };

  function evaluate(state) {
    const b = state.board;
    let score = 0, nonPawn = 0, wb = 0, bb = 0;
    for (let i = 0; i < 64; i++) {
      const p = b[i];
      if (!p) continue;
      const t = p.toLowerCase();
      if (t !== "p" && t !== "k") nonPawn += VAL[t];
      if (t === "b") { if (p === "B") wb++; else bb++; }
    }
    const endgame = nonPawn <= 1400;
    for (let i = 0; i < 64; i++) {
      const p = b[i];
      if (!p) continue;
      const t = p.toLowerCase();
      const table = t === "k" ? (endgame ? PST.KE : PST.K) : PST[t.toUpperCase()];
      const v = VAL[t] + (table ? table[colorOf(p) === "w" ? i : (i ^ 56)] : 0);
      score += colorOf(p) === "w" ? v : -v;
    }
    if (wb >= 2) score += 30;
    if (bb >= 2) score -= 30;
    return score;
  }

  let nodes = 0;

  function orderMoves(state, moves) {
    const b = state.board;
    return moves.map(m => {
      let sc = 0;
      const victim = b[m.to];
      if (victim) sc += 10 * VAL[victim.toLowerCase()] - VAL[b[m.from].toLowerCase()];
      if (m.promo) sc += 800;
      if (m.castle) sc += 40;
      return { m, sc };
    }).sort((a, b) => b.sc - a.sc).map(x => x.m);
  }

  function nega(state, depth, alpha, beta, deadline) {
    if ((++nodes & 127) === 0 && Date.now() > deadline) {
      const e = new Error("search timeout");
      e.timeout = true;
      throw e;
    }
    if (depth <= 0) {
      if (inCheck(state, state.turn) && legalMoves(state).length === 0) return -MATE + depth;
      return evaluate(state) * (state.turn === "w" ? 1 : -1);
    }
    const moves = legalMoves(state);
    if (!moves.length) return inCheck(state, state.turn) ? -MATE + depth : 0;
    const ordered = orderMoves(state, moves);
    let best = -Infinity;
    for (const m of ordered) {
      const child = applyMove(state, m);
      const sc = -nega(child, depth - 1, -beta, -alpha, deadline);
      if (sc > best) best = sc;
      if (best > alpha) alpha = best;
      if (alpha >= beta) break;
    }
    return best;
  }

  function rootSearch(state, maxDepth, timeMs) {
    const deadline = Date.now() + (timeMs || 500);
    let ordered = orderMoves(state, legalMoves(state));
    if (!ordered.length) return { move: null, score: 0, scored: [] };
    let bestMove = ordered[0], bestScore = 0;
    let lastScored = [{ m: bestMove, score: 0 }];
    for (let d = 1; d <= maxDepth; d++) {
      let localBest = null, localBestScore = -Infinity, scored = [];
      try {
        const list = d > 1 ? [bestMove].concat(ordered.filter(m => !sameMove(m, bestMove))) : ordered;
        let alpha = -Infinity;
        for (const m of list) {
          const child = applyMove(state, m);
          const sc = -nega(child, d - 1, -Infinity, -alpha, deadline);
          scored.push({ m, score: sc });
          if (sc > localBestScore) { localBestScore = sc; localBest = m; }
          if (sc > alpha) alpha = sc;
        }
        bestMove = localBest; bestScore = localBestScore; lastScored = scored;
        ordered = scored.slice().sort((a, b) => b.score - a.score).map(x => x.m);
      } catch (e) {
        if (!e.timeout) throw e;
        break;
      }
      if (Math.abs(bestScore) > 90000) break;
      if (Date.now() > deadline) break;
    }
    return { move: bestMove, score: bestScore, scored: lastScored };
  }

  // AI move for a level key (pawn / knight / bishop / queen).
  function chooseMove(state, levelKey) {
    const lv = LEVELS[levelKey] || LEVELS.knight;
    const legal = legalMoves(state);
    if (!legal.length) return null;
    if (lv.random && Math.random() < lv.random) return legal[Math.floor(Math.random() * legal.length)];
    const res = rootSearch(state, lv.depth, lv.time);
    if (res.move && lv.topN > 1 && res.scored && res.scored.length > 1) {
      const top = res.scored.slice().sort((a, b) => b.score - a.score).slice(0, lv.topN);
      const pick = top[Math.floor(Math.random() * top.length)];
      if (pick) return pick.m;
    }
    return res.move || legal[Math.floor(Math.random() * legal.length)];
  }

  // Best move for hints (no randomness).
  function bestMove(state, depth, timeMs) {
    return rootSearch(state, depth || 2, timeMs || 400);
  }

  // Score from the side-to-move's point of view, in centipawns.
  function analyze(state, depth, timeMs) {
    try {
      return nega(state, depth == null ? 2 : depth, -Infinity, Infinity, Date.now() + (timeMs || 180));
    } catch (e) {
      if (!e.timeout) throw e;
      return evaluate(state) * (state.turn === "w" ? 1 : -1);
    }
  }

  return {
    START_FEN, FILES, MATE, LEVELS,
    parseFen, fromFen: parseFen, cloneState,
    colorOf, other, sqName, sqIndex,
    isAttacked, inCheck, genPseudo, legalMoves, applyMove,
    moveToUci, moveToSan, sanOfUci, uciToMove, getMove, sameMove,
    gameStatus, evaluate, chooseMove, bestMove, analyze
  };
})();
if (typeof module !== "undefined") module.exports = Chess;
if (typeof window !== "undefined") window.Chess = Chess;
