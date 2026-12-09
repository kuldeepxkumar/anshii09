/* ============================================================
   ✏️ EDIT YOUR PERSONAL CONTENT HERE
   ============================================================ */
export const CONFIG = {
  // Relationship start date (local time) — the timer counts from this moment.
  start: "2026-03-16T00:00:00",

  // The letter inside the envelope.
  letter:
    "From the very first moment, you turned ordinary days into little miracles. Every laugh, every quiet glance, every late-night talk is a star I keep in the sky of my heart. Thank you for being my safe place, my favourite person, and my forever adventure.",

  // Love quotes shown by the ❝ button.
  quotes: [
    "In every dream, in every thought, in every beat of my heart… it's always you.",
    "You are my today and all of my tomorrows.",
    "Wherever you are is my favourite place to be.",
    "Of all the stars in my universe, you shine the brightest.",
    "I'd choose you, in a hundred lifetimes, in a hundred worlds."
  ],

  // Your songs. Put the mp3 files in the same folder as this page, then list them:
  // songs: [ { title: "Our Song ♡", src: "our-song.mp3" }, { title: "Second Song", src: "second.mp3" } ],
  songs: []
};

export const IMG = {
  story: "./assets/images/door-story.webp",
  dreams: "./assets/images/door-dreams.webp",
  moments: "./assets/images/door-moments.webp",
  forever: "./assets/images/door-forever.webp"
};

export const DOORS = [
  { id: "story",   name: "Our Story",   symbol: "♥", color: "var(--gold)",   desc: "Our words. Our melodies. Our shared little library." },
  { id: "dreams",  name: "Our Little Library", symbol: "❀", color: "var(--rose)", desc: "Our 3D photo album & favourite songs." },
  { id: "moments", name: "Our Moments", symbol: "☾", color: "var(--sky)",    desc: "Words, memories, and melodies we share." },
  { id: "forever", name: "Our Forever", symbol: "∞", color: "var(--violet)", desc: "Every date has a story worth remembering." }
];

// Built-in soft instrumental music (used when you have not added your own songs).
export const SOFT_SONGS = [
  { title: "Moonlight ♡", src: "./assets/audio/moonlight.mp3" },
  { title: "Little Stars ♡", src: "./assets/audio/little-stars.mp3" }
];
