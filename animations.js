import { $, el } from './dom.js';

export const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
export const rand = (a, b) => a + Math.random() * (b - a);

function canvas(w, h) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}

// A soft, textured cloud puff made from layered noise.
function cloudSprite(tint) {
  const N = 192, c = canvas(N, N), g = c.getContext("2d"), img = g.createImageData(N, N);
  const grid = Array.from({ length: 4096 }, Math.random);
  const smooth = t => t * t * (3 - 2 * t);
  const noise = (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), u = smooth(x - xi), v = smooth(y - yi);
    const at = (a, b) => grid[(a & 63) + (b & 63) * 64];
    const top = at(xi, yi) + (at(xi + 1, yi) - at(xi, yi)) * u;
    const bot = at(xi, yi + 1) + (at(xi + 1, yi + 1) - at(xi, yi + 1)) * u;
    return top + (bot - top) * v;
  };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let n = 0, amp = .55, f = 5 / N;
    for (let o = 0; o < 5; o++) { n += amp * noise(x * f, y * f); amp *= .52; f *= 2.05; }
    const dx = (x - N / 2) / (N / 2), dy = (y - N / 2) / (N * .36);
    const edge = Math.max(0, 1 - Math.sqrt(dx * dx + dy * dy));
    const a = Math.max(0, Math.min(1, (edge * 1.7 + (n - .55) * 1.9 - .25))) * Math.min(1, edge * 3.5);
    const light = Math.max(0, Math.min(1, 1 - y / N * 1.5 + (n - .5) * .9 + .2));
    const k = (x + y * N) * 4;
    for (let ch = 0; ch < 3; ch++) img.data[k + ch] = tint[0][ch] + (tint[1][ch] - tint[0][ch]) * light;
    img.data[k + 3] = a * 235;
  }
  g.putImageData(img, 0, 0);
  return c;
}

function petalSprite(a, b, blur) {
  const c = canvas(80, 80), g = c.getContext("2d");
  g.translate(40, 40);
  if (blur && "filter" in g) g.filter = `blur(${blur}px)`;
  const fill = g.createLinearGradient(0, -28, 0, 28);
  fill.addColorStop(0, a); fill.addColorStop(1, b);
  g.fillStyle = fill;
  g.beginPath(); g.moveTo(0, 28);
  g.bezierCurveTo(-30, 10, -24, -26, -7, -27); g.quadraticCurveTo(-1, -24, 0, -18);
  g.quadraticCurveTo(1, -24, 7, -27); g.bezierCurveTo(24, -26, 30, 10, 0, 28); g.fill();
  g.strokeStyle = "rgba(255,255,255,.35)"; g.lineWidth = 1;
  g.beginPath(); g.moveTo(0, 25); g.quadraticCurveTo(4, 4, 0, -12); g.stroke();
  return c;
}

function glowSprite(color) {
  const c = canvas(64, 64), g = c.getContext("2d"), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, "#fff"); r.addColorStop(.12, color); r.addColorStop(.4, color + "44"); r.addColorStop(1, color + "00");
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  return c;
}

const PETALS = [
  petalSprite("#ffe0f0", "#ff6fb5", 0),
  petalSprite("#ffc1e3", "#e83e96", 0),
  petalSprite("#ffd9ee", "#ff85c2", 3)
];
const GOLD = glowSprite("#ffcf6e");
const PINK = glowSprite("#ff7ac8");

function fit(c) {
  const dpr = Math.min(devicePixelRatio || 1, 1.6), w = c.clientWidth, h = c.clientHeight;
  if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) {
    c.width = Math.round(w * dpr);
    c.height = Math.round(h * dpr);
  }
  const g = c.getContext("2d");
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  return [g, w, h];
}

function makePetals(n) {
  return Array.from({ length: n }, (_, i) => {
    const z = i < 3 ? rand(1.7, 2.4) : rand(.35, 1.1); // a few big, soft ones close to the "camera"
    return { x: Math.random(), y: Math.random(), z, s: i < 3 ? 2 : i % 2, r: rand(0, 6.3), vr: rand(-1.2, 1.2), flip: rand(0, 6.3), vf: rand(1, 3), sway: rand(0, 6.3) };
  });
}

function drawPetals(g, w, h, list, t, dt, boost = 1) {
  const wind = .025 + Math.sin(t * .23) * .035;
  for (const p of list) {
    p.y += dt * (.035 + p.z * .045) * boost;
    p.x += dt * (wind * p.z + Math.sin(t * 1.3 + p.sway) * .025) * boost;
    p.r += dt * p.vr; p.flip += dt * p.vf;
    if (p.y > 1.12) { p.y = -.12; p.x = rand(-.2, 1); }
    if (p.x > 1.15) p.x = -.15;
    const size = 24 * p.z;
    g.save(); g.translate(p.x * w, p.y * h); g.rotate(p.r + Math.sin(p.flip * .5) * .6);
    g.scale(.2 + .8 * Math.abs(Math.cos(p.flip)), 1);
    g.globalAlpha = p.z > 1.5 ? .6 : Math.min(1, .45 + p.z * .55);
    g.drawImage(PETALS[p.s], -size, -size, size * 2, size * 2);
    g.restore();
  }
  g.globalAlpha = 1;
}

/* ---- flying through the clouds (used by the opening and the trip to the doors) ---- */
let CLOUDS = null;
export function cloudFlight(c, speed0) {
  CLOUDS = CLOUDS || [
    cloudSprite([[150, 110, 205], [255, 214, 235]]),
    cloudSprite([[205, 120, 190], [255, 238, 240]]),
    cloudSprite([[120, 105, 200], [238, 190, 235]])
  ];
  const FAR = 3.4, NEAR = .12;
  let side = 0;
  // Clouds are born far away, around a clear path, and rush past on alternate sides.
  const puff = (i, z) => {
    const a = (side++ % 2 ? 0 : Math.PI) + rand(-1.25, 1.25), d = rand(.3, 1.2);
    return { x: Math.cos(a) * d, y: Math.sin(a) * d * .85 + .12, z, s: i % 3, size: rand(.55, 1.15), flip: Math.random() < .5 ? -1 : 1 };
  };
  const clouds = Array.from({ length: 46 }, (_, i) => puff(i, NEAR + .1 + (i / 46) * (FAR - NEAR - .1)));
  const petalsList = makePetals(22);
  const stars = Array.from({ length: 70 }, () => ({ a: rand(0, 6.283), r: Math.random(), s: rand(4, 13) }));
  let speed = speed0, target = speed0, last = performance.now(), alive = true;
  function frame(now) {
    if (!alive) return;
    const dt = Math.min(.05, (now - last) / 1000), t = now / 1000; last = now;
    speed += (target - speed) * Math.min(1, dt * 1.5);
    const move = calm ? 0 : dt * speed;
    const [g, w, h] = fit(c), m = Math.max(w, h);
    g.clearRect(0, 0, w, h);
    g.save();
    // gentle banking and bobbing, like gliding
    g.translate(w / 2, h / 2);
    if (!calm) { g.rotate(Math.sin(t * .45) * .025); g.translate(Math.sin(t * .6) * w * .015, Math.sin(t * .9) * h * .012); }
    // sparkles streaming out from the horizon
    for (const s of stars) {
      const before = s.r;
      s.r += move * (.08 + s.r * .55);
      if (s.r > 1) { s.r = .03; s.a = rand(0, 6.283); continue; }
      const x = Math.cos(s.a) * s.r * m * .75, y = Math.sin(s.a) * s.r * m * .75;
      g.globalAlpha = Math.min(1, s.r * 2.5);
      if (speed > .8) {
        const tail = Math.max(.01, (s.r - before) * (speed - .8) * 5);
        g.strokeStyle = "rgba(255,240,250,.65)"; g.lineWidth = 1.2;
        g.beginPath(); g.moveTo(x, y); g.lineTo(x * (1 - tail / s.r), y * (1 - tail / s.r)); g.stroke();
      }
      g.drawImage(PINK, x - s.s / 2, y - s.s / 2, s.s, s.s);
    }
    clouds.forEach((q, i) => { q.z -= move; if (q.z < NEAR) Object.assign(q, puff(i, q.z + FAR - NEAR)); });
    [...clouds].sort((a, b) => b.z - a.z).forEach(q => {
      const size = Math.min(m * 3, m * .4 * q.size / q.z);
      const x = q.x * m * .36 / q.z, y = q.y * m * .36 / q.z;
      g.globalAlpha = Math.max(0, Math.min(1, (FAR - q.z) * 1.1) * Math.min(1, (q.z - NEAR) * 2.6)) * .92;
      g.save(); g.translate(x, y); g.scale(q.flip, 1); g.drawImage(sprites(q.s), -size / 2, -size / 2, size, size); g.restore();
    });
    g.restore();
    g.globalAlpha = 1;
    drawPetals(g, w, h, petalsList, t, calm ? 0 : dt, 1 + speed * 2);
    requestAnimationFrame(frame);
  }
  const sprites = i => CLOUDS[i];
  requestAnimationFrame(frame);
  return { faster: v => target = v, stop: () => alive = false };
}

/* ---- opening ---- */
let SKY = "";

export function initIntro() {
  const box = $("#intro"), c = $("#introFx");
  SKY = box.querySelector(".sky").src;
  box.querySelector(".near").src = SKY;
  document.body.classList.add("locked");
  // The title appears letter by letter.
  const h1 = $("#introTitle"), words = h1.textContent.split(" ");
  h1.setAttribute("aria-label", h1.textContent); h1.textContent = "";
  let k = 0;
  words.forEach((word, wi) => {
    const w = el("span", "word"); w.setAttribute("aria-hidden", "true");
    for (const ch of word) { const s = el("span"); s.textContent = ch; s.style.animationDelay = (.6 + k++ * .11) + "s"; w.appendChild(s); }
    h1.append(w, wi < words.length - 1 ? " " : "");
  });
  // Starts by itself: about two seconds of flying, then the main page.
  const flight = cloudFlight(c, .45);
  flight.faster(.9);
  setTimeout(() => box.classList.add("bright"), calm ? 0 : 4300);
  setTimeout(() => {
    box.classList.add("hide");
    document.body.classList.remove("locked");
    document.querySelector(".scene").style.translate = "0 0";
    showHero();
  }, calm ? 300 : 5000);
  setTimeout(() => { flight.stop(); box.remove(); }, calm ? 1000 : 7000);
}

export function travelToDoors() {
  if (document.querySelector(".travel")) return;
  const box = el("div", "intro travel", `<img class="sky" alt="" /><img class="sky near" alt="" /><div class="rays"></div><canvas aria-hidden="true"></canvas><div class="vig"></div><p class="journey" role="status">Travelling to our new world…</p><div class="bloom"></div>`);
  box.querySelectorAll(".sky").forEach(i => i.src = SKY);
  document.body.appendChild(box);
  document.body.classList.add("locked");
  const flight = cloudFlight(box.querySelector("canvas"), 1);
  requestAnimationFrame(() => requestAnimationFrame(() => { box.classList.add("show"); flight.faster(2.2); }));
  setTimeout(() => box.classList.add("bright"), calm ? 0 : 2600);
  setTimeout(() => {
    document.body.classList.remove("locked");
    $("#doors").scrollIntoView({ behavior: "instant" });
    flight.faster(.6);
    box.classList.add("hide");
  }, calm ? 800 : 3700);
  setTimeout(() => { flight.stop(); box.remove(); }, calm ? 2100 : 5000);
}

export function showHero() {
  const io = new IntersectionObserver(list => list.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: .12 });
  document.querySelectorAll(".reveal").forEach(n => io.observe(n));
}

/* ---- front scene: cherry petals, fireflies, shooting stars ---- */
export function initHeroScene() {
  const c = $("#heroFx");
  const list = makePetals(calm ? 8 : 30);
  const flies = Array.from({ length: 24 }, (_, i) => ({ x: Math.random(), y: rand(.25, .95), p: rand(0, 6.3), q: rand(0, 6.3), s: rand(10, 30), g: i % 3 ? GOLD : PINK }));
  let last = performance.now(), visible = true, star = null, nextStar = 3;
  new IntersectionObserver(e => visible = e[0].isIntersecting).observe($("#hero"));
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(.05, (now - last) / 1000), t = now / 1000; last = now;
    if (!visible || $("#intro")?.classList.contains("hide") === false) return;
    const [g, w, h] = fit(c);
    g.clearRect(0, 0, w, h);
    g.globalCompositeOperation = "lighter";
    for (const f of flies) {
      const x = (f.x + Math.sin(t * .17 + f.p) * .05 + Math.sin(t * .6 + f.q) * .012) * w;
      const y = (f.y + Math.cos(t * .21 + f.q) * .04 + Math.sin(t * .8 + f.p) * .01) * h;
      g.globalAlpha = .15 + .75 * Math.pow(Math.max(0, Math.sin(t * .9 + f.p)), 2);
      g.drawImage(f.g, x - f.s / 2, y - f.s / 2, f.s, f.s);
    }
    if (!calm && (nextStar -= dt) < 0) { star = { x: rand(.25, .85) * w, y: rand(.02, .2) * h, age: 0 }; nextStar = rand(5, 10); }
    if (star) {
      star.age += dt;
      const x = star.x - star.age * 420, y = star.y + star.age * 190;
      const tail = g.createLinearGradient(x, y, x + 120, y - 54);
      tail.addColorStop(0, "rgba(255,255,255,.95)"); tail.addColorStop(1, "rgba(255,170,225,0)");
      g.globalAlpha = Math.max(0, Math.sin(Math.min(1, star.age / 1.1) * Math.PI));
      g.strokeStyle = tail; g.lineWidth = 2; g.lineCap = "round";
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + 120, y - 54); g.stroke();
      if (star.age > 1.1) star = null;
    }
    g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
    drawPetals(g, w, h, list, t, dt);
  }
  requestAnimationFrame(frame);
}

export function fireflies(box, n, color = "var(--gold)") {
  for (let i = 0; i < n; i++) {
    const s = el("span");
    s.style.cssText = `position:absolute;left:${(i * 29) % 100}%;top:${(i * 47) % 100}%;width:6px;height:6px;border-radius:50%;background:${color};box-shadow:0 0 12px ${color};animation:twinkle ${2 + (i % 3)}s ease-in-out infinite`;
    box.appendChild(s);
  }
}

export function burst(x, y, kind) {
  const wrap = el("div", "b");
  wrap.style.left = x + "px"; wrap.style.top = y + "px";
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const s = el("span", "", kind === "heart" ? "♥" : "✦");
    s.style.color = kind === "heart" ? "var(--rose)" : "var(--gold)";
    s.style.setProperty("--bx", Math.cos(a) * 120 + "px");
    s.style.setProperty("--by", Math.sin(a) * 120 + 80 + "px");
    s.style.animationDuration = (1.8 + (i % 3) * 0.3) + "s";
    wrap.appendChild(s);
  }
  $("#bursts").appendChild(wrap);
  setTimeout(() => wrap.remove(), 2600);
}
