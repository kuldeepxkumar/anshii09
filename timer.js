import { CONFIG } from './config.js';
import { $, el } from './dom.js';

export function initTimer() {
  const start = new Date(CONFIG.start);
  const valid = !isNaN(start.getTime());

  function diff(now) {
    let y = now.getFullYear() - start.getFullYear();
    let m = now.getMonth() - start.getMonth();
    let a = new Date(start); a.setFullYear(start.getFullYear() + y); a.setMonth(start.getMonth() + m);
    if (a > now) { m -= 1; a = new Date(start); a.setFullYear(start.getFullYear() + y); a.setMonth(start.getMonth() + m); }
    if (m < 0) { y -= 1; m += 12; }
    let s = Math.floor((now - a) / 1000);
    const d = Math.floor(s / 86400); s -= d * 86400;
    const h = Math.floor(s / 3600); s -= h * 3600;
    const mi = Math.floor(s / 60); s -= mi * 60;
    return { Years: y, Months: m, Days: d, Hours: h, Minutes: mi, Seconds: s };
  }

  const cells = $("#cells");
  ["Years", "Months", "Days", "Hours", "Minutes", "Seconds"].forEach((k, i) => {
    const c = el("div", "cell");
    c.innerHTML = `<b data-k="${k}"></b><i>${["Years", "Months", "Days", "Hours", "Mins", "Secs"][i]}</i>`;
    cells.appendChild(c);
  });

  // Rolling digits: only the digits that change slide to their new value.
  function roll(box, value) {
    if (box.dataset.v === value) return;
    box.dataset.v = value;
    box.setAttribute("aria-label", value);
    while (box.children.length > value.length) box.firstChild.remove();
    while (box.children.length < value.length) box.prepend(el("span", "digit"));
    [...value].forEach((ch, i) => {
      const d = box.children[i], last = d.lastElementChild;
      if (last && last.textContent === ch) return;
      d.innerHTML = "";
      if (last) d.appendChild(el("span", "old", last.textContent));
      d.appendChild(el("span", "new", ch));
    });
  }

  function tick() {
    const now = new Date();
    if (!valid) { $("#since").textContent = "Please set a valid start date."; return; }
    const p = now >= start ? diff(now) : { Years: 0, Months: 0, Days: 0, Hours: 0, Minutes: 0, Seconds: 0 };
    for (const k in p) roll(cells.querySelector(`b[data-k="${k}"]`), String(p[k]).padStart(2, "0"));
    roll($("#total"), String(Math.max(0, Math.floor((now - start) / 86400000))));
    $("#since").textContent = "Since " + start.toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" });
  }

  tick();
  setInterval(tick, 200);

  // The ring fills smoothly once every minute, led by a little heart.
  (function ring() {
    const part = (Date.now() % 60000) / 60000;
    $("#arc").style.strokeDashoffset = 1000 * (1 - part);
    $("#comet").setAttribute("transform", `rotate(${part * 360} 100 100)`);
    requestAnimationFrame(ring);
  })();
}
