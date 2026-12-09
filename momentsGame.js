import { rand } from './animations.js';
import { el } from './dom.js';
import {
  CANDY,
  LEVELS,
  LV_COL,
  PTS,
  UNLOCK_ALL,
  allMomentsComplete,
  momentPhotoForLevel,
} from './momentsLogic.js';

const sleep = ms => new Promise(r => setTimeout(r, ms));
const rnd = n => Math.floor(Math.random() * n);

let PROG = { unlocked: 1, stars: [] };
try {
  const p = JSON.parse(localStorage.getItem("moments-progress") || "null");
  if (p && p.stars) PROG = p;
} catch (e) {}

const saveProg = () => {
  try { localStorage.setItem("moments-progress", JSON.stringify(PROG)); } catch (e) {}
};

function sparkAt(x, y, cols, n = 8, dist = 70) {
  for (let k = 0; k < n; k++) {
    const p = el("span", "fxp", ["✦", "♥", "★"][k % 3]);
    const a = k / n * 6.283 + Math.random();
    p.style.left = x + "px"; p.style.top = y + "px";
    p.style.setProperty("--bx", Math.cos(a) * dist + "px");
    p.style.setProperty("--by", Math.sin(a) * dist + "px");
    p.style.color = cols[k % cols.length];
    document.body.appendChild(p); setTimeout(() => p.remove(), 1300);
  }
}

export function momentsLevels(door) {
  const back = el("div", "lv");
  const bg = document.querySelector(".doors .bg");
  if (bg) { const im = el("img", "lv-bg"); im.src = bg.src; im.alt = ""; back.appendChild(im); }
  back.appendChild(el("div", "lv-veil"));
  const sweets = ["🍬", "🍭", "🍓", "🍒", "💗", "⭐", "🍩", "🧁"];
  for (let i = 0; i < 12; i++) {
    const c = el("span", "candy", sweets[i % sweets.length]);
    c.style.left = rand(2, 94) + "%"; c.style.top = rand(2, 94) + "%";
    c.style.animationDelay = -rand(0, 7) + "s"; c.style.animationDuration = rand(5, 9) + "s";
    c.style.fontSize = rand(1.1, 2) + "rem";
    back.appendChild(c);
  }

  const openMomentPhoto = index => {
    const src = momentPhotoForLevel(PROG, index);
    if (!src) return;
    const viewer = el("div", "moment-lightbox");
    viewer.setAttribute("role", "dialog");
    viewer.setAttribute("aria-modal", "true");
    viewer.setAttribute("aria-label", `Our moment ${index + 1}`);
    const content = el("div");
    const im = el("img"); im.src = src; im.alt = `Our moment ${index + 1}`;
    const caption = el("p", "", `Moment ${index + 1} ♡`);
    const closeViewer = el("button", "pill plain", "Close");
    closeViewer.onclick = () => viewer.remove();
    viewer.onclick = event => { if (event.target === viewer) viewer.remove(); };
    content.append(im, caption, closeViewer); viewer.appendChild(content); back.appendChild(viewer);
    closeViewer.focus();
  };

  const h = el("h2", "", "☾ Our Moments");
  const sub = el("p", "sub", "");
  const gallery = el("div", "moments-gallery");
  const map = el("div", "map");
  const leave = el("button", "leave", "← Back to the doors");
  leave.onclick = () => { back.style.transition = "opacity .6s"; back.style.opacity = 0; setTimeout(() => back.remove(), 600); };
  back.append(h, sub, gallery, map, leave);
  document.body.appendChild(back);

  const unlockedCount = () => UNLOCK_ALL ? LEVELS.length : Math.min(LEVELS.length, PROG.unlocked);
  const segPath = i => {
    const p0 = PTS[Math.max(0, i - 1)], p1 = PTS[i], p2 = PTS[i + 1], p3 = PTS[Math.min(PTS.length - 1, i + 2)];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6], c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    return `M${p1[0]} ${p1[1]} C${c1[0]} ${c1[1]} ${c2[0]} ${c2[1]} ${p2[0]} ${p2[1]}`;
  };
  const toast = msg => {
    back.querySelectorAll(".tag").forEach(t => t.remove());
    const t = el("div", "tag glass", msg); back.appendChild(t); setTimeout(() => t.remove(), 1900);
  };

  let first = true;
  function renderMap() {
    const U = unlockedCount();
    const total = PROG.stars.reduce((a, b) => a + (b || 0), 0);
    const completed = LEVELS.filter((_, i) => Number(PROG.stars[i]) > 0).length;
    sub.textContent = `${completed} / ${LEVELS.length} photos unlocked · ★ ${total} / ${LEVELS.length * 3}`;
    gallery.innerHTML = "";
    LEVELS.forEach((_, i) => {
      const src = momentPhotoForLevel(PROG, i);
      if (!src) return;
      const button = el("button", "moment-thumb");
      button.setAttribute("aria-label", `Open moment ${i + 1}`);
      const im = el("img"); im.src = src; im.alt = `Our moment ${i + 1}`; im.loading = "lazy";
      button.append(im, el("span", "", `Moment ${i + 1} ♡`));
      button.onclick = () => openMomentPhoto(i);
      gallery.appendChild(button);
    });
    map.className = "map" + (first ? "" : " still");
    let cur = -1; for (let i = 0; i < U; i++) if (!(PROG.stars[i] > 0)) { cur = i; break; }
    let svg = '<svg viewBox="0 0 100 165" aria-hidden="true">';
    for (let i = 0; i < PTS.length - 1; i++) svg += `<path class="rope-base" d="${segPath(i)}"/><path class="rope" d="${segPath(i)}"/>`;
    for (let i = 0; i < PTS.length - 1; i++) if (i + 1 < U) svg += `<path class="rope-lit" pathLength="1" d="${segPath(i)}" style="animation-delay:${(.9 + i * .3).toFixed(2)}s"/>`;
    svg += "</svg>";
    map.innerHTML = svg;
    [["☁️",4,12],["🍭",90,26],["🌸",6,42],["☁️",88,56],["🧁",5,70],["🍬",91,82],["🌸",8,98],["☁️",88,112],["🍭",10,128]].forEach(([e, x, y], k) => {
      const d = el("span", "deco", e); d.style.left = x + "%"; d.style.top = y / 1.65 + "%"; d.style.animationDelay = -k * 1.3 + "s"; map.appendChild(d);
    });
    map.appendChild(Object.assign(el("div", "ribbon", "✦ Moments Lane ✦"), { style: "top:94%" }));
    PTS.forEach(([x, y], i) => {
      const locked = i >= U, isCur = i === cur;
      const n = el("button", "node" + (isCur ? " cur" : "") + (locked ? " lock" : ""), `<span>${i + 1}</span>`);
      n.style.left = x + "%"; n.style.top = y / 1.65 + "%";
      n.style.setProperty("--n", LV_COL[i]);
      n.style.animationDelay = (.3 + i * .2) + "s";
      n.setAttribute("aria-label", "Level " + (i + 1));
      if (!locked) n.insertAdjacentHTML("beforeend", `<em class="st">${[0, 1, 2].map(k => `<i class="${k < (PROG.stars[i] || 0) ? "on" : ""}">★</i>`).join("")}</em>`);
      if ((i === 4 || i === 9) && !isCur) n.insertAdjacentHTML("beforeend", '<span class="crown">👑</span>');
      if (isCur) n.insertAdjacentHTML("beforeend", '<span class="me">♥</span>');
      if (locked) n.insertAdjacentHTML("beforeend", '<span class="lockb">🔒</span>');
      n.onclick = () => {
        if (locked) { n.classList.remove("shake"); void n.offsetWidth; n.classList.add("shake"); toast("Finish the level before ♡"); return; }
        const r = n.getBoundingClientRect();
        sparkAt(r.left + r.width / 2, r.top + r.height / 2, [LV_COL[i], "#fff"], 7, 55);
        setTimeout(() => startLevel(i, () => renderMap()), 180);
      };
      map.appendChild(n);
    });
    if (first) first = false;
    return cur;
  }

  const cur = renderMap();
  if (cur > 0) setTimeout(() => { const n = map.querySelectorAll(".node")[cur]; if (n) n.scrollIntoView({ behavior: "smooth", block: "center" }); }, 1400);
}

export function startLevel(i, onClose) {
  const L = LEVELS[i], N = L.n, T = L.types, goal = L.goal;
  let score = 0, moves = L.moves, over = false, busy = true, dead = false, selected = null, start = null, hintT = null;
  const collected = Array(6).fill(0);
  const grid = Array.from({ length: N }, () => Array(N).fill(null));
  const g = el("div", "gm");
  const goalHtml = goal.kind === "score"
    ? `Reach <b>${goal.v}</b> points`
    : `Collect <b>${goal.v}</b> <span class="mini" style="--c:${CANDY[goal.t].c};--d:${CANDY[goal.t].d}">${CANDY[goal.t].s}</span>`;
  g.innerHTML = `<div class="gm-box">
    <div class="gm-top"><button class="gm-x" aria-label="Back to map">✕</button><div class="gm-title">Level ${i + 1}</div><div class="gm-moves"><b>${moves}</b><i>moves</i></div></div>
    <div class="gm-goal glass"><div>${goalHtml}</div><div class="gm-count"></div><div class="bar"><i></i></div></div>
    <div class="board" style="--n:${N}"><div class="cells"></div></div>
    <p class="gm-tip">Swap two neighbouring sweets to line up 3 or more ♡</p></div>`;
  document.body.appendChild(g);
  const box = g.querySelector(".gm-box"), board = g.querySelector(".board"), cells = g.querySelector(".cells");
  const movesEl = g.querySelector(".gm-moves b"), countEl = g.querySelector(".gm-count"), barEl = g.querySelector(".bar i");
  const wait = async ms => { await sleep(ms); if (dead) throw new Error("closed"); };
  const progressNow = () => goal.kind === "score" ? score : collected[goal.t];
  function hud() {
    const v = progressNow();
    countEl.textContent = Math.min(v, goal.v) + " / " + goal.v;
    barEl.style.width = Math.min(100, v / goal.v * 100) + "%";
    movesEl.textContent = moves;
  }
  const close = () => { dead = true; clearTimeout(hintT); g.remove(); onClose && onClose(); };
  g.querySelector(".gm-x").onclick = close;
  const place = (t, r, c) => { t.el.style.transform = `translate(${c * 100}%,${r * 100}%)`; };
  const paint = t => { const C = CANDY[t.t]; t.gem.style.setProperty("--c", C.c); t.gem.style.setProperty("--d", C.d); t.gem.textContent = C.s; };
  function mk(type, r, c, from, delay) {
    const d = el("div", "tile"), gem = el("span", "gem"); d.appendChild(gem);
    const t = { t: type, r, c, el: d, gem }; d._t = t; paint(t);
    d.style.transition = "none"; place(t, from === undefined ? r : from, c);
    cells.appendChild(d); void d.offsetWidth;
    d.style.transition = ""; if (delay) d.style.transitionDelay = delay + "ms";
    place(t, r, c);
    return t;
  }
  function randType(r, c) {
    let t, k = 0;
    do { t = rnd(T); k++; } while (k < 30 && ((c >= 2 && grid[r][c - 1] && grid[r][c - 2] && grid[r][c - 1].t === t && grid[r][c - 2].t === t) || (r >= 2 && grid[r - 1][c] && grid[r - 2][c] && grid[r - 1][c].t === t && grid[r - 2][c].t === t)));
    return t;
  }
  function findMatches() {
    const m = new Set();
    for (let r = 0; r < N; r++) for (let c = 0; c < N;) {
      let k = c; const a = grid[r][c];
      while (a && k + 1 < N && grid[r][k + 1] && grid[r][k + 1].t === a.t) k++;
      if (a && k - c >= 2) for (let x = c; x <= k; x++) m.add(grid[r][x]);
      c = k + 1;
    }
    for (let c = 0; c < N; c++) for (let r = 0; r < N;) {
      let k = r; const a = grid[r][c];
      while (a && k + 1 < N && grid[k + 1][c] && grid[k + 1][c].t === a.t) k++;
      if (a && k - r >= 2) for (let x = r; x <= k; x++) m.add(grid[x][c]);
      r = k + 1;
    }
    return m;
  }
  function swapCells(r1, c1, r2, c2) {
    const a = grid[r1][c1], b = grid[r2][c2];
    grid[r1][c1] = b; grid[r2][c2] = a; a.r = r2; a.c = c2; b.r = r1; b.c = c1;
  }
  function findHint() {
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) for (const [dr, dc] of [[0, 1], [1, 0]]) {
      const r2 = r + dr, c2 = c + dc; if (r2 >= N || c2 >= N) continue;
      swapCells(r, c, r2, c2);
      const ok = findMatches().size > 0;
      swapCells(r, c, r2, c2);
      if (ok) return [grid[r][c], grid[r2][c2]];
    }
    return null;
  }
  function randomise() {
    let k = 0;
    do {
      for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) { grid[r][c].t = randType(r, c); }
      k++;
    } while (!findHint() && k < 100);
    grid.flat().forEach(t => { paint(t); t.gem.classList.remove("shuf"); void t.gem.offsetWidth; t.gem.classList.add("shuf"); });
  }
  function clearHint() { clearTimeout(hintT); cells.querySelectorAll(".gem.hint").forEach(n => n.classList.remove("hint")); }
  function armHint() {
    clearHint();
    hintT = setTimeout(() => { if (over || busy || dead) return; const h = findHint(); if (h) h.forEach(t => t.gem.classList.add("hint")); }, 5000);
  }
  function deselect() { if (selected) { selected.gem.classList.remove("sel"); selected = null; } }

  // first fill: sweets rain down softly
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) grid[r][c] = mk(randType(r, c), r, c, -N - 2 + r * 0, c * 55 + (N - r) * 25);
  if (!findHint()) randomise();
  hud();
  setTimeout(() => { grid.flat().forEach(t => t && (t.el.style.transitionDelay = "")); busy = false; armHint(); }, 1200);

  async function resolve() {
    let combo = 0;
    for (;;) {
      const m = findMatches(); if (!m.size) break; combo++;
      const gain = m.size * 10 + (m.size > 3 ? (m.size - 3) * 10 : 0) + (combo > 1 ? (combo - 1) * 20 : 0);
      score += gain; m.forEach(t => collected[t.t]++);
      hud();
      let sr = 0, sc = 0;
      m.forEach(t => {
        sr += t.r; sc += t.c;
        const b = t.el.getBoundingClientRect();
        sparkAt(b.left + b.width / 2, b.top + b.height / 2, [CANDY[t.t].c, "#fff"], 3, 38);
        t.gem.classList.add("pop"); grid[t.r][t.c] = null;
      });
      const f = el("div", "fl", (combo > 1 ? "Sweet! " : "") + "+" + gain);
      f.style.left = (sc / m.size + .5) / N * 100 + "%"; f.style.top = (sr / m.size + .5) / N * 100 + "%";
      cells.appendChild(f); setTimeout(() => f.remove(), 1000);
      await wait(300);
      m.forEach(t => t.el.remove());
      for (let c = 0; c < N; c++) {
        let w = N - 1;
        for (let r = N - 1; r >= 0; r--) if (grid[r][c]) {
          if (w !== r) { const t = grid[r][c]; grid[w][c] = t; grid[r][c] = null; t.r = w; place(t, w, c); }
          w--;
        }
        const k = w + 1;
        for (let r = w; r >= 0; r--) grid[r][c] = mk(rnd(T), r, c, r - k - 1);
      }
      await wait(380);
    }
  }

  async function tryMove(r1, c1, r2, c2) {
    if (busy || over || dead) return;
    busy = true; clearHint(); deselect();
    try {
      const a = grid[r1][c1], b = grid[r2][c2];
      swapCells(r1, c1, r2, c2); place(a, a.r, a.c); place(b, b.r, b.c);
      await wait(260);
      if (!findMatches().size) {
        swapCells(r1, c1, r2, c2); place(a, a.r, a.c); place(b, b.r, b.c);
        await wait(260); busy = false; armHint(); return;
      }
      moves--; hud();
      await resolve();
      if (progressNow() >= goal.v) { finish(true); return; }
      if (moves <= 0) { finish(false); return; }
      if (!findHint()) { sparkAt(innerWidth / 2, innerHeight / 2, ["#fff"], 0); randomise(); await wait(700); }
      busy = false; armHint();
    } catch (e) { if (e.message !== "closed") throw e; }
  }

  const adj = (a, b) => Math.abs(a.r - b.r) + Math.abs(a.c - b.c) === 1;
  board.addEventListener("pointerdown", e => {
    if (busy || over) return;
    clearHint();
    const te = e.target.closest(".tile"); if (!te) return;
    const t = te._t;
    if (selected && selected !== t && adj(selected, t)) { const s = selected; start = null; tryMove(s.r, s.c, t.r, t.c); return; }
    if (selected === t) { deselect(); start = null; return; }
    deselect(); selected = t; t.gem.classList.add("sel");
    start = { t, x: e.clientX, y: e.clientY };
  });
  board.addEventListener("pointermove", e => {
    if (!start || busy || over) return;
    const dx = e.clientX - start.x, dy = e.clientY - start.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 16) return;
    const t = start.t; start = null;
    const dr = Math.abs(dy) > Math.abs(dx) ? Math.sign(dy) : 0, dc = dr ? 0 : Math.sign(dx);
    const r2 = t.r + dr, c2 = t.c + dc;
    if (r2 < 0 || c2 < 0 || r2 >= N || c2 >= N) { deselect(); armHint(); return; }
    tryMove(t.r, t.c, r2, c2);
  });
  const endDrag = () => { start = null; };
  board.addEventListener("pointerup", endDrag); board.addEventListener("pointercancel", endDrag);

  function finish(win) {
    over = true; clearHint();
    const ratio = moves / L.moves, stars = win ? (ratio >= .4 ? 3 : ratio >= .2 ? 2 : 1) : 0;
    if (win) { PROG.stars[i] = Math.max(PROG.stars[i] || 0, stars); PROG.unlocked = Math.max(PROG.unlocked, Math.min(LEVELS.length, i + 2)); saveProg(); }
    const end = el("div", "gm-end");
    const hasNext = i + 1 < LEVELS.length;
    end.innerHTML = win
      ? `<div><h3>Level Complete!</h3><div class="big-stars">${[0, 1, 2].map(k => `<i class="${k < stars ? "on" : ""}" style="animation-delay:${.4 + k * .35}s">★</i>`).join("")}</div><p>${allMomentsComplete(PROG) ? "All 10 moments are yours ♡" : `Moment ${i + 1} unlocked ♡`}</p><div class="row">${hasNext ? '<button class="pill next">Next level →</button>' : ""}<button class="pill plain level-map">${allMomentsComplete(PROG) ? "See our moments ♡" : "Level map"}</button></div></div>`
      : `<div><h3>So close ♡</h3><p>No moves left — try once more, my love.</p><div class="row"><button class="pill again">Try again</button><button class="pill plain level-map">Level map</button></div></div>`;
    box.appendChild(end);
    if (win) {
      end.classList.add("has-photo");
      const photo = el("div", "win-photo");
      const im = el("img"); im.alt = `Our moment ${i + 1}`;
      im.src = momentPhotoForLevel(PROG, i);
      photo.appendChild(im);
      end.querySelector(".row").before(photo);
    }
    end.querySelector(".level-map").onclick = close;
    const nx = end.querySelector(".next"); if (nx) nx.onclick = () => { dead = true; clearTimeout(hintT); g.remove(); startLevel(i + 1, onClose); };
    const ag = end.querySelector(".again"); if (ag) ag.onclick = () => { dead = true; clearTimeout(hintT); g.remove(); startLevel(i, onClose); };
    if (win) for (let k = 0; k < 5; k++) setTimeout(() => sparkAt(rand(.2, .8) * innerWidth, rand(.2, .6) * innerHeight, ["#ff7fc4", "#ffd34d", "#9be7ff"], 10, 120), k * 220);
  }
}
