import { CONFIG, SOFT_SONGS } from './config.js';
import { $, el } from './dom.js';

const ICON = {
  play: '<svg viewBox="0 0 24 24"><path d="M7 4l13 8-13 8z"/></svg>',
  pause: '<svg viewBox="0 0 24 24"><path d="M6 4h4v16H6zM14 4h4v16h-4z"/></svg>'
};

export function initAudioPlayer() {
  let tracks = (CONFIG.songs.length ? CONFIG.songs : SOFT_SONGS).slice();
  let current = 0;
  let playing = false;
  let noteTimer = null;

  const audio = new Audio();
  audio.preload = "metadata";

  function note(msg) {
    document.querySelectorAll(".note").forEach(n => n.remove());
    const n = el("div", "note glass", msg);
    document.body.appendChild(n);
    clearTimeout(noteTimer);
    noteTimer = setTimeout(() => n.remove(), 3000);
  }

  function paint() {
    $("#btnMusic").textContent = playing ? "❚❚" : "♪";
    $("#btnStop").hidden = !playing;
    $("#btnPlay").innerHTML = playing ? ICON.pause : ICON.play;
    $("#btnPlay").setAttribute("aria-label", playing ? "Pause" : "Play");
    $("#player").classList.toggle("on", playing);
    $("#spotMusic").style.background = playing
      ? "radial-gradient(closest-side, oklch(0.85 0.15 80 / 55%), transparent)"
      : "";
    const eq = $("#eqBox");
    if (playing && !eq) {
      const box = el("div", "eq"); box.id = "eqBox";
      for (let i = 0; i < 4; i++) {
        const s = el("span");
        s.style.animationDelay = i * 0.15 + "s";
        box.appendChild(s);
      }
      document.body.appendChild(box);
    } else if (!playing && eq) {
      eq.remove();
    }
  }

  function progress(v) {
    $("#seek").value = v;
    $("#seek").style.setProperty("--p", v / 10 + "%");
  }

  function load(i) {
    current = (i + tracks.length) % tracks.length;
    audio.src = tracks[current].src;
    $("#songName").textContent = tracks[current].title;
    progress(0);
  }

  function playNow() {
    audio.play().catch(e => {
      if (e.name !== "AbortError") note("This song could not play ♪");
    });
  }

  function toggleMusic() {
    if (!tracks.length) { $("#songFile").click(); note("Choose our song ♪"); return; }
    if (!audio.src) load(current);
    if (audio.paused) playNow(); else audio.pause();
  }

  // Starts softly, then fades up.
  function startSoftMusic() {
    if (!audio.paused) return;
    if (!audio.src) load(current);
    audio.volume = 0;
    audio.play().then(() => {
      const t0 = performance.now();
      (function fade() {
        const k = Math.min(1, (performance.now() - t0) / 3500);
        audio.volume = .6 * k;
        if (k < 1) requestAnimationFrame(fade);
      })();
    }).catch(() => { audio.volume = .6; });
  }

  function stopMusic() {
    audio.pause();
    if (audio.src) audio.currentTime = 0;
    progress(0);
  }

  function skip(step) {
    if (!tracks.length) { toggleMusic(); return; }
    const wasPlaying = playing;
    // "Previous" restarts the song first if it is already a few seconds in.
    if (step < 0 && audio.currentTime > 3) { audio.currentTime = 0; return; }
    load(current + step);
    if (wasPlaying) playNow();
  }

  audio.addEventListener("play", () => { playing = true; paint(); });
  audio.addEventListener("pause", () => { playing = false; paint(); });
  audio.addEventListener("timeupdate", () => {
    if (audio.duration) progress(Math.round(audio.currentTime / audio.duration * 1000));
  });
  audio.addEventListener("ended", () => { load(current + 1); playNow(); });
  audio.addEventListener("error", () => note("This song could not be loaded ♪"));

  $("#seek").addEventListener("input", e => {
    if (!audio.duration) { progress(0); return; }
    audio.currentTime = e.target.value / 1000 * audio.duration;
    progress(e.target.value);
  });

  $("#songFile").addEventListener("change", e => {
    const files = [...e.target.files];
    if (!files.length) return;
    tracks = files.map(f => ({ title: f.name.replace(/\.[^.]+$/, ""), src: URL.createObjectURL(f) }));
    load(0); playNow();
  });

  $("#btnPlay").addEventListener("click", toggleMusic);
  $("#btnPrev").addEventListener("click", () => skip(-1));
  $("#btnNext").addEventListener("click", () => skip(1));
  $("#btnPick").addEventListener("click", () => $("#songFile").click());
  $("#btnMusic").addEventListener("click", toggleMusic);
  $("#spotMusic").addEventListener("click", toggleMusic);
  $("#btnStop").addEventListener("click", stopMusic);

  if (tracks.length) load(0);
  paint();

  // If the browser blocks sound on opening, the music starts with the first tap or key press.
  const WAKE = ["click", "touchend", "keydown"];
  function wakeMusic(e) {
    if (e.target.closest && e.target.closest("#player, #btnMusic, #btnStop, #spotMusic")) return;
    startSoftMusic();
  }
  WAKE.forEach(t => document.addEventListener(t, wakeMusic, true));
  startSoftMusic();
  audio.addEventListener("playing", () => WAKE.forEach(t => document.removeEventListener(t, wakeMusic, true)), { once: true });
}
