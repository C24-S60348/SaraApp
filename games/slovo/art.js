// SLOVO — procedural SVG art: six Wordrunner heroes, eleven dungeon monsters, UI icons.
// No image files: every hero, sword, armor tier and monster is drawn in code.
(function () {
  let uid = 0;

  function shade(hex, amt) {
    const h = String(hex || "#888888").replace("#", "");
    const n = h.length === 3 ? h.split("").map(c => c + c).join("") : h;
    const num = parseInt(n, 16);
    let r = (num >> 16) & 255, g = (num >> 8) & 255, b = num & 255;
    const t = amt < 0 ? 0 : 255, k = Math.abs(amt);
    r = Math.round(r + (t - r) * k); g = Math.round(g + (t - g) * k); b = Math.round(b + (t - b) * k);
    return "#" + [r, g, b].map(v => v.toString(16).padStart(2, "0")).join("");
  }

  const HEROES = [
    {
      id: "kai", name: "Kai", role: "Neon Ronin", blade: "Neon Blade", weapon: "sword", weaponWord: "blade", icon: "⚔",
      quote: "One clean cut. One clear word.",
      desc: "A fast cyber-ronin with a razor-thin plasma katana. Slashes monsters up close — perfect for runners who trust their first read.",
      pal: { a: "#63f6ff", b: "#2f7bff", dark: "#141b5c", c: "#ff5ce1", cape: "#1c2f8a", ink: "#0c1230" }
    },
    {
      id: "mira", name: "Mira", role: "Violet Arcanist", blade: "Starfall Staff", weapon: "staff", weaponWord: "staff", icon: "✦",
      quote: "Every rune is a spell waiting to be read.",
      desc: "A star-haired mage whose staff hums with violet light. Casts rune-bolts and arcane bursts — quick, curious and a little mysterious.",
      pal: { a: "#e08bff", b: "#ff4fd8", dark: "#3a1466", c: "#57f0ff", cape: "#4b1c86", ink: "#170a33" }
    },
    {
      id: "rook", name: "Rook", role: "Solar Ranger", blade: "Sunforge Longbow", weapon: "bow", weaponWord: "bow", icon: "🏹",
      quote: "Steady aim. Strong steel. No retreat.",
      desc: "A broad-shouldered solar archer with a golden longbow. Built to take a hit and strike from a distance.",
      pal: { a: "#ffd166", b: "#ff7a3d", dark: "#4a220f", c: "#8dffb0", cape: "#6b2c12", ink: "#22100a" }
    },
    {
      id: "bastion", name: "Bastion", role: "Iron Tank", blade: "Aegis Warhammer", weapon: "hammer", weaponWord: "hammer", icon: "🛡",
      quote: "Plant your feet. Weather the storm.",
      desc: "A walking fortress in rune-forged plate. His tower shield and thunderous warhammer make him the dungeon's anchor — slow to fall, impossible to ignore.",
      pal: { a: "#8dffca", b: "#22b98c", dark: "#0f4438", c: "#ffd166", cape: "#16584a", ink: "#071f1b" }
    },
    {
      id: "lumen", name: "Lumen", role: "Dawn Healer", blade: "Dawnlight Tome", weapon: "tome", weaponWord: "tome", icon: "✚",
      quote: "A kind word mends more than steel.",
      desc: "A radiant cleric whose living spellbook glows with dawnlight. Her sigils and golden wards keep hope burning when the dungeon turns dark.",
      pal: { a: "#ffd1dc", b: "#ff6f9c", dark: "#5b1f38", c: "#ffe08a", cape: "#7a2b4c", ink: "#2a0c1a" }
    },
    {
      id: "vex", name: "Vex", role: "Shadow Assassin", blade: "Nightglass Daggers", weapon: "daggers", weaponWord: "daggers", icon: "🗡",
      quote: "Two quick strikes. Zero wasted words.",
      desc: "A crimson-cloaked nightblade with curved nightglass daggers. Strikes in a blur of crossing blades — for runners who love speed and precision.",
      pal: { a: "#ff6b86", b: "#c21d43", dark: "#3c0a1a", c: "#a6ff6b", cape: "#560d24", ink: "#1d050d" }
    }
  ];
  function heroById(id) { return HEROES.find(h => h.id === id) || HEROES[0]; }

  function heroSVG(id, opts) {
    const o = Object.assign({ sword: 0, armor: 0 }, opts || {});
    const h = heroById(id);
    const p = h.pal;
    const u = "h" + (++uid) + "_";
    const sword = Math.max(0, Math.min(3, o.sword | 0));
    const armor = Math.max(0, Math.min(3, o.armor | 0));
    const swoosh = sword * 8;
    const bladeLen = (h.id === "rook" ? 74 : h.id === "mira" ? 80 : 84) + swoosh;
    const bladeW = h.id === "rook" ? 19 : h.id === "mira" ? 10 : 11;
    const padR = 15 + armor * 2.2;
    const coreR = 8.5 + armor * 1.1;

    const helmet = (() => {
      if (h.id === "mira") {
        return `
          <path d="M84 106 Q76 60 112 40 Q148 60 140 106 Q128 98 112 98 Q96 98 84 106 Z" fill="url(#${u}armor)" stroke="${p.a}" stroke-opacity=".55" stroke-width="1.4"/>
          <path d="M94 104 Q92 72 112 58 Q132 72 130 104 Q121 99 112 99 Q103 99 94 104 Z" fill="${p.ink}"/>
          <path d="M98 78 Q106 70 112 78 Q118 70 126 78 L126 88 Q118 96 112 90 Q106 96 98 88 Z" fill="${p.c}" opacity=".92"/>
          <path d="M103 82 l5 -2 2 4 -5 2 z M117 80 l-5 2 2 4 5 -2 z" fill="#ffffff" opacity=".85"/>
          <path d="M96 56 Q84 100 62 128 Q80 122 92 108 Q90 88 104 62 Z" fill="url(#${u}cape)"/>
          <path d="M116 28 l9 13 -9 13 -9 -13 z" fill="${p.c}"/>
          <path d="M116 33 l5 8 -5 8 -5 -8 z" fill="#ffffff" opacity=".85"/>
        `;
      }
      if (h.id === "rook") {
        return `
          <rect x="92" y="54" width="50" height="46" rx="11" fill="url(#${u}armor)" stroke="${p.a}" stroke-opacity=".5" stroke-width="1.4"/>
          <rect x="98" y="48" width="38" height="9" rx="4.5" fill="${p.b}"/>
          <rect x="101" y="73" width="34" height="8" rx="4" fill="${p.c}"/>
          <rect x="115" y="78" width="6" height="12" rx="3" fill="${p.c}" opacity=".85"/>
          <rect x="92" y="64" width="7" height="18" rx="3.5" fill="${p.b}"/>
          <rect x="135" y="64" width="7" height="18" rx="3.5" fill="${p.b}"/>
          <circle cx="96" cy="60" r="3" fill="${p.a}"/>
          <circle cx="138" cy="60" r="3" fill="${p.a}"/>
          <path d="M92 96 Q116 108 142 96 L138 106 Q116 114 96 106 Z" fill="${p.ink}"/>
        `;
      }
      if (h.id === "bastion") {
        return `
          <path d="M88 106 Q84 56 116 44 Q148 56 144 106 Q132 114 116 110 Q100 114 88 106 Z" fill="url(#${u}armor)" stroke="${p.a}" stroke-opacity=".6" stroke-width="1.8"/>
          <rect x="97" y="74" width="38" height="16" rx="5" fill="${p.ink}"/>
          <rect x="102" y="79" width="12" height="5" rx="2.5" fill="${p.c}"/>
          <rect x="118" y="79" width="12" height="5" rx="2.5" fill="${p.c}"/>
          <rect x="112" y="88" width="8" height="20" rx="3" fill="${p.ink}" opacity=".85"/>
          <path d="M104 52 Q116 38 128 52 L124 62 L116 54 L108 62 Z" fill="${p.b}"/>
          <path d="M116 30 Q108 41 116 50 Q124 41 116 30 Z" fill="${p.c}"/>
          <circle cx="92" cy="94" r="2.5" fill="${p.a}"/>
          <circle cx="140" cy="94" r="2.5" fill="${p.a}"/>
        `;
      }
      if (h.id === "lumen") {
        return `
          <circle cx="116" cy="62" r="44" fill="none" stroke="${p.c}" stroke-width="2.6" opacity=".6"/>
          <circle cx="116" cy="62" r="36" fill="none" stroke="${p.a}" stroke-width="1.2" opacity=".5" stroke-dasharray="4 6"/>
          <path d="M82 106 Q76 58 116 38 Q156 58 150 106 Q134 98 116 98 Q98 98 82 106 Z" fill="url(#${u}armor)" stroke="${p.a}" stroke-opacity=".55" stroke-width="1.6"/>
          <path d="M95 102 Q92 70 116 54 Q140 70 137 102 Q126 97 116 97 Q106 97 95 102 Z" fill="${p.ink}"/>
          <path d="M102 82 Q108 76 116 82 Q124 76 130 82 L130 90 Q124 96 116 90 Q108 96 102 90 Z" fill="${p.c}" opacity=".92"/>
          <path d="M107 84 l5 -2 2 4 -5 2 z M125 82 l-5 2 2 4 5 -2 z" fill="#ffffff" opacity=".85"/>
          <path d="M116 14 l5 9 10 1 -8 7 2 10 -9 -6 -9 6 2 -10 -8 -7 10 -1 z" fill="${p.c}" opacity=".9"/>
          <path d="M88 100 Q74 126 66 156 Q84 148 96 118 Z" fill="url(#${u}cape)" opacity=".9"/>
        `;
      }
      if (h.id === "vex") {
        return `
          <path d="M86 106 Q82 58 118 40 Q152 58 144 108 Q128 114 112 104 Q98 112 86 106 Z" fill="url(#${u}armor)" stroke="${p.a}" stroke-opacity=".55" stroke-width="1.6"/>
          <path d="M95 86 Q116 72 137 86 L134 100 Q116 90 98 100 Z" fill="${p.ink}"/>
          <path d="M101 87 L122 81 L126 87 L105 94 Z" fill="${p.c}"/>
          <path d="M129 92 Q148 108 152 136 L138 130 Q132 114 122 104 Z" fill="url(#${u}cape)"/>
          <path d="M98 58 L116 40 L134 58 L129 68 L116 58 L103 68 Z" fill="${p.b}"/>
          <circle cx="116" cy="58" r="3.5" fill="${p.c}"/>
          <path d="M88 96 L74 84 L82 104 Z" fill="${p.b}"/>
        `;
      }
      return `
        <path d="M94 102 Q90 62 116 50 Q142 62 138 102 Q127 108 116 100 Q105 108 94 102 Z" fill="url(#${u}armor)" stroke="${p.a}" stroke-opacity=".55" stroke-width="1.4"/>
        <path d="M101 88 Q116 80 131 88 L129 98 Q116 108 103 98 Z" fill="${p.ink}"/>
        <path d="M102 77 Q116 68 132 77 L130 87 Q116 79 104 87 Z" fill="${p.a}"/>
        <path d="M106 80 Q116 74 126 80 L125 83 Q116 78 107 83 Z" fill="#ffffff" opacity=".9"/>
        <path d="M107 58 L90 30 L116 52 Z" fill="${p.a}"/>
        <path d="M125 58 L142 30 L116 52 Z" fill="${p.b}"/>
        <circle cx="116" cy="55" r="4.5" fill="${p.c}"/>
        <circle cx="116" cy="55" r="2" fill="#ffffff"/>
      `;
    })();

    const halo = armor >= 3 ? `
      <g opacity=".85">
        <path d="M72 92 A52 52 0 0 1 160 92" fill="none" stroke="${p.c}" stroke-width="3" stroke-linecap="round" stroke-dasharray="4 10"/>
        <circle cx="72" cy="92" r="4" fill="${p.c}"/>
        <circle cx="160" cy="92" r="4" fill="${p.c}"/>
      </g>` : "";
    const armorTrim = armor >= 2 ? `
      <path d="M84 124 L92 148 L90 170" fill="none" stroke="${p.a}" stroke-width="2.2" stroke-linecap="round" opacity=".85"/>
      <path d="M148 126 L140 150 L142 172" fill="none" stroke="${p.a}" stroke-width="2.2" stroke-linecap="round" opacity=".85"/>
    ` : armor >= 1 ? `<path d="M90 114 L98 138" fill="none" stroke="${p.a}" stroke-width="2" stroke-linecap="round" opacity=".8"/>` : "";
    const padSpike = armor >= 2 ? `
      <path d="M76 98 L62 82 L86 92 Z" fill="${p.a}"/>
      <path d="M156 100 L172 84 L148 94 Z" fill="${p.a}"/>
    ` : "";
    const swordGlow = sword >= 1 ? `opacity=".55" stroke="${p.a}" stroke-width="${bladeW + 9}" stroke-linecap="round"` : `opacity=".3" stroke="${p.a}" stroke-width="${bladeW + 6}" stroke-linecap="round"`;
    const swordRune = sword >= 2 ? `
      <circle cx="${16 + bladeLen * 0.45}" cy="0" r="3" fill="#ffffff" opacity=".9"/>
      <circle cx="${16 + bladeLen * 0.7}" cy="0" r="2.2" fill="#ffffff" opacity=".75"/>` : "";
    const swordAura = sword >= 3 ? `
      <path d="M10 ${-bladeW * 0.9} L${16 + bladeLen} -8 L${16 + bladeLen + 10} 0 L${16 + bladeLen} 8 L10 ${bladeW * 0.9} Z" fill="${p.c}" opacity=".22"/>` : "";
    const armorCore = armor >= 1 ? `<circle cx="116" cy="136" r="${coreR + 6}" fill="none" stroke="${p.c}" stroke-width="1.6"opacity=".75"/>` : "";
    const offhandMarkup = h.id === "bastion" ? `
      <g class="hero-weapon hero-shield" transform="translate(62 160) rotate(-8)">
        <path d="M-26 -42 L26 -42 L26 10 Q26 34 0 46 Q-26 34 -26 10 Z" fill="url(#${u}armor)" stroke="${p.a}" stroke-width="2.2"/>
        <path d="M-17 -32 L17 -32 L17 8 Q17 25 0 34 Q-17 25 -17 8 Z" fill="${p.ink}" opacity=".5" stroke="${p.c}" stroke-width="1.4"/>
        <path d="M0 -24 L7 -4 L0 22 L-7 -4 Z" fill="${p.c}"/>
        <circle cx="0" cy="-4" r="5" fill="#ffffff" opacity=".85"/>
      </g>` : "";

    const backLeg = `
      <g class="hero-leg back">
        <rect x="92" y="170" width="19" height="50" rx="9" fill="${p.ink}"/>
        <rect x="95" y="178" width="13" height="30" rx="6" fill="url(#${u}metal)"/>
        <path d="M86 220 L112 220 Q124 222 126 232 L126 240 L86 240 Z" fill="${p.dark}" stroke="${p.a}" stroke-opacity=".4" stroke-width="1.4"/>
        <rect x="88" y="234" width="38" height="5" rx="2.5" fill="${p.b}" opacity=".9"/>
        <circle cx="101" cy="196" r="6" fill="${p.b}" opacity=".9"/>
      </g>`;
    const frontLeg = `
      <g class="hero-leg front">
        <rect x="118" y="170" width="19" height="50" rx="9" fill="${p.ink}"/>
        <rect x="121" y="178" width="13" height="30" rx="6" fill="url(#${u}metal)"/>
        <path d="M114 220 L140 220 Q154 222 156 232 L156 240 L114 240 Z" fill="${p.dark}" stroke="${p.a}" stroke-opacity=".4" stroke-width="1.4"/>
        <rect x="116" y="234" width="40" height="5" rx="2.5" fill="${p.a}" opacity=".95"/>
        <circle cx="128" cy="196" r="6" fill="${p.a}" opacity=".9"/>
      </g>`;

    const weaponMarkup = (() => {
      if (h.weapon === "hammer") {
        const len = 64 + sword * 5;
        const headW = 30 + sword * 2;
        return `
          <g class="hero-weapon hero-weapon-hammer" transform="translate(160 148) rotate(-50)">
            ${sword >= 3 ? `<path d="M-14 0 L${len + 34} 0" stroke="${p.c}" stroke-width="22" stroke-linecap="round" opacity=".22"/>` : ""}
            <path d="M-30 0 L${len + 4} 0" stroke="${p.ink}" stroke-width="10" stroke-linecap="round"/>
            <path d="M-30 0 L${len + 4} 0" stroke="${p.a}" stroke-width="2.6" stroke-linecap="round" opacity=".85"/>
            <rect x="-36" y="-7" width="20" height="14" rx="4" fill="${p.b}" stroke="${p.a}" stroke-width="1.4"/>
            <circle cx="0" cy="0" r="6" fill="${p.c}" opacity=".85"/>
            <g transform="translate(${len + 12} 0)">
              <rect x="${-headW / 2}" y="-32" width="${headW}" height="64" rx="8" fill="url(#${u}armor)" stroke="${p.a}" stroke-width="2.2"/>
              <rect x="${-headW / 2 - 8}" y="-25" width="10" height="50" rx="4" fill="url(#${u}blade)" stroke="${p.a}" stroke-width="1.4"/>
              <rect x="${headW / 2 - 2}" y="-25" width="10" height="50" rx="4" fill="url(#${u}blade)" stroke="${p.a}" stroke-width="1.4"/>
              <path d="M0 -21 L8 -5 L0 23 L-8 -5 Z" fill="${p.c}" opacity=".92"/>
              <circle cx="0" cy="-4" r="4.5" fill="#ffffff" opacity=".9"/>
              ${sword >= 1 ? `<path d="M-12 -14 L12 -14 M-12 14 L12 14" stroke="${p.c}" stroke-width="2" opacity=".8"/>` : ""}
              ${sword >= 2 ? `<circle cx="0" cy="-4" r="12" fill="none" stroke="${p.c}" stroke-width="1.6" opacity=".7"/>` : ""}
              ${sword >= 3 ? `<path d="M${-headW / 2 - 18} -32 Q0 -48 ${headW / 2 + 18} -32" fill="none" stroke="${p.c}" stroke-width="3" opacity=".7"/>` : ""}
            </g>
          </g>`;
      }
      if (h.weapon === "tome") {
        const lift = 4 + sword * 2;
        return `
          <g class="hero-weapon hero-weapon-tome" transform="translate(166 ${132 - lift}) rotate(-10)">
            ${sword >= 3 ? `<circle cx="0" cy="6" r="58" fill="${p.c}" opacity=".16"/>` : ""}
            <circle cx="0" cy="6" r="${34 + sword * 2}" fill="none" stroke="${p.c}" stroke-width="1.6" opacity=".5" stroke-dasharray="5 7"/>
            <path d="M-36 0 Q-18 -12 0 -2 Q18 -12 36 0 L36 40 Q18 30 0 40 Q-18 30 -36 40 Z" fill="url(#${u}blade)" stroke="${p.a}" stroke-width="2"/>
            <path d="M-29 5 Q-15 -3 -3 4 L-3 33 Q-15 26 -29 34 Z" fill="#fff8e8" opacity=".92"/>
            <path d="M29 5 Q15 -3 3 4 L3 33 Q15 26 29 34 Z" fill="#fff8e8" opacity=".92"/>
            <path d="M-22 12 Q-13 8 -6 12 M-22 19 Q-13 15 -6 19 M-22 26 Q-13 22 -6 26" fill="none" stroke="${p.b}" stroke-width="1.6" stroke-linecap="round" opacity=".7"/>
            <path d="M22 12 Q13 8 6 12 M22 19 Q13 15 6 19 M22 26 Q13 22 6 26" fill="none" stroke="${p.b}" stroke-width="1.6" stroke-linecap="round" opacity=".7"/>
            <path d="M0 -2 L0 40" stroke="${p.a}" stroke-width="2.4" stroke-linecap="round"/>
            <path d="M0 9 l4 7 8 1 -6 5 2 8 -8 -4 -8 4 2 -8 -6 -5 8 -1 z" fill="${p.c}"/>
            ${sword >= 1 ? `<path d="M-44 -18 L-30 -10 M44 -18 L30 -10 M-34 46 L-20 38 M34 46 L20 38" stroke="${p.c}" stroke-width="2" stroke-linecap="round" opacity=".75"/>` : ""}
            ${sword >= 2 ? `<circle cx="44" cy="-14" r="5" fill="${p.c}" opacity=".85"/><circle cx="-44" cy="48" r="4" fill="${p.a}" opacity=".8"/>` : ""}
            ${sword >= 3 ? `<path d="M0 -22 l6 11 12 2 -9 8 3 12 -12 -7 -12 7 3 -12 -9 -8 12 -2 z" fill="${p.c}" opacity=".65"/>` : ""}
          </g>`;
      }
      if (h.weapon === "daggers") {
        const len = 54 + sword * 5;
        const dagger = `<g>
          <rect x="-24" y="-4" width="22" height="8" rx="4" fill="${p.ink}" stroke="${p.b}" stroke-width="1.2"/>
          <circle cx="-25" cy="0" r="4.5" fill="${p.b}"/>
          <path d="M-4 -9 Q8 -12 12 -2 L12 2 Q8 12 -4 9 Z" fill="${p.b}" stroke="${p.a}" stroke-width="1.2"/>
          <path d="M12 -2 Q${len * 0.55} -14 ${len + 8} 0 Q${len * 0.55} 5 12 2 Z" fill="url(#${u}blade)" stroke="#ffffff" stroke-opacity=".75" stroke-width="1"/>
          <path d="M20 -2 Q${len * 0.55} -7 ${len - 4} -1" fill="none" stroke="#ffffff" stroke-opacity=".65" stroke-width="1.3" stroke-linecap="round"/>
          ${sword >= 1 ? `<path d="M22 3 Q${len * 0.55} 6 ${len - 6} 1" fill="none" stroke="${p.c}" stroke-width="2" opacity=".8"/>` : ""}
          ${sword >= 2 ? `<circle cx="${18 + len * 0.52}" cy="-3" r="3" fill="#ffffff" opacity=".9"/>` : ""}
        </g>`;
        return `
          <g class="hero-weapon hero-weapon-daggers" transform="translate(160 148) rotate(-50)">
            ${sword >= 3 ? `<path d="M-8 0 L${len + 20} 0" stroke="${p.c}" stroke-width="18" stroke-linecap="round" opacity=".22"/>` : ""}
            <g transform="rotate(28) translate(2 8) scale(.86)" opacity=".9">${dagger}</g>
            <g transform="rotate(-24)">${dagger}</g>
          </g>`;
      }
      if (h.weapon === "staff") {
        const len = 74 + sword * 6;
        const orbR = 12 + sword * 2.2;
        const tipX = len + 2;
        return `
          <g class="hero-weapon hero-weapon-staff" transform="translate(160 148) rotate(-50)">
            ${sword >= 3 ? `<path d="M-14 0 L${tipX + 18} 0" stroke="${p.c}" stroke-width="20" stroke-linecap="round" opacity=".22"/>` : ""}
            <path d="M-26 0 L${len} 0" stroke="${p.ink}" stroke-width="7" stroke-linecap="round"/>
            <path d="M-26 0 L${len} 0" stroke="${p.a}" stroke-width="2.2" stroke-linecap="round" opacity=".85"/>
            <rect x="-32" y="-5.5" width="18" height="11" rx="3" fill="${p.b}" stroke="${p.a}" stroke-width="1.4"/>
            <circle cx="0" cy="0" r="5" fill="${p.c}" opacity=".8"/>
            <path d="M${len - 10} -10 L${len + 2} 0 L${len - 10} 10 L${len - 20} 0 Z" fill="${p.a}" stroke="#ffffff" stroke-opacity=".7" stroke-width="1"/>
            <circle cx="${tipX + 2}" cy="0" r="${orbR + 8}" fill="${p.c}" opacity=".22"/>
            <circle cx="${tipX + 2}" cy="0" r="${orbR}" fill="url(#${u}core)"/>
            <circle cx="${tipX + 2}" cy="0" r="${Math.max(3, orbR - 5)}" fill="#ffffff" opacity=".9"/>
            ${sword >= 1 ? `<circle cx="${tipX + 2}" cy="0" r="${orbR + 7}" fill="none" stroke="${p.c}" stroke-width="2" opacity=".75" stroke-dasharray="5 7"/>` : ""}
            ${sword >= 2 ? `<path d="M${tipX + 2} ${-orbR - 17} l4 10 10 4 -10 4 -4 10 -4 -10 -10 -4 10 -4 z" fill="${p.c}" opacity=".88"/>` : ""}
          </g>`;
      }
      if (h.weapon === "bow") {
        const arrowLen = 78 + sword * 6;
        return `
          <g class="hero-weapon hero-weapon-bow" transform="translate(160 148) rotate(-50)">
            ${sword >= 3 ? `<path d="M0 0 L${arrowLen + 22} 0" stroke="${p.c}" stroke-width="18" stroke-linecap="round" opacity=".22"/>` : ""}
            <path d="M2 -54 Q40 0 2 54" fill="none" stroke="url(#${u}blade)" stroke-width="9" stroke-linecap="round"/>
            <path d="M2 -54 Q40 0 2 54" fill="none" stroke="${p.a}" stroke-width="2.2" stroke-linecap="round" opacity=".9"/>
            <path d="M2 -54 L-5 0 L2 54" fill="none" stroke="#ffffff" stroke-width="1.5" opacity=".8"/>
            <path d="M-5 0 L${arrowLen} 0" stroke="${p.a}" stroke-width="4" stroke-linecap="round"/>
            <path d="M${arrowLen + 10} 0 l-15 -8 v16 z" fill="#ffffff"/>
            <path d="M-5 0 l13 -6 M-5 0 l13 6" stroke="${p.c}" stroke-width="3" stroke-linecap="round"/>
            <circle cx="34" cy="0" r="${7 + sword}" fill="${p.c}" opacity=".3"/>
            ${sword >= 1 ? `<path d="M${arrowLen - 22} 0 L${arrowLen + 12} 0" stroke="${p.c}" stroke-width="3" opacity=".82" stroke-linecap="round"/>` : ""}
            ${sword >= 2 ? `<path d="M8 -5 Q28 0 8 5" fill="none" stroke="${p.c}" stroke-width="2" opacity=".8"/>` : ""}
          </g>`;
      }
      return `
        <g class="hero-weapon hero-weapon-sword" transform="translate(160 148) rotate(-50)">
          ${swordAura}
          <rect x="-19" y="-4.5" width="27" height="9" rx="4.5" fill="${p.ink}" stroke="${p.b}" stroke-width="1.4"/>
          <circle cx="-21" cy="0" r="5.5" fill="${p.b}"/>
          <circle cx="-21" cy="0" r="2.2" fill="${p.a}"/>
          <rect x="7" y="${-13 - sword}" width="6.5" height="${26 + sword * 2}" rx="3" fill="${p.b}" stroke="${p.a}" stroke-width="1.5"/>
          <path d="M13 0 L${16 + bladeLen} 0" ${swordGlow} fill="none"/>
          <path d="M14 ${-bladeW / 2} L${14 + bladeLen} ${-bladeW * 0.28} L${14 + bladeLen + 13} 0 L${14 + bladeLen} ${bladeW * 0.28} L14 ${bladeW / 2} Z" fill="url(#${u}blade)" stroke="#ffffff" stroke-opacity=".75" stroke-width="1"/>
          <path d="M20 ${-bladeW * 0.18} L${12 + bladeLen} ${-bladeW * 0.08}" fill="none" stroke="#ffffff" stroke-opacity=".7" stroke-width="1.5" stroke-linecap="round"/>
          ${swordRune}
          ${sword >= 2 ? `<path d="M32 -4 L${18 + bladeLen * .8} -4" fill="none" stroke="${p.c}" stroke-width="2" stroke-linecap="round" opacity=".85"/>` : ""}
        </g>`;
    })();

    return `<svg class="hero-svg hero-${h.id}" viewBox="0 0 220 260" role="img" aria-label="${h.name}, ${h.role}" focusable="false">
      <defs>
        <linearGradient id="${u}armor" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="${shade(p.b, 0.3)}"/><stop offset=".5" stop-color="${p.b}"/><stop offset="1" stop-color="${p.dark}"/>
        </linearGradient>
        <linearGradient id="${u}metal" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="${shade(p.ink, 0.22)}"/><stop offset="1" stop-color="${p.ink}"/>
        </linearGradient>
        <linearGradient id="${u}blade" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stop-color="#ffffff"/><stop offset=".45" stop-color="${p.a}"/><stop offset="1" stop-color="${p.b}"/>
        </linearGradient>
        <linearGradient id="${u}cape" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="${p.cape}"/><stop offset="1" stop-color="${p.ink}"/>
        </linearGradient>
        <radialGradient id="${u}core" cx=".5" cy=".5" r=".5">
          <stop offset="0" stop-color="#ffffff"/><stop offset=".45" stop-color="${p.a}"/><stop offset="1" stop-color="${p.b}"/>
        </radialGradient>
      </defs>
      <ellipse cx="118" cy="243" rx="58" ry="10" fill="#000" opacity=".35"/>
      <ellipse cx="118" cy="243" rx="42" ry="6" fill="${p.a}" opacity=".22"/>
      ${halo}
      <g class="hero-cape">
        <path d="M96 100 C68 116 46 160 36 218 C56 206 70 212 86 196 C98 182 104 148 110 110 Z" fill="url(#${u}cape)" stroke="${p.a}" stroke-opacity=".35" stroke-width="1.5"/>
        <path d="M88 118 C68 140 54 172 46 204" fill="none" stroke="${p.a}" stroke-width="2.2" opacity=".55" stroke-linecap="round"/>
        ${armor >= 1 ? `<path d="M78 134 C62 152 52 176 46 198" fill="none" stroke="${p.c}" stroke-width="1.6" opacity=".6" stroke-linecap="round" stroke-dasharray="5 7"/>` : ""}
      </g>
      ${backLeg}
      ${frontLeg}
      <g class="hero-torso">
        <path d="M84 104 Q116 90 148 104 L144 148 Q142 170 128 178 L104 178 Q90 170 88 148 Z" fill="url(#${u}metal)" stroke="${p.a}" stroke-opacity=".4" stroke-width="1.6"/>
        <path d="M90 110 Q116 98 142 110 L138 146 Q132 162 116 166 Q100 162 94 146 Z" fill="url(#${u}armor)" opacity=".92"/>
        <path d="M92 172 L140 172 L136 184 L96 184 Z" fill="${p.dark}"/>
        <rect x="106" y="170" width="20" height="13" rx="4" fill="${p.b}"/>
        <rect x="110" y="174" width="12" height="5" rx="2.5" fill="${p.a}"/>
        <circle cx="116" cy="136" r="${coreR + 4}" fill="${p.a}" opacity=".28"/>
        <circle cx="116" cy="136" r="${coreR}" fill="url(#${u}core)"/>
        <circle cx="116" cy="136" r="${Math.max(2, coreR - 4)}" fill="#ffffff" opacity=".9"/>
        ${armorCore}
        ${armorTrim}
      </g>
      <g class="hero-arm-back">
        <path d="M88 108 Q70 124 68 156 L80 160 Q84 134 98 118 Z" fill="${p.ink}"/>
        <circle cx="73" cy="160" r="8" fill="url(#${u}metal)" stroke="${p.a}" stroke-opacity=".5" stroke-width="1.4"/>
      </g>
      ${offhandMarkup}
      ${padSpike}
      <g class="hero-shoulders">
        <ellipse cx="84" cy="106" rx="${padR}" ry="${padR * 0.82}" fill="url(#${u}armor)" stroke="${p.a}" stroke-width="1.8"/>
        <ellipse cx="146" cy="108" rx="${padR}" ry="${padR * 0.82}" fill="url(#${u}armor)" stroke="${p.a}" stroke-width="1.8"/>
        <path d="M70 104 Q84 96 98 104" fill="none" stroke="${p.c}" stroke-width="2" opacity=".8" stroke-linecap="round"/>
        <path d="M132 106 Q146 98 160 106" fill="none" stroke="${p.c}" stroke-width="2" opacity=".8" stroke-linecap="round"/>
      </g>
      <g class="hero-head">
        <rect x="108" y="94" width="16" height="12" rx="5" fill="${p.ink}"/>
        ${helmet}
      </g>
      <g class="hero-arm-front">
        <path d="M142 112 Q160 122 164 144 L152 150 Q148 130 136 122 Z" fill="${p.ink}"/>
        <path d="M144 116 Q156 124 160 140" fill="none" stroke="${p.a}" stroke-width="2.4" stroke-linecap="round" opacity=".8"/>
        <circle cx="160" cy="148" r="9.5" fill="url(#${u}armor)" stroke="${p.a}" stroke-width="1.6"/>
      </g>
      ${weaponMarkup}
    </svg>`;
  }

  // ---------------------------------------------------------------- monsters
  function monsterDefs(u, p) {
    return `<defs>
      <linearGradient id="${u}body" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="${shade(p.a, 0.25)}"/><stop offset=".55" stop-color="${p.a}"/><stop offset="1" stop-color="${p.b}"/>
      </linearGradient>
      <linearGradient id="${u}dark" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="${shade(p.b, 0.12)}"/><stop offset="1" stop-color="${shade(p.b, -0.62)}"/>
      </linearGradient>
      <radialGradient id="${u}glow" cx=".5" cy=".5" r=".5">
        <stop offset="0" stop-color="#ffffff"/><stop offset=".35" stop-color="${p.glow}"/><stop offset="1" stop-color="${p.a}" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="${u}bodyLite" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="${p.a}"/><stop offset="1" stop-color="${p.b}"/>
      </linearGradient>
    </defs>`;
  }
  function eyes(u, p, x1, y1, x2, y2, r) {
    return `
      <ellipse cx="${x1}" cy="${y1}" rx="${r + 7}" ry="${r + 5}" fill="url(#${u}glow)" opacity=".8"/>
      <ellipse cx="${x2}" cy="${y2}" rx="${r + 7}" ry="${r + 5}" fill="url(#${u}glow)" opacity=".8"/>
      <ellipse cx="${x1}" cy="${y1}" rx="${r}" ry="${r * 1.18}" fill="${p.eye}"/>
      <ellipse cx="${x2}" cy="${y2}" rx="${r}" ry="${r * 1.18}" fill="${p.eye}"/>
      <circle cx="${x1 + r * 0.25}" cy="${y1 - r * 0.3}" r="${r * 0.38}" fill="${p.glow}"/>
      <circle cx="${x2 + r * 0.25}" cy="${y2 - r * 0.3}" r="${r * 0.38}" fill="${p.glow}"/>`;
  }
  const MONSTERS = {
    slime(u, p) {
      return `
        <ellipse cx="100" cy="172" rx="78" ry="13" fill="${p.a}" opacity=".25"/>
        <circle cx="34" cy="128" r="7" fill="${p.a}" opacity=".6"/>
        <circle cx="170" cy="98" r="5" fill="${p.glow}" opacity=".7"/>
        <circle cx="164" cy="144" r="4" fill="${p.a}" opacity=".65"/>
        <path d="M24 152 C14 112 46 74 100 70 C154 74 186 112 176 152 C170 182 136 186 100 182 C64 186 30 182 24 152 Z" fill="url(#${u}body)" stroke="${p.glow}" stroke-opacity=".55" stroke-width="2.5"/>
        <path d="M42 126 C46 96 72 82 100 82 C82 94 66 112 60 140 C52 142 44 136 42 126 Z" fill="#ffffff" opacity=".28"/>
        <path d="M40 166 C52 176 70 178 84 178 M120 178 C140 178 156 172 166 160" fill="none" stroke="${shade(p.b, -0.5)}" stroke-width="4" stroke-linecap="round" opacity=".5"/>
        ${eyes(u, p, 76, 118, 124, 118, 9)}
        <path d="M84 144 Q100 158 116 144" fill="none" stroke="${p.eye}" stroke-width="4.5" stroke-linecap="round"/>
        <circle cx="100" cy="150" r="5" fill="${p.eye}" opacity=".85"/>
        <circle cx="58" cy="148" r="6" fill="${p.glow}" opacity=".35"/>
        <circle cx="142" cy="148" r="6" fill="${p.glow}" opacity=".35"/>
      `;
    },
    drone(u, p) {
      return `
        <ellipse cx="100" cy="178" rx="62" ry="10" fill="${p.b}" opacity=".3"/>
        <ellipse cx="100" cy="112" rx="88" ry="26" fill="none" stroke="${p.glow}" stroke-width="3" opacity=".55" transform="rotate(-18 100 112)"/>
        <ellipse cx="100" cy="112" rx="88" ry="26" fill="none" stroke="${p.a}" stroke-width="1.4" opacity=".7" stroke-dasharray="10 14" transform="rotate(-18 100 112)"/>
        <path d="M42 92 L20 64 L34 104 Z" fill="url(#${u}dark)" stroke="${p.a}" stroke-opacity=".5" stroke-width="1.5"/>
        <path d="M158 92 L180 64 L166 104 Z" fill="url(#${u}dark)" stroke="${p.a}" stroke-opacity=".5" stroke-width="1.5"/>
        <path d="M64 142 Q70 172 100 180 Q130 172 136 142 Z" fill="url(#${u}dark)" opacity=".8"/>
        <path d="M78 166 Q86 182 100 186 Q114 182 122 166" fill="none" stroke="${p.glow}" stroke-width="5" stroke-linecap="round" opacity=".7"/>
        <circle cx="100" cy="108" r="56" fill="url(#${u}dark)" stroke="${p.a}" stroke-width="2.5"/>
        <circle cx="100" cy="108" r="50" fill="url(#${u}body)"/>
        <circle cx="100" cy="108" r="36" fill="${p.eye}"/>
        <circle cx="100" cy="108" r="30" fill="url(#${u}bodyLite)" opacity=".85"/>
        <ellipse cx="100" cy="108" rx="17" ry="22" fill="${p.eye}"/>
        <circle cx="94" cy="99" r="7" fill="#ffffff" opacity=".9"/>
        <circle cx="108" cy="117" r="3.5" fill="${p.glow}"/>
        <path d="M52 86 Q64 68 84 60" fill="none" stroke="#ffffff" stroke-width="4" stroke-linecap="round" opacity=".35"/>
        <rect x="14" y="128" width="14" height="14" rx="3" fill="${p.a}" opacity=".8" transform="rotate(18 21 135)"/>
        <rect x="170" y="120" width="12" height="12" rx="3" fill="${p.glow}" opacity=".8" transform="rotate(-14 176 126)"/>
        <rect x="30" y="150" width="9" height="9" rx="2" fill="${p.a}" opacity=".55" transform="rotate(32 34 154)"/>
      `;
    },
    mimic(u, p) {
      return `
        <ellipse cx="100" cy="178" rx="76" ry="12" fill="${p.b}" opacity=".32"/>
        <path d="M36 158 L164 158 L154 182 L46 182 Z" fill="url(#${u}dark)" stroke="${p.a}" stroke-opacity=".5" stroke-width="2"/>
        <rect x="48" y="164" width="18" height="12" rx="4" fill="${p.b}"/>
        <rect x="134" y="164" width="18" height="12" rx="4" fill="${p.b}"/>
        <path d="M28 88 Q34 60 100 58 Q166 60 172 88 L166 152 Q100 166 34 152 Z" fill="url(#${u}body)" stroke="${shade(p.b, -0.3)}" stroke-width="3"/>
        <path d="M34 96 L166 96" stroke="${shade(p.b, -0.45)}" stroke-width="5"/>
        <path d="M46 152 L46 100 M100 162 L100 100 M154 152 L154 100" stroke="${shade(p.b, -0.4)}" stroke-width="4" opacity=".55"/>
        <path d="M38 92 Q40 38 100 34 Q160 38 162 92 Z" fill="url(#${u}dark)" stroke="${shade(p.b, -0.35)}" stroke-width="3"/>
        <path d="M50 84 Q56 52 100 48 Q144 52 150 84 Z" fill="${p.eye}"/>
        <path d="M62 84 l10 -18 10 18 10 -18 10 18 10 -18 10 18 10 -18 6 18 Z" fill="#fff8e6" opacity=".92"/>
        <path d="M74 132 l11 -16 10 16 10 -16 10 16 10 -16 10 16 Z" fill="#fff8e6" opacity=".92"/>
        <path d="M88 122 Q100 128 112 122 Q124 150 100 156 Q76 150 88 122 Z" fill="#ff7d9b"/>
        <path d="M100 126 Q104 140 100 152" fill="none" stroke="#ff4f7d" stroke-width="2.5" stroke-linecap="round"/>
        ${eyes(u, p, 78, 68, 122, 68, 7)}
        <circle cx="100" cy="146" r="12" fill="${p.glow}" opacity=".22"/>
        <circle cx="24" cy="164" r="5" fill="${p.glow}" opacity=".85"/>
        <circle cx="180" cy="154" r="4" fill="${p.a}" opacity=".8"/>
        <circle cx="42" cy="60" r="4" fill="${p.glow}" opacity=".7"/>
        <circle cx="160" cy="52" r="3" fill="${p.a}" opacity=".75"/>
      `;
    },
    golem(u, p) {
      return `
        <ellipse cx="100" cy="180" rx="74" ry="11" fill="${p.b}" opacity=".32"/>
        <rect x="16" y="92" width="30" height="58" rx="10" fill="url(#${u}dark)" stroke="${p.a}" stroke-opacity=".45" stroke-width="2" transform="rotate(-10 31 121)"/>
        <rect x="154" y="92" width="30" height="58" rx="10" fill="url(#${u}dark)" stroke="${p.a}" stroke-opacity=".45" stroke-width="2" transform="rotate(10 169 121)"/>
        <circle cx="30" cy="156" r="21" fill="url(#${u}body)" stroke="${p.a}" stroke-width="2" opacity=".95"/>
        <circle cx="170" cy="156" r="21" fill="url(#${u}body)" stroke="${p.a}" stroke-width="2" opacity=".95"/>
        <path d="M50 78 L100 56 L150 78 L160 134 L140 166 L60 166 L40 134 Z" fill="url(#${u}body)" stroke="${p.glow}" stroke-opacity=".5" stroke-width="2.5"/>
        <path d="M58 84 L100 66 L142 84 L132 106 L100 94 L68 106 Z" fill="${shade(p.a, 0.28)}" opacity=".55"/>
        <path d="M74 92 L84 122 L72 146 M126 92 L116 122 L128 146 M100 96 L100 154" fill="none" stroke="${p.glow}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" opacity=".9"/>
        <path d="M76 128 h48" stroke="${p.eye}" stroke-width="2" opacity=".4"/>
        <rect x="78" y="50" width="44" height="34" rx="12" fill="url(#${u}dark)" stroke="${p.a}" stroke-width="2"/>
        <path d="M84 62 L112 62 L108 78 L88 78 Z" fill="${p.glow}" opacity=".24"/>
        ${eyes(u, p, 89, 68, 111, 68, 5)}
        <path d="M86 78 h28" stroke="${p.eye}" stroke-width="2.5" stroke-linecap="round" opacity=".6"/>
        <path d="M58 44 L70 62 L52 58 Z M142 44 L130 62 L148 58 Z M100 22 L110 42 L90 42 Z" fill="${p.a}" opacity=".75"/>
        <circle cx="60" cy="120" r="7" fill="${p.glow}" opacity=".35"/>
        <circle cx="140" cy="120" r="7" fill="${p.glow}" opacity=".35"/>
      `;
    },
    wraith(u, p) {
      return `
        <ellipse cx="100" cy="178" rx="52" ry="9" fill="${p.b}" opacity=".25"/>
        <circle cx="100" cy="100" r="76" fill="url(#${u}glow)" opacity=".2"/>
        <path d="M100 150 C68 150 42 176 26 190 C44 184 58 188 70 178 C60 172 66 156 82 148 Z" fill="${p.a}" opacity=".28"/>
        <path d="M100 150 C132 150 158 176 174 190 C156 184 142 188 130 178 C140 172 134 156 118 148 Z" fill="${p.a}" opacity=".28"/>
        <path d="M48 166 C48 116 68 40 100 38 C132 40 152 116 152 166 C140 154 130 170 120 158 C112 170 106 154 100 168 C94 154 88 170 80 158 C70 170 60 154 48 166 Z" fill="url(#${u}dark)" stroke="${p.glow}" stroke-opacity=".6" stroke-width="2.5"/>
        <path d="M100 38 C78 44 62 112 62 152 C74 142 84 154 92 144 C96 132 96 80 100 38 Z" fill="url(#${u}body)" opacity=".55"/>
        <path d="M66 96 C64 68 82 48 100 46 C118 48 136 68 134 96 C124 112 110 118 100 118 C90 118 76 112 66 96 Z" fill="${p.eye}"/>
        ${eyes(u, p, 86, 86, 114, 86, 8)}
        <path d="M88 104 Q100 112 112 104" fill="none" stroke="${p.eye}" stroke-width="3" opacity=".55" stroke-linecap="round"/>
        <path d="M70 66 Q52 82 44 110 M130 66 Q148 82 156 110" fill="none" stroke="${p.a}" stroke-width="3.5" stroke-linecap="round" opacity=".7"/>
        <circle cx="42" cy="114" r="7" fill="${p.glow}" opacity=".85"/>
        <circle cx="158" cy="114" r="7" fill="${p.glow}" opacity=".85"/>
        <path d="M100 14 l4 10 10 1 -8 7 2 10 -8 -5 -8 5 2 -10 -8 -7 10 -1 z" fill="${p.glow}" opacity=".8"/>
        <circle cx="44" cy="48" r="3" fill="${p.glow}" opacity=".7"/>
        <circle cx="164" cy="60" r="2.5" fill="${p.a}" opacity=".8"/>
      `;
    },
    imp(u, p) {
      return `
        <ellipse cx="100" cy="178" rx="56" ry="9" fill="${p.b}" opacity=".3"/>
        <path d="M58 98 C28 70 12 86 22 118 C30 132 48 130 62 118 Z" fill="url(#${u}dark)" stroke="${p.a}" stroke-opacity=".55" stroke-width="2"/>
        <path d="M142 98 C172 70 188 86 178 118 C170 132 152 130 138 118 Z" fill="url(#${u}dark)" stroke="${p.a}" stroke-opacity=".55" stroke-width="2"/>
        <path d="M30 108 C22 96 28 88 40 96 M170 108 C178 96 172 88 160 96" fill="none" stroke="${p.glow}" stroke-width="2.5" stroke-linecap="round" opacity=".75"/>
        <path d="M84 146 L76 172 L94 164 Z M116 146 L124 172 L106 164 Z" fill="url(#${u}dark)" stroke="${p.a}" stroke-opacity=".5" stroke-width="2"/>
        <path d="M80 104 Q100 84 120 104 L126 144 Q100 164 74 144 Z" fill="url(#${u}body)" stroke="${shade(p.b, -0.4)}" stroke-width="2.5"/>
        <path d="M80 112 Q66 120 60 138 L72 144 Q78 128 88 122 Z" fill="${p.ink}" opacity=".65"/>
        <path d="M120 112 Q134 120 140 138 L128 144 Q122 128 112 122 Z" fill="${p.ink}" opacity=".65"/>
        <path d="M56 38 L40 12 L70 30 Z M144 38 L160 12 L130 30 Z" fill="url(#${u}body)" stroke="${shade(p.b, -0.4)}" stroke-width="2"/>
        <path d="M60 88 C60 50 78 30 100 30 C122 30 140 50 140 88 C132 112 118 120 100 120 C82 120 68 112 60 88 Z" fill="url(#${u}body)" stroke="${shade(p.b, -0.45)}" stroke-width="2.5"/>
        <path d="M86 96 Q100 112 120 94 Q112 122 96 120 Q86 112 86 96 Z" fill="${p.eye}"/>
        <path d="M88 96 l8 8 6 -8 6 8 8 -8" fill="none" stroke="#fff6e0" stroke-width="3" stroke-linejoin="round"/>
        ${eyes(u, p, 82, 70, 118, 70, 7)}
        <path d="M98 118 C98 140 108 140 106 162 C120 154 122 134 114 122 Z" fill="${p.glow}" opacity=".75"/>
        <circle cx="100" cy="168" r="5" fill="${p.a}"/>
        <path d="M76 40 Q100 28 124 40" fill="none" stroke="${p.glow}" stroke-width="3" stroke-linecap="round" opacity=".6"/>
      `;
    },
    jelly(u, p) {
      return `
        <ellipse cx="100" cy="180" rx="56" ry="9" fill="${p.b}" opacity=".25"/>
        <path d="M76 118 C62 140 78 152 62 174 C80 168 86 152 86 136 C94 152 90 170 78 178 C98 170 100 148 96 128 Z" fill="${p.a}" opacity=".72"/>
        <path d="M104 128 C100 148 102 170 122 178 C110 170 106 152 114 136 C114 152 120 168 138 174 C122 152 138 140 124 118 Z" fill="${p.b}" opacity=".78"/>
        <path d="M130 124 C138 144 152 156 162 168 C158 148 150 134 142 124 Z" fill="${p.a}" opacity=".55"/>
        <path d="M46 106 C46 60 72 40 100 40 C128 40 154 60 154 106 C154 126 132 132 100 132 C68 132 46 126 46 106 Z" fill="url(#${u}body)" opacity=".86" stroke="${p.glow}" stroke-opacity=".7" stroke-width="2.5"/>
        <path d="M64 102 L82 58 L96 96 Z" fill="${p.glow}" opacity=".6"/>
        <path d="M86 112 L108 48 L126 110 Z" fill="${p.a}" opacity=".55"/>
        <path d="M118 106 L136 66 L146 102 Z" fill="${p.glow}" opacity=".55"/>
        <path d="M54 92 C62 68 80 54 100 50" fill="none" stroke="#ffffff" stroke-width="5" stroke-linecap="round" opacity=".35"/>
        <circle cx="100" cy="92" r="19" fill="url(#${u}glow)" opacity=".8"/>
        ${eyes(u, p, 88, 92, 112, 92, 6)}
        <path d="M92 108 Q100 114 108 108" fill="none" stroke="${p.eye}" stroke-width="3" stroke-linecap="round" opacity=".75"/>
        <circle cx="44" cy="56" r="4" fill="${p.glow}" opacity=".8"/>
        <circle cx="158" cy="70" r="5" fill="${p.a}" opacity=".8"/>
        <circle cx="152" cy="44" r="2.5" fill="${p.glow}" opacity=".9"/>
        <path d="M30 134 l4 8 8 4 -8 4 -4 8 -4 -8 -8 -4 8 -4 z" fill="${p.glow}" opacity=".6"/>
      `;
    },
    stalker(u, p) {
      return `
        <ellipse cx="100" cy="168" rx="78" ry="12" fill="${p.b}" opacity=".28"/>
        <path d="M148 132 C176 126 188 96 172 74 C178 96 168 114 144 118 Z" fill="url(#${u}body)" stroke="${p.glow}" stroke-opacity=".5" stroke-width="2"/>
        <path d="M166 84 l8 -16 4 18 14 -4 -11 14 z" fill="${p.glow}" opacity=".85"/>
        <path d="M34 136 C38 102 66 88 102 92 C128 94 150 108 164 134 C170 148 158 156 142 154 L132 168 L120 152 L88 152 L76 168 L64 152 C48 154 32 150 34 136 Z" fill="url(#${u}body)" stroke="${shade(p.b, -0.45)}" stroke-width="2.5"/>
        <path d="M46 124 C64 110 92 108 118 116 M58 140 C78 130 104 130 126 138" fill="none" stroke="${p.glow}" stroke-width="4" stroke-linecap="round" opacity=".75"/>
        <path d="M48 108 L38 72 L66 96 Z M86 98 L82 62 L104 92 Z" fill="url(#${u}body)" stroke="${shade(p.b, -0.35)}" stroke-width="2"/>
        <path d="M48 108 L42 82 L60 98 Z M86 98 L84 74 L98 94 Z" fill="${p.a}" opacity=".55"/>
        <path d="M36 132 C24 136 20 146 28 152 C40 152 46 144 44 136 Z" fill="${p.a}" opacity=".8"/>
        ${eyes(u, p, 56, 120, 82, 118, 6)}
        <path d="M48 134 L56 140 M62 132 L68 138 M40 128 L44 132" stroke="${p.glow}" stroke-width="2" stroke-linecap="round" opacity=".75"/>
        <path d="M92 146 L102 158 L112 146" fill="none" stroke="${shade(p.b, -0.55)}" stroke-width="3" stroke-linecap="round"/>
        <circle cx="150" cy="70" r="4" fill="${p.glow}" opacity=".8"/>
        <circle cx="26" cy="96" r="3" fill="${p.a}" opacity=".7"/>
      `;
    },
    dragon(u, p) {
      return `
        <ellipse cx="104" cy="180" rx="84" ry="12" fill="${p.b}" opacity=".3"/>
        <path d="M150 120 C178 66 202 52 190 30 C170 40 160 52 150 74 C144 50 126 36 110 28 C120 52 122 78 128 100 Z" fill="url(#${u}dark)" stroke="${p.a}" stroke-opacity=".6" stroke-width="2"/>
        <path d="M168 60 L184 44 L172 32 M142 70 L156 54 L142 42" fill="none" stroke="${p.glow}" stroke-width="3" stroke-linecap="round" opacity=".75"/>
        <path d="M122 170 C114 138 128 112 150 96 C166 84 168 64 156 52 C140 40 112 44 96 62 C82 78 78 100 88 122 C76 122 62 128 54 142 C74 142 92 136 104 146 C116 156 114 168 122 170 Z" fill="url(#${u}body)" stroke="${shade(p.b, -0.4)}" stroke-width="2.5"/>
        <path d="M158 50 C160 28 148 14 136 10 C140 26 132 34 118 36 C108 42 100 50 96 62 C116 54 140 54 158 50 Z" fill="url(#${u}dark)" stroke="${p.a}" stroke-opacity=".5" stroke-width="2"/>
        <path d="M136 10 L128 -2 L122 20 Z M154 30 L170 22 L160 44 Z" fill="${p.glow}" opacity=".85"/>
        <path d="M54 142 C80 142 98 132 112 120 C104 142 82 156 56 156 Z" fill="${p.eye}"/>
        <path d="M92 96 C98 80 120 74 138 82 C126 86 114 90 104 100 Z" fill="url(#${u}dark)"/>
        <path d="M62 142 L70 130 L76 142 L84 130 L90 140 L98 128 L104 136" fill="none" stroke="#fff4fb" stroke-width="3.5" stroke-linejoin="round"/>
        ${eyes(u, p, 104, 82, 126, 74, 7)}
        <path d="M108 98 C118 94 130 96 136 104 C126 104 116 106 108 112 Z" fill="${p.glow}" opacity=".7"/>
        <path d="M116 108 C112 130 122 148 140 158" fill="none" stroke="${p.glow}" stroke-width="4" stroke-linecap="round" opacity=".55"/>
        <circle cx="160" cy="100" r="7" fill="${p.glow}" opacity=".45"/>
        <rect x="150" y="120" width="10" height="10" fill="${p.a}" opacity=".55"/>
        <rect x="36" y="86" width="8" height="8" fill="${p.glow}" opacity=".5"/>
        <rect x="24" y="110" width="6" height="6" fill="${p.a}" opacity=".45"/>
        <path d="M78 78 l10 -8 4 12 -10 2 z" fill="${p.b}" opacity=".8"/>
      `;
    },
    serpent(u, p) {
      return `
        <ellipse cx="100" cy="182" rx="82" ry="11" fill="${p.b}" opacity=".28"/>
        <path d="M28 162 C34 128 78 120 112 138 C136 150 158 150 174 134 C180 152 162 172 128 172 C92 172 64 156 52 172 C42 180 28 174 28 162 Z" fill="url(#${u}body)" stroke="${shade(p.b, -0.4)}" stroke-width="2.5"/>
        <path d="M60 148 C86 152 124 166 158 150" fill="none" stroke="${p.glow}" stroke-width="4" stroke-linecap="round" opacity=".7"/>
        <path d="M92 120 C112 92 128 72 120 48 C114 30 92 24 74 36 C58 46 52 66 62 82 C74 98 78 114 70 132 Z" fill="url(#${u}body)" stroke="${shade(p.b, -0.4)}" stroke-width="2.5"/>
        <path d="M74 132 C82 112 86 96 76 80 C64 64 68 46 86 38 C104 30 122 40 126 58 C106 50 88 58 84 76 C82 90 96 108 88 132 Z" fill="${shade(p.a, 0.25)}" opacity=".55"/>
        <path d="M48 72 C32 56 20 60 18 78 C30 72 38 78 48 86 Z M100 38 C104 18 122 12 134 24 C124 24 116 34 112 46 Z" fill="url(#${u}dark)" stroke="${p.a}" stroke-opacity=".5" stroke-width="1.8"/>
        <path d="M26 80 C40 78 52 88 66 98 C46 108 28 104 18 92 Z" fill="${p.eye}"/>
        <path d="M28 88 L36 96 L42 86 L50 96 L56 88 L64 98" fill="none" stroke="#eafffb" stroke-width="3" stroke-linejoin="round"/>
        <path d="M56 104 C64 118 80 122 92 116 C82 112 74 104 68 96 Z" fill="${p.eye}"/>
        <path d="M58 106 L64 116 L70 108 L76 116 L82 112" fill="none" stroke="#eafffb" stroke-width="3" stroke-linejoin="round"/>
        ${eyes(u, p, 68, 58, 90, 52, 6)}
        <path d="M84 108 C104 100 122 112 134 128 M102 84 C118 88 130 98 138 112 M116 64 C128 72 138 82 144 94" fill="none" stroke="${p.glow}" stroke-width="4" stroke-linecap="round" opacity=".65"/>
        <circle cx="126" cy="48" r="12" fill="url(#${u}glow)" opacity=".75"/>
        <circle cx="126" cy="48" r="5" fill="#ffffff" opacity=".85"/>
        <path d="M150 34 A26 26 0 0 1 172 62 M142 22 A40 40 0 0 1 180 58" fill="none" stroke="${p.a}" stroke-width="3" stroke-linecap="round" opacity=".5"/>
        <path d="M156 118 C164 128 172 132 184 130 C176 140 160 140 150 132 Z" fill="${p.a}" opacity=".7"/>
      `;
    },
    emperor(u, p) {
      return `
        <ellipse cx="100" cy="184" rx="74" ry="11" fill="${p.b}" opacity=".3"/>
        <circle cx="100" cy="92" r="80" fill="url(#${u}glow)" opacity=".2"/>
        <path d="M58 128 C46 146 40 170 32 186 C50 178 60 184 72 172 C84 184 94 174 100 186 C106 174 116 184 128 172 C140 184 150 178 168 186 C160 170 154 146 142 128 Z" fill="url(#${u}dark)" stroke="${p.a}" stroke-opacity=".45" stroke-width="2"/>
        <path d="M60 114 C58 74 76 48 100 44 C124 48 142 74 140 114 L142 142 C116 156 84 156 58 142 Z" fill="url(#${u}body)" stroke="${shade(p.b, -0.4)}" stroke-width="2.5"/>
        <path d="M62 108 C52 88 40 76 26 78 C36 92 38 104 34 122 L52 130 C54 122 56 114 62 108 Z M138 108 C148 88 160 76 174 78 C164 92 162 104 166 122 L148 130 C146 122 144 114 138 108 Z" fill="url(#${u}dark)" stroke="${p.a}" stroke-opacity=".6" stroke-width="2"/>
        <path d="M26 78 L16 64 L36 72 Z M174 78 L184 64 L164 72 Z" fill="${p.glow}" opacity=".85"/>
        <path d="M84 112 L100 80 L116 112 L124 144 L100 154 L76 144 Z" fill="url(#${u}dark)" opacity=".55"/>
        <path d="M100 100 l9 16 -9 16 -9 -16 z" fill="${p.glow}"/>
        <path d="M100 104 l4 12 -4 12 -4 -12 z" fill="#ffffff" opacity=".85"/>
        <path d="M54 138 C72 148 88 152 100 152 C112 152 128 148 146 138" fill="none" stroke="${p.glow}" stroke-width="3.5" stroke-linecap="round" opacity=".8"/>
        <path d="M78 54 C80 28 90 14 100 6 C110 14 120 28 122 54 C110 46 90 46 78 54 Z" fill="url(#${u}dark)" stroke="${p.a}" stroke-opacity=".6" stroke-width="2"/>
        <path d="M78 40 L64 18 L86 32 L100 4 L114 32 L136 18 L122 40 Z" fill="${p.glow}" stroke="${p.eye}" stroke-opacity=".4" stroke-width="1.5"/>
        <ellipse cx="100" cy="72" rx="24" ry="26" fill="${p.eye}"/>
        <path d="M82 60 Q100 52 118 60 L116 74 Q100 66 84 74 Z" fill="${p.glow}" opacity=".9"/>
        ${eyes(u, p, 91, 70, 109, 70, 4.5)}
        <path d="M90 88 Q100 94 110 88" fill="none" stroke="${p.glow}" stroke-width="2.5" stroke-linecap="round" opacity=".75"/>
        <circle cx="40" cy="150" r="13" fill="url(#${u}dark)" stroke="${p.a}" stroke-width="2"/>
        <circle cx="160" cy="150" r="13" fill="url(#${u}dark)" stroke="${p.a}" stroke-width="2"/>
        <circle cx="40" cy="132" r="10" fill="url(#${u}body)" stroke="${p.glow}" stroke-width="1.8"/>
        <circle cx="160" cy="132" r="10" fill="url(#${u}body)" stroke="${p.glow}" stroke-width="1.8"/>
        <circle cx="40" cy="132" r="4" fill="#ffffff" opacity=".85"/>
        <circle cx="160" cy="132" r="4" fill="#ffffff" opacity=".85"/>
        <path d="M26 112 l5 -9 6 9 -6 8 z M168 112 l-5 -9 -6 9 6 8 z" fill="${p.a}" opacity=".8"/>
        <circle cx="100" cy="24" r="22" fill="url(#${u}glow)" opacity=".55"/>
        <rect x="22" y="44" width="9" height="9" fill="${p.glow}" opacity=".5"/>
        <rect x="170" y="30" width="7" height="7" fill="${p.a}" opacity=".55"/>
        <rect x="176" y="92" width="6" height="6" fill="${p.glow}" opacity=".45"/>
      `;
    }
  };

  function monsterSVG(type, palette, opts) {
    const p = palette || { a: "#63f6ff", b: "#3a6bff", glow: "#b8fdff", eye: "#061026" };
    const u = "m" + (++uid) + "_";
    const fn = MONSTERS[type] || MONSTERS.slime;
    const boss = opts && opts.boss;
    return `<svg class="monster-svg monster-${type}${boss ? " is-boss" : ""}" viewBox="0 0 200 200" role="img" aria-label="${(opts && opts.label) || "Monster"}" focusable="false">
      ${monsterDefs(u, p)}
      ${fn(u, p)}
    </svg>`;
  }

  const ICONS = {
    heart: `<path d="M12 21.2c-1.3-.9-8.8-6-8.8-11.6C3.2 6.5 5.6 4 8.7 4c1.6 0 2.7.9 3.3 1.9C12.6 4.9 13.7 4 15.3 4c3.1 0 5.5 2.5 5.5 5.6 0 5.6-7.5 10.7-8.8 11.6z"/>`,
    sword: `<path d="M20.5 3.5l-1.2 4.3-8.9 8.9-2.4-2.4 8.9-8.9 3.6-1.9zM6.6 15.9l1.5 1.5-2.8 2.8 2.4 2.4-1.4 1.4-3.8-3.8 4.1-4.3z"/><path d="M4.4 13.8l5.8 5.8-1.5 1.5-5.8-5.8z" opacity=".7"/>`,
    shield: `<path d="M12 2.2l8 2.9v6.1c0 5-3.3 8.6-8 10.7-4.7-2.1-8-5.7-8-10.7V5.1z"/><path d="M12 5.2l5 1.8v4.2c0 3.3-2 5.9-5 7.5-3-1.6-5-4.2-5-7.5V7z" fill="#0a0c22" opacity=".45"/>`,
    star: `<path d="M12 2.4l2.9 6 6.7.9-4.9 4.7 1.2 6.6L12 17.5l-5.9 3.1 1.2-6.6L2.4 9.3l6.7-.9z"/>`,
    lock: `<rect x="5" y="10" width="14" height="10" rx="2.5"/><path d="M8 10V7.5a4 4 0 0 1 8 0V10" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>`,
    crown: `<path d="M3 18h18l-1.6-10-4.4 4-3-6-3 6-4.4-4z"/><rect x="4" y="19" width="16" height="2" rx="1"/>`,
    bolt: `<path d="M13.5 2L4 13.5h5.5L8.5 22 20 9.5h-6z"/>`,
    book: `<path d="M4 4.5h6.5c1 0 1.5.5 1.5 1.5v13c0-1-.5-1.5-1.5-1.5H4zM20 4.5h-6.5c-1 0-1.5.5-1.5 1.5v13c0-1 .5-1.5 1.5-1.5H20z"/>`,
    trophy: `<path d="M7 4h10v3h3v2c0 2.5-2 4.2-4.2 4.5A5.5 5.5 0 0 1 13 16v2h3v2H8v-2h3v-2a5.5 5.5 0 0 1-2.8-2.5C6 13.2 4 11.5 4 9V7h3z"/>`
  };
  function icon(name, cls) {
    return `<svg class="ico ico-${name}${cls ? " " + cls : ""}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false">${ICONS[name] || ""}</svg>`;
  }

  window.SLOVO_ART = { HEROES, heroById, heroSVG, monsterSVG, icon };
})();
