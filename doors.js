import { fireflies } from './animations.js';
import { DOORS, IMG } from './config.js';
import { $, el } from './dom.js';
import { openOurLittleLibrary } from './library.js';
import { momentsLevels } from './momentsGame.js';

let doorOpening = false;

export function universe(door) {
  if (door.id === "story") {
    window.parent.postMessage({ type: "open-our-story" }, "*");
    return;
  }
  if (door.id === "moments") { momentsLevels(door); return; }
  if (door.id === "dreams") { openOurLittleLibrary(door); return; }

  const back = el("div", "universe");
  back.style.setProperty("--c", door.color);
  const flies = el("div", "fx");
  const box = el("div", "box");
  box.innerHTML = `<div class="big">${door.symbol}</div><h2>${door.name}</h2><p class="d">${door.desc}</p>
    <p class="soon">This world is being prepared with love…</p>`;
  const leave = el("button", "leave", "← Back to the doors");
  leave.onclick = () => back.remove();
  box.appendChild(leave);
  back.append(flies, box);
  document.body.appendChild(back);
  fireflies(flies, 40, door.color);
}

export function opening(door) {
  if (doorOpening) return;
  doorOpening = true;
  const back = el("div", "modal");
  back.style.setProperty("--c", door.color);
  const box = el("div", "opening");
  box.innerHTML = `<div class="halo"></div><div class="portal-ring"></div><div class="portal-ring second"></div><img class="pic" src="${IMG[door.id]}" alt="" />`;
  for (let i = 0; i < 24; i++) {
    const spark = el("span", "portal-spark", i % 3 ? "✦" : "♥");
    const angle = i / 24 * Math.PI * 2;
    spark.style.setProperty("--x", Math.cos(angle) * 38 + "vmin");
    spark.style.setProperty("--y", Math.sin(angle) * 38 + "vmin");
    spark.style.setProperty("--delay", (.3 + i % 6 * .09) + "s");
    box.appendChild(spark);
  }
  const flash = el("div", "flash");
  back.append(box, flash);
  document.body.appendChild(back);
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  setTimeout(() => { back.remove(); doorOpening = false; universe(door); }, reducedMotion ? 100 : 3200);
}

export function initDoors() {
  const grid = $("#grid");
  DOORS.forEach((d, i) => {
    const b = el("button", "door");
    b.style.setProperty("--c", d.color);
    b.innerHTML = `
      <div class="frame">
        <div class="ring" style="animation-delay:${i * -2}s"></div>
        <img class="pic" src="${IMG[d.id]}" alt="${d.name} door" style="animation:float-y ${5 + i}s ease-in-out infinite" />
        <span class="spark" style="left:15%;bottom:20%;animation-duration:3s">✦</span>
        <span class="spark" style="left:47%;bottom:20%;animation-duration:4s;animation-delay:.8s">♥</span>
        <span class="spark" style="left:79%;bottom:20%;animation-duration:5s;animation-delay:1.6s">✦</span>
        <span class="fly" style="animation-duration:${6 + i}s">🦋</span>
      </div>
      <div class="label"><b>${d.symbol} ${d.name}</b><span>${d.desc}</span></div>`;
    b.onclick = () => opening(d);
    grid.appendChild(b);
  });
}
