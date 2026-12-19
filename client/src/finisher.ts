import "./finisher.css";

// Fixed geometry. All streaks reuse these elements, including the preview.
const layer = document.getElementById("medal")!;
const tiers = [
  ["击杀", "#51fbff", "#0087e6"],
  ["双杀", "#8bffdb", "#00ad98"],
  ["三杀", "#e6aeff", "#8928ff"],
  ["四杀", "#ff9870", "#ff214e"],
  ["超神", "#ffe772", "#ff5900"],
];
layer.innerHTML = `
  <div class="edge"></div>
  <svg class="fracture" viewBox="0 0 320 320">
    <g transform="translate(160 160)">
    <g class="shock">
      <circle r="82" stroke="currentColor" stroke-width="2" stroke-dasharray="104 25" fill="none"/>
      <circle r="92" stroke="white" stroke-width="5" stroke-dasharray="3 13" fill="none"/>
      ${Array.from({ length: 24 }, (_, i) => `<path transform="rotate(${i * 15 + 4})" fill="${i % 3 ? "currentColor" : "white"}" d="M-2 62 L2 73 L0 ${i % 2 ? 108 : 150 - (i % 5) * 8}Z"/>`).join("")}
    </g>
    <g class="blades">
      ${[45, 135, 225, 315]
        .map(
          (angle) => `<g transform="rotate(${angle})">
        <path fill="var(--burn)" d="M0 12 L7 32 3 54 -5 70 -6 31Z"/>
        <path fill="white" d="M0 12 L4 30 0 51 -4 30Z"/>
        <path fill="currentColor" d="M-10 38 L-8 54 -12 69Z M6 51 L7 36 12 32Z"/>
      </g>`,
        )
        .join("")}
    </g>
    </g>
  </svg>
  <div class="crest">
    <svg viewBox="0 0 420 164">
      <defs>
        <linearGradient id="metal" x2="0" y2="1">
          <stop stop-color="white"/><stop offset=".45" stop-color="currentColor"/>
          <stop offset="1" style="stop-color:var(--burn)"/>
        </linearGradient>
        <linearGradient id="trail">
          <stop stop-color="currentColor"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/>
        </linearGradient>
      </defs>
      <g transform="translate(210 82)">
      <g class="wings">
        ${[1, -1]
          .map(
            (dir) => `<g transform="scale(${dir} 1)">
          <path fill="url(#trail)" d="M34 -22 L115 -22 209 -35 153 -3 73 6 44 0Z"/>
          <path fill="#051424" d="M35 -16 L150 -16 96 9 65 12 49 28 31 28Z"/>
          <path fill="url(#metal)" d="M38 -14 L147 -18 106 -4 70 -4 60 7 38 7Z M47 13 L103 5 65 23 40 27Z"/>
          <path fill="white" d="M70 -14 L179 -20 100 -11Z"/>
          <path class="extra" fill="url(#metal)" d="M42 -23 L96 -46 84 -29 155 -48 110 -25Z M58 29 L86 19 57 44Z"/>
          <path class="fire" fill="url(#metal)" d="M53 -34 L71 -65 69 -44 122 -67 92 -46 97 -53Z M118 -25 L201 -58 166 -35Z"/>
        </g>`,
          )
          .join("")}
      </g>
      <g class="core">
        <path fill="#041125" stroke="currentColor" stroke-width="2" d="M0 -53 L42 -32 54 6 32 39 0 57 -32 39 -54 6 -42 -32Z"/>
        <circle r="44" stroke="url(#metal)" stroke-width="4" fill="none" stroke-dasharray="58 11"/>
        <path class="fire" fill="url(#metal)" d="M-30 -38 L-40 -65 -14 -51 0 -81 14 -51 40 -65 30 -38 0 -49Z"/>
        <path fill="url(#metal)" d="M0 -32 L19 -27 30 -15 27 5 17 12 15 26 6 30 5 20 2 21 2 33 -2 33 -2 21 -5 20 -6 30 -15 26 -17 12 -27 5 -30 -15 -19 -27Z"/>
        <path fill="#071025" d="M-25 -12 L-4 -3 -11 4 -20 2Z M25 -12 L4 -3 11 4 20 2Z M0 4 L5 14 0 12 -5 14Z"/>
        <path fill="white" d="M-35 -15 L-5 -3 -19 -5Z M35 -15 L5 -3 19 -5Z"/>
        ${Array.from({ length: 5 }, (_, i) => `<path class="pip" transform="translate(${(i - 2) * 13} 44)" d="M-4 -3 H7 L3 4 H-8Z" stroke="#021323" stroke-width="1.5"/>`).join("")}
      </g>
      </g>
    </svg>
    <div class="title"><b></b><i></i></div>
    <div class="credit">+100 <span></span></div>
  </div>`;

const nodes = {
  title: layer.querySelector("b")!,
  count: layer.querySelector("i")!,
  victim: layer.querySelector("span")!,
  pips: layer.querySelectorAll(".pip"),
};

export function clearFinisher() {
  layer.hidden = true;
  layer.classList.remove("final-hit");
  layer.getAnimations({ subtree: true }).forEach((a) => a.cancel());
}

export function playingFinalHit() {
  return !layer.hidden && layer.classList.contains("final-hit");
}

// Keep the current timeline, even if another room update rebuilds the results.
// The HUD is already hidden at this point. Never carry a settings preview.
export function keepFinalHit() {
  if (layer.hidden || layer.classList.contains("preview") || document.hidden)
    return false;
  if (!playingFinalHit()) {
    layer.classList.add("final-hit");
    document.body.append(layer);
  }
  return true;
}

export function finish(n: number, victim: string, preview = false) {
  clearFinisher();
  const tier = Math.min(n, 5);
  const [label, color, burn] = tiers[tier - 1];
  layer.style.color = color;
  layer.style.setProperty("--burn", burn);
  layer.style.setProperty("--size", String(0.86 + tier * 0.055));
  layer.classList.toggle("preview", preview);
  layer.classList.toggle("high", tier >= 3);
  layer.classList.toggle("max", tier === 5);
  nodes.title.textContent = label;
  nodes.count.textContent = n > 1 ? "×" + n : "";
  nodes.victim.textContent = victim;
  nodes.pips.forEach((p, i) =>
    p.setAttribute("fill", i < tier ? "white" : "#476070"),
  );
  (preview ? document.body : document.getElementById("hud")!).append(layer);
  layer.hidden = false;
  const duration = 1280 + tier * 130;
  const life = layer.animate(
    [{ opacity: 1 }, { opacity: 1, offset: 0.78 }, { opacity: 0 }],
    duration,
  );
  life.onfinish = () => {
    if (life.playState === "finished") layer.hidden = true;
  };
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  function play(selector: string, frames: Keyframe[], ms: number) {
    layer
      .querySelector(selector)!
      .animate(frames, { duration: ms, easing: "cubic-bezier(.12,.65,.23,1)" });
  }
  play(
    ".edge",
    [{ opacity: 0.86 }, { opacity: 0.34, offset: 0.69 }, { opacity: 0 }],
    380,
  );
  play(
    ".shock",
    [
      { scale: ".23", opacity: 1 },
      { scale: ".84", opacity: 0.8, offset: 0.68 },
      { scale: "1.15", opacity: 0 },
    ],
    490,
  );
  play(
    ".blades",
    [
      { scale: "1.65", opacity: 0.8 },
      { scale: ".75", opacity: 1, offset: 0.38 },
      { scale: ".88", opacity: 1, offset: 0.83 },
      { scale: "1.1", opacity: 0 },
    ],
    480,
  );
  play(
    ".core",
    [
      { scale: "1.75", rotate: "-18deg" },
      { scale: ".86", rotate: "4deg", offset: 0.45 },
      { scale: "1", rotate: "0deg" },
    ],
    360,
  );
  play(
    ".wings",
    [
      { transform: "scaleX(.1)" },
      { transform: "scaleX(1.18)", offset: 0.65 },
      { transform: "scaleX(1)" },
    ],
    440,
  );
  play(
    ".title",
    [
      { transform: "translateY(-20px) scale(.5)", opacity: 0 },
      { transform: "translateY(0) scale(1)", opacity: 1 },
    ],
    320,
  );
}
