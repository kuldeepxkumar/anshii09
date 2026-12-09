import { burst, fireflies, initHeroScene, initIntro, travelToDoors } from './animations.js';
import { initAudioPlayer } from './audioPlayer.js';
import { $ } from './dom.js';
import { initDoors } from './doors.js';
import { initKeepsakes } from './keepsakes.js';
import { initTimer } from './timer.js';

initIntro();
initHeroScene();
fireflies($("#flies2"), 30);

document.querySelectorAll("[data-burst]").forEach(b =>
  b.addEventListener("click", e => burst(e.clientX, e.clientY, b.dataset.burst))
);

let lantern = true;
$("#spotLantern").addEventListener("click", () => {
  lantern = !lantern;
  $("#lanternGlow").className = "lantern-glow " + (lantern ? "on" : "off");
});

initAudioPlayer();
initKeepsakes();
initTimer();
initDoors();

$("#btnExplore").addEventListener("click", travelToDoors);
