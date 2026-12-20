// Puzzle Car engine (sliding-block "get the red car out"). 6x6 board, exit on the right of row 2.
// A car = { r, c, len, h } (h = horizontal). Car 0 is the red car. Puzzles are made from a seed,
// so two players with the same seed get the same puzzle. Every puzzle is checked solvable by BFS.
const PC = (() => {
  const N = 6, EXIT_ROW = 2;
  function rng(seed) { let s = (seed >>> 0) || 1; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); }
  const cellsOf = car => Array.from({ length: car.len }, (_, k) => [car.r + (car.h ? 0 : k), car.c + (car.h ? k : 0)]);
  function grid(cars, skip) {
    const g = Array.from({ length: N }, () => Array(N).fill(-1));
    cars.forEach((car, i) => { if (i !== skip) cellsOf(car).forEach(([r, c]) => { g[r][c] = i; }); });
    return g;
  }
  // how far car i can slide: { min: negative steps, max: positive steps }
  function range(cars, i, g) {
    g = g || grid(cars, -1);
    const car = cars[i], free = (r, c) => r >= 0 && c >= 0 && r < N && c < N && (g[r][c] === -1 || g[r][c] === i);
    let min = 0, max = 0;
    while (free(car.r + (car.h ? 0 : min - 1), car.c + (car.h ? min - 1 : 0))) min--;
    while (free(car.r + (car.h ? 0 : max + car.len), car.c + (car.h ? max + car.len : 0))) max++;
    return { min, max };
  }
  const solved = cars => cars[0].c + cars[0].len === N;
  const key = cars => cars.map(c => (c.h ? c.c : c.r)).join(",");
  // fewest moves (a slide of any length = 1 move), or -1 if unsolvable
  function solve(cars, limit = 20000) {
    const seen = new Set([key(cars)]); let layer = [cars], d = 0;
    while (layer.length && seen.size < limit) {
      const next = [];
      for (const st of layer) {
        if (solved(st)) return d;
        const g = grid(st, -1);
        for (let i = 0; i < st.length; i++) {
          const { min, max } = range(st, i, g);
          for (let s = min; s <= max; s++) {
            if (!s) continue;
            const n = st.slice(), c = Object.assign({}, st[i]);
            if (c.h) c.c += s; else c.r += s;
            n[i] = c;
            const k = key(n);
            if (!seen.has(k)) { seen.add(k); next.push(n); }
          }
        }
      }
      layer = next; d++;
    }
    return -1;
  }
  const SETTINGS = { easy: { cars: 7, min: 5 }, medium: { cars: 9, min: 8 }, hard: { cars: 10, min: 12 } };
  function make(seed, level = "medium") {
    const rand = rng(seed), set = SETTINGS[level] || SETTINGS.medium;
    let best = null, bestD = -1; const t0 = Date.now();
    for (let t = 0; t < 400 && (t < 5 || Date.now() - t0 < 700); t++) {
      const cars = [{ r: EXIT_ROW, c: Math.floor(rand() * 3), len: 2, h: true }];
      for (let k = 0; k < 60 && cars.length < set.cars; k++) {
        const h = rand() < .5, len = rand() < .7 ? 2 : 3;
        const r = h ? Math.floor(rand() * N) : Math.floor(rand() * (N - len + 1));
        const c = h ? Math.floor(rand() * (N - len + 1)) : Math.floor(rand() * N);
        if (h && r === EXIT_ROW) continue;
        const car = { r, c, len, h }, g = grid(cars, -1);
        if (cellsOf(car).every(([y, x]) => g[y][x] === -1)) cars.push(car);
      }
      const d = solve(cars);
      if (d > bestD) { best = cars; bestD = d; }
      if (d >= set.min) return { cars, best: d };
    }
    return { cars: best, best: bestD };
  }
  return { N, EXIT_ROW, make, solve, range, grid, solved, cellsOf };
})();
if (typeof module !== "undefined") module.exports = PC;
