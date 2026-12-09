import { CONFIG } from './config.js';
import { $, el } from './dom.js';

export function initKeepsakes() {
  /* ---- envelope ---- */
  $("#btnEnvelope").addEventListener("click", () => {
    const back = el("div", "modal");
    const wrap = el("div", "letter");
    const card = el("div", "card");
    const heading = el("h3", "heading", "My Love ♡");
    const body = el("p", "body");
    const sign = el("p", "sign", "A little piece of my heart, kept just for you.");
    const close = el("button", "close", "Close the letter");
    card.append(heading, body, sign, close); wrap.appendChild(card); back.appendChild(wrap);
    back.onclick = () => back.remove();
    wrap.onclick = e => e.stopPropagation();
    close.onclick = () => back.remove();
    document.body.appendChild(back);
    let n = 0;
    const t = setInterval(() => {
      n = Math.min(n + 2, CONFIG.letter.length);
      body.innerHTML = CONFIG.letter.slice(0, n) + '<span style="opacity:.6">|</span>';
      if (n >= CONFIG.letter.length) { clearInterval(t); sign.classList.add("on"); }
    }, 30);
  });

  /* ---- quotes ---- */
  let qi = 0, qBox = null;
  function showQuote() {
    if (qBox) qBox.remove();
    const back = el("div", "modal");
    const card = el("div", "quote glass");
    card.innerHTML = `<h3 class="glow">You &amp; Me… Always ♡</h3><p>“${CONFIG.quotes[qi]}”</p>`;
    const row = el("div", "row");
    const again = el("button", "pill", "Another quote");
    const close = el("button", "pill plain", "Close");
    again.onclick = e => { e.stopPropagation(); qi = (qi + 1) % CONFIG.quotes.length; showQuote(); };
    close.onclick = e => { e.stopPropagation(); back.remove(); qBox = null; };
    row.append(again, close); card.appendChild(row); back.appendChild(card);
    back.onclick = () => { back.remove(); qBox = null; };
    document.body.appendChild(back); qBox = back;
  }
  $("#btnQuote").addEventListener("click", showQuote);
  $("#spotQuote").addEventListener("click", showQuote);
}
