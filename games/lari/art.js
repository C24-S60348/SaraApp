// Inline SVG drawings for Lari Lari: runners, obstacles and the menu hero scene.
// No image files needed — everything scales crisply on phones and desktops.
(function () {
  const PAL = {
    bunny: {
      main: "#58a8ff", dark: "#2f7fdf", darker: "#1f66bd", belly: "#eef9ff",
      ear: "#ffc6d6", cheek: "#ff8fa8"
    },
    fox: {
      main: "#ff7d52", dark: "#e25c33", darker: "#bd4320", belly: "#fff2e2",
      ear: "#ffd0ba", cheek: "#ff9b7d"
    }
  };

  function runnerInner(kind) {
    const p = PAL[kind] || PAL.bunny;
    const commonFace = `
      <circle cx="45" cy="42" r="3.4" fill="#17343c"/>
      <circle cx="46.2" cy="40.7" r="1.15" fill="#ffffff"/>
      <circle cx="65" cy="42" r="3.4" fill="#17343c"/>
      <circle cx="66.2" cy="40.7" r="1.15" fill="#ffffff"/>
      <ellipse cx="38.8" cy="53" rx="4.4" ry="2.7" fill="${p.cheek}" opacity=".55"/>
      <ellipse cx="71.2" cy="53" rx="4.4" ry="2.7" fill="${p.cheek}" opacity=".55"/>
    `;
    const commonLimbs = `
      <g class="leg leg-b">
        <rect x="39.5" y="96" width="13.5" height="22" rx="6.7" fill="${p.dark}"/>
        <ellipse cx="45.5" cy="117" rx="10.5" ry="4.8" fill="${p.darker}"/>
      </g>
      <g class="leg leg-a">
        <rect x="57" y="96" width="13.5" height="22" rx="6.7" fill="${p.dark}"/>
        <ellipse cx="65" cy="117" rx="10.5" ry="4.8" fill="${p.darker}"/>
      </g>
      <g class="arm arm-b">
        <rect x="23.5" y="67" width="13" height="27" rx="6.5" fill="${p.dark}"/>
      </g>
      <g class="arm arm-a">
        <rect x="73.5" y="67" width="13" height="27" rx="6.5" fill="${p.dark}"/>
      </g>
    `;
    if (kind === "fox") {
      return `
        <g class="r-tail">
          <path d="M76 88 C101 90 112 64 99 41 C95 61 84 69 72 73 Z" fill="${p.main}"/>
          <path d="M99 41 C96 57 88 67 77 71 C93 70 105 57 99 41 Z" fill="${p.belly}"/>
        </g>
        ${commonLimbs}
        <g class="r-ears">
          <path d="M34 33 L30 3 L54 22 Z" fill="${p.main}"/>
          <path d="M37 27 L35 10 L48 22 Z" fill="${p.ear}"/>
          <path d="M76 33 L80 3 L56 22 Z" fill="${p.main}"/>
          <path d="M73 27 L75 10 L62 22 Z" fill="${p.ear}"/>
        </g>
        <g class="r-body">
          <rect x="32" y="58" width="46" height="47" rx="23" fill="${p.main}"/>
          <ellipse cx="55" cy="85" rx="15" ry="17" fill="${p.belly}"/>
        </g>
        <g class="r-head">
          <circle cx="55" cy="44" r="26" fill="${p.main}"/>
          <ellipse cx="55" cy="53" rx="16" ry="11.5" fill="${p.belly}"/>
          <ellipse cx="55" cy="47.5" rx="3.7" ry="2.6" fill="#17343c"/>
          <path d="M49 56 Q55 61 61 56" fill="none" stroke="#17343c" stroke-width="2.1" stroke-linecap="round"/>
          ${commonFace}
        </g>
      `;
    }
    return `
      <g class="r-tail">
        <circle cx="21.5" cy="87" r="11.5" fill="${p.belly}"/>
      </g>
      ${commonLimbs}
      <g class="r-ears">
        <ellipse cx="42" cy="16" rx="8.5" ry="24" transform="rotate(-10 42 16)" fill="${p.main}"/>
        <ellipse cx="42" cy="17" rx="4" ry="16" transform="rotate(-10 42 17)" fill="${p.ear}"/>
        <ellipse cx="68" cy="16" rx="8.5" ry="24" transform="rotate(10 68 16)" fill="${p.main}"/>
        <ellipse cx="68" cy="17" rx="4" ry="16" transform="rotate(10 68 17)" fill="${p.ear}"/>
      </g>
      <g class="r-body">
        <rect x="32" y="58" width="46" height="46" rx="23" fill="${p.main}"/>
        <ellipse cx="55" cy="84" rx="15" ry="17" fill="${p.belly}"/>
      </g>
      <g class="r-head">
        <circle cx="55" cy="45" r="26" fill="${p.main}"/>
        <ellipse cx="55" cy="54" rx="15" ry="11" fill="${p.belly}"/>
        <ellipse cx="55" cy="50.5" rx="3.2" ry="2.2" fill="#17343c"/>
        <path d="M48 57 Q55 62 62 57" fill="none" stroke="#17343c" stroke-width="2.1" stroke-linecap="round"/>
        ${commonFace}
      </g>
    `;
  }

  function runnerSVG(kind) {
    return `<svg class="runner-svg" viewBox="0 0 110 124" aria-hidden="true" focusable="false">${runnerInner(kind)}</svg>`;
  }

  function heroSVG() {
    return `
    <svg class="hero-svg" viewBox="0 0 600 250" role="img" aria-label="A blue bunny and an orange fox racing on a sunny track" focusable="false">
      <defs>
        <linearGradient id="lariSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#b9e7ff"/>
          <stop offset=".62" stop-color="#e7f8ff"/>
          <stop offset="1" stop-color="#fff3d6"/>
        </linearGradient>
        <linearGradient id="lariHillA" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#8bd67a"/>
          <stop offset="1" stop-color="#5cbf64"/>
        </linearGradient>
        <linearGradient id="lariHillB" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#79cc6e"/>
          <stop offset="1" stop-color="#43a85e"/>
        </linearGradient>
        <pattern id="lariCheck" width="16" height="16" patternUnits="userSpaceOnUse">
          <rect width="16" height="16" fill="#fff8ea"/>
          <rect width="8" height="8" fill="#25343a"/>
          <rect x="8" y="8" width="8" height="8" fill="#25343a"/>
        </pattern>
        <clipPath id="lariHeroClip"><rect width="600" height="250" rx="30"/></clipPath>
      </defs>
      <g clip-path="url(#lariHeroClip)">
        <rect width="600" height="250" fill="url(#lariSky)"/>

        <!-- sun -->
        <g class="hero-sun">
          <circle cx="510" cy="48" r="27" fill="#ffd44d"/>
          <g stroke="#ffd44d" stroke-width="5" stroke-linecap="round">
            <path d="M510 8v-3"/><path d="M549 20l4-3"/><path d="M559 52h5"/>
            <path d="M547 83l4 3"/><path d="M477 18l-4-3"/><path d="M466 56h-5"/>
          </g>
          <circle cx="501" cy="41" r="3" fill="#f0a900" opacity=".35"/>
          <circle cx="520" cy="54" r="4.5" fill="#f0a900" opacity=".28"/>
        </g>

        <!-- clouds -->
        <g fill="#ffffff" opacity=".86">
          <ellipse cx="112" cy="42" rx="31" ry="13"/>
          <ellipse cx="136" cy="34" rx="22" ry="14"/>
          <ellipse cx="88" cy="36" rx="18" ry="11"/>
          <ellipse cx="326" cy="34" rx="24" ry="10" opacity=".65"/>
          <ellipse cx="346" cy="28" rx="17" ry="10" opacity=".65"/>
        </g>

        <!-- hills -->
        <path d="M-20 186 C60 104 186 112 256 178 L256 250 L-20 250 Z" fill="url(#lariHillA)"/>
        <path d="M240 190 C330 108 490 108 630 174 L630 250 L240 250 Z" fill="url(#lariHillB)"/>

        <!-- trees -->
        <g>
          <rect x="52" y="148" width="10" height="49" rx="4" fill="#8a5a35"/>
          <circle cx="57" cy="140" r="24" fill="#3fa35e"/>
          <circle cx="36" cy="152" r="17" fill="#4db26b"/>
          <circle cx="78" cy="151" r="18" fill="#35975a"/>
          <circle cx="526" cy="156" r="19" fill="#3fa35e"/>
          <rect x="523" y="164" width="7" height="36" rx="3" fill="#8a5a35"/>
        </g>

        <!-- grassy edge and race track -->
        <rect x="0" y="208" width="600" height="42" fill="#b6e39f"/>
        <rect x="30" y="170" width="540" height="56" rx="28" fill="#eaa23c"/>
        <rect x="42" y="180" width="516" height="36" rx="18" fill="#ffcc6f"/>
        <path d="M64 198 H540" stroke="#fff6dd" stroke-width="4" stroke-linecap="round" stroke-dasharray="16 18" opacity=".85"/>

        <!-- start marker -->
        <g>
          <rect x="35" y="130" width="5" height="75" rx="2.5" fill="#6b4a36"/>
          <rect x="40" y="132" width="28" height="20" rx="4" fill="#25343a"/>
          <rect x="40" y="132" width="28" height="20" rx="4" fill="url(#lariCheck)" opacity=".9"/>
        </g>

        <!-- finish flag -->
        <g>
          <rect x="547" y="102" width="5.5" height="108" rx="2.7" fill="#5f4130"/>
          <g class="hero-flag">
            <rect x="552" y="104" width="42" height="30" rx="4" fill="url(#lariCheck)"/>
            <rect x="552" y="104" width="42" height="30" rx="4" fill="none" stroke="#ffffff" stroke-width="2.5"/>
          </g>
          <circle cx="549.7" cy="99" r="5" fill="#ffc93c"/>
          <ellipse cx="537" cy="204" rx="8" ry="18" fill="#ff8a5c" transform="rotate(-12 537 204)"/>
          <ellipse cx="561" cy="204" rx="8" ry="18" fill="#ff8a5c" transform="rotate(12 561 204)"/>
        </g>

        <!-- dust puffs behind runners -->
        <g class="hero-puff" fill="#ffffff" opacity=".8">
          <circle cx="143" cy="219" r="8"/><circle cx="129" cy="215" r="5"/><circle cx="153" cy="228" r="5"/>
        </g>
        <g class="hero-puff" style="animation-delay:.28s" fill="#ffffff" opacity=".8">
          <circle cx="347" cy="219" r="8"/><circle cx="333" cy="215" r="5"/><circle cx="357" cy="228" r="5"/>
        </g>

        <!-- runners -->
        <g class="hero-bob b1">
          <g transform="translate(110 108) scale(.82)">${runnerInner("bunny")}</g>
        </g>
        <g class="hero-bob b2">
          <g transform="translate(314 108) scale(.82)">${runnerInner("fox")}</g>
        </g>

        <!-- butterfly -->
        <g class="hero-butterfly" transform="translate(452 72)">
          <ellipse cx="-6" cy="0" rx="7" ry="4.5" fill="#ffb74d" transform="rotate(-24 -6 0)"/>
          <ellipse cx="6" cy="0" rx="7" ry="4.5" fill="#ffb74d" transform="rotate(24 6 0)"/>
          <ellipse cx="-4" cy="6" rx="5" ry="3.2" fill="#ffd54f" transform="rotate(18 -4 6)"/>
          <ellipse cx="4" cy="6" rx="5" ry="3.2" fill="#ffd54f" transform="rotate(-18 4 6)"/>
          <rect x="-1" y="-4" width="2" height="12" rx="1" fill="#4b3a2a"/>
        </g>

        <!-- tiny confetti / flowers -->
        <g opacity=".85">
          <circle cx="276" cy="120" r="4" fill="#ffc93c"/>
          <circle cx="432" cy="124" r="3.5" fill="#ff8a65"/>
          <circle cx="470" cy="142" r="3" fill="#7fc8ff"/>
          <circle cx="258" cy="142" r="3" fill="#ffffff"/>
          <circle cx="92" cy="122" r="3" fill="#ffffff"/>
        </g>
      </g>
    </svg>`;
  }

  const OBSTACLES = [
    {
      name: "Fallen log",
      svg: `<svg viewBox="0 0 48 48" aria-hidden="true"><g transform="rotate(-9 24 26)"><rect x="5" y="19" width="38" height="15" rx="7.5" fill="#b9763d" stroke="#7b4a22" stroke-width="2"/><ellipse cx="39" cy="26.5" rx="4.5" ry="7.5" fill="#e2aa6a" stroke="#7b4a22" stroke-width="2"/><ellipse cx="39" cy="26.5" rx="1.7" ry="3.2" fill="none" stroke="#a86b36" stroke-width="1.4"/><path d="M13 18 Q17 11 23 15" fill="none" stroke="#4caf50" stroke-width="3.2" stroke-linecap="round"/><path d="M18 34 l9 -4" stroke="#8c5a2b" stroke-width="2" stroke-linecap="round"/></g></svg>`
    },
    {
      name: "Slippery puddle",
      svg: `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M6 31 C8 22 18 19 26 21 C36 16 44 23 42 31 C40 39 28 41 20 39 C12 40 5 38 6 31 Z" fill="#59b7ff" stroke="#2f86dd" stroke-width="2"/><path d="M14 30 Q18 25 24 27" fill="none" stroke="#d9f2ff" stroke-width="2.4" stroke-linecap="round"/><circle cx="32" cy="32" r="2.4" fill="#d9f2ff" opacity=".85"/><path d="M22 15 q3 -6 6 0" fill="none" stroke="#59b7ff" stroke-width="2.2" stroke-linecap="round"/></svg>`
    },
    {
      name: "Hurdle",
      svg: `<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="8" y="13" width="4.5" height="28" rx="2.2" fill="#546e7a"/><rect x="35.5" y="13" width="4.5" height="28" rx="2.2" fill="#546e7a"/><rect x="6" y="16" width="36" height="10" rx="4" fill="#ff7043" stroke="#c64522" stroke-width="2"/><path d="M14 17 v8 M23 17 v8 M32 17 v8" stroke="#fff5e8" stroke-width="3.2" stroke-linecap="round"/><ellipse cx="10" cy="41" rx="7" ry="2.5" fill="#78909c" opacity=".5"/><ellipse cx="38" cy="41" rx="7" ry="2.5" fill="#78909c" opacity=".5"/></svg>`
    },
    {
      name: "Traffic cone",
      svg: `<svg viewBox="0 0 48 48" aria-hidden="true"><ellipse cx="24" cy="40" rx="17" ry="4" fill="#ff7043" stroke="#c64522" stroke-width="2"/><path d="M18 37 L21 12 Q24 8 27 12 L30 37 Z" fill="#ff8a4c" stroke="#c64522" stroke-width="2"/><path d="M19.6 27 L28.4 27 L29.3 21 L18.7 21 Z" fill="#fff7e8"/><path d="M21 16 L27 16 L27.6 19 L20.4 19 Z" fill="#fff7e8"/></svg>`
    },
    {
      name: "Big rock",
      svg: `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M7 35 L11 20 L21 8 L34 11 L42 24 L38 37 Z" fill="#9aa7ae" stroke="#64747d" stroke-width="2" stroke-linejoin="round"/><path d="M21 8 L24 20 L34 11 Z" fill="#b9c4ca"/><path d="M11 20 L24 20 L18 34 L7 35 Z" fill="#84939b"/><path d="M24 20 L42 24 L38 37 L29 36 Z" fill="#a9b5bc"/><path d="M17 29 q4 -3 8 0" fill="none" stroke="#64747d" stroke-width="1.8" stroke-linecap="round"/></svg>`
    },
    {
      name: "Banana peel",
      svg: `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 12 C23 22 15 31 7 35 C16 36 23 29 24 20 Z" fill="#ffd54f" stroke="#d99a00" stroke-width="2" stroke-linejoin="round"/><path d="M24 12 C25 22 33 31 41 35 C32 36 25 29 24 20 Z" fill="#ffe27a" stroke="#d99a00" stroke-width="2" stroke-linejoin="round"/><path d="M24 18 C22 28 18 35 14 40 C21 39 25 31 24 18 Z" fill="#f3bd2c" stroke="#d99a00" stroke-width="2" stroke-linejoin="round"/><rect x="21" y="7" width="6" height="7" rx="3" fill="#8d6e63"/></svg>`
    },
    {
      name: "Mud pit",
      svg: `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M5 30 C7 21 16 19 23 21 C31 16 43 21 42 30 C42 38 33 40 24 39 C14 41 5 39 5 30 Z" fill="#8a5a35" stroke="#5f3a1f" stroke-width="2"/><circle cx="17" cy="30" r="3" fill="#b47a4e" stroke="#5f3a1f" stroke-width="1.4"/><circle cx="30" cy="27" r="2.4" fill="#b47a4e" stroke="#5f3a1f" stroke-width="1.4"/><circle cx="27" cy="35" r="1.8" fill="#b47a4e"/><path d="M22 14 q3 -5 6 -1 q3 4 0 6" fill="none" stroke="#8a5a35" stroke-width="2.2" stroke-linecap="round"/></svg>`
    },
    {
      name: "Fallen branch",
      svg: `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M9 38 C17 30 28 23 40 12" fill="none" stroke="#8a5a35" stroke-width="5.5" stroke-linecap="round"/><path d="M19 28 L13 19 M29 22 L34 30 M25 26 L28 16" fill="none" stroke="#8a5a35" stroke-width="3" stroke-linecap="round"/><ellipse cx="12" cy="16" rx="7" ry="3.6" fill="#5cbf64" transform="rotate(-42 12 16)"/><ellipse cx="36" cy="32" rx="7" ry="3.6" fill="#4caf50" transform="rotate(38 36 32)"/><ellipse cx="31" cy="13" rx="6" ry="3.2" fill="#77cf73" transform="rotate(-20 31 13)"/></svg>`
    },
    {
      name: "Old tyre",
      svg: `<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="25" r="17" fill="#3a444a" stroke="#1f282d" stroke-width="2.5"/><circle cx="24" cy="25" r="7.5" fill="#d7cfc2" stroke="#1f282d" stroke-width="2.5"/><path d="M9 23 l5 2 M12 12 l4 4 M24 8 v6 M36 12 l-4 4 M39 23 l-5 2 M36 36 l-4 -4 M24 42 v-6 M12 36 l4 -4" stroke="#59656b" stroke-width="2.4" stroke-linecap="round"/></svg>`
    },
    {
      name: "Wooden crate",
      svg: `<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="7" y="11" width="34" height="31" rx="4" fill="#dca768" stroke="#8a5a35" stroke-width="2.5"/><path d="M9 14 L39 39 M39 14 L9 39" stroke="#a9713f" stroke-width="3.5" stroke-linecap="round"/><rect x="7" y="11" width="34" height="31" rx="4" fill="none" stroke="#8a5a35" stroke-width="2.5"/><path d="M12 16 h24 M12 37 h24" stroke="#f0c48d" stroke-width="2" stroke-linecap="round" opacity=".7"/></svg>`
    }
  ];

  window.LARI_ART = {
    runnerSVG,
    heroSVG,
    obstacleAt(i) { return OBSTACLES[i % OBSTACLES.length]; },
    matchRunnersHTML() {
      return `<div class="mini-runner">${runnerSVG("bunny")}</div><div class="mini-runner">${runnerSVG("fox")}</div>`;
    }
  };
})();
