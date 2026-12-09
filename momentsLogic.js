export const MOMENTS_IMAGES = [
  "./assets/photos/moments/moment-01.webp",
  "./assets/photos/moments/moment-02.webp",
  "./assets/photos/moments/moment-03.webp",
  "./assets/photos/moments/moment-04.webp",
  "./assets/photos/moments/moment-05.webp",
  "./assets/photos/moments/moment-06.webp",
  "./assets/photos/moments/moment-07.webp",
  "./assets/photos/moments/moment-08.webp",
  "./assets/photos/moments/moment-09.webp",
  "./assets/photos/moments/moment-10.webp"
];

// Set to true if you want every level open right away (for testing).
export const UNLOCK_ALL = false;

export const CANDY = [
  { s: "♥", c: "#ff5fa2", d: "#c2185b" },
  { s: "★", c: "#ffc933", d: "#d68a00" },
  { s: "◆", c: "#4fb3ff", d: "#1769c2" },
  { s: "✿", c: "#b57bff", d: "#6a2fc0" },
  { s: "●", c: "#4fe08a", d: "#1b9a50" },
  { s: "☾", c: "#ff9a45", d: "#d9560a" }
];

// Gentle goals and plenty of moves, so every level can be finished calmly.
export const LEVELS = [
  { n: 6, types: 4, moves: 25, goal: { kind: "score",   v: 150 } },
  { n: 6, types: 4, moves: 25, goal: { kind: "collect", t: 0, v: 10 } },
  { n: 6, types: 4, moves: 25, goal: { kind: "score",   v: 300 } },
  { n: 6, types: 5, moves: 26, goal: { kind: "collect", t: 1, v: 12 } },
  { n: 6, types: 5, moves: 26, goal: { kind: "score",   v: 450 } },
  { n: 7, types: 5, moves: 28, goal: { kind: "collect", t: 3, v: 14 } },
  { n: 7, types: 5, moves: 28, goal: { kind: "score",   v: 600 } },
  { n: 7, types: 5, moves: 28, goal: { kind: "collect", t: 2, v: 16 } },
  { n: 7, types: 5, moves: 30, goal: { kind: "score",   v: 750 } },
  { n: 7, types: 5, moves: 30, goal: { kind: "score",   v: 900 } }
];

export const LV_COL = [
  "#ff5fa2", "#ffa23a", "#ffd23a", "#5fdc7a", "#35c6e6",
  "#5a8cff", "#a97bff", "#ff6bd6", "#ff6b6b", "#ffb23a"
];

export const PTS = [[30,10],[68,22],[78,40],[46,52],[22,66],[36,84],[70,92],[80,110],[48,122],[50,144]]; // map is 100 x 165

export function momentPhotoForLevel(progress, levelIndex) {
  return Number(progress.stars[levelIndex]) > 0 ? MOMENTS_IMAGES[levelIndex] || "" : "";
}

export function allMomentsComplete(progress) {
  return LEVELS.every((_, i) => Number(progress.stars[i]) > 0);
}
