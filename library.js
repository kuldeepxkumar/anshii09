import { SOFT_SONGS } from './config.js';
import { $, el } from './dom.js';
import { DEFAULT_FAV_SONGS, DEFAULT_MEMORIES, PDF_ADDED_MEMORIES } from './libraryData.js';
import { buildIntelligentPages } from './libraryLayout.js';

export const LIB_STORAGE_KEY = "our-little-library-v1";
export const LIB_ADMIN_CODE = "1603"; // Editable admin passcode

export function loadLibraryState() {
  try {
    const raw = localStorage.getItem(LIB_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.memories) && parsed.memories.length) {
        return {
          memories: parsed.memories.concat(PDF_ADDED_MEMORIES.filter(m => !parsed.memories.some(saved => saved.id === m.id))),
          bookmarks: Array.isArray(parsed.bookmarks) ? parsed.bookmarks : [],
          songs: Array.isArray(parsed.songs) ? parsed.songs : DEFAULT_FAV_SONGS.slice(),
          customAudioSrc: parsed.customAudioSrc || "",
          customAudioName: parsed.customAudioName || ""
        };
      }
    }
  } catch (e) {}
  return {
    memories: DEFAULT_MEMORIES.map(m => ({ ...m })),
    bookmarks: [],
    songs: DEFAULT_FAV_SONGS.slice(),
    customAudioSrc: "",
    customAudioName: ""
  };
}

export function saveLibraryState(st) {
  try { localStorage.setItem(LIB_STORAGE_KEY, JSON.stringify(st)); } catch (e) {}
}

export function openOurLittleLibrary() {
  const libState = loadLibraryState();
  let pages = buildIntelligentPages(libState.memories);

  // View state
  let mode = "closed"; // "closed" | "album" | "toc" | "favs" | "songs" | "admin"
  let currentPageIdx = 0; // 0-based; on desktop spread, left = even index, right = even+1
  let isFlipping = false;
  let slideshowTimer = null;
  let adminUnlocked = false;
  let viewerIndex = -1;
  let viewerZoom = 1;

  const isMobile = () => window.innerWidth < 768;

  // Root overlay
  const root = el("div", "lib-root");
  root.setAttribute("role", "dialog");
  root.setAttribute("aria-label", "Our Little Library");

  // Ambient romantic atmosphere (petals, sparkles, warm candle glows)
  const ambient = el("div", "lib-ambient");
  for (let p = 0; p < 16; p++) {
    const pet = el("span", "lib-petal");
    pet.style.left = (Math.random() * 100) + "%";
    pet.style.animationDuration = (10 + Math.random() * 10) + "s";
    pet.style.animationDelay = (-Math.random() * 14) + "s";
    pet.style.setProperty("--dx", (Math.random() * 120 - 60) + "px");
    ambient.appendChild(pet);
  }
  for (let s = 0; s < 26; s++) {
    const sp = el("span", "lib-sparkle");
    sp.style.left = (Math.random() * 100) + "%";
    sp.style.top = (Math.random() * 100) + "%";
    sp.style.animationDuration = (2.2 + Math.random() * 3.5) + "s";
    sp.style.animationDelay = (-Math.random() * 4) + "s";
    ambient.appendChild(sp);
  }
  const c1 = el("div", "lib-candle"); c1.style.left = "6%";
  const c2 = el("div", "lib-candle"); c2.style.right = "6%";
  ambient.append(c1, c2);
  root.appendChild(ambient);

  // ONE Continuous Persistent Background Music Controller at Library level
  const bgAudio = new Audio();
  bgAudio.loop = true;
  bgAudio.volume = 0.55;
  bgAudio.src = libState.customAudioSrc || (SOFT_SONGS[0] ? SOFT_SONGS[0].src : "");

  // Top Bar
  const top = el("div", "lib-top");
  top.innerHTML = `
    <div class="lib-top-left">
      <button class="lib-btn" id="libExit" aria-label="Back to doors">← Doors</button>
      <span class="lib-brand">Our Little Library ♡</span>
    </div>
    <div class="lib-top-center">
      <button class="lib-btn active" data-tab="album">📖 Album</button>
      <button class="lib-btn" data-tab="toc">📑 Index</button>
      <button class="lib-btn" data-tab="favs">♥ Favourites</button>
      <button class="lib-btn" data-tab="songs">♪ Favourite Songs</button>
      <button class="lib-btn" data-tab="admin">⚙ Manage</button>
    </div>
    <div class="lib-top-right">
      <div class="lib-audio-bar" aria-label="Library background music">
        <button class="lib-btn" id="libPlayBtn" style="padding:.24rem .55rem" aria-label="Play or pause background music">▶</button>
        <button class="lib-btn" id="libMuteBtn" style="padding:.24rem .5rem" aria-label="Mute or unmute">🔊</button>
        <input type="range" id="libVol" min="0" max="1" step="0.05" value="0.55" aria-label="Music volume" />
        <span class="lib-audio-title" id="libAudioName">${libState.customAudioName || "Moonlight ♡"}</span>
      </div>
      <button class="lib-btn" id="libFsBtn" aria-label="Toggle full screen">⛶</button>
    </div>
  `;
  root.appendChild(top);

  const stage = el("div", "lib-stage");
  root.appendChild(stage);
  document.body.appendChild(root);

  // Audio controls (start ONLY on explicit click; never reset on page turns)
  const playBtn = $("#libPlayBtn", top);
  const muteBtn = $("#libMuteBtn", top);
  const volSlider = $("#libVol", top);
  playBtn.onclick = () => {
    if (bgAudio.paused) {
      bgAudio.play().then(() => { playBtn.textContent = "❚❚"; }).catch(() => {});
    } else {
      bgAudio.pause(); playBtn.textContent = "▶";
    }
  };
  muteBtn.onclick = () => {
    bgAudio.muted = !bgAudio.muted;
    muteBtn.textContent = bgAudio.muted ? "🔇" : "🔊";
  };
  volSlider.oninput = () => { bgAudio.volume = parseFloat(volSlider.value); };

  // Fullscreen toggle
  $("#libFsBtn", top).onclick = () => {
    if (!document.fullscreenElement) {
      root.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  // Stop slideshow helper
  function stopSlideshow() {
    if (slideshowTimer) { clearInterval(slideshowTimer); slideshowTimer = null; }
  }

  // Exit library cleanly
  function closeLibrary() {
    stopSlideshow();
    bgAudio.pause();
    bgAudio.currentTime = 0;
    window.removeEventListener("keydown", onKeyDown);
    window.removeEventListener("resize", onResize);
    if (document.fullscreenElement === root) document.exitFullscreen?.().catch(() => {});
    root.remove();
  }
  $("#libExit", top).onclick = closeLibrary;

  // Tab switching
  top.querySelectorAll("[data-tab]").forEach(btn => {
    btn.onclick = () => {
      stopSlideshow();
      const t = btn.getAttribute("data-tab");
      top.querySelectorAll("[data-tab]").forEach(b => b.classList.toggle("active", b === btn));
      if (t === "album") {
        mode = mode === "closed" ? "closed" : "album";
        renderStage();
      } else {
        mode = t;
        renderStage();
      }
    };
  });

  function setActiveTab(tabName) {
    top.querySelectorAll("[data-tab]").forEach(b => b.classList.toggle("active", b.getAttribute("data-tab") === tabName));
  }

  // Helper: render a single paper page DOM
  function createPageEl(page, sideClass) {
    const pEl = el("div", `lib-page ${sideClass}`);
    if (!page) {
      pEl.innerHTML = `<div class="lib-page-frame"></div><div class="lib-page-body" style="align-items:center;text-align:center;color:#9d7386;font-style:italic"><div><div style="font-size:2rem;color:#d69bb4">♡</div><p>More memories to be written together…</p></div></div>`;
      return pEl;
    }
    const isBm = libState.bookmarks.includes(page.pageNum);
    pEl.innerHTML = `
      <div class="lib-page-frame"></div>
      <div class="lib-page-head">
        <h4 class="lib-page-heading">${page.heading}</h4>
        <span class="lib-page-decor">✦ ♡ ✦</span>
      </div>
      <div class="lib-page-body">
        <div class="lib-layout lib-layout-${page.layout}"></div>
      </div>
      <div class="lib-page-foot">
        <span>Page ${page.pageNum} of ${pages.length}</span>
        <button class="lib-bm-btn ${isBm ? "on" : ""}" aria-label="Bookmark page ${page.pageNum}">${isBm ? "🔖 Bookmarked" : "🔖 Bookmark"}</button>
      </div>
    `;
    const bmBtn = pEl.querySelector(".lib-bm-btn");
    bmBtn.onclick = (e) => {
      e.stopPropagation();
      const idx = libState.bookmarks.indexOf(page.pageNum);
      if (idx >= 0) libState.bookmarks.splice(idx, 1);
      else libState.bookmarks.push(page.pageNum);
      saveLibraryState(libState);
      bmBtn.classList.toggle("on", idx < 0);
      bmBtn.textContent = idx < 0 ? "🔖 Bookmarked" : "🔖 Bookmark";
    };

    const layoutEl = pEl.querySelector(".lib-layout");
    page.items.forEach((mem, k) => {
      const card = el("div", "lib-photo-card");
      if (page.layout === "four" || page.layout === "three") {
        const tilt = ((k % 2 === 0 ? -1 : 1) * (0.8 + (k % 3) * 0.4)).toFixed(1);
        card.style.transform = `rotate(${tilt}deg)`;
      }
      card.innerHTML = `
        <button class="lib-fav-pill ${mem.fav ? "on" : ""}" aria-label="Toggle favourite">${mem.fav ? "♥" : "♡"}</button>
        <div class="lib-photo-img-wrap">
          <img src="${mem.src}" alt="${mem.title}" loading="lazy" />
        </div>
        <div class="lib-photo-meta">
          <span class="lib-photo-title">${mem.title}</span>
          ${mem.date ? `<span class="lib-photo-cap">${mem.date}</span>` : ""}
        </div>
        ${mem.caption ? `<div class="lib-photo-cap">${mem.caption}</div>` : ""}
      `;
      const favBtn = card.querySelector(".lib-fav-pill");
      favBtn.onclick = (e) => {
        e.stopPropagation();
        mem.fav = !mem.fav;
        saveLibraryState(libState);
        favBtn.classList.toggle("on", mem.fav);
        favBtn.textContent = mem.fav ? "♥" : "♡";
      };
      card.onclick = () => {
        const globalIdx = libState.memories.findIndex(x => x.id === mem.id);
        openPhotoViewer(globalIdx >= 0 ? globalIdx : 0);
      };
      layoutEl.appendChild(card);
    });
    return pEl;
  }

  // Render Closed Album Cover
  function renderClosed() {
    stage.innerHTML = `<div class="lib-table-glow"></div>`;
    const wrap = el("div", "lib-closed-wrap");
    wrap.innerHTML = `
      <div class="lib-book-closed" id="libClosedBook" role="button" tabindex="0" aria-label="Open Our Memories photo album">
        <div class="lib-open-glow"></div>
        <div class="lib-spine-closed"></div>
        <div class="lib-pages-edge"></div>
        <div class="lib-cover-front">
          <div class="lib-cover-border"></div>
          <div class="lib-cover-heart">♡</div>
          <h2 class="lib-cover-title">Our Memories</h2>
          <p class="lib-cover-sub">A little book of us ♡</p>
          <span class="lib-cover-cta">Click to open album</span>
        </div>
      </div>
      <p style="margin:0;color:#e7c9da;font-style:italic;font-size:1.02rem;text-align:center">
        ${libState.memories.length} personal photographs • ${pages.length} handcrafted pages
      </p>
    `;
    stage.appendChild(wrap);
    const book = $("#libClosedBook", wrap);
    const triggerOpen = () => {
      if (book.classList.contains("opening")) return;
      wrap.classList.add("opening");
      book.classList.add("opening");
      const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
      setTimeout(() => {
        mode = "album";
        renderStage();
      }, reduced ? 120 : 1050);
    };
    book.onclick = triggerOpen;
    book.onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); triggerOpen(); } };
  }

  // Turn page with 3D physical flip animation
  function turnPage(dir) {
    if (isFlipping) return;
    const step = isMobile() ? 1 : 2;
    const nextIdx = currentPageIdx + dir * step;
    if (nextIdx < 0 || nextIdx >= pages.length) return;
    const spread = stage.querySelector(".lib-book-spread");
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!spread || reduced) {
      currentPageIdx = nextIdx;
      renderAlbum();
      return;
    }
    isFlipping = true;
    const sheet = el("div", `lib-flip-sheet ${dir > 0 ? "dir-next" : "dir-prev"}`);
    const frontFace = el("div", "lib-flip-face");
    const backFace = el("div", "lib-flip-face lib-flip-back");
    if (dir > 0) {
      const frontPage = isMobile() ? pages[currentPageIdx] : pages[currentPageIdx + 1];
      const backPage = isMobile() ? pages[nextIdx] : pages[nextIdx];
      frontFace.appendChild(createPageEl(frontPage, "lib-page-right"));
      backFace.appendChild(createPageEl(backPage, "lib-page-left"));
    } else {
      const frontPage = isMobile() ? pages[currentPageIdx] : pages[currentPageIdx];
      const backPage = isMobile() ? pages[nextIdx] : pages[nextIdx + 1];
      frontFace.appendChild(createPageEl(frontPage, "lib-page-left"));
      backFace.appendChild(createPageEl(backPage, "lib-page-right"));
    }
    sheet.append(frontFace, backFace);
    spread.appendChild(sheet);
    void sheet.offsetWidth;
    sheet.classList.add("go");
    setTimeout(() => {
      currentPageIdx = nextIdx;
      isFlipping = false;
      renderAlbum();
    }, 700);
  }

  // Render Open 3D Album
  function renderAlbum() {
    stage.innerHTML = `<div class="lib-table-glow"></div>`;
    const mobile = isMobile();
    if (!mobile && currentPageIdx % 2 === 1) currentPageIdx = Math.max(0, currentPageIdx - 1);
    if (currentPageIdx >= pages.length) currentPageIdx = Math.max(0, pages.length - 1);

    const shell = el("div", "lib-album-shell");
    const vp = el("div", "lib-book-viewport");
    const spread = el("div", "lib-book-spread");

    if (mobile) {
      spread.appendChild(createPageEl(pages[currentPageIdx], "lib-page-right"));
    } else {
      spread.appendChild(createPageEl(pages[currentPageIdx], "lib-page-left"));
      spread.appendChild(createPageEl(pages[currentPageIdx + 1], "lib-page-right"));
      spread.appendChild(el("div", "lib-spine-center"));
    }
    vp.appendChild(spread);

    // Swipe / drag to turn page
    let dragStartX = null;
    vp.onpointerdown = (e) => {
      if (e.target.closest("button")) return;
      dragStartX = e.clientX;
    };
    vp.onpointerup = (e) => {
      if (dragStartX === null) return;
      const dx = e.clientX - dragStartX;
      dragStartX = null;
      if (dx < -55) turnPage(1);
      else if (dx > 55) turnPage(-1);
    };

    const step = mobile ? 1 : 2;
    const canPrev = currentPageIdx > 0;
    const canNext = currentPageIdx + step < pages.length;
    const labelText = mobile
      ? `Page ${currentPageIdx + 1} / ${pages.length}`
      : `Pages ${currentPageIdx + 1}${pages[currentPageIdx + 1] ? "–" + (currentPageIdx + 2) : ""} / ${pages.length}`;

    const controls = el("div", "lib-controls");
    controls.innerHTML = `
      <button class="lib-btn" id="libCoverBtn">📕 Cover</button>
      <button class="lib-btn" id="libPrevBtn" ${canPrev ? "" : "disabled"}>◀ Prev</button>
      <span class="lib-page-ind">${labelText}</span>
      <button class="lib-btn" id="libNextBtn" ${canNext ? "" : "disabled"}>Next ▶</button>
      <button class="lib-btn ${slideshowTimer ? "active" : ""}" id="libSlideBtn">${slideshowTimer ? "❚❚ Stop Slideshow" : "▶ Slideshow"}</button>
    `;

    shell.append(vp, controls);
    stage.appendChild(shell);

    $("#libCoverBtn", controls).onclick = () => { stopSlideshow(); mode = "closed"; renderStage(); };
    $("#libPrevBtn", controls).onclick = () => { stopSlideshow(); turnPage(-1); };
    $("#libNextBtn", controls).onclick = () => { stopSlideshow(); turnPage(1); };
    $("#libSlideBtn", controls).onclick = () => {
      if (slideshowTimer) {
        stopSlideshow();
        renderAlbum();
      } else {
        slideshowTimer = setInterval(() => {
          const stp = isMobile() ? 1 : 2;
          if (currentPageIdx + stp < pages.length) turnPage(1);
          else { currentPageIdx = 0; renderAlbum(); }
        }, 4200);
        renderAlbum();
      }
    };
  }

  // Render Table of Contents & Bookmarks
  function renderTOC() {
    stage.innerHTML = "";
    const panel = el("div", "lib-panel");
    const bmHtml = libState.bookmarks.length
      ? libState.bookmarks.sort((a, b) => a - b).map(n => `<button class="lib-btn" data-jump="${n - 1}">🔖 Page ${n}</button>`).join("")
      : `<span style="color:#c8a8bc;font-style:italic">No bookmarked pages yet — click Bookmark on any page.</span>`;

    panel.innerHTML = `
      <h3>Memory Index & Bookmarks</h3>
      <p class="sub">Jump directly to any page in your album.</p>
      <div style="margin-bottom:1rem;display:flex;gap:.45rem;flex-wrap:wrap;align-items:center">
        <strong style="color:#f6d3b3;margin-right:.3rem">Bookmarks:</strong> ${bmHtml}
      </div>
      <div class="lib-grid-cards" id="libTocGrid"></div>
    `;

    const grid = $("#libTocGrid", panel);
    pages.forEach((pg, idx) => {
      const card = el("div", "lib-mini-card");
      const thumb = pg.items[0] ? pg.items[0].src : "";
      card.innerHTML = `
        ${thumb ? `<img src="${thumb}" alt="${pg.heading}" loading="lazy" />` : ""}
        <b style="color:#fde8df">Page ${pg.pageNum} — ${pg.heading}</b>
        <small style="color:#d6b6ca">${pg.items.length} photo${pg.items.length > 1 ? "s" : ""} • ${pg.layout} layout</small>
      `;
      card.onclick = () => {
        currentPageIdx = isMobile() ? idx : (idx % 2 === 0 ? idx : idx - 1);
        mode = "album"; setActiveTab("album"); renderStage();
      };
      grid.appendChild(card);
    });

    panel.querySelectorAll("[data-jump]").forEach(b => {
      b.onclick = () => {
        const idx = parseInt(b.getAttribute("data-jump"), 10);
        currentPageIdx = isMobile() ? idx : (idx % 2 === 0 ? idx : idx - 1);
        mode = "album"; setActiveTab("album"); renderStage();
      };
    });
    stage.appendChild(panel);
  }

  // Render Favourite Photographs
  function renderFavs() {
    stage.innerHTML = "";
    const panel = el("div", "lib-panel");
    const favs = libState.memories.filter(m => m.fav);
    panel.innerHTML = `
      <h3>Favourite Photographs ♥</h3>
      <p class="sub">${favs.length} treasured memor${favs.length === 1 ? "y" : "ies"} marked with a heart.</p>
      <div class="lib-grid-cards" id="libFavGrid"></div>
    `;
    const grid = $("#libFavGrid", panel);
    if (!favs.length) {
      grid.innerHTML = `<p style="color:#d6b6ca;font-style:italic">Tap the ♡ on any photograph in the album to collect your favourites here.</p>`;
    } else {
      favs.forEach(mem => {
        const card = el("div", "lib-mini-card");
        card.innerHTML = `
          <img src="${mem.src}" alt="${mem.title}" loading="lazy" />
          <b style="color:#fde8df">${mem.title}</b>
          ${mem.caption ? `<small style="color:#d6b6ca">${mem.caption}</small>` : ""}
        `;
        card.onclick = () => {
          const idx = libState.memories.findIndex(x => x.id === mem.id);
          openPhotoViewer(idx >= 0 ? idx : 0);
        };
        grid.appendChild(card);
      });
    }
    stage.appendChild(panel);
  }

  // Render Favourite Songs Corner (inside Our Little Library)
  function renderSongs() {
    stage.innerHTML = "";
    const panel = el("div", "lib-panel");
    panel.innerHTML = `
      <h3>Favourite Songs ♪</h3>
      <p class="sub">Our personal music corner — open any track on Spotify or YouTube.</p>
      <div class="lib-song-list" id="libSongList"></div>
    `;
    const list = $("#libSongList", panel);
    libState.songs.forEach((s, i) => {
      const card = el("div", "lib-song-card");
      card.innerHTML = `
        <div class="lib-song-art">${["♪", "♫", "♡"][i % 3]}</div>
        <div class="lib-song-info">
          <b>${s.title}</b>
          <small>${s.artist}</small>
          ${s.note ? `<small style="font-style:italic;margin-top:3px;color:#f3d2c3">"${s.note}"</small>` : ""}
          <div class="lib-song-links">
            ${s.spotify ? `<a href="${s.spotify}" target="_blank" rel="noopener noreferrer">Open on Spotify ↗</a>` : ""}
            ${s.youtube ? `<a href="${s.youtube}" target="_blank" rel="noopener noreferrer">Open on YouTube ↗</a>` : ""}
          </div>
        </div>
      `;
      list.appendChild(card);
    });
    stage.appendChild(panel);
  }

  // Render Admin Content Management
  function renderAdmin() {
    stage.innerHTML = "";
    const panel = el("div", "lib-panel");
    if (!adminUnlocked) {
      panel.innerHTML = `
        <h3>Admin Content Management</h3>
        <p class="sub">Enter your passcode to add, edit, reorder, or remove photographs, songs, and background music.</p>
        <div style="display:flex;gap:.5rem;max-width:340px">
          <input class="lib-input" type="password" id="libAdminPin" placeholder="Passcode (default: 1603)" />
          <button class="lib-btn active" id="libAdminUnlock">Unlock</button>
        </div>
        <p id="libAdminErr" style="color:#ff9bb8;font-size:.88rem;margin-top:.5rem"></p>
      `;
      const unlock = () => {
        const val = $("#libAdminPin", panel).value.trim();
        if (val === LIB_ADMIN_CODE) { adminUnlocked = true; renderAdmin(); }
        else { $("#libAdminErr", panel).textContent = "Incorrect passcode."; }
      };
      $("#libAdminUnlock", panel).onclick = unlock;
      $("#libAdminPin", panel).onkeydown = (e) => { if (e.key === "Enter") unlock(); };
      stage.appendChild(panel);
      return;
    }

    panel.innerHTML = `
      <h3>Manage Our Little Library</h3>
      <p class="sub">All changes are saved automatically in your browser.</p>
      <div style="display:flex;gap:.6rem;flex-wrap:wrap;margin-bottom:1rem">
        <label class="lib-btn active">+ Add Photos <input type="file" id="libAddPhotos" accept="image/*" multiple style="display:none" /></label>
        <label class="lib-btn">♪ Replace Background Music <input type="file" id="libAddAudio" accept="audio/*" style="display:none" /></label>
        <button class="lib-btn" id="libAddSongBtn">+ Add Favourite Song</button>
      </div>
      <div id="libAdminList"></div>
    `;

    // Add new photos
    $("#libAddPhotos", panel).onchange = (e) => {
      const files = Array.from(e.target.files || []);
      files.forEach(file => {
        const reader = new FileReader();
        reader.onload = () => {
          const img = new Image();
          img.onload = () => {
            const ratio = +(img.width / img.height).toFixed(3);
            const orient = ratio > 1.15 ? "landscape" : (ratio < 0.87 ? "portrait" : "square");
            libState.memories.push({
              id: "memory-" + Date.now() + "-" + Math.floor(Math.random() * 999),
              title: file.name.replace(/\.[^.]+$/, ""),
              caption: "", date: "", location: "", note: "",
              w: img.width, h: img.height, ratio, orient, fav: false, src: reader.result
            });
            saveLibraryState(libState);
            pages = buildIntelligentPages(libState.memories);
            renderAdmin();
          };
          img.src = reader.result;
        };
        reader.readAsDataURL(file);
      });
    };

    // Replace background music
    $("#libAddAudio", panel).onchange = (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        libState.customAudioSrc = reader.result;
        libState.customAudioName = file.name.replace(/\.[^.]+$/, "");
        saveLibraryState(libState);
        bgAudio.src = libState.customAudioSrc;
        $("#libAudioName", top).textContent = libState.customAudioName;
      };
      reader.readAsDataURL(file);
    };

    // Add song
    $("#libAddSongBtn", panel).onclick = () => {
      const title = prompt("Song title:");
      if (!title) return;
      const artist = prompt("Artist name:") || "";
      const note = prompt("Optional personal note:") || "";
      const q = encodeURIComponent(title + " " + artist);
      libState.songs.push({
        id: "song-" + Date.now(), title, artist, note,
        spotify: `https://open.spotify.com/search/${q}`,
        youtube: `https://www.youtube.com/results?search_query=${q}`
      });
      saveLibraryState(libState);
      alert("Song added to Favourite Songs!");
    };

    const list = $("#libAdminList", panel);
    libState.memories.forEach((mem, idx) => {
      const row = el("div", "lib-admin-row");
      row.innerHTML = `
        <img src="${mem.src}" alt="" style="width:60px;height:60px;object-fit:contain;background:rgba(0,0,0,.3);border-radius:6px" />
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:.35rem">
          <input class="lib-input" data-f="title" value="${(mem.title || "").replace(/"/g, "&quot;")}" placeholder="Title" />
          <input class="lib-input" data-f="date" value="${(mem.date || "").replace(/"/g, "&quot;")}" placeholder="Date (optional)" />
          <input class="lib-input" data-f="caption" style="grid-column:1/-1" value="${(mem.caption || "").replace(/"/g, "&quot;")}" placeholder="Romantic caption (optional)" />
        </div>
        <div style="display:flex;flex-direction:column;gap:.25rem">
          <button class="lib-btn" data-act="up" ${idx === 0 ? "disabled" : ""}>↑</button>
          <button class="lib-btn" data-act="dn" ${idx === libState.memories.length - 1 ? "disabled" : ""}>↓</button>
          <button class="lib-btn" data-act="del" style="color:#ff9bb8">✕</button>
        </div>
      `;
      row.querySelectorAll("input[data-f]").forEach(inp => {
        inp.onchange = () => {
          mem[inp.getAttribute("data-f")] = inp.value;
          saveLibraryState(libState);
          pages = buildIntelligentPages(libState.memories);
        };
      });
      row.querySelector("[data-act=up]").onclick = () => {
        if (idx === 0) return;
        [libState.memories[idx - 1], libState.memories[idx]] = [libState.memories[idx], libState.memories[idx - 1]];
        saveLibraryState(libState); pages = buildIntelligentPages(libState.memories); renderAdmin();
      };
      row.querySelector("[data-act=dn]").onclick = () => {
        if (idx >= libState.memories.length - 1) return;
        [libState.memories[idx + 1], libState.memories[idx]] = [libState.memories[idx], libState.memories[idx + 1]];
        saveLibraryState(libState); pages = buildIntelligentPages(libState.memories); renderAdmin();
      };
      row.querySelector("[data-act=del]").onclick = () => {
        if (!confirm("Remove this photograph from the album?")) return;
        libState.memories.splice(idx, 1);
        saveLibraryState(libState); pages = buildIntelligentPages(libState.memories); renderAdmin();
      };
      list.appendChild(row);
    });
    stage.appendChild(panel);
  }

  // Full-Screen Photo Zoom Viewer (returns to exact same album page on close)
  function openPhotoViewer(idx) {
    viewerIndex = idx;
    viewerZoom = 1;
    const overlay = el("div", "lib-viewer");
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-label", "Photo viewer");

    function paintViewer() {
      const mem = libState.memories[viewerIndex];
      if (!mem) return;
      overlay.innerHTML = `
        <div class="lib-viewer-top">
          <div style="color:#fde8df">
            <strong style="font-size:1.15rem">${mem.title}</strong>
            <span style="margin-left:.6rem;color:#d8b7cb;font-size:.9rem">${viewerIndex + 1} / ${libState.memories.length}</span>
          </div>
          <div style="display:flex;gap:.4rem;flex-wrap:wrap">
            <button class="lib-btn" id="vFav">${mem.fav ? "♥ Favourited" : "♡ Favourite"}</button>
            <button class="lib-btn" id="vZoomOut">−</button>
            <button class="lib-btn" id="vZoomReset">${Math.round(viewerZoom * 100)}%</button>
            <button class="lib-btn" id="vZoomIn">+</button>
            <button class="lib-btn active" id="vClose">✕ Close</button>
          </div>
        </div>
        <div class="lib-viewer-stage">
          <img src="${mem.src}" alt="${mem.title}" style="transform:scale(${viewerZoom})" />
        </div>
        <div class="lib-viewer-bot">
          <button class="lib-btn" id="vPrev" ${viewerIndex === 0 ? "disabled" : ""}>◀ Previous</button>
          <span style="color:#e9ccd9;font-style:italic;text-align:center">${mem.caption || (mem.w + " × " + mem.h + " • " + mem.orient)}</span>
          <button class="lib-btn" id="vNext" ${viewerIndex >= libState.memories.length - 1 ? "disabled" : ""}>Next ▶</button>
        </div>
      `;
      $("#vFav", overlay).onclick = () => { mem.fav = !mem.fav; saveLibraryState(libState); paintViewer(); };
      $("#vZoomIn", overlay).onclick = () => { viewerZoom = Math.min(3, +(viewerZoom + 0.35).toFixed(2)); paintViewer(); };
      $("#vZoomOut", overlay).onclick = () => { viewerZoom = Math.max(0.5, +(viewerZoom - 0.35).toFixed(2)); paintViewer(); };
      $("#vZoomReset", overlay).onclick = () => { viewerZoom = 1; paintViewer(); };
      $("#vPrev", overlay).onclick = () => { if (viewerIndex > 0) { viewerIndex--; viewerZoom = 1; paintViewer(); } };
      $("#vNext", overlay).onclick = () => { if (viewerIndex < libState.memories.length - 1) { viewerIndex++; viewerZoom = 1; paintViewer(); } };
      $("#vClose", overlay).onclick = () => { viewerIndex = -1; overlay.remove(); if (mode === "album") renderAlbum(); };
    }

    paintViewer();
    root.appendChild(overlay);
  }

  function renderStage() {
    if (mode === "closed") renderClosed();
    else if (mode === "album") renderAlbum();
    else if (mode === "toc") renderTOC();
    else if (mode === "favs") renderFavs();
    else if (mode === "songs") renderSongs();
    else if (mode === "admin") renderAdmin();
  }

  function onKeyDown(e) {
    if (viewerIndex >= 0) {
      if (e.key === "Escape") { const c = root.querySelector("#vClose"); if (c) c.click(); }
      else if (e.key === "ArrowRight") { const n = root.querySelector("#vNext"); if (n && !n.disabled) n.click(); }
      else if (e.key === "ArrowLeft") { const p = root.querySelector("#vPrev"); if (p && !p.disabled) p.click(); }
      return;
    }
    if (e.key === "Escape") closeLibrary();
    else if (mode === "album" && e.key === "ArrowRight") turnPage(1);
    else if (mode === "album" && e.key === "ArrowLeft") turnPage(-1);
  }

  let resizeT = null;
  function onResize() {
    clearTimeout(resizeT);
    resizeT = setTimeout(() => { if (mode === "album") renderAlbum(); }, 120);
  }

  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("resize", onResize);
  renderStage();
}
