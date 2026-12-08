// The art of area two, the Painted Hills: six kinds of stone, seven creatures, six bosses, and the
// moving parts of traps. Called by make-art.js, which lends it its brushes.
module.exports = function makeHills(A) {
  const { hex, RGB, GLOW, newFrame, px, stamp, outline, saveSheet, gridSheet, line, lump, makeSurface, paintSurface, MOTIFS, CHEST } = A;
  const ink = (letters, light = {}) => { for (const [k, v] of Object.entries(letters)) RGB[k] = hex(v); Object.assign(GLOW, light); };
  ink({
    'α': '#ffcf4a', 'β': '#e08c34', 'γ': '#4a2038', 'δ': '#f8a8bc', 'Δ': '#d8587c', 'Γ': '#8e2c50',       // wasp: stripes, dark, rose petals
    'ε': '#4a9ad8', 'ζ': '#2f6cae', 'η': '#8ad4f4', 'θ': '#ffdcb4', 'Θ': '#1f4a80',                       // frog
    'ι': '#ffae90', 'κ': '#ec6a52', 'λ': '#a83c3a', 'Λ': '#6e2430',                                       // crab
    'μ': '#34509e', 'ν': '#1e2e66', 'ξ': '#6486dc',                                                       // salamander
    'π': '#fffac8', 'ρ': '#f0dc62', 'σ': '#9a7cd0', 'τ': '#5e4494', 'Σ': '#c8b0f0',                       // wisp and its lamp
    'φ': '#f0e8f4', 'χ': '#c4b6d4', 'ψ': '#9082ac', 'Φ': '#62547e', 'ω': '#b06cff', 'Ω': '#e8c8ff',       // golem bricks, its violet light
    'Ψ': '#e8c050',                                                                                       // yellow lichen on it
  }, { 'π': 1, 'ρ': 0.9, 'ω': 1, 'Ω': 1 });

  // ── stone ──
  Object.assign(MOTIFS, {
    rose:    ['...####...', '..#....#..', '.#..##..#.', '#..#..#..#', '#.#.##.#.#', '#..#...#.#', '.#..###.#.', '..#....#..', '...####...', '..........'],
    steps:   ['........##', '........##', '......####', '......####', '....######', '....######', '..########', '..########', '##########', '..........'],
    wave:    ['..........', '..##....##', '.#..#..#..', '#....##...', '..........', '..##....##', '.#..#..#..', '#....##...', '..........', '..........'],
    flame:   ['....#.....', '....##....', '...###.#..', '..####.##.', '..#######.', '.###.####.', '.##...###.', '.##...##..', '..##.##...', '...###....'],
    lamp:    ['....##....', '...#..#...', '..######..', '..#....#..', '..#.##.#..', '..#.##.#..', '..#....#..', '..######..', '...####...', '..........'],
    key:     ['..####....', '.##..##...', '.##..##...', '..####....', '...##.....', '...##.....', '...####...', '...##.....', '...####...', '..........'],
  });
  const kinds = {
    rose:    { stone: ['#ffe2e6', '#f4c2ca', '#dc9aa8', '#b47086', '#7c4860'], mossc: ['#b4ecc8', '#7ccca4', '#4c9c80'], motif: 'rose', lichen: [[255, 120, 160], [140, 255, 200]] },
    peach:   { stone: ['#fff6ee', '#ffdfce', '#ffc0a8', '#e09a84', '#a47066'], mossc: ['#b0dcf0', '#80b8dc', '#5890bc'], motif: 'steps', lichen: [[255, 180, 120], [120, 200, 255]] },
    cistern: { stone: ['#ccfff6', '#98eee2', '#68cac6', '#449a9e', '#2c6a76'], mossc: ['#ffb49c', '#e88474', '#b85c5c'], motif: 'wave', lichen: [[90, 255, 230], [255, 130, 110]] },
    kiln:    { stone: ['#ffcc98', '#f4a666', '#d47e42', '#a05834', '#6a3826'], mossc: ['#6c8cdc', '#4864b4', '#304484'], motif: 'flame', lichen: [[255, 150, 50], [90, 130, 255]] },
    lilac:   { stone: ['#f2e4ff', '#dcc6f6', '#b89ade', '#8e70b8', '#624a86'], mossc: ['#f8f094', '#dccc60', '#ac9c44'], motif: 'lamp', lichen: [[200, 150, 255], [255, 240, 110]] },
    citrine: { stone: ['#fff8d0', '#ffe89c', '#fcd06c', '#d8a44c', '#946a3c'], mossc: ['#c094ec', '#9468c4', '#684494'], motif: 'key', lichen: [[255, 230, 90], [170, 110, 255]] },
  };
  Object.entries(kinds).forEach(([t, k], n) => {
    const base = { stone: k.stone.map(hex), mossc: k.mossc.map(hex) }, seed = 5000 + n * 100;
    makeSurface(`${t}_rock`, seed + 1, { ...base, mossAt: 0.86 });
    makeSurface(`${t}_moss`, seed + 2, { ...base, mossAt: 0.66 });
    makeSurface(`${t}_top`, seed + 3, { ...base, mossAt: 0.6, level: 0.8, bump: 1.2 });
    makeSurface(`${t}_lichen`, seed + 4, { ...base, mossAt: 0.82, lichen: k.lichen });
    makeSurface(`${t}_cracked`, seed + 5, { ...base, mossAt: 0.95, level: 1.7, cracks: 46 });
    makeSurface(`${t}_carved`, seed + 6, { ...base, mossAt: 2, level: 1.0, motif: k.motif, cracks: 2 });
  });
  // pale leaves and grass: the game tints them, so the hills can have trees and meadows of any colour
  const PALE = ['#ffffff', '#e2e2e6', '#c2c2cc', '#9c9caa'].map(hex);
  paintSurface('leaves_pale', 651, (x, y, t) => (t.r() < 0.03 ? [PALE[0], 1.3] : [t.pick(PALE, 1.5 + (t.a - 0.5) * 3.6 + (t.bay - 0.5) * 0.6), 1 - t.a * 0.5]), 1.6);
  paintSurface('grass_pale', 652, (x, y, t) => (t.r() < 0.012 ? [PALE[0], 1.3] : t.r() < 0.02 ? [PALE[3], 0.8] : [t.pick(PALE, 1.4 + (t.a - 0.5) * 2.6 + (t.bay - 0.5) * 0.5), 1 - t.a * 0.3]), 0.8);

  // ── small creatures, typed out ──
  const WASP = [
    ['....77..........', '...7667.77......', '....7667667.....', '.....767667.....', '..αγβαγααγγγ....', '.αγαγβαγγααγZγ..', 'γβγαγβ.γγβγγγγγ.', 'γ.βγ....γ.γ.γ...', 'γ.......γ..γ....', '................'],
    ['................', '................', '..6677766.......', '...766667777....', '..αγβαγααγγγ....', '.αγαγβαγγααγZγ..', 'γβγαγβ.γγβγγγγγ.', 'γ.βγ....γ.γ.γ...', 'γ.......γ..γ....', '................'],
    ['....77..........', '..776677........', '...667767γγγ....', '....γ7αααγZγγ...', '...αγγγαγγγγ....', '...βαγγ.γ.γ.....', '...γβαγ..γ......', '....γβαγγ.......', '.....γβαγγγγ....', '................'],
  ];
  gridSheet('wasp', WASP, 18, 12, 1, 1, { anchorX: 9, baseline: 7, anims: { idle: { frames: [0, 1], fps: 14 }, sting: { frames: [2], fps: 1 } } });

  const FROG = [
    ['..........ηη....', '.........η~~eη..', '......ηηηε~~eεε.', '....ηηεεεεεεεεε.', '...ηεεζεεεεεεεεε', '..ηεεεεεζεeeeeee', '.ζεεζεεεεεθθθθθ.', '.ζεεεεζεεθθθθθ..', 'ζζεεζζεεζθθθε...', 'ζζζζεεζζ.ζε.ε...', '.ζζζζζζζ.ζεζεε..'],
    ['................', '................', '..........ηη....', '.........η~~eη..', '.....ηηηηε~~eεε.', '...ηηεεεεεεεεεε.', '..ηεεζεεεεεεεεεε', '.ζεεεεεζεeeeeeee', '.ζεεζεεεεθθθθθθ.', 'ζζζεεζζζζθθθεε..', 'ζζζζζζζζ.ζεζεεε.'],
    ['..........ηη....', '........ηη~~eη..', '......ηηεε~~eεε.', '....ηηεεεεεεεεεε', '...ηεεζεεeeeeeee', '..ζεεεεεεθθθθθ..', '.ζεεεζεεθθθθεε..', 'ζεεζζ...ε....εε.', 'ζζ.......ε......', 'ζ...............', '.ζ..............'],
    ['..........ηη....', '.........η~~eη..', '......ηηηε~~eεεε', '....ηηεεεεεeeeee', '...ηεεζεεεe&&&&&', '..ηεεεεεζεe&&&&.', '.ζεεζεεεεεeeeeee', '.ζεεεεζεεθθθθθ..', 'ζζεεζζεεζθθθε...', 'ζζζζεεζζ.ζε.ε...', '.ζζζζζζζ.ζεζεε..'],
  ];
  gridSheet('frog', FROG, 18, 13, 1, 1, { anchorX: 9, baseline: 12, anims: { idle: { frames: [0], fps: 1 }, crouch: { frames: [1], fps: 1 }, leap: { frames: [2], fps: 1 }, tongue: { frames: [3], fps: 1 } } });

  const CRAB = [
    ['.κκ............κκ.', 'κιλκ...e..e...κιλκ', 'κι.κ...7..7...κ.ικ', 'κκ...ιιιιιιιι...κκ', '.κ.ιιικικκικκκκ.κ.', '.κκικκκκκκκκκκλκκ.', '...κκκλκκκκλκκλ...', '...λκκκκκκκκκλλ...', '..λ.λλλλλλλλλλ.λ..', '.λ.λ.λ......λ.λ.λ.'],
    ['κκ..............κκ', 'κιλκ...e..e...κιλκ', 'κι.κ...7..7...κ.ικ', 'κκ...ιιιιιιιι...κκ', '.κ.ιιικικκικκκκ.κ.', '.κκικκκκκκκκκκλκκ.', '...κκκλκκκκλκκλ...', '...λκκκκκκκκκλλ...', '.λ..λλλλλλλλλλ..λ.', 'λ.λ.λ..λ..λ..λ.λ.λ'],
    ['..................', '..................', '.....ιιιιιιιι.....', '...ιιικικκικκκκ...', '..ικκικκκικκκκκλ..', '..κκικκκκκκκικκλ..', '..κικκλκκκικκλκλ..', '..κικλλκκκικλλλλ..', '..κκκκλκλκκκκλλλ..', '...λλλλλ.λλλλλλ...'],
  ];
  gridSheet('crab', CRAB, 20, 12, 1, 1, { anchorX: 10, baseline: 11, anims: { idle: { frames: [0, 0, 1], fps: 3 }, walk: { frames: [0, 1], fps: 8 }, shut: { frames: [2], fps: 1 } } });

  const MIMIC_HALF = ['...bbbbbbbbbb...', '..bNNNNNNNNNNb..', '.bNnNNNNNNNNnNb.', '.bggggggggggggb.', '.b*k*Zk*k*Zk*kb.', '.bkkkkkkkkkkkkb.', '.b*k*k*k*k*k*kb.', '.bgggggYggggggb.', '.bNnNNNNNNNNnNb.', '.bNNNNNNNNNNNNb.', '.bggggggggggggb.', '..bbbbbbbbbbbb..', '..bb........bb..'];
  const MIMIC_OPEN = ['...bbbbbbbbbb...', '..bnNNNNNNNNnb..', '.bNnNNNNNNNNnNb.', '.bggggggggggggb.', '.b*k*k*k*k*k*kb.', '.b*kkkkkkkkkkkb.', '.bkkZZkkkkZZkkb.', '.bkkZkkkkkkZkkb.', '.bkkkkkkkkkkkkb.', '.bk*k*k&&&&k*kb.', '.b**g**&%&&g**b.', '.bNnNNN&&&&NnNb.', '.bNNNNNN&&&NNNb.', '.bggggggg&&gggb.', '..bbbbbbbbbbbb..', '..bb........bb..'];
  saveSheet('mimic', [CHEST[0], MIMIC_HALF, MIMIC_OPEN].map((g, i) => { const f = newFrame(18, 18); stamp(f, g, i ? 1 : 2, 17 - g.length); outline(f); return f; }),
    { anchorX: 9, baseline: 17, anims: { box: { frames: [0], fps: 1 }, idle: { frames: [1, 1, 2], fps: 4 }, bite: { frames: [2, 1], fps: 7 } } });

  const SALA = [
    ['.......f....f.........', '......fYf..fYf........', '.....ffξξffξξf..ξξξ...', '....ξξξξμξξμμξξξξ~eξ..', '...ξμfμμμfμμμfμμμ~eμμ.', 'μ.μμμμμμμμμμμμμμμμμμμμ', 'νμμνν.νμμν..νμμν.νeeee', '.νν...ν..ν..ν..ν......', '......νν.νν.νν.νν.....'],
    ['......f....f..........', '......Yf..fYf.........', '.....fξξfffξξf..ξξξ...', '....ξξξξμξξμμξξξξ~eξ..', 'μ..ξμfμμμfμμμfμμμ~eμμ.', 'νμμμμμμμμμμμμμμμμμμμμμ', '.νμνν..νμμν.νμμν.νeeee', '.......ν.ν...νν.......', '.......ννν...ννν......'],
    ['.......f....f...ξξξ...', '......fYf..fYf.ξξ~eξξ.', '.....fYξξfYξξfξξμ~eμμμ', '....ξξξξμξξμμξξμμeeee.', '...ξμYμμμYμμμYμμeffYYf', 'μ.μμμμμμμμμμμμμμμeeee.', 'νμμνν.νμμν..νμμν.μμμμ.', '.νν...ν..ν..ν..ν......', '......νν.νν.νν.νν.....'],
  ];
  gridSheet('salamander', SALA, 24, 11, 1, 1, { anchorX: 12, baseline: 10, anims: { idle: { frames: [0, 0, 1], fps: 3 }, walk: { frames: [0, 1], fps: 6 }, spit: { frames: [2], fps: 1 } } });

  const WISP = [
    ['.....ττ.....', '....τ..τ....', '...σΣΣσσσ...', '..σττττττσ..', '..τπππππρτ..', '..τπeππeρτ..', '..τπeππeρτ..', '..τρππππρτ..', '..σττττττσ..', '...σσσσσσ...', '....ππρπ....', '...πρ.πρ....', '....ρ..π....', '.......ρ....'],
    ['.....ττ.....', '....τ..τ....', '...σΣΣσσσ...', '..σττττττσ..', '..τππππρρτ..', '..τπeππeπτ..', '..τπeππeρτ..', '..τππππρρτ..', '..σττττττσ..', '...σσσσσσ...', '....πρππ....', '....ρπ.ρπ...', '....π..ρ....', '....ρ.......'],
  ];
  // half its pixels gone, like a chessboard: how something faint is drawn
  const ghost = (f, grain = 0) => { for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) if ((x + y + grain) % 2) { const i = (y * f.w + x) * 4; f.rgba[i + 3] = 0; f.glow[i] = f.glow[i + 1] = f.glow[i + 2] = 0; } return f; };
  const wispFrame = (g) => { const f = newFrame(14, 16); stamp(f, g, 1, 1); outline(f); return f; };
  saveSheet('wisp', [wispFrame(WISP[0]), wispFrame(WISP[1]), ghost(wispFrame(WISP[0])), ghost(wispFrame(WISP[1]), 1)],
    { anchorX: 7, baseline: 8, anims: { bright: { frames: [0, 1], fps: 5 }, faint: { frames: [2, 3], fps: 5 } } });

  // ── golems: pale lilac brick, so that they stand out from the yellow keep ──
  const brick = (f, x, y, w, h, tone = 0) => {
    const [lite, mid, low] = tone ? ['χ', 'ψ', 'Φ'] : ['φ', 'χ', 'ψ'];
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) px(f, x + i, y + j, j === h - 1 || i === w - 1 ? low : j === 0 || i === 0 ? lite : mid);
    if ((x * 7 + y * 3) % 5 === 0) { px(f, x + 1, y, 'Ψ'); px(f, x + 2, y, 'Ψ'); px(f, x + 2, y + 1, 'Ψ'); }
  };
  // pose: heap, rise, walk0, walk1, up, down.   big: the warden, twice the size
  const golem = (pose, big) => {
    const f = big ? newFrame(64, 58) : newFrame(32, 30), cx = big ? 30 : 15, base = big ? 56 : 28, u = big ? 2 : 1;
    const b = (x, y, w, h, t) => brick(f, cx + x * u, base - (y + h) * u + 1, w * u, h * u, t);
    const eyes = (x, y) => { for (const dx of [0, 4]) for (let i = 0; i < u + 1; i++) for (let j = 0; j < u; j++) px(f, cx + (x + dx) * u + i, base - y * u + j, i ? 'Ω' : 'ω'); };
    if (pose === 'heap') { b(-10, 0, 7, 4, 1); b(-3, 0, 8, 4); b(5, 0, 6, 4, 1); b(-7, 4, 6, 4); b(-1, 4, 8, 4, 1); b(-3, 8, 7, 5); outline(f); return f; }
    if (pose === 'rise') { b(-8, 0, 5, 4, 1); b(3, 0, 5, 4); b(-7, 4, 7, 4); b(0, 4, 7, 4, 1); b(-8, 8, 8, 4, 1); b(0, 8, 8, 4); b(-12, 2, 4, 8, 1); b(9, 2, 4, 8); b(-3, 12, 8, 5); eyes(-1, 14); outline(f); return f; }
    const s = pose === 'walk1' ? 1 : 0, armFar = pose === 'up' ? 18 : pose === 'down' ? 1 : 6 - s, armNear = pose === 'up' ? 18 : pose === 'down' ? 0 : 5 + s, reach = pose === 'down' ? 4 : 0, lean = pose === 'down' ? 2 : 0;
    b(5 + lean + reach, armFar, 4, 5, 1); if (pose !== 'up') b(6 + lean, armFar + 5, 4, 5, 1); else b(7, 13, 4, 5, 1);                     // far arm
    b(-6, s ? 1 : 0, 5, 4); b(2, s ? 0 : 1, 5, 4, 1); b(-5, 4, 4, 3, 1); b(2, 4, 4, 3);                                                    // legs
    b(-7 + lean, 7, 7, 4); b(lean, 7, 7, 4, 1); b(-8 + lean, 11, 5, 5, 1); b(-3 + lean, 11, 6, 5); b(3 + lean, 11, 5, 5, 1);             // body
    for (let i = 0; i < 2 * u; i++) for (let j = 0; j < 2 * u; j++) px(f, cx + lean * u + i - u, base - 13 * u + j, i + j < 2 * u - 1 ? 'Ω' : 'ω');       // the light inside
    b(-3 + lean * 2, 16, 8, 5); eyes(lean * 2, 18);
    if (big) { b(-3 + lean * 2, 21, 2, 3, 1); b(lean * 2, 21, 2, 3); b(3 + lean * 2, 21, 2, 3, 1); }                                        // battlements for a crown
    if (pose === 'up') { b(-11, 13, 4, 5); b(-12, 18, 5, 6); } else if (pose === 'down') { b(-6, 8, 5, 4); b(-2, 4, 5, 4, 1); b(1, 0, 6, 5); } else { b(-11, armNear + 6, 4, 5); b(-12, armNear, 5, 6); }       // near arm
    outline(f); return f;
  };
  for (const [id, big] of [['golem', false], ['bossGolem', true]]) saveSheet(id, ['heap', 'rise', 'walk0', 'walk1', 'up', 'down'].map((p) => golem(p, big)),
    { anchorX: big ? 30 : 15, baseline: big ? 57 : 29, anims: { idle: { frames: [0], fps: 1 }, rise: { frames: [1], fps: 1 }, walk: { frames: [2, 3], fps: 3 }, windup: { frames: [4], fps: 1 }, recover: { frames: [5], fps: 1 } } });

  // ── bosses, painted ──
  const wing = (f, x, y, len, up, lean) => { for (let k = 0; k < len; k++) { const half = Math.sin((k + 1) / (len + 1) * Math.PI) * len * 0.22, mx = x - k * lean, my = y - k * up; for (let j = -half; j <= half; j++) px(f, Math.round(mx), Math.round(my + j), Math.abs(j) > half - 1 || k % 6 === 5 ? '6' : '7'); } };
  const queen = (up, sting) => {
    const f = newFrame(64, 46), cx = 36, cy = 24, dy = sting ? -3 : 0;
    wing(f, cx - 2, cy - 7 + dy, 24, up ? 0.5 : 0.1, 1); wing(f, cx + 3, cy - 7 + dy, 18, up ? 0.7 : 0.3, 0.7);
    if (sting) { lump(f, cx - 9, cy + 3, 9, 8, ['α', 'α', 'β', 'γ']); lump(f, cx - 4, cy + 10, 7, 6, ['α', 'β', 'β', 'γ']); line(f, cx + 1, cy + 12, cx + 13, cy + 15, 'γ'); line(f, cx + 1, cy + 13, cx + 12, cy + 15, 'γ'); for (const x of [-15, -10, -5]) line(f, cx + x, cy - 2, cx + x + 5, cy + 11, 'γ'); }
    else { lump(f, cx - 15, cy + 5, 14, 9, ['α', 'α', 'β', 'γ']); for (const x of [-24, -19, -14, -9]) { const h = Math.round(8 * Math.sqrt(Math.max(0, 1 - ((x + 15) / 14) ** 2))); line(f, cx + x, cy + 5 - h, cx + x, cy + 4 + h, 'γ'); line(f, cx + x + 1, cy + 5 - h, cx + x + 1, cy + 4 + h, 'γ'); } line(f, cx - 29, cy + 6, cx - 34, cy + 9, 'γ'); line(f, cx - 29, cy + 7, cx - 33, cy + 9, 'γ'); }
    for (const [x, d] of [[-2, 0], [3, 1], [7, 0]]) { line(f, cx + x, cy + 6 + dy, cx + x - 3 + d, cy + 13 + dy, 'γ'); line(f, cx + x - 3 + d, cy + 13 + dy, cx + x, cy + 18 + dy, 'γ'); }
    lump(f, cx + 2, cy + dy, 9, 8, ['β', 'γ', 'γ', 'γ']);
    for (const [x, y] of [[9, -7], [12, -2], [11, 4], [6, 7], [5, -9]]) lump(f, cx + x, cy + y + dy, 4, 4, ['δ', 'δ', 'Δ', 'Γ']);       // a ruff of rose petals round her neck
    lump(f, cx + 16, cy + dy, 7, 7, ['α', 'β', 'β', 'γ']);
    for (let k = 0; k < 4; k++) { px(f, cx + 19, cy - 3 + k + dy, 'Z'); px(f, cx + 20, cy - 2 + k + dy, 'Z'); }
    line(f, cx + 21, cy + 5 + dy, cx + 25, cy + 7 + dy, 'γ'); line(f, cx + 18, cy + 6 + dy, cx + 22, cy + 9 + dy, 'γ');       // jaws
    for (const [x, h] of [[11, 4], [14, 6], [17, 4]]) for (let k = 0; k < h; k++) { px(f, cx + x, cy - 7 - k + dy, 'g'); px(f, cx + x + 1, cy - 7 - k + dy, k === h - 1 ? 'Z' : 'β'); }       // crown
    for (let x = 10; x < 20; x++) px(f, cx + x, cy - 7 + dy, 'g');
    outline(f); return f;
  };
  saveSheet('bossWasp', [queen(true), queen(false), queen(true, true)], { anchorX: 34, baseline: 26, anims: { idle: { frames: [0, 1], fps: 12 }, sting: { frames: [2], fps: 1 } } });

  const gulper = (pose) => {
    const f = newFrame(62, 46), low = pose === 'crouch' ? 5 : 0, up = pose === 'leap', cx = 28, base = 44, skin = ['η', 'ε', 'ζ', 'Θ'];
    if (up) { for (const o of [0, 3]) { line(f, cx - 14, base - 12 + o, cx - 26, base - 4 + o, 'ζ'); line(f, cx - 14, base - 11 + o, cx - 25, base - 3 + o, 'ζ'); } lump(f, cx - 23, base - 2, 4, 2, skin); }
    lump(f, cx - 2, base - 13 + low * 0.6, 24, 17 - low, skin);
    lump(f, cx + 13, base - 16 + low, 16, 12, skin);
    lump(f, cx + 13, base - 9 + low * 0.6, 14, 8 - low * 0.4, ['θ', 'θ', 'θ', 'd']);
    for (const [x, y, r] of [[-16, -20, 3], [-8, -25, 3], [-3, -17, 2], [-19, -12, 2], [4, -26, 2], [-11, -11, 2]]) lump(f, cx + x, base + y + low, r, r, ['ζ', 'ζ', 'Θ', 'Θ']);       // warts
    if (!up) { lump(f, cx - 14, base - 9, 13, 10, ['Θ', 'Θ', 'Θ', 'Θ']); lump(f, cx - 15, base - 8, 12, 9, skin); lump(f, cx - 13, base - 1, 9, 2, ['ε', 'ζ', 'Θ', 'Θ']); line(f, cx + 8, base - 6, cx + 10, base, 'ζ'); line(f, cx + 9, base - 6, cx + 11, base, 'ε'); lump(f, cx + 12, base - 1, 5, 2, skin); }
    else { line(f, cx + 14, base - 5, cx + 21, base - 1, 'ζ'); line(f, cx + 14, base - 4, cx + 20, base, 'ε'); }
    const my = base - 15 + low;                                                                    // the mouth
    if (pose === 'tongue') { lump(f, cx + 18, my + 1, 12, 6, ['e', 'e', 'e', 'e']); lump(f, cx + 20, my + 3, 8, 3, ['%', '&', '&', '&']); }
    else { line(f, cx + 2, my + 3, cx + 12, my + 1, 'Θ'); line(f, cx + 12, my + 1, cx + 28, my, 'Θ'); line(f, cx + 12, my + 2, cx + 28, my + 1, 'Θ'); }
    for (const x of [8, 19]) { lump(f, cx + x, base - 29 + low, 5, 5, ['η', 'ε', 'ε', 'ζ']); lump(f, cx + x + 1, base - 29 + low, 3, 3, ['~', '~', '~', '~']); for (let k = -1; k < 2; k++) { px(f, cx + x + 1, base - 29 + low + k, 'e'); px(f, cx + x + 2, base - 29 + low + k, 'e'); } }
    outline(f); return f;
  };
  saveSheet('bossFrog', ['sit', 'crouch', 'leap', 'tongue'].map(gulper), { anchorX: 28, baseline: 45, anims: { idle: { frames: [0], fps: 1 }, crouch: { frames: [1], fps: 1 }, leap: { frames: [2], fps: 1 }, tongue: { frames: [3], fps: 1 } } });

  const king = (step, shut) => {
    const f = newFrame(76, 44), cx = 38, base = 42, C = ['ι', 'κ', 'λ', 'Λ'];
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const kx = cx + s * (19 + i * 4 - (shut ? 6 : 0)), ky = base - 12 + i * 3 + ((i + step) % 2), tx = cx + s * (21 + i * 5 - (shut ? 8 : 0)); for (const o of [0, 1]) { line(f, cx + s * 14, base - 8 + i * 2, kx + o, ky, 'λ'); line(f, kx + o, ky, tx + o, base, 'λ'); } }
    if (!shut) for (const s of [-1, 1]) for (const o of [-1, 0, 1]) { line(f, cx + s * 15, base - 13 + o, cx + s * 25, base - 18 + o, 'λ'); line(f, cx + s * 25 + o, base - 18, cx + s * 27 + o, base - 22, 'κ'); }
    for (const [x, h] of [[-6, 5], [-2, 8], [2, 6], [6, 8], [10, 5]]) for (let k = 0; k < h; k++) { px(f, cx + x - 2, base - 22 - k, '5'); px(f, cx + x - 1, base - 22 - k, '4'); if (k < h - 2) px(f, cx + x, base - 22 - k, '4'); }       // a crown of blue coral
    lump(f, cx, base - 11, 21, 13, C);
    for (const [x, y, r] of [[-11, -16, 2], [-4, -20, 2], [8, -18, 3], [13, -12, 2], [1, -13, 2]]) lump(f, cx + x, base + y, r, r, ['7', '3', '2', '1']);        // barnacles
    const claw = (x, y, s) => { lump(f, x, y, 8, 7, C); for (let k = 0; k < 9; k++) { const thick = k < 6 ? 4 : 9 - k; for (let j = 0; j < thick; j++) { px(f, x + s * (3 - Math.round(k * 0.2) + j), y - 4 - k, j ? 'κ' : 'λ'); if (k < 7) px(f, x - s * (2 + j - Math.round(k * 0.2)), y - 4 - k, j ? 'κ' : 'λ'); } } };
    if (shut) { lump(f, cx - 8, base - 7, 10, 8, C); lump(f, cx + 9, base - 7, 10, 8, C); line(f, cx - 12, base - 12, cx - 2, base - 6, 'Λ'); line(f, cx + 13, base - 12, cx + 3, base - 6, 'Λ'); }
    else { claw(cx - 27, base - 25, -1); claw(cx + 27, base - 25, 1); for (const s of [-1, 1]) { lump(f, cx + s * 6, base - 13, 4, 4, ['7', '7', '7', '3']); lump(f, cx + s * 6 + 1, base - 13, 2, 2.5, ['e', 'e', 'e', 'e']); line(f, cx + s * 2, base - 19 + (s > 0 ? 0 : 0), cx + s * 10, base - 17 - 2, 'Λ'); line(f, cx + s * 2, base - 17, cx + s * 9, base - 19, 'Λ'); } for (let x = -5; x < 6; x++) px(f, cx + x, base - 5 + (x & 1), 'Λ'); }
    outline(f); return f;
  };
  saveSheet('bossCrab', [king(0), king(1), king(0, true)], { anchorX: 38, baseline: 43, anims: { idle: { frames: [0, 1], fps: 2 }, walk: { frames: [0, 1], fps: 6 }, shut: { frames: [2], fps: 1 } } });

  const kilnmother = (step, spit) => {
    const f = newFrame(80, 42), base = 40, M = ['ξ', 'μ', 'μ', 'ν'];
    for (let k = 0; k < 22; k++) { const x = 2 + k, y = base - 4 - Math.round(Math.sin(k / 22 * Math.PI * 0.9) * 5) - (step ? 1 : 0), w = 1 + k * 0.28; for (let j = -w; j <= w; j++) px(f, x, Math.round(y + j), j < -w * 0.3 ? 'ξ' : j < w * 0.5 ? 'μ' : 'ν'); }       // tail
    for (const [x, d] of [[28, step], [34, 1 - step], [52, 1 - step], [58, step]]) { for (const o of [0, 1, 2, 3]) line(f, x + o, base - 9, x + o - 3 + d * 5, base - 1, 'ν'); lump(f, x + d * 5, base, 4, 2, M); }
    for (const [x, h] of [[22, 6], [28, 9], [34, 11], [40, 12], [46, 10], [52, 8]]) { const foot = base - 22 + Math.round(Math.abs(x - 40) * 0.3), tall = h + step; for (let k = 0; k < tall; k++) { const half = Math.max(0, 2.6 * (1 - k / tall)); for (let j = -half; j <= half; j++) px(f, Math.round(x + j - k * 0.25), foot - k, k < h * 0.35 ? 'Y' : k < h * 0.7 ? 'y' : 'f'); } }      // fire along her back
    lump(f, 40, base - 14, 23, 11, M);
    for (const [x, y] of [[26, -14], [33, -18], [34, -10], [41, -14], [48, -18], [49, -10], [55, -13]]) lump(f, x, base + y, 2, 2, ['Y', 'f', 'f', 'f']);
    const hy = base - 16 - (spit ? 5 : 0);
    lump(f, 66, hy, 11, 8, M);
    if (spit) { lump(f, 71, hy + 3, 7, 4, ['Y', 'y', 'f', 'f']); line(f, 62, hy + 8, 75, hy + 8, 'μ'); line(f, 62, hy + 9, 74, hy + 9, 'ν'); } else { line(f, 62, hy + 3, 76, hy + 2, 'ν'); px(f, 66, hy + 4, 'f'); px(f, 70, hy + 4, 'f'); px(f, 73, hy + 3, 'f'); }
    for (const [a, b] of [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1]]) px(f, 67 + a, hy - 4 + b, '~');
    px(f, 69, hy - 4, 'e'); px(f, 69, hy - 3, 'e');
    outline(f); return f;
  };
  saveSheet('bossSalamander', [kilnmother(0), kilnmother(1), kilnmother(0, true)], { anchorX: 42, baseline: 41, anims: { idle: { frames: [0, 1], fps: 2 }, walk: { frames: [0, 1], fps: 4 }, spit: { frames: [2], fps: 1 } } });

  const lamp = (s) => {
    const f = newFrame(44, 58), cx = 22, bar = (x0, x1, y) => { for (let x = x0; x <= x1; x++) { px(f, x, y, 'Σ'); px(f, x, y + 1, 'σ'); px(f, x, y + 2, 'τ'); } };
    for (const [x, len, o] of [[-9, 10, 0], [-4, 15, 1], [1, 18, 2], [6, 13, 3], [10, 8, 4]]) for (let k = 0; k < len; k++) { const wx = cx + x + Math.round(Math.sin(k * 0.5 + o + s * 2) * 1.5), half = k < len * 0.6 ? 1 : 0; for (let j = -half; j <= half; j++) px(f, wx + j, 38 + k, k < len * 0.4 ? 'π' : 'ρ'); }        // the trailing light
    line(f, cx - 4, 6, cx, 1, 'σ'); line(f, cx + 4, 6, cx, 1, 'σ'); line(f, cx - 3, 6, cx, 2, 'τ'); line(f, cx + 3, 6, cx, 2, 'τ');
    for (let k = 0; k < 6; k++) for (let x = -4 - k * 1.6; x <= 4 + k * 1.6; x++) px(f, Math.round(cx + x), 6 + k, x < 0 ? (k % 2 ? 'σ' : 'Σ') : 'τ');
    bar(cx - 15, cx + 15, 12); lump(f, cx, 25, 13, 13, ['π', 'π', 'π', 'ρ']);
    for (const x of [-14, -13, 13, 14]) line(f, cx + x, 14, cx + x, 36, x < 0 ? 'σ' : 'τ');
    for (const e of [-5, 5]) lump(f, cx + e + 1, 23, 2.5, 4, ['τ', 'e', 'e', 'e']);
    lump(f, cx + 1, 32, 3, 2, ['e', 'e', 'e', 'e']);
    bar(cx - 15, cx + 15, 36); for (const x of [-15, 14]) { line(f, cx + x, 39, cx + x, 42, 'σ'); line(f, cx + x + 1, 39, cx + x + 1, 42, 'τ'); }
    outline(f); return f;
  };
  saveSheet('bossWisp', [lamp(0), lamp(1), ghost(lamp(0)), ghost(lamp(1), 1)], { anchorX: 22, baseline: 26, anims: { bright: { frames: [0, 1], fps: 5 }, faint: { frames: [2, 3], fps: 5 } } });

  // ── the moving parts of traps, and things that fly ──
  const jet = (n) => {                                   // a tall flame out of the floor
    const f = newFrame(22, 40);
    for (let y = 1; y < 39; y++) { const v = (39 - y) / 38, half = (1 - v) * 4.5 + Math.sin(v * 3.1) * 4.5 + Math.sin(y * 0.7 + n * 2.1) * 1.3 - v * 2, mid = 11 + Math.sin(y * 0.28 + n * 2.1) * 1.8 * v; for (let x = Math.floor(mid - half); x <= mid + half; x++) { const u = Math.abs(x - mid) / Math.max(1, half); px(f, x, y, u + v * 0.5 < 0.55 ? 'Y' : u + v * 0.4 < 0.95 ? 'y' : 'f'); } }
    return f;
  };
  saveSheet('jet', [jet(0), jet(1), jet(2)], { anchorX: 11, baseline: 39, anims: { burn: { frames: [0, 1, 2], fps: 14 } } });
  { const f = newFrame(30, 18);                            // the swinging blade, hung from its top middle
    for (let y = 0; y < 17; y++) for (let x = 0; x < 30; x++) { const dx = x + 0.5 - 15, r = Math.hypot(dx, y - 1), cut = Math.hypot(dx, y + 9); if (r < 15 && cut > 13 && y > 1) px(f, x, y, r > 13 ? '7' : r > 11 ? 'W' : 'w'); }
    for (let y = 0; y < 9; y++) for (let x = 13; x < 17; x++) px(f, x, y, x < 15 ? 'I' : 'i');
    outline(f); saveSheet('blade', [f], { anchorX: 15, baseline: 0, anims: { hang: { frames: [0], fps: 1 } } }); }
  { const f = newFrame(20, 18); lump(f, 10, 9, 8.5, 7.5, ['3', '2', '1', 'I']); line(f, 6, 5, 9, 9, 'I'); line(f, 9, 9, 8, 13, 'I'); line(f, 13, 5, 14, 9, '1'); outline(f); saveSheet('boulder', [f], { anchorX: 10, baseline: 17, anims: { whole: { frames: [0], fps: 1 } } }); }
  gridSheet('dart', [['R........W.', 'rRnNnNnNwWW', 'R........W.']], 13, 5, 1, 1, { anchorX: 6, baseline: 2, anims: { fly: { frames: [0], fps: 1 } } });
  gridSheet('ember', [['..ffff..', '.fyyyyf.', 'fyYYYYyf', 'fyYYYYyf', 'fyYYYYyf', 'fyYYYYyf', '.fyyyyf.', '..ffff..'], ['...fff..', '.ffyyyf.', 'ffyyYYyf', '.fyYYYYf', 'ffyYYYYf', '.fyyYYyf', '..fyyyf.', '...fff..']], 10, 10, 1, 1, { anchorX: 5, baseline: 5, anims: { fly: { frames: [0, 1], fps: 12 } } });
  gridSheet('brickbat', [['φφφφφφφφ', 'φχχχχχχψ', 'φχχχχχχψ', 'φχχχχχχψ', 'ψψψψψψψψ']], 10, 7, 1, 1, { anchorX: 5, baseline: 3, anims: { fly: { frames: [0], fps: 1 } } });
};
