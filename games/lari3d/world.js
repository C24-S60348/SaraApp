// Lari Lari 3D — world.js
// Procedural world: GLSL sky/water/lighting, generated wood texture, streamed
// boardwalk chunks, GPU-instanced props, rickety procedural runners and ten
// code-built obstacle models. Nothing here loads an external asset.
(function () {
  "use strict";
  const L = window.LARI3D;
  const E = L.Engine;
  const { M4, V3, clamp, lerp, mulberry32, hashStr, pushTRS, pushInstance } = E;

  const DECK_Y = 0.72, DECK_HW = 3.7, CHUNK = 20, STEP = 10, GOAL = 10, LANE_X = 1.18;
  const SUN_DIR = V3.norm([-0.34, 0.14, 0.93]);
  const SUN_COLOR = [1.55, 0.88, 0.5];
  const SKY_COLOR = [0.28, 0.38, 0.62];
  const GROUND_COLOR = [0.36, 0.23, 0.16];
  const FOG_COLOR = [0.84, 0.47, 0.31];
  const GLSL_DEFS = "#version 300 es\nprecision highp float;\nprecision highp int;\n";

  // ===========================================================================
  // Shaders
  // ===========================================================================
  const SKY_VS = GLSL_DEFS + `
  uniform mat4 uInvViewProj; uniform vec3 uCamPos;
  out vec3 vDir;
  void main() {
    vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
    vec4 farP = uInvViewProj * vec4(p * 2.0 - 1.0, 1.0, 1.0);
    vDir = farP.xyz / farP.w - uCamPos;
    gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
  }`;
  const SKY_FS = GLSL_DEFS + `
  in vec3 vDir; out vec4 outColor;
  uniform float uTime; uniform vec3 uSunDir; uniform float uFogDensity;
  float hash21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash21(i), hash21(i + vec2(1, 0)), f.x), mix(hash21(i + vec2(0, 1)), hash21(i + vec2(1, 1)), f.x), f.y);
  }
  float fbm(vec2 p) {
    float v = 0.0, a = 0.55;
    for (int i = 0; i < 5; i++) { v += a * noise(p); p = p * 2.03 + vec2(11.7, 5.1); a *= 0.5; }
    return v;
  }
  void main() {
    vec3 dir = normalize(vDir);
    float h = dir.y;
    vec3 zenith = vec3(0.035, 0.085, 0.25);
    vec3 mid = vec3(0.24, 0.26, 0.52);
    vec3 horizon = vec3(1.0, 0.42, 0.2);
    vec3 col = mix(horizon, mid, smoothstep(0.0, 0.22, h));
    col = mix(col, zenith, smoothstep(0.14, 0.72, h));
    if (h < 0.0) col = mix(horizon, vec3(0.12, 0.11, 0.2), smoothstep(0.0, -0.35, h));
    // warm wash opposite the sun near the horizon
    float az = max(dot(normalize(vec3(dir.x, 0.0, dir.z)), normalize(vec3(-0.75, 0.0, 0.45))), 0.0);
    col += vec3(0.32, 0.1, 0.15) * az * exp(-abs(h) * 9.0);
    float sd = max(dot(dir, uSunDir), 0.0);
    col += vec3(1.0, 0.4, 0.16) * pow(sd, 9.0) * 0.6;
    col += vec3(1.0, 0.58, 0.28) * pow(sd, 80.0) * 1.05;
    col += vec3(8.5, 4.2, 1.6) * smoothstep(0.99910, 0.99962, sd);
    // procedural drifting clouds on a virtual plane
    if (h > 0.012) {
      vec2 cp = dir.xz / (h + 0.14);
      cp = cp * vec2(1.15, 0.9) + vec2(uTime * 0.008, 0.0);
      float n = fbm(cp * 1.35 + vec2(0.0, 2.0));
      float n2 = fbm(cp * 2.9 - vec2(uTime * 0.004, 0.0));
      float mask = smoothstep(0.52, 0.74, n + n2 * 0.22);
      float thick = smoothstep(0.58, 0.92, n * 0.7 + n2 * 0.45);
      float sunSide = pow(max(dot(dir, uSunDir), 0.0), 4.0);
      vec3 lit = mix(vec3(0.82, 0.4, 0.34), vec3(1.5, 0.76, 0.44), sunSide);
      vec3 shade = mix(vec3(0.15, 0.14, 0.31), vec3(0.4, 0.24, 0.36), sunSide);
      vec3 cloud = mix(lit, shade, thick * 0.8);
      cloud += vec3(1.4, 0.6, 0.25) * pow(sd, 8.0) * 0.5 * (1.0 - thick);
      float fade = smoothstep(0.012, 0.12, h);
      col = mix(col, cloud, mask * fade * 0.88);
    }
    // subtle band of haze to hide the horizon seam
    col = mix(col, vec3(0.92, 0.45, 0.26), exp(-abs(h) * 22.0) * 0.3);
    outColor = vec4(max(col, vec3(0.0)), 1.0);
  }`;

  const STATIC_VS = GLSL_DEFS + `
  layout(location=0) in vec3 aPos;
  layout(location=1) in vec3 aNormal;
  layout(location=2) in vec3 aColor;
  layout(location=3) in vec2 aUv;
  layout(location=4) in float aWind;
  layout(location=5) in vec3 aBake;
  uniform mat4 uViewProj; uniform float uTime;
  out vec3 vWorldPos; out vec3 vNormal; out vec3 vColor; out vec2 vUv; out vec3 vBake;
  void main() {
    vec3 p = aPos;
    if (aWind > 0.001) {
      float ph = p.z * 0.22 + p.x * 0.35 + p.y * 0.1;
      p.x += sin(uTime * 1.65 + ph) * aWind * 0.22;
      p.y += cos(uTime * 1.3 + ph * 1.3) * aWind * 0.09;
      p.z += sin(uTime * 1.2 + ph * 0.7) * aWind * 0.1;
    }
    vWorldPos = p; vNormal = aNormal; vColor = aColor; vUv = aUv; vBake = aBake;
    gl_Position = uViewProj * vec4(p, 1.0);
  }`;

  const STATIC_FS = GLSL_DEFS + `
  in vec3 vWorldPos; in vec3 vNormal; in vec3 vColor; in vec2 vUv; in vec3 vBake;
  out vec4 outColor;
  uniform sampler2D uWood;
  uniform vec3 uSunDir; uniform vec3 uSunColor; uniform vec3 uSkyColor; uniform vec3 uGroundColor;
  uniform vec3 uFogColor; uniform float uFogDensity; uniform float uBaked; uniform float uReflPass; uniform vec3 uCamPos;
  void main() {
    if (uReflPass > 0.5 && vWorldPos.y < 0.0) discard;
    vec3 albedo = vColor;
    if (vUv.x >= 0.0) albedo *= texture(uWood, vUv).rgb * 1.12;
    vec3 N = normalize(vNormal);
    float ndl = max(dot(N, uSunDir), 0.0);
    vec3 hemi = mix(uGroundColor, uSkyColor, N.y * 0.5 + 0.5) * 0.78;
    vec3 baked = mix(vec3(1.0), vBake, uBaked);
    vec3 light = (uSunColor * ndl * 1.15 + hemi) * baked;
    vec3 col = albedo * light;
    // warm rim from the low sun
    col += albedo * vec3(0.55, 0.22, 0.1) * pow(1.0 - max(dot(N, normalize(uCamPos - vWorldPos)), 0.0), 3.0) * 0.35;
    float dist = length(vWorldPos - uCamPos);
    float fog = 1.0 - exp(-pow(dist * uFogDensity, 2.0));
    col = mix(col, uFogColor, clamp(fog, 0.0, 1.0));
    outColor = vec4(col, 1.0);
  }`;

  const INST_VS = GLSL_DEFS + `
  layout(location=0) in vec3 aPos;
  layout(location=1) in vec3 aNormal;
  layout(location=2) in vec3 aColor;
  layout(location=3) in float aWind;
  layout(location=4) in vec4 iM0;
  layout(location=5) in vec4 iM1;
  layout(location=6) in vec4 iM2;
  layout(location=7) in vec4 iM3;
  layout(location=8) in vec4 iColor;
  layout(location=9) in vec4 iData;
  uniform mat4 uViewProj; uniform float uTime;
  out vec3 vWorldPos; out vec3 vNormal; out vec3 vColor; out vec4 vData; out vec3 vBase; out float vAlpha;
  void main() {
    mat4 M = mat4(iM0, iM1, iM2, iM3);
    vec4 wp = M * vec4(aPos, 1.0);
    vAlpha = iColor.a;
    vBase = iColor.rgb * aColor;
    if (iData.y > 0.001) {
      float w = clamp(aWind + max(aPos.y, 0.0) * 0.45, 0.0, 1.0);
      float ph = iData.z + wp.x * 0.35 + wp.z * 0.2;
      wp.x += sin(uTime * 1.9 + ph) * iData.y * w * 0.32;
      wp.z += cos(uTime * 1.5 + ph * 0.8) * iData.y * w * 0.2;
      wp.y += sin(uTime * 1.3 + ph) * iData.y * w * 0.05;
    }
    vWorldPos = wp.xyz;
    vNormal = mat3(M) * aNormal;
    vColor = iColor.rgb * aColor;
    vData = iData;
    gl_Position = uViewProj * wp;
  }`;

  const INST_FS = GLSL_DEFS + `
  in vec3 vWorldPos; in vec3 vNormal; in vec3 vColor; in vec4 vData; in vec3 vBase; in float vAlpha;
  out vec4 outColor;
  uniform vec3 uSunDir; uniform vec3 uSunColor; uniform vec3 uSkyColor; uniform vec3 uGroundColor;
  uniform vec3 uFogColor; uniform float uFogDensity; uniform float uBaked; uniform float uReflPass; uniform vec3 uCamPos;
  uniform float uTime;
  void main() {
    if (uReflPass > 0.5 && vWorldPos.y < 0.0) discard;
    vec3 N = normalize(vNormal);
    float ndl = max(dot(N, uSunDir), 0.0);
    vec3 hemi = mix(uGroundColor, uSkyColor, N.y * 0.5 + 0.5) * 0.78;
    // data.w carries the baked AO/light scale for static props; dynamic parts use 1.0
    float bake = mix(1.0, vData.w, uBaked);
    vec3 light = (uSunColor * ndl * 1.1 + hemi) * bake;
    vec3 col = vColor * light + vBase * vData.x;
    // gentle emissive pulse for fireflies/crystals (data.x high, alpha encoded? use time)
    float dist = length(vWorldPos - uCamPos);
    float fog = 1.0 - exp(-pow(dist * uFogDensity, 2.0));
    col = mix(col, uFogColor, clamp(fog, 0.0, 1.0) * (1.0 - clamp(vData.x, 0.0, 1.0) * 0.15));
    outColor = vec4(col, vAlpha);
  }`;

  const WATER_VS = GLSL_DEFS + `
  layout(location=0) in vec3 aPos;
  uniform mat4 uViewProj; uniform float uWaterZ;
  out vec3 vWorldPos;
  void main() {
    vec3 p = vec3(aPos.x, 0.0, aPos.z + uWaterZ);
    vWorldPos = p;
    gl_Position = uViewProj * vec4(p, 1.0);
  }`;
  const WATER_FS = GLSL_DEFS + `
  in vec3 vWorldPos; out vec4 outColor;
  uniform sampler2D uReflTex; uniform mat4 uReflVP; uniform float uReflOn; uniform float uTime;
  uniform vec3 uCamPos; uniform vec3 uSunDir; uniform vec3 uSunColor; uniform vec3 uFogColor; uniform float uFogDensity;
  uniform vec2 uSunScreen;
  float hash21(vec2 p) { p = fract(p * vec2(234.34, 435.345)); p += dot(p, p + 34.23); return fract(p.x * p.y); }
  float waveH(vec2 p, float t) {
    float h = sin(p.x * 0.42 + p.y * 0.21 + t * 0.7) * 0.24;
    h += sin(p.x * -0.31 + p.y * 0.58 - t * 1.1) * 0.14;
    h += sin(p.x * 1.15 + p.y * 0.93 + t * 1.7) * 0.06;
    h += sin(p.x * 2.4 - p.y * 1.85 + t * 2.3) * 0.025;
    return h;
  }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash21(i), hash21(i + vec2(1, 0)), f.x), mix(hash21(i + vec2(0, 1)), hash21(i + vec2(1, 1)), f.x), f.y);
  }
  void main() {
    vec2 p = vWorldPos.xz;
    float e = 0.12;
    float h0 = waveH(p, uTime);
    float hx = waveH(p + vec2(e, 0.0), uTime);
    float hz = waveH(p + vec2(0.0, e), uTime);
    vec3 n = normalize(vec3((h0 - hx) / e * 0.22, 1.0, (h0 - hz) / e * 0.22));
    // add fine ripples
    float r1 = noise(p * 0.85 + vec2(uTime * 0.35, -uTime * 0.22)) - 0.5;
    float r2 = noise(p * 1.9 + vec2(-uTime * 0.28, uTime * 0.4)) - 0.5;
    n = normalize(n + vec3(r1 * 0.2, 0.0, r2 * 0.2));
    vec3 V = normalize(uCamPos - vWorldPos);
    float fres = pow(1.0 - max(dot(n, V), 0.0), 5.0);
    fres = mix(0.035, 1.0, fres);
    vec3 deep = mix(vec3(0.012, 0.085, 0.105), vec3(0.03, 0.17, 0.2), smoothstep(0.0, 35.0, V3Dummy(vWorldPos - uCamPos)));
    vec3 col = deep;
    if (uReflOn > 0.5) {
      vec4 pc = uReflVP * vec4(vWorldPos, 1.0);
      vec2 uv = pc.xy / max(pc.w, 0.0001) * 0.5 + 0.5;
      uv += vec2(n.x, n.z) * vec2(0.055, 0.085);
      uv = clamp(uv, vec2(0.003), vec2(0.997));
      vec3 refl = texture(uReflTex, uv).rgb;
      // second, slightly offset sample softens ripples
      vec3 refl2 = texture(uReflTex, clamp(uv + vec2(n.z, -n.x) * 0.018, vec2(0.003), vec2(0.997))).rgb;
      refl = mix(refl, refl2, 0.45);
      col = mix(deep, refl, fres);
    } else {
      vec3 fakeSky = mix(vec3(0.95, 0.5, 0.32), vec3(0.2, 0.28, 0.5), smoothstep(0.0, 0.5, fres));
      col = mix(deep, fakeSky, fres * 0.8);
    }
    // sun glitter path
    vec3 H = normalize(uSunDir + V);
    float spec = pow(max(dot(n, H), 0.0), 240.0);
    float sparkle = pow(max(dot(n, H), 0.0), 42.0) * smoothstep(0.55, 0.9, noise(p * 2.2 + vec2(uTime * 0.6, 0.0)));
    col += uSunColor * spec * 3.6 + vec3(1.0, 0.55, 0.25) * sparkle * 0.9;
    // foam flecks near ripples
    float foam = smoothstep(0.74, 0.9, noise(p * 1.3 + vec2(uTime * 0.16, 0.0))) * 0.06;
    col += vec3(0.8, 0.85, 0.9) * foam;
    float dist = length(vWorldPos - uCamPos);
    float fog = 1.0 - exp(-pow(dist * uFogDensity, 2.0));
    col = mix(col, uFogColor, clamp(fog, 0.0, 1.0));
    outColor = vec4(col, 1.0);
  }`.replace("V3Dummy(vWorldPos - uCamPos)", "length(vWorldPos - uCamPos)");

  // ===========================================================================
  // Procedural geometry helpers (base meshes for instancing)
  // ===========================================================================
  function blankMesh() { return { pos: [], normal: [], color: [], wind: [], index: [] }; }
  function addTri(d, a, b, c, col = [1, 1, 1]) {
    const base = d.pos.length / 3;
    for (const p of [a, b, c]) {
      d.pos.push(p[0], p[1], p[2]);
      const n = V3.norm(V3.cross(V3.sub(b, a), V3.sub(c, a)));
      d.normal.push(n[0], n[1], n[2]);
      d.color.push(col[0], col[1], col[2]);
      d.wind.push(col.wind || 0);
    }
    d.index.push(base, base + 1, base + 2);
  }
  function addQuad(d, a, b, c, dd, col = [1, 1, 1], wind = [0, 0, 0, 0]) {
    // a,b,c,d in order around the quad
    const n = V3.norm(V3.cross(V3.sub(b, a), V3.sub(c, a)));
    const base = d.pos.length / 3;
    const pts = [a, b, c, dd];
    for (let i = 0; i < 4; i++) {
      d.pos.push(pts[i][0], pts[i][1], pts[i][2]);
      d.normal.push(n[0], n[1], n[2]);
      d.color.push(col[0], col[1], col[2]);
      d.wind.push(wind[i] || 0);
    }
    d.index.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }

  function makeBoxBase() {
    const d = blankMesh();
    const f = [
      [[.5, -.5, -.5], [.5, .5, -.5], [.5, .5, .5], [.5, -.5, .5]],
      [[-.5, -.5, .5], [-.5, .5, .5], [-.5, .5, -.5], [-.5, -.5, -.5]],
      [[-.5, .5, -.5], [-.5, .5, .5], [.5, .5, .5], [.5, .5, -.5]],
      [[-.5, -.5, .5], [-.5, -.5, -.5], [.5, -.5, -.5], [.5, -.5, .5]],
      [[-.5, -.5, .5], [.5, -.5, .5], [.5, .5, .5], [-.5, .5, .5]],
      [[.5, -.5, -.5], [-.5, -.5, -.5], [-.5, .5, -.5], [.5, .5, -.5]]
    ];
    f.forEach(q => addQuad(d, q[0], q[1], q[2], q[3]));
    return d;
  }
  function makeSphereBase(lat = 9, lon = 14) {
    const d = blankMesh();
    for (let y = 0; y <= lat; y++) {
      const v = y / lat, phi = v * Math.PI;
      for (let x = 0; x <= lon; x++) {
        const u = x / lon, th = u * Math.PI * 2;
        const px = Math.sin(phi) * Math.cos(th) * .5, py = Math.cos(phi) * .5, pz = Math.sin(phi) * Math.sin(th) * .5;
        d.pos.push(px, py, pz);
        const l = Math.hypot(px, py, pz) || 1;
        d.normal.push(px / l, py / l, pz / l); d.color.push(1, 1, 1); d.wind.push(0);
      }
    }
    for (let y = 0; y < lat; y++) for (let x = 0; x < lon; x++) {
      const a = y * (lon + 1) + x, b = a + lon + 1;
      d.index.push(a, a + 1, b, a + 1, b + 1, b);
    }
    return d;
  }
  function makeCylinderBase(seg = 14, topR = 0.5, botR = 0.5) {
    const d = blankMesh();
    for (let i = 0; i <= seg; i++) {
      const a = i / seg * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      // side top and bottom, separate normals need duplicate vertices per face pair
      d.pos.push(c * topR, .5, s * topR); d.pos.push(c * botR, -.5, s * botR);
      const n = V3.norm([c, (botR - topR) * 2.2, s]);
      d.normal.push(n[0], n[1], n[2], n[0], n[1], n[2]); d.color.push(1, 1, 1, 1, 1, 1); d.wind.push(0, 0);
    }
    for (let i = 0; i < seg; i++) {
      const a = i * 2, b = a + 2;
      d.index.push(a, b, b + 1, a, b + 1, a + 1);
    }
    // caps
    for (const cap of [{ y: .5, r: topR, ny: 1 }, { y: -.5, r: botR, ny: -1 }]) {
      const center = d.pos.length / 3;
      d.pos.push(0, cap.y, 0); d.normal.push(0, cap.ny, 0); d.color.push(1, 1, 1); d.wind.push(0);
      for (let i = 0; i <= seg; i++) {
        const a = i / seg * Math.PI * 2;
        d.pos.push(Math.cos(a) * cap.r, cap.y, Math.sin(a) * cap.r);
        d.normal.push(0, cap.ny, 0); d.color.push(1, 1, 1); d.wind.push(0);
      }
      for (let i = 0; i < seg; i++) {
        if (cap.ny > 0) d.index.push(center, center + 1 + i + 1, center + 1 + i);
        else d.index.push(center, center + 1 + i, center + 1 + i + 1);
      }
    }
    return d;
  }
  function makeConeBase(seg = 14) {
    const d = blankMesh();
    for (let i = 0; i < seg; i++) {
      const a0 = i / seg * Math.PI * 2, a1 = (i + 1) / seg * Math.PI * 2;
      const p0 = [Math.cos(a0) * .5, -.5, Math.sin(a0) * .5], p1 = [Math.cos(a1) * .5, -.5, Math.sin(a1) * .5];
      addTri(d, p0, p1, [0, .5, 0]);
    }
    for (let i = 0; i < seg; i++) {
      const a0 = i / seg * Math.PI * 2, a1 = (i + 1) / seg * Math.PI * 2;
      const c = d.pos.length / 3;
      d.pos.push(0, -.5, 0, Math.cos(a0) * .5, -.5, Math.sin(a0) * .5, Math.cos(a1) * .5, -.5, Math.sin(a1) * .5);
      d.normal.push(0, -1, 0, 0, -1, 0, 0, -1, 0);
      d.color.push(1, 1, 1, 1, 1, 1, 1, 1, 1); d.wind.push(0, 0, 0);
      d.index.push(c, c + 2, c + 1);
    }
    return d;
  }
  // Curved leaf blade along +Z, origin at stem, wind weight grows toward tip.
  function makeLeafBase() {
    const d = blankMesh();
    const N = 7;
    for (let i = 0; i < N; i++) {
      const t0 = i / N, t1 = (i + 1) / N;
      const w = t => 0.19 * Math.pow(Math.sin(Math.PI * Math.min(1, t * 0.92 + 0.08)), 0.65);
      const y = t => -0.34 * t * t + 0.1 * Math.sin(t * Math.PI);
      const a0 = [-w(t0), y(t0), t0], a1 = [w(t0), y(t0), t0], b0 = [-w(t1), y(t1), t1], b1 = [w(t1), y(t1), t1];
      // add two triangles with normals computed; leaf material stays double sided since culling is off
      const base = d.pos.length / 3;
      const pts = [a0, b0, b1, a0, b1, a1];
      const wts = [t0, t1, t1, t0, t1, t0];
      const nn = V3.norm(V3.cross(V3.sub(b0, a0), V3.sub(b1, a0)));
      for (let k = 0; k < 6; k++) {
        d.pos.push(pts[k][0], pts[k][1], pts[k][2]);
        d.normal.push(nn[0], nn[1] + 0.4, nn[2]);
        d.color.push(1, 1, 1); d.wind.push(wts[k]);
      }
      d.index.push(base, base + 1, base + 2, base + 3, base + 4, base + 5);
    }
    return d;
  }
  // Tall thin reed blade from y=0 to y=1 (wind weighted at top)
  function makeReedBase() {
    const d = blankMesh();
    const N = 4;
    for (let i = 0; i < N; i++) {
      const t0 = i / N, t1 = (i + 1) / N;
      const w0 = 0.09 * (1 - t0 * 0.75), w1 = 0.09 * (1 - t1 * 0.75);
      const z0 = Math.sin(t0 * 1.4) * 0.12, z1 = Math.sin(t1 * 1.4) * 0.12;
      const base = d.pos.length / 3;
      const pts = [[-w0, t0, z0], [-w1, t1, z1], [w1, t1, z1], [-w0, t0, z0], [w1, t1, z1], [w0, t0, z0]];
      const wts = [t0, t1, t1, t0, t1, t0];
      for (let k = 0; k < 6; k++) {
        d.pos.push(pts[k][0], pts[k][1], pts[k][2]);
        d.normal.push(0.25, 0.2, 0.9); d.color.push(1, 1, 1); d.wind.push(wts[k]);
      }
      d.index.push(base, base + 1, base + 2, base + 3, base + 4, base + 5);
    }
    return d;
  }
  function makeOctaBase() {
    const d = blankMesh();
    const v = [[.5, 0, 0], [-.5, 0, 0], [0, .62, 0], [0, -.62, 0], [0, 0, .5], [0, 0, -.5]];
    const faces = [[0, 2, 4], [4, 2, 1], [1, 2, 5], [5, 2, 0], [4, 3, 0], [1, 3, 4], [5, 3, 1], [0, 3, 5]];
    faces.forEach(f => addTri(d, v[f[0]], v[f[1]], v[f[2]]));
    return d;
  }
  function makeDiscBase(seg = 22) {
    const d = blankMesh();
    const c = d.pos.length / 3;
    d.pos.push(0, 0, 0); d.normal.push(0, 1, 0); d.color.push(1, 1, 1); d.wind.push(0);
    for (let i = 0; i <= seg; i++) {
      const a = i / seg * Math.PI * 2;
      d.pos.push(Math.cos(a) * .5, 0, Math.sin(a) * .5);
      d.normal.push(0, 1, 0); d.color.push(1, 1, 1); d.wind.push(0);
    }
    for (let i = 0; i < seg; i++) d.index.push(c, c + 1 + i, c + 2 + i);
    return d;
  }

  // ===========================================================================
  // Procedural wood texture (canvas → WebGL)
  // ===========================================================================
  function createWoodTexture(gl) {
    const W = 256, H = 512, cv = document.createElement("canvas");
    cv.width = W; cv.height = H;
    const c = cv.getContext("2d");
    const rnd = mulberry32(20270101);
    // base warm planks, four across
    c.fillStyle = "#b7824d"; c.fillRect(0, 0, W, H);
    const plankW = W / 4;
    for (let p = 0; p < 4; p++) {
      const x0 = p * plankW;
      const tone = 0.82 + rnd() * 0.3;
      const g = c.createLinearGradient(x0, 0, x0 + plankW, 0);
      g.addColorStop(0, `rgba(${Math.round(160 * tone)},${Math.round(108 * tone)},${Math.round(62 * tone)},1)`);
      g.addColorStop(.45, `rgba(${Math.round(205 * tone)},${Math.round(150 * tone)},${Math.round(92 * tone)},1)`);
      g.addColorStop(1, `rgba(${Math.round(150 * tone)},${Math.round(98 * tone)},${Math.round(55 * tone)},1)`);
      c.fillStyle = g; c.fillRect(x0, 0, plankW, H);
      // grain streaks along V (vertical)
      for (let k = 0; k < 34; k++) {
        const gx = x0 + rnd() * plankW;
        c.strokeStyle = rnd() < .5 ? "rgba(88,52,24,.20)" : "rgba(244,200,140,.22)";
        c.lineWidth = .6 + rnd() * 1.2;
        c.beginPath();
        let gxCur = gx;
        c.moveTo(gxCur, 0);
        for (let y = 0; y <= H; y += 32) {
          gxCur += (rnd() - .5) * 4;
          c.lineTo(gxCur, y);
        }
        c.stroke();
      }
      // knots
      for (let k = 0; k < 2; k++) {
        const kx = x0 + plankW * (.25 + rnd() * .5), ky = rnd() * H;
        for (let r = 10; r > 2; r -= 2.4) {
          c.strokeStyle = `rgba(92,55,25,${0.2 + r * .012})`;
          c.lineWidth = 1.1;
          c.beginPath(); c.ellipse(kx, ky, r * .55, r, 0, 0, Math.PI * 2); c.stroke();
        }
      }
      // dark seam between planks
      c.fillStyle = "rgba(48,28,14,.72)"; c.fillRect(x0 - 1.5, 0, 3, H);
      // butt joints staggered in V
      const joint = ((p * 0.37 + .17) % 1) * H;
      c.fillStyle = "rgba(48,28,14,.62)"; c.fillRect(x0, joint, plankW, 3);
      c.fillStyle = "rgba(255,225,170,.20)"; c.fillRect(x0, joint + 3, plankW, 2);
      // nails near joints and every 128 px
      const nails = [joint + 12, joint - 12, (joint + 170) % H];
      for (const ny of nails) {
        for (const nx of [x0 + 9, x0 + plankW - 9]) {
          c.fillStyle = "rgba(46,36,30,.85)"; c.beginPath(); c.arc(nx, (ny + H) % H, 2.6, 0, Math.PI * 2); c.fill();
          c.fillStyle = "rgba(255,235,200,.5)"; c.beginPath(); c.arc(nx - .7, ((ny + H) % H) - .8, 1.0, 0, Math.PI * 2); c.fill();
        }
      }
    }
    // overall sun-bleached highlights and faint shadow grime
    const sheen = c.createLinearGradient(0, 0, W, 0);
    sheen.addColorStop(0, "rgba(255,215,150,.10)"); sheen.addColorStop(.5, "rgba(255,255,255,0)"); sheen.addColorStop(1, "rgba(40,25,15,.12)");
    c.fillStyle = sheen; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 180; i++) {
      c.fillStyle = `rgba(70,45,25,${rnd() * .08})`;
      c.fillRect(rnd() * W, rnd() * H, 1 + rnd() * 3, 6 + rnd() * 24);
    }
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, cv);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
    const ext = gl.getExtension("EXT_texture_filter_anisotropic");
    if (ext) gl.texParameterf(gl.TEXTURE_2D, ext.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(ext.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
    gl.bindTexture(gl.TEXTURE_2D, null);
    return { tex, canvas: cv, width: W, height: H };
  }

  // ===========================================================================
  // Static chunk mesh builder
  // ===========================================================================
  class StaticBuilder {
    constructor() { this.verts = []; this.indices = []; this.count = 0; }
    _v(x, y, z, nx, ny, nz, col, u, v, wind, bake) {
      const nl = Math.hypot(nx, ny, nz) || 1;
      const b = typeof bake === "number" ? [bake, bake * 0.97, bake * 0.92] : bake;
      this.verts.push(x, y, z, nx / nl, ny / nl, nz / nl, col[0], col[1], col[2], u, v, wind, b[0], b[1], b[2]);
      return this.count++;
    }
    tri(a, b, c, col, bake = 0.9, wind = [0, 0, 0]) {
      const n = V3.cross(V3.sub(b, a), V3.sub(c, a));
      const i0 = this._v(a[0], a[1], a[2], n[0], n[1], n[2], col, -1, -1, wind[0], bake);
      const i1 = this._v(b[0], b[1], b[2], n[0], n[1], n[2], col, -1, -1, wind[1], bake);
      const i2 = this._v(c[0], c[1], c[2], n[0], n[1], n[2], col, -1, -1, wind[2], bake);
      this.indices.push(i0, i1, i2);
    }
    quad(a, b, c, d, col, bake = 0.9, wind = [0, 0, 0, 0], uv = null) {
      const n = V3.cross(V3.sub(b, a), V3.sub(c, a));
      const nl = Math.hypot(n[0], n[1], n[2]) || 1;
      const nx = n[0] / nl, ny = n[1] / nl, nz = n[2] / nl;
      const pts = [a, b, c, d];
      const ids = [];
      for (let i = 0; i < 4; i++) {
        const p = pts[i];
        const t = uv ? uv[i] : [-1, -1];
        ids.push(this._v(p[0], p[1], p[2], nx, ny, nz, col, t[0], t[1], wind[i] || 0, bake));
      }
      this.indices.push(ids[0], ids[1], ids[2], ids[0], ids[2], ids[3]);
    }
    // Axis-aligned or yaw-rotated box. opts: { yaw, bake, topBake, bottom }
    box(cx, cy, cz, sx, sy, sz, col, opts = {}) {
      const yaw = opts.yaw || 0, c = Math.cos(yaw), s = Math.sin(yaw);
      const hx = sx / 2, hy = sy / 2, hz = sz / 2;
      const P = (x, y, z) => [cx + x * c + z * s, cy + y, cz - x * s + z * c];
      const bake = opts.bake !== undefined ? opts.bake : 0.9;
      const tb = opts.topBake !== undefined ? opts.topBake : bake;
      const a = P(-hx, -hy, -hz), b = P(hx, -hy, -hz), cc = P(hx, hy, -hz), d = P(-hx, hy, -hz);
      const e = P(-hx, -hy, hz), f = P(hx, -hy, hz), g = P(hx, hy, hz), h = P(-hx, hy, hz);
      this.quad(e, f, g, h, col, tb);           // +Z
      this.quad(b, a, d, cc, col, bake);        // -Z
      this.quad(f, b, cc, g, col, bake);        // +X
      this.quad(a, e, h, d, col, bake);         // -X
      this.quad(d, h, g, cc, col, tb);          // top
      if (opts.bottom !== false) this.quad(a, b, f, e, col, bake * 0.72); // bottom
    }
    // Tapered cylinder between two points (used for trunks, stalks, branches)
    tube(p0, p1, r0, r1, seg, col, bake = 0.85, wind = 0) {
      const axis = V3.sub(p1, p0);
      const len = V3.len(axis) || .0001;
      const dir = V3.mul(axis, 1 / len);
      let ref = Math.abs(dir[1]) > .92 ? [1, 0, 0] : [0, 1, 0];
      const u = V3.norm(V3.cross(ref, dir));
      const v = V3.cross(dir, u);
      const ring = (p, r) => {
        const out = [];
        for (let i = 0; i < seg; i++) {
          const a = i / seg * Math.PI * 2;
          const off = V3.add(V3.mul(u, Math.cos(a) * r), V3.mul(v, Math.sin(a) * r));
          const n = V3.norm(off);
          out.push({ p: V3.add(p, off), n });
        }
        return out;
      };
      const A = ring(p0, r0), B = ring(p1, r1);
      for (let i = 0; i < seg; i++) {
        const j = (i + 1) % seg;
        const n0 = A[i].n, n1 = A[j].n, n2 = B[j].n, n3 = B[i].n;
        const ids = [];
        const push = (q, n, w) => { ids.push(this._v(q.p[0], q.p[1], q.p[2], n[0], n[1], n[2], col, -1, -1, w, bake)); };
        push(A[i], n0, wind); push(B[i], n3, wind); push(B[j], n2, wind); push(A[j], n1, wind);
        // tube helper only uses explicit wind for palm leaves via separate builder; trunk stays rigid
        this.indices.push(ids[0], ids[1], ids[2], ids[0], ids[2], ids[3]);
      }
      // caps
      if (r1 > 0.02) {
        const ci = this._v(p1[0], p1[1], p1[2], dir[0], dir[1], dir[2], col, -1, -1, 0, bake);
        const ids = [];
        for (let i = 0; i < seg; i++) ids.push(this._v(B[i].p[0], B[i].p[1], B[i].p[2], dir[0], dir[1], dir[2], col, -1, -1, 0, bake));
        for (let i = 0; i < seg; i++) this.indices.push(ci, ids[(i + 1) % seg], ids[i]);
      }
    }
    // Low-poly half-dome island, colours blend from sand shore to grassy top.
    dome(cx, cz, rx, ry, rz, seed, palette) {
      const rnd = mulberry32(seed), rings = 5, seg = 14;
      const PAL = palette || { sand: [0.82, 0.67, 0.43], grass: [0.22, 0.46, 0.22], rock: [0.38, 0.4, 0.4] };
      const grid = [];
      for (let r = 0; r <= rings; r++) {
        const row = [];
        const phi = (r / rings) * Math.PI * 0.5;
        for (let s = 0; s <= seg; s++) {
          const th = (s / seg) * Math.PI * 2;
          const jitter = r === 0 || r === rings ? 1 : 0.88 + rnd() * 0.2;
          const rad = Math.sin(phi) * jitter;
          const x = cx + Math.cos(th) * rad * rx, z = cz + Math.sin(th) * rad * rz;
          const y = -0.28 + Math.cos(phi) * ry * (0.86 + rnd() * 0.2) + (r > 0 && r < rings ? (rnd() - .5) * .28 : 0);
          row.push([x, y, z, r / rings, th]);
        }
        grid.push(row);
      }
      // normals via finite difference around the dome
      for (let r = 0; r < rings; r++) for (let s = 0; s < seg; s++) {
        const a = grid[r][s], b = grid[r + 1][s], c = grid[r + 1][s + 1], d = grid[r][s + 1];
        const n = V3.norm(V3.cross(V3.sub(b, d), V3.sub(a, d)));
        if (n[1] < 0) { n[0] = -n[0]; n[1] = -n[1]; n[2] = -n[2]; }
        const order = n[1] >= 0 ? [a, d, c, b] : [a, b, c, d];
        const ids = [];
        for (const q of [a, d, c, b]) {
          const hN = clamp(q[1] / Math.max(0.001, ry), 0, 1);
          // Mostly green plateau, sandy rim, occasional rock patches
          let col;
          if (hN < 0.28) col = PAL.sand;
          else if (hN < 0.42) col = [lerp(PAL.sand[0], PAL.grass[0], (hN - 0.28) / 0.14), lerp(PAL.sand[1], PAL.grass[1], (hN - 0.28) / 0.14), lerp(PAL.sand[2], PAL.grass[2], (hN - 0.28) / 0.14)];
          else col = [PAL.grass[0] * (0.85 + (q[4] * 3.1 % 1) * .3), PAL.grass[1] * (0.9 + (q[0] * .2 % .2)), PAL.grass[2] * .9];
          const bake = 0.66 + hN * 0.32;
          ids.push(this._v(q[0], q[1], q[2], n[0], n[1], n[2], col, -1, -1, 0, bake));
        }
        this.indices.push(ids[0], ids[1], ids[2], ids[0], ids[2], ids[3]);
      }
    }
    // Curved palm frond with wind-weight increasing toward the tip.
    frond(origin, yaw, pitch, length, width, col, bake = 0.86) {
      const N = 6;
      const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
      const P = (along, across, droop) => {
        const x = along * cy - across * sy;
        const z = along * sy + across * cy;
        return [origin[0] + x, origin[1] + along * sp - droop, origin[2] + z];
      };
      for (let i = 0; i < N; i++) {
        const t0 = i / N, t1 = (i + 1) / N;
        const w0 = width * Math.pow(Math.sin(Math.PI * Math.min(1, t0 * .9 + .1)), 0.7) * (1 - t0 * .3);
        const w1 = width * Math.pow(Math.sin(Math.PI * Math.min(1, t1 * .9 + .1)), 0.7) * (1 - t1 * .3);
        const d0 = length * t0 * t0 * 0.5, d1 = length * t1 * t1 * 0.5;
        const a0 = P(length * t0, -w0, d0), a1 = P(length * t0, w0, d0);
        const b0 = P(length * t1, -w1, d1), b1 = P(length * t1, w1, d1);
        const shade = 0.82 + 0.25 * Math.sin(t0 * 2.5);
        const c = [col[0] * shade, col[1] * shade, col[2] * shade];
        const n = V3.norm(V3.cross(V3.sub(b0, a0), V3.sub(b1, a0)));
        const nn = [n[0], Math.abs(n[1]) + .3, n[2]];
        const ids = [];
        for (const [q, wt] of [[a0, t0], [b0, t1], [b1, t1], [a0, t0], [b1, t1], [a1, t0]]) {
          ids.push(this._v(q[0], q[1], q[2], nn[0], nn[1], nn[2], c, -1, -1, wt, bake));
        }
        this.indices.push(ids[0], ids[1], ids[2], ids[3], ids[4], ids[5]);
      }
    }
    palm(base, height, leanX, leanZ, rnd, col) {
      const barkA = [0.36, 0.23, 0.13], barkB = [0.48, 0.32, 0.18];
      let prev = base.slice();
      const segs = 4;
      for (let i = 1; i <= segs; i++) {
        const t = i / segs;
        const next = [base[0] + leanX * t * t, base[1] + height * t, base[2] + leanZ * t * t];
        const r0 = lerp(0.24, 0.12, (i - 1) / segs), r1 = lerp(0.24, 0.12, i / segs);
        this.tube(prev, next, r0, r1, 7, i % 2 ? barkA : barkB, 0.72 + t * 0.18);
        // ring lip at joints
        if (i > 1) this.tube([next[0], next[1] - .04, next[2]], [next[0], next[1] + .07, next[2]], r1 * 1.35, r1 * 1.1, 7, [0.3, 0.2, 0.11], 0.78);
        prev = next;
      }
      const top = prev;
      const n = 8;
      for (let i = 0; i < n; i++) {
        const yaw = (i / n) * Math.PI * 2 + rnd() * 0.35;
        const pitch = 0.25 + (i % 3 === 0 ? 0.38 : 0.05) + rnd() * 0.15;
        const len = 2.6 + rnd() * 1.1;
        const c = i % 2 ? col : [col[0] * .82, col[1] * .92, col[2] * .8];
        this.frond(top, yaw, pitch, len, 0.42 + rnd() * .1, c, 0.88);
      }
      // coconuts tucked under the crown
      for (let i = 0; i < 3; i++) {
        const a = i * 2.1 + 0.4;
        this.dome(top[0] + Math.cos(a) * .22, top[2] + Math.sin(a) * .22, .14, .16, .14, 17 + i, { sand: [.34, .24, .13], grass: [.28, .2, .11], rock: [.3, .22, .12] });
      }
    }
    finish() {
      return { verts: new Float32Array(this.verts), indices: new Uint32Array(this.indices) };
    }
  }

  // ===========================================================================
  // Chunk content: deck, tropical islands, palms, arch gates, instanced props
  // ===========================================================================
  const INST_ZERO = [0, 0, 0, 1];
  function instAdd(inst, name, p, r, s, color, data) {
    pushTRS(inst[name], p, r, s, color, 1, data || INST_ZERO);
  }

  function buildArch(b, inst, z, kind, chunkRnd) {
    const isFinish = kind === "finish";
    const pillarCol = isFinish ? [0.05, 0.4, 0.38] : [0.86, 0.28, 0.15];
    const pillarDark = isFinish ? [0.03, 0.25, 0.25] : [0.55, 0.16, 0.09];
    const trim = isFinish ? [0.98, 0.72, 0.25] : [0.98, 0.89, 0.68];
    for (const side of [-1, 1]) {
      const x = side * 4.15;
      b.box(x, 2.72, z, 0.4, 4.0, 0.42, pillarCol, { bake: 0.93, topBake: 0.98 });
      b.box(x, 0.98, z, 0.62, 0.34, 0.62, trim, { bake: 0.88 });
      b.box(x, 4.45, z, 0.56, 0.28, 0.58, trim, { bake: 0.9 });
      b.box(x, 4.72, z, 0.78, 0.2, 0.78, pillarDark, { bake: 0.9 });
      // ribbon stripes around pillar
      b.box(x, 2.1, z, 0.45, 0.15, 0.47, trim, { bake: 0.85 });
      b.box(x, 3.3, z, 0.45, 0.15, 0.47, trim, { bake: 0.85 });
    }
    if (!isFinish) {
      // START gate: teal beam with bunting + warm bulbs
      b.box(0, 4.92, z, 8.95, 0.55, 0.5, [0.04, 0.46, 0.44], { bake: 0.9, topBake: 0.98, bottom: true });
      b.box(0, 5.26, z, 9.35, 0.16, 0.62, trim, { bake: 0.95 });
      b.box(0, 4.6, z, 7.9, 0.12, 0.44, pillarDark, { bake: 0.66, topBake: 0.7 });
      // central banner panel
      b.box(0, 4.12, z + 0.04, 3.8, 0.7, 0.09, [0.98, 0.9, 0.72], { bake: 0.95 });
      b.box(-1.25, 4.12, z - 0.02, 0.7, 0.42, 0.08, [0.95, 0.36, 0.18], { bake: 0.92 });
      b.box(0, 4.12, z - 0.03, 1.25, 0.2, 0.08, [0.06, 0.42, 0.45], { bake: 0.88 });
      b.box(1.2, 4.12, z - 0.02, 0.7, 0.42, 0.08, [1.0, 0.74, 0.22], { bake: 0.92 });
      // triangular-ish bunting flags (small rotated boxes)
      for (let i = 0; i < 11; i++) {
        const bx = -3.9 + i * 0.78;
        const col = i % 3 === 0 ? [0.95, 0.3, 0.2] : i % 3 === 1 ? [1.0, 0.76, 0.22] : [0.1, 0.66, 0.64];
        instAdd(inst, "box", [bx, 4.52 - 0.06 * Math.sin(i * 1.7), z - 0.28], [0, 0, Math.PI * 0.25], [0.34, 0.34, 0.05], col, [0.15, 0.0, 0, 0.95]);
      }
      for (let i = 0; i < 9; i++) {
        const x = -3.6 + i * 0.9;
        const col = i % 2 ? [2.7, 1.25, 0.42] : [0.4, 1.9, 2.15];
        instAdd(inst, "sphere", [x, 4.62, z - 0.32], [0, 0, 0], [0.19, 0.23, 0.19], col, [1.0, 0, 0, 1]);
      }
    } else {
      // FINISH gate: dark beam loaded with checkered tiles and bright bulbs
      b.box(0, 5.28, z, 9.15, 0.86, 0.58, [0.06, 0.11, 0.15], { bake: 0.92, topBake: 1.0 });
      b.box(0, 5.76, z, 9.5, 0.16, 0.68, trim, { bake: 0.96 });
      b.box(0, 4.8, z, 9.1, 0.14, 0.66, trim, { bake: 0.9, topBake: 0.95 });
      const cols = 14, rows = 2;
      const tw = 8.4 / cols, th = 0.7 / rows;
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        const col = (r + c) % 2 ? [0.04, 0.045, 0.06] : [0.98, 0.95, 0.87];
        b.box(-4.2 + tw * (c + 0.5), 5.45 + th * (r - 0.5), z - 0.305, tw * 0.98, th * 0.98, 0.06, col, { bake: 0.97 });
      }
      // checkered line painted across the deck
      const lc = 12, lr = 2, ltw = 7.3 / lc, lth = 0.3;
      for (let r = 0; r < lr; r++) for (let c = 0; c < lc; c++) {
        const col = (r + c) % 2 ? [0.95, 0.92, 0.84] : [0.045, 0.05, 0.06];
        b.box(-3.65 + ltw * (c + 0.5), DECK_Y + 0.013, z - lth * 0.5 + lth * r, ltw * 0.98, 0.024, lth * 0.94, col, { bake: 0.96, bottom: false });
      }
      for (let i = 0; i < 11; i++) {
        const x = -4.0 + i * 0.8;
        const col = i % 2 ? [2.9, 1.5, 0.55] : [0.45, 1.95, 2.25];
        instAdd(inst, "sphere", [x, 4.98, z - 0.36], [0, 0, 0], [0.2, 0.24, 0.2], col, [1.0, 0, 0, 1]);
      }
      for (const side of [-1, 1]) {
        for (let j = 0; j < 3; j++)
          instAdd(inst, "sphere", [side * 4.15, 3.8 + j * 0.36, z - 0.28], [0, 0, 0], [0.17, 0.2, 0.17], j % 2 ? [0.45, 1.9, 2.2] : [2.8, 1.45, 0.5], [1.0, 0, 0, 1]);
      }
    }
  }

  function buildChunk(world, k) {
    const gl = world.gl;
    const b = new StaticBuilder();
    const inst = { box: [], cyl: [], cone: [], sphere: [], leaf: [], octa: [], reed: [], disc: [] };
    const rnd = mulberry32(hashStr("lari3d-chunk:" + k));
    const z0 = k * CHUNK, z1 = z0 + CHUNK;
    const fireflies = [], crystals = [];

    // ---- Deck surface (procedural wood texture mapped across full width) ----
    const DECK_TILE_Z = 6.4;
    for (let i = 0; i < 4; i++) {
      const za = z0 + i * 5, zb = za + 5, va = za / DECK_TILE_Z, vb = zb / DECK_TILE_Z;
      b.quad([-DECK_HW, DECK_Y, za], [-DECK_HW, DECK_Y, zb], [DECK_HW, DECK_Y, zb], [DECK_HW, DECK_Y, za],
        [1, 1, 1], 1.0, [0, 0, 0, 0], [[0, va], [0, vb], [1, vb], [1, va]]);
    }
    // Side skirts, underside slab and cross beams
    b.box(-DECK_HW - 0.05, 0.55, z0 + 10, 0.18, 0.4, 20, [0.3, 0.19, 0.11], { bake: 0.72, topBake: 0.86 });
    b.box(DECK_HW + 0.05, 0.55, z0 + 10, 0.18, 0.4, 20, [0.3, 0.19, 0.11], { bake: 0.72, topBake: 0.86 });
    b.box(0, 0.35, z0 + 10, 7.25, 0.1, 20, [0.24, 0.15, 0.095], { bake: 0.55, topBake: 0.58 });
    for (let i = 0; i < 4; i++) {
      const z = z0 + 2.5 + i * 5;
      b.box(0, 0.245, z, 7.45, 0.16, 0.3, [0.22, 0.14, 0.09], { bake: 0.52, topBake: 0.58 });
      for (const side of [-1, 1]) {
        // stilt supports plunging into the lagoon
        instAdd(inst, "cyl", [side * 2.95, -0.02, z], [0, 0, 0], [0.34, 0.98, 0.34], [0.19, 0.13, 0.09], [0, 0, 0, 0.62]);
        instAdd(inst, "cyl", [side * 3.02, 0.5, z], [0, 0, 0], [0.27, 0.12, 0.27], [0.12, 0.09, 0.07], [0, 0, 0, 0.56]);
      }
    }
    // ---- Rails, posts, lanterns, lane glow dashes ----
    for (let i = 0; i < 4; i++) {
      const z = z0 + 2.5 + i * 5;
      for (const side of [-1, 1]) {
        instAdd(inst, "box", [side * 3.72, DECK_Y + 0.74, z], [0, 0, 0], [0.17, 1.48, 0.17], [0.28, 0.17, 0.095], [0, 0, 0, 0.8]);
        instAdd(inst, "box", [side * 3.72, DECK_Y + 1.52, z], [0, 0, 0], [0.25, 0.08, 0.25], [0.72, 0.52, 0.28], [0, 0, 0, 0.9]);
        // rope knot
        instAdd(inst, "cyl", [side * 3.72, DECK_Y + 0.98, z], [0, 0, 0], [0.22, 0.09, 0.22], [0.78, 0.68, 0.48], [0, 0, 0, 0.86]);
        const gPost = Math.round((z - 2.5) / 5);
        if ((gPost + (side > 0 ? 1 : 0)) % 2 === 0) {
          // little hanging lantern arm + warm glowing glass
          instAdd(inst, "box", [side * 3.4, DECK_Y + 1.3, z], [0, 0, 0], [0.62, 0.065, 0.08], [0.16, 0.11, 0.08], [0, 0, 0, 0.8]);
          instAdd(inst, "sphere", [side * 3.14, DECK_Y + 1.12, z], [0, 0, 0], [0.3, 0.38, 0.3], [2.7, 1.22, 0.42], [1.0, 0.1, z, 1]);
          instAdd(inst, "cyl", [side * 3.14, DECK_Y + 1.33, z], [0, 0, 0], [0.16, 0.1, 0.16], [0.12, 0.08, 0.06], [0, 0, 0, 0.82]);
          instAdd(inst, "cyl", [side * 3.14, DECK_Y + 0.91, z], [0, 0, 0], [0.13, 0.07, 0.13], [0.12, 0.08, 0.06], [0, 0, 0, 0.8]);
        }
      }
    }
    for (const side of [-1, 1]) {
      instAdd(inst, "box", [side * 3.72, DECK_Y + 0.88, z0 + 10], [0, 0, 0], [0.085, 0.1, 20], [0.4, 0.25, 0.14], [0, 0, 0, 0.82]);
      instAdd(inst, "box", [side * 3.72, DECK_Y + 0.37, z0 + 10], [0, 0, 0], [0.055, 0.055, 20], [0.34, 0.21, 0.12], [0, 0, 0, 0.75]);
    }
    // glowing lane divider + edge guide dashes (emissive materials feed bloom)
    for (let i = 0; i < 8; i++) {
      const z = z0 + 1.4 + i * 2.5;
      instAdd(inst, "box", [0, DECK_Y + 0.022, z], [0, 0, 0], [0.075, 0.032, 0.95], [2.35, 1.62, 0.48], [1.0, 0, 0, 0.9]);
      for (const side of [-1, 1]) {
        instAdd(inst, "box", [side * 2.5, DECK_Y + 0.02, z + 1.1], [0, 0, 0], [0.05, 0.028, 0.42], [0.32, 1.55, 1.85], [1.0, 0, 0, 0.9]);
      }
    }
    // deck edge near-shore glow dots
    for (let i = 0; i < 4; i++) {
      const z = z0 + 2.5 + i * 5;
      for (const side of [-1, 1]) instAdd(inst, "sphere", [side * 3.54, DECK_Y + 0.045, z], [0, 0, 0], [0.13, 0.075, 0.13], [2.5, 1.45, 0.42], [1.0, 0, i + side, 1]);
    }

    // ---- Start / finish gates ----
    if (k === Math.floor(-0.8 / CHUNK)) buildArch(b, inst, -0.8, "start", rnd);
    if (k === Math.floor(100 / CHUNK)) buildArch(b, inst, 100, "finish", rnd);

    // ---- Tropical islands, palms, rocks, reeds ----
    const palmGreens = [[0.13, 0.45, 0.2], [0.19, 0.52, 0.19], [0.1, 0.4, 0.23], [0.25, 0.55, 0.2]];
    for (const side of [-1, 1]) {
      const hasIsland = rnd() < 0.94 || k < 0;
      let ix = side * (13.0 + rnd() * 3.8), iz = z0 + 4 + rnd() * 16;
      if (hasIsland) {
        const rx = 4.3 + rnd() * 2.2, rz = 4.4 + rnd() * 3.1, ry = 1.15 + rnd() * 1.05;
        const pal = rnd() < .5
          ? { sand: [0.86, 0.7, 0.45], grass: [0.19, 0.45, 0.2], rock: [0.4, 0.4, 0.38] }
          : { sand: [0.8, 0.63, 0.4], grass: [0.27, 0.5, 0.19], rock: [0.44, 0.4, 0.34] };
        b.dome(ix, iz, rx, ry, rz, hashStr("lari3d-isl:" + k + ":" + side), pal);
        // rocks on the shore
        for (let rI = 0; rI < 2; rI++) {
          const a = rnd() * Math.PI * 2, rr = 0.72 + rnd() * 0.2;
          b.dome(ix + Math.cos(a) * rx * rr, iz + Math.sin(a) * rz * rr, 0.5 + rnd() * 0.5, 0.45 + rnd() * 0.4, 0.5 + rnd() * 0.5,
            hashStr("rock" + k + side + rI), { sand: [0.4, 0.4, 0.4], grass: [0.46, 0.45, 0.43], rock: [0.35, 0.36, 0.37] });
        }
        // palm trees
        const nPalms = 1 + Math.floor(rnd() * 2.4);
        for (let pI = 0; pI < nPalms; pI++) {
          const a = rnd() * Math.PI * 2, rr = Math.sqrt(rnd()) * 0.56;
          const px = ix + Math.cos(a) * rx * rr, pz = iz + Math.sin(a) * rz * rr;
          const py = -0.28 + ry * Math.sqrt(Math.max(0, 1 - rr * rr)) - 0.12;
          b.palm([px, py, pz], 3.3 + rnd() * 1.9, (rnd() - .5) * 1.7, (rnd() - .5) * 1.7, rnd, palmGreens[Math.floor(rnd() * palmGreens.length)]);
        }
      }
      // reeds along the water near the boardwalk
      const clusters = 1 + (rnd() < .65 ? 1 : 0);
      for (let cI = 0; cI < clusters; cI++) {
        const cx = side * (4.7 + rnd() * 1.6), cz = z0 + 2.5 + rnd() * 15;
        const count = 4 + Math.floor(rnd() * 4);
        for (let i = 0; i < count; i++) {
          const h = 0.75 + rnd() * 1.05;
          const col = rnd() < .25 ? [0.35, 0.37, 0.15] : [0.14 + rnd() * .08, 0.3 + rnd() * .12, 0.11 + rnd() * .05];
          instAdd(inst, "reed", [cx + (rnd() - .5) * 1.3, 0.0, cz + (rnd() - .5) * 1.6], [0, rnd() * 6.28, 0], [1.0 + rnd() * .5, h, 1.0 + rnd() * .5], col, [0, 0.9, rnd() * 6.28, 1]);
        }
      }
      // glowing crystals hovering low over the water
      for (let i = 0; i < 2; i++) {
        const gx = side * (5.0 + rnd() * 3.4), gz = z0 + 2 + rnd() * 16;
        const pal = rnd() < .4 ? [0.28, 1.65, 2.05] : rnd() < .7 ? [1.75, 0.42, 1.85] : [2.1, 1.35, 0.32];
        crystals.push({ x: gx, z: gz, y: 0.38 + rnd() * 0.35, s: 0.26 + rnd() * 0.2, h: 0.8 + rnd() * 0.7, phase: rnd() * 6.28, color: pal, tilt: (rnd() - .5) * .5 });
      }
    }
    // ---- Fireflies ----
    const nFlies = 7 + Math.floor(rnd() * 4);
    for (let i = 0; i < nFlies; i++) {
      const side = rnd() < .5 ? -1 : 1;
      fireflies.push({
        x: side * (4.2 + rnd() * 4.6), y: 0.85 + rnd() * 1.9, z: z0 + rnd() * CHUNK,
        phase: rnd() * 6.28, speed: 0.4 + rnd() * 0.8, r: 0.55 + rnd() * 0.65,
        color: rnd() < .28 ? [1.9, 1.15, 2.1] : rnd() < .5 ? [0.45, 1.85, 2.0] : [2.15, 1.85, 0.48]
      });
    }

    const data = b.finish();
    const mesh = E.createStaticMesh(gl, data);
    let instCount = 0;
    for (const key in inst) instCount += inst[key].length / E.INST_STRIDE;
    return {
      k, z0, z1, mesh, inst, fireflies, crystals,
      staticTris: mesh.tris, instCount,
      createdAt: performance.now()
    };
  }

  // ===========================================================================
  // Transient dynamic parts (racers, obstacles, particles)
  // ===========================================================================
  const _pLoc = new Float32Array(16), _pWld = new Float32Array(16), _pBase = new Float32Array(16);
  const _mj = new Float32Array(16);
  function addInst(batch, p, r, s, color, emis = 0, wind = 0, phase = 0, bake = 1, alpha = 1) {
    M4.compose(p, r, s, _mj);
    batch.add(_mj, color[0], color[1], color[2], alpha, emis, wind, phase, bake);
  }
  function partAt(B, name, baseM, px, py, pz, rx, ry, rz, sx, sy, sz, col, emis = 0) {
    M4.compose([px, py, pz], [rx, ry, rz], [sx, sy, sz], _pLoc);
    M4.mul(baseM, _pLoc, _pWld);
    B[name].add(_pWld, col[0], col[1], col[2], 1, emis, 0, 0, 1);
  }
  function jumpHeightOf(r) {
    if (r.jumpT < 0) return 0;
    const u = clamp(r.jumpT / r.jumpDur, 0, 1);
    return Math.sin(Math.PI * u) * 1.22;
  }
  function stumbleOf(r) {
    if (r.stumbleT < 0) return 0;
    return Math.sin(Math.PI * clamp(r.stumbleT / r.stumbleDur, 0, 1));
  }

  const RACER_PAL = {
    bunny: {
      main: [0.14, 0.42, 0.93], light: [0.3, 0.6, 1.0], dark: [0.055, 0.2, 0.56], belly: [0.9, 0.95, 1.0],
      inner: [1.0, 0.56, 0.66], scarf: [1.0, 0.72, 0.15], shoes: [1.0, 0.8, 0.28], eye: [0.015, 0.025, 0.05], nose: [0.5, 0.2, 0.25]
    },
    fox: {
      main: [1.0, 0.3, 0.1], light: [1.0, 0.45, 0.19], dark: [0.62, 0.16, 0.06], belly: [1.0, 0.92, 0.8],
      inner: [0.35, 0.1, 0.08], scarf: [0.035, 0.62, 0.66], shoes: [0.09, 0.11, 0.15], eye: [0.02, 0.02, 0.03], nose: [0.06, 0.04, 0.04]
    }
  };
  const WHITE = [1, 1, 1];

  function drawRacer(world, lane, r, time) {
    const B = world.batches, P = RACER_PAL[r.kind] || RACER_PAL.bunny;
    const isBunny = r.kind === "bunny";
    const ph = r.runPhase;
    const speedK = clamp(Math.abs(r.vel) / 18, 0, 1);
    const energy = clamp(0.45 + speedK * 0.75 + (world.runActive ? 0.3 : 0), 0, 1.3);
    const jumpU = r.jumpT >= 0 ? clamp(r.jumpT / r.jumpDur, 0, 1) : -1;
    const jumpArc = jumpU >= 0 ? Math.sin(Math.PI * jumpU) : 0;
    const stumU = r.stumbleT >= 0 ? clamp(r.stumbleT / r.stumbleDur, 0, 1) : -1;
    const stumEnv = stumU >= 0 ? Math.sin(Math.PI * stumU) : 0;
    const cheer = r.celebrate >= 0 ? clamp((3.0 - r.celebrate) / 0.7, 0, 1) : 0;
    const bob = Math.abs(Math.sin(ph)) * 0.08 * Math.min(1, energy);
    const baseY = DECK_Y + bob + jumpArc * 1.22 - stumEnv * 0.17;
    const leanX = 0.1 * energy + 0.12 * jumpArc + 0.22 * stumEnv;
    const wobbleZ = stumEnv > 0.01 ? Math.sin(stumU * Math.PI * 4.4) * 0.24 * stumEnv : Math.sin(ph) * 0.03 * energy;
    const yaw = 0.05 * Math.sin(ph) * speedK;
    const baseM = M4.compose([r.x, baseY, r.z], [leanX, yaw, wobbleZ], [1, 1, 1], _pBase);
    const armsUp = (jumpU >= 0 && jumpArc > 0.18) || cheer > 0.1;
    const headBob = Math.sin(ph * 2) * 0.022 * energy;

    // torso + belly
    partAt(B, "sphere", baseM, 0, 0.82, 0, 0, 0, 0, 0.62, 0.76, 0.54, P.main);
    partAt(B, "sphere", baseM, 0, 0.76, 0.2, 0, 0, 0, 0.43, 0.5, 0.34, P.belly);
    // head, snout, nose
    partAt(B, "sphere", baseM, 0, 1.5 + headBob, 0.05, 0, 0, 0, 0.8, 0.76, 0.78, P.light);
    partAt(B, "sphere", baseM, 0, 1.38 + headBob, 0.43, 0, 0, 0, 0.38, 0.27, 0.3, P.belly);
    partAt(B, "sphere", baseM, 0, 1.44 + headBob, 0.585, 0, 0, 0, 0.1, 0.085, 0.075, P.nose);
    for (const side of [-1, 1]) {
      // eyes with glossy highlights
      partAt(B, "sphere", baseM, side * 0.27, 1.59 + headBob, 0.4, 0, 0, 0, 0.095, 0.118, 0.075, P.eye);
      partAt(B, "sphere", baseM, side * 0.295, 1.627 + headBob, 0.458, 0, 0, 0, 0.034, 0.036, 0.026, WHITE, 2.2);
      // cheeks
      partAt(B, "sphere", baseM, side * 0.39, 1.47 + headBob, 0.31, 0, 0, 0, 0.14, 0.1, 0.08, isBunny ? [1.0, 0.62, 0.72] : [1.0, 0.72, 0.42]);
    }
    if (isBunny) {
      const earBack = -0.13 - 0.3 * energy - 0.36 * jumpArc;
      for (const side of [-1, 1]) {
        const sw = Math.sin(ph + side * 0.5) * 0.13 * energy;
        const rz = side * (0.17 + sw);
        partAt(B, "sphere", baseM, side * 0.22, 2.05 + headBob, 0.0, earBack, 0, rz, 0.2, 0.9, 0.17, P.light);
        partAt(B, "sphere", baseM, side * 0.225, 2.0 + headBob, 0.075, earBack, 0, rz, 0.11, 0.65, 0.085, P.inner);
      }
    } else {
      for (const side of [-1, 1]) {
        const twitch = Math.sin(ph * 1.3 + side) * 0.04 * energy;
        partAt(B, "cone", baseM, side * 0.27, 2.04 + headBob, 0.04, -0.05 - 0.12 * jumpArc, 0, side * (0.2 + twitch), 0.34, 0.56, 0.28, P.main);
        partAt(B, "cone", baseM, side * 0.27, 1.99 + headBob, 0.09, -0.05, 0, side * (0.2 + twitch), 0.18, 0.34, 0.14, P.inner);
      }
      // fox cheek tufts
      for (const side of [-1, 1]) {
        partAt(B, "cone", baseM, side * 0.38, 1.36 + headBob, 0.2, 0, 0, side * -1.95, 0.28, 0.34, 0.22, P.light);
      }
    }
    // arms + paws
    for (let s = 0; s < 2; s++) {
      const side = s ? 1 : -1;
      let ang;
      if (stumEnv > 0.05) ang = 0.25 + side * 0.35;
      else if (armsUp) ang = 2.55 + (s ? 0.16 : -0.16);
      else ang = Math.sin(ph + (s ? Math.PI : 0)) * 0.95 * energy - 0.95 * jumpArc;
      const rz = stumEnv > 0.05 ? side * 1.15 * stumEnv + side * 0.1 : side * 0.16 + (armsUp ? side * 0.2 : 0);
      const sx0 = side * (0.42 + 0.1 * stumEnv);
      partAt(B, "sphere", baseM, sx0, 1.06 - Math.cos(ang) * 0.2, 0.06 - Math.sin(ang) * 0.2, ang, 0, rz, 0.17, 0.5, 0.17, P.main);
      partAt(B, "sphere", baseM, sx0 + side * 0.03 * (1 + stumEnv), 1.06 - Math.cos(ang) * 0.42, 0.06 - Math.sin(ang) * 0.42, ang, 0, rz, 0.165, 0.165, 0.165, P.belly);
    }
    // legs + shoes
    for (let s = 0; s < 2; s++) {
      const side = s ? 1 : -1;
      let ang = Math.sin(ph + (s ? Math.PI : 0)) * 1.0 * energy;
      if (jumpArc > 0) ang = ang * (1 - 0.5 * jumpArc) + (s ? 0.55 : -0.75) * jumpArc;
      if (stumEnv > 0.05) ang += side * 0.35 * stumEnv + Math.sin(stumU * Math.PI * 3) * 0.3 * stumEnv;
      const lx = side * 0.21;
      partAt(B, "sphere", baseM, lx, 0.4 - Math.cos(ang) * 0.17, -Math.sin(ang) * 0.17, ang, 0, 0, 0.23, 0.54, 0.25, P.dark);
      const fy = 0.4 - Math.cos(ang) * 0.38 + 0.055, fz = -Math.sin(ang) * 0.38 + 0.1;
      partAt(B, "sphere", baseM, lx, fy, fz, ang * 0.4, 0, 0, 0.26, 0.16, 0.4, P.shoes);
    }
    // tail
    const wag = Math.sin(ph * 1.7) * 0.12 * energy;
    if (isBunny) {
      partAt(B, "sphere", baseM, wag * 0.5, 0.71, -0.36, 0, 0, 0, 0.3, 0.3, 0.3, P.belly);
      partAt(B, "sphere", baseM, -0.09 + wag * 0.2, 0.78, -0.34, 0, 0, 0, 0.19, 0.19, 0.2, P.belly);
    } else {
      const trx = 0.18 + Math.sin(ph * 1.2) * 0.08 * energy;
      partAt(B, "sphere", baseM, wag * 0.35, 0.82, -0.34, trx, 0, 0, 0.32, 0.32, 0.5, P.main);
      partAt(B, "sphere", baseM, wag * 0.8, 0.96, -0.61, trx, 0, 0, 0.21, 0.21, 0.23, P.belly);
    }
    // scarf collar + fluttering scarf tails (emissive accent)
    partAt(B, "sphere", baseM, 0, 1.15 + headBob * 0.5, 0.02, 0, 0, 0, 0.51, 0.15, 0.46, P.scarf, 0.24);
    for (let k = 0; k < 2; k++) {
      const rx = 0.28 + Math.sin(ph * 1.5 + k * 1.8) * 0.38 * energy + jumpArc * 0.35;
      partAt(B, "sphere", baseM, -0.09 + k * 0.18, 1.12 + k * 0.04 + Math.sin(ph * 1.4 + k) * 0.03, -0.35 - k * 0.05, rx, 0, (k ? 1 : -1) * 0.12, 0.115, 0.06, 0.52 + k * 0.08, P.scarf, 0.42);
    }
  }

  function drawObstacle(world, lane, o, time) {
    const B = world.batches;
    let s = 0.86, lift = 0, spin = 0, wob = 0;
    if (o.state === "clear") {
      const u = clamp(o.t / 0.46, 0, 1);
      s *= (1 + 0.28 * Math.sin(u * Math.PI)) * Math.max(0, 1 - Math.pow(u, 2.1));
      lift = u * 0.95; spin = u * 2.8;
      if (s < 0.02) return;
    } else if (o.state === "bump") {
      wob = Math.sin(o.t * 36) * 0.17 * Math.exp(-o.t * 4.2);
      s *= 1 + 0.05 * Math.sin(o.t * 30) * Math.exp(-o.t * 5);
    }
    const baseM = M4.compose([lane === 0 ? -LANE_X : LANE_X, DECK_Y + lift, o.z], [0, spin, wob], [s, s, s], _pBase);
    const p = (name, px, py, pz, rx, ry, rz, sx, sy, sz, col, em = 0) =>
      partAt(B, name, baseM, px, py, pz, rx, ry, rz, sx, sy, sz, col, em);
    const type = ((o.type % 10) + 10) % 10;
    if (type === 0) {
      // Fallen log
      p("cyl", 0, 0.4, 0, 0, 0, Math.PI / 2, 0.74, 2.5, 0.74, [0.55, 0.34, 0.17], 0.03);
      for (const sd of [-1, 1]) p("cyl", sd * 1.26, 0.4, 0, 0, 0, Math.PI / 2, 0.7, 0.1, 0.7, [0.9, 0.68, 0.4], 0.04);
      p("sphere", -0.35, 0.68, 0.15, 0, 0, 0.3, 0.16, 0.42, 0.52, [0.24, 0.5, 0.18], 0.04);
      p("leaf", 0.15, 0.72, -0.05, -0.5, 0.6, 0, 2.3, 0.9, 1.0, [0.24, 0.56, 0.2], 0.05);
      p("sphere", 0.5, 0.44, -0.34, 0, 0, 0, 0.22, 0.2, 0.08, [0.35, 0.2, 0.1]);
    } else if (type === 1) {
      // Slippery puddle
      p("sphere", 0, 0.025, 0, 0, 0, 0, 2.45, 0.07, 1.35, [0.14, 0.5, 0.92], 0.4);
      p("sphere", -0.15, 0.035, 0.05, 0, 0, 0, 1.65, 0.06, 0.86, [0.34, 0.72, 1.0], 0.36);
      p("sphere", -0.5, 0.075, 0.15, 0, 0, 0, 0.32, 0.13, 0.26, [0.72, 0.9, 1.0], 0.4);
      p("sphere", 0.5, 0.07, -0.2, 0, 0, 0, 0.22, 0.1, 0.2, [0.68, 0.88, 1.0], 0.4);
    } else if (type === 2) {
      // Hurdle
      const stripe = [1.0, 0.94, 0.85];
      for (const sd of [-1, 1]) {
        p("box", sd * 0.86, 0.58, 0, 0, 0, 0, 0.15, 1.16, 0.15, [0.16, 0.22, 0.28], 0.02);
        p("box", sd * 0.86, 0.05, 0, 0, 0, 0, 0.52, 0.1, 0.52, [0.12, 0.17, 0.22]);
      }
      p("box", 0, 0.98, 0, 0, 0, 0, 2.02, 0.35, 0.19, [1.0, 0.28, 0.14], 0.15);
      for (const x of [-0.6, 0, 0.6]) p("box", x, 0.98, 0, 0, 0, 0, 0.17, 0.31, 0.21, stripe, 0.08);
    } else if (type === 3) {
      // Traffic cone
      p("box", 0, 0.07, 0, 0, 0, 0, 1.18, 0.14, 1.18, [0.72, 0.2, 0.07], 0.03);
      p("cone", 0, 0.64, 0, 0, 0, 0, 0.86, 1.02, 0.86, [1.0, 0.33, 0.09], 0.15);
      p("cyl", 0, 0.6, 0, 0, 0, 0, 0.5, 0.17, 0.5, [1.0, 0.95, 0.84], 0.12);
      p("cyl", 0, 0.89, 0, 0, 0, 0, 0.31, 0.12, 0.31, [1.0, 0.95, 0.84], 0.12);
    } else if (type === 4) {
      // Big rock
      p("sphere", 0, 0.6, 0, 0.15, 0.4, 0.1, 1.5, 1.28, 1.28, [0.44, 0.47, 0.5], 0.02);
      p("sphere", -0.56, 0.34, 0.24, 0, 0.8, 0, 0.86, 0.76, 0.82, [0.34, 0.37, 0.41], 0.02);
      p("sphere", 0.6, 0.3, -0.14, 0, 0.3, 0, 0.72, 0.64, 0.72, [0.39, 0.41, 0.45], 0.02);
      p("sphere", 0.05, 1.1, 0.05, 0, 0, 0, 0.72, 0.17, 0.56, [0.22, 0.42, 0.18], 0.05);
    } else if (type === 5) {
      // Banana peel
      for (let i = 0; i < 3; i++) {
        const yaw = i * 2.1 + 0.4;
        p("leaf", 0, 0.25, 0, -0.18, yaw, 0.1, 2.35, 1.3, 1.05, i === 1 ? [1.0, 0.9, 0.36] : [1.0, 0.81, 0.16], 0.16);
      }
      p("cyl", 0, 0.24, 0, 0, 0, 0.1, 0.14, 0.34, 0.14, [0.42, 0.27, 0.12]);
      p("sphere", 0.02, 0.42, 0, 0, 0, 0, 0.12, 0.12, 0.12, [0.34, 0.22, 0.1]);
    } else if (type === 6) {
      // Mud pit
      p("sphere", 0, 0.02, 0, 0, 0, 0, 2.65, 0.07, 1.4, [0.26, 0.15, 0.08], 0.02);
      p("sphere", 0, 0.03, 0, 0, 0, 0, 1.95, 0.06, 1.0, [0.4, 0.24, 0.13], 0.025);
      p("sphere", -0.42, 0.075, 0.22, 0, 0, 0, 0.32, 0.16, 0.28, [0.55, 0.34, 0.18], 0.03);
      p("sphere", 0.4, 0.07, -0.3, 0, 0, 0, 0.24, 0.13, 0.22, [0.52, 0.32, 0.17], 0.03);
      p("sphere", 0.15, 0.09, 0.36, 0, 0, 0, 0.18, 0.12, 0.18, [0.58, 0.36, 0.19], 0.03);
    } else if (type === 7) {
      // Fallen branch
      p("cyl", 0, 0.22, 0, 0, 0.2, 1.32, 0.3, 2.6, 0.3, [0.44, 0.26, 0.13], 0.02);
      p("cyl", -0.65, 0.48, 0.05, 0, 0.4, 0.85, 0.16, 1.15, 0.16, [0.4, 0.24, 0.12]);
      p("cyl", 0.7, 0.38, -0.08, 0, -0.4, 2.25, 0.14, 0.95, 0.14, [0.4, 0.24, 0.12]);
      p("leaf", -0.95, 0.62, 0.05, -0.1, 0.7, 0, 2.0, 1.2, 1.5, [0.24, 0.56, 0.2], 0.05);
      p("leaf", 0.85, 0.55, -0.1, -0.1, 2.5, 0, 1.9, 1.15, 1.4, [0.2, 0.5, 0.18], 0.05);
      p("leaf", -0.3, 0.58, 0, -0.25, 4.3, 0, 1.6, 1.0, 1.2, [0.28, 0.6, 0.22], 0.05);
    } else if (type === 8) {
      // Old tyre (ring of tread blobs, leaning slightly back)
      const cy = 0.69;
      for (let i = 0; i < 12; i++) {
        const a = i / 12 * Math.PI * 2;
        const x = Math.cos(a) * 0.62, yr = Math.sin(a) * 0.62;
        p("sphere", x, cy + yr * 0.93, yr * -0.36, 0, 0, a, 0.36, 0.36, 0.36, i % 3 === 0 ? [0.12, 0.13, 0.14] : [0.065, 0.075, 0.085], 0.02);
      }
      p("cyl", 0, cy, 0.02, Math.PI / 2 - 0.38, 0, 0, 0.82, 0.34, 0.82, [0.34, 0.34, 0.33], 0.03);
      p("sphere", 0, cy, 0.1, 0, 0, 0, 0.52, 0.52, 0.2, [0.58, 0.55, 0.5], 0.03);
      p("sphere", 0, cy, 0.2, 0, 0, 0, 0.2, 0.2, 0.1, [0.18, 0.18, 0.18]);
    } else {
      // Wooden crate
      const wood = [0.76, 0.5, 0.27], dark = [0.42, 0.26, 0.13];
      p("box", 0, 0.69, 0, 0, 0.16, 0, 1.34, 1.34, 1.34, wood, 0.04);
      for (const zz of [-0.705, 0.705]) {
        p("box", 0, 1.07, zz, 0, 0, 0, 1.44, 0.13, 0.08, dark, 0.02);
        p("box", 0, 0.31, zz, 0, 0, 0, 1.44, 0.13, 0.08, dark, 0.02);
        p("box", 0, 0.69, zz + (zz < 0 ? -0.03 : 0.03), 0, 0, 0.78, 1.72, 0.11, 0.06, [0.52, 0.33, 0.17], 0.02);
        p("box", 0, 0.69, zz + (zz < 0 ? -0.035 : 0.035), 0, 0, -0.78, 1.72, 0.11, 0.06, [0.52, 0.33, 0.17], 0.02);
      }
      for (const xx of [-0.705, 0.705]) {
        p("box", xx, 0.69, 0, 0, 0, 0, 0.09, 1.42, 0.09, dark, 0.02);
      }
      p("box", 0, 1.37, 0, 0, 0, 0, 1.46, 0.09, 1.46, dark, 0.02);
    }
  }

  // ===========================================================================
  // World
  // ===========================================================================
  const OBSTACLE_NAMES = ["Fallen log", "Slippery puddle", "Hurdle", "Traffic cone", "Big rock", "Banana peel", "Mud pit", "Fallen branch", "Old tyre", "Wooden crate"];

  class World {
    constructor(gl, post) {
      this.gl = gl; this.post = post;
      this.time = 0;
      this.active = true;
      this.runActive = false;
      this.chunks = new Map();
      this.stats = {
        activeChunks: 0, chunksCreated: 0, chunksDeleted: 0, drawnChunksMax: 0, culledChunks: 0,
        drawCalls: 0, tris: 0, instances: 0, postDraws: 0
      };
      this.hdr = post.hdr;
      this.wood = createWoodTexture(gl);
      this.sky = new E.Shader(gl, SKY_VS, SKY_FS, "sky");
      this.staticShader = new E.Shader(gl, STATIC_VS, STATIC_FS, "static");
      this.instShader = new E.Shader(gl, INST_VS, INST_FS, "instanced");
      this.waterShader = new E.Shader(gl, WATER_VS, WATER_FS, "water");
      this.fsVao = gl.createVertexArray();

      // base meshes + instanced batches
      const base = {
        box: E.createBaseMesh(gl, makeBoxBase()),
        cyl: E.createBaseMesh(gl, makeCylinderBase(14)),
        cone: E.createBaseMesh(gl, makeConeBase(14)),
        sphere: E.createBaseMesh(gl, makeSphereBase(9, 14)),
        leaf: E.createBaseMesh(gl, makeLeafBase()),
        octa: E.createBaseMesh(gl, makeOctaBase()),
        reed: E.createBaseMesh(gl, makeReedBase()),
        disc: E.createBaseMesh(gl, makeDiscBase(22))
      };
      this.baseMeshes = base;
      this.batches = {
        box: new E.InstancedBatch(gl, base.box, 512, "box"),
        cyl: new E.InstancedBatch(gl, base.cyl, 256, "cyl"),
        cone: new E.InstancedBatch(gl, base.cone, 128, "cone"),
        sphere: new E.InstancedBatch(gl, base.sphere, 512, "sphere"),
        leaf: new E.InstancedBatch(gl, base.leaf, 128, "leaf"),
        octa: new E.InstancedBatch(gl, base.octa, 256, "octa"),
        reed: new E.InstancedBatch(gl, base.reed, 256, "reed"),
        disc: new E.InstancedBatch(gl, base.disc, 64, "disc")
      };
      // water plane (2 triangles, shader displaces normals)
      this.waterVao = gl.createVertexArray();
      gl.bindVertexArray(this.waterVao);
      const wb = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, wb);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([
        -240, 0, -110, 240, 0, -110, 240, 0, 280,
        -240, 0, -110, 240, 0, 280, -240, 0, 280
      ]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
      gl.bindVertexArray(null);
      this.waterBuf = wb;

      // racers
      this.racers = [
        { lane: 0, kind: "bunny", x: -LANE_X, z: 0, targetZ: 0, progress: 0, jumpT: -1, jumpDur: 0.64, stumbleT: -1, stumbleDur: 0.56, celebrate: -1, runPhase: 0.3, vel: 0, kindIndex: 0 },
        { lane: 1, kind: "fox", x: LANE_X, z: 0, targetZ: 0, progress: 0, jumpT: -1, jumpDur: 0.64, stumbleT: -1, stumbleDur: 0.56, celebrate: -1, runPhase: 1.8, vel: 0, kindIndex: 1 }
      ];
      this.obstacles = [null, null];
      this.particles = [];
      this._lastEye = [0, 0, 0];
    }

    // ---------------- streaming ----------------
    stream(focusList) {
      if (!focusList.length) focusList = [0];
      let minF = Infinity, maxF = -Infinity;
      for (const f of focusList) { minF = Math.min(minF, f); maxF = Math.max(maxF, f); }
      const lo = Math.floor((minF - 16) / CHUNK);
      const hi = Math.floor((maxF + 118) / CHUNK);
      for (let k = lo; k <= hi; k++) {
        if (this.chunks.has(k)) continue;
        const c = buildChunk(this, k);
        this.chunks.set(k, c);
        this.stats.chunksCreated++;
      }
      for (const [k, c] of Array.from(this.chunks)) {
        if (k < lo || k > hi) {
          E.deleteMesh(this.gl, c.mesh);
          this.chunks.delete(k);
          this.stats.chunksDeleted++;
        }
      }
      this.stats.activeChunks = this.chunks.size;
    }

    // ---------------- state API ----------------
    resetRace(seed = 0) {
      const rnd = mulberry32(hashStr("race:" + seed));
      this.obstacles = [null, null];
      this.particles.length = 0;
      this.runActive = false;
      for (const r of this.racers) {
        r.jumpT = -1; r.stumbleT = -1; r.celebrate = -1; r.progress = 0; r.z = 0; r.targetZ = 0; r.vel = 0;
        r.runPhase = 0.2 + rnd() * 3.0;
      }
    }
    setProgress(lane, progress, opts = {}) {
      const r = this.racers[lane]; if (!r) return;
      const p = clamp(Number(progress) || 0, 0, GOAL);
      if (opts.snap) { r.z = p * STEP; r.targetZ = p * STEP; r.vel = 0; if (opts.resetPose !== false) { r.jumpT = -1; r.stumbleT = -1; r.celebrate = -1; } }
      else r.targetZ = p * STEP;
      r.progress = p;
      if (opts.jump) this.triggerJump(lane);
      if (opts.stumble) this.triggerStumble(lane);
    }
    triggerJump(lane) {
      const r = this.racers[lane]; if (!r) return;
      r.jumpT = 0; r.stumbleT = -1;
    }
    triggerStumble(lane) {
      const r = this.racers[lane]; if (!r) return;
      r.stumbleT = 0; r.jumpT = -1;
    }
    celebrate(lane) {
      const r = this.racers[lane]; if (!r) return;
      r.celebrate = 0; this.triggerJump(lane);
    }
    stopCelebrate() {
      for (const r of this.racers) r.celebrate = -1;
    }
    setObstacle(lane, type, z) {
      this.obstacles[lane] = { type: ((type % 10) + 10) % 10, z, state: "active", t: 0 };
    }
    clearObstacle(lane, ok) {
      const o = this.obstacles[lane]; if (!o) return;
      o.state = ok ? "clear" : "bump"; o.t = 0;
    }
    removeObstacle(lane) { this.obstacles[lane] = null; }
    obstacleName(type) { return OBSTACLE_NAMES[((type % 10) + 10) % 10]; }

    // ---------------- particles (instanced confetti / sparkles) ----------------
    burstConfetti(lane, count = 70) {
      const r = this.racers[lane]; if (!r) return;
      const cols = [[1.9, 0.45, 0.28], [1.9, 1.35, 0.3], [0.32, 1.05, 1.9], [0.28, 1.75, 1.3], [1.25, 0.45, 1.9], [1.9, 0.6, 0.85]];
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2, sp = 1.4 + Math.random() * 4.2;
        this.particles.push({
          kind: "box", x: r.x + (Math.random() - .5) * 0.8, y: DECK_Y + 1.5 + Math.random() * 1.3, z: r.z - 0.4 + (Math.random() - .5) * 0.8,
          vx: Math.cos(a) * sp * (0.5 + Math.random() * .7), vy: 2.5 + Math.random() * 4.6, vz: Math.sin(a) * sp + 1.6,
          rx: Math.random() * 6, ry: Math.random() * 6, rz: Math.random() * 6,
          sx: (Math.random() - .5) * 12, sy: (Math.random() - .5) * 12, sz: (Math.random() - .5) * 12,
          size: 0.1 + Math.random() * 0.09, color: cols[i % cols.length], grav: 6.5, drag: 0.9, life: 2.4 + Math.random() * 0.8, maxLife: 3.2
        });
      }
      if (this.particles.length > 520) this.particles.splice(0, this.particles.length - 520);
    }
    burstSparkles(lane, count = 14, color) {
      const r = this.racers[lane]; if (!r) return;
      const col = color || [2.2, 1.8, 0.5];
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2, sp = 0.8 + Math.random() * 2.6;
        this.particles.push({
          kind: "octa", x: r.x + (Math.random() - .5) * 0.7, y: DECK_Y + 1.4 + Math.random() * 0.6, z: r.z + 0.8 + Math.random() * 1.6,
          vx: Math.cos(a) * sp, vy: 1.2 + Math.random() * 2.2, vz: Math.sin(a) * sp * 0.6 + 0.9,
          rx: Math.random() * 6, ry: Math.random() * 6, rz: Math.random() * 6,
          sx: (Math.random() - .5) * 9, sy: (Math.random() - .5) * 9, sz: (Math.random() - .5) * 9,
          size: 0.07 + Math.random() * 0.07, color: col, grav: 1.8, drag: 1.4, life: 0.55 + Math.random() * 0.45, maxLife: 1.0
        });
      }
    }
    burstSplash(lane, count = 12) {
      const r = this.racers[lane]; if (!r) return;
      const col = [0.55, 0.8, 1.0];
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2, sp = 0.6 + Math.random() * 1.8;
        this.particles.push({
          kind: "octa", x: r.x + Math.cos(a) * 0.4, y: DECK_Y + 0.5, z: r.z + Math.sin(a) * 0.4,
          vx: Math.cos(a) * sp, vy: 1.6 + Math.random() * 1.8, vz: Math.sin(a) * sp, rx: 0, ry: 0, rz: 0,
          sx: 2, sy: 2, sz: 2, size: 0.06 + Math.random() * .05, color: col, grav: 6.0, drag: 0.5, life: 0.55, maxLife: 0.6
        });
      }
    }

    // ---------------- per-frame simulation ----------------
    update(dt, time) {
      this.time = time;
      dt = Math.min(dt, 0.05);
      for (const r of this.racers) {
        const prevZ = r.z;
        if (r.jumpT >= 0) { r.jumpT += dt; if (r.jumpT >= r.jumpDur) r.jumpT = -1; }
        if (r.stumbleT >= 0) { r.stumbleT += dt; if (r.stumbleT >= r.stumbleDur) r.stumbleT = -1; }
        const diff = r.targetZ - r.z;
        if (Math.abs(diff) > 0.001) {
          const k = 1 - Math.exp(-dt * 8.0);
          r.z += diff * k;
          if (Math.abs(r.targetZ - r.z) < 0.004) r.z = r.targetZ;
        }
        r.vel = (r.z - prevZ) / Math.max(dt, 0.0001);
        const speedK = clamp(Math.abs(r.vel) / 20, 0, 1);
        r.runPhase += dt * (this.runActive ? 6.0 + speedK * 8.5 : 3.0 + speedK * 6);
        if (r.celebrate >= 0) {
          r.celebrate += dt;
          if (r.celebrate < 2.5 && r.jumpT < 0) this.triggerJump(r.lane);
          if (r.celebrate > 3.1) { r.celebrate = -1; }
        }
      }
      for (let i = 0; i < 2; i++) {
        const o = this.obstacles[i]; if (!o) continue;
        if (o.state === "clear") {
          o.t += dt;
          if (o.t >= 0.5) this.obstacles[i] = null;
        } else if (o.state === "bump") {
          o.t += dt;
          if (o.t > 2.2) { o.state = "active"; o.t = 0; }
        }
      }
      for (const p of this.particles) {
        p.life -= dt;
        if (p.life <= 0) continue;
        const dragF = Math.exp(-p.drag * dt);
        p.vx *= dragF; p.vz *= dragF; p.vy -= p.grav * dt;
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        p.rx += p.sx * dt; p.ry += p.sy * dt; p.rz += p.sz * dt;
        if (p.y < 0.01) { p.vy = Math.abs(p.vy) * 0.24; p.y = 0.02; p.vx *= 0.6; p.vz *= 0.6; p.sx *= 0.5; }
      }
      if (this.particles.length) {
        let alive = 0;
        for (const p of this.particles) if (p.life > 0) this.particles[alive++] = p;
        this.particles.length = alive;
      }
    }

    // ---------------- rendering ----------------
    beginFrame() {
      const st = this.stats;
      st.drawCalls = 0; st.tris = 0; st.instances = 0; st.drawnChunksMax = 0; st.culledChunks = 0;
      st.activeChunks = this.chunks.size;
    }

    renderView(post, slot, view) {
      const self = this;
      post.renderView(slot, {
        cam: view.cam, prevVP: view.prevVP, viewport: view.viewport, flip: !!view.flip,
        w: view.w, h: view.h,
        time: this.time, quality: view.quality, motionScale: view.motionScale === undefined ? 1 : view.motionScale,
        drawScene: function (cam, pass, info) { self.drawScene(cam, pass, info, view); }
      });
    }

    _commonUniforms(sh, cam, fogD, baked, reflPass) {
      sh.use()
        .setMat4("uViewProj", cam.vp)
        .set3fv("uCamPos", cam.eye)
        .set3fv("uSunDir", SUN_DIR)
        .set3fv("uSunColor", SUN_COLOR)
        .set3fv("uSkyColor", SKY_COLOR)
        .set3fv("uGroundColor", GROUND_COLOR)
        .set3fv("uFogColor", FOG_COLOR)
        .set1f("uFogDensity", fogD)
        .set1f("uBaked", baked ? 1.0 : 0.0)
        .set1f("uReflPass", reflPass ? 1.0 : 0.0)
        .set1f("uTime", this.time);
    }

    drawScene(cam, pass, info, view) {
      const gl = this.gl, q = info.quality, isRefl = pass === "reflection";
      const fogD = q.fog ? 0.0027 : 0.0;
      const time = info.time;
      const st = this.stats;
      gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.colorMask(true, true, true, true);
      // ---- Sky (fullscreen procedural sun + clouds) ----
      gl.disable(gl.DEPTH_TEST); gl.depthMask(false);
      gl.bindVertexArray(this.fsVao);
      this.sky.use()
        .setMat4("uInvViewProj", cam.invVP).set3fv("uCamPos", cam.eye)
        .set3fv("uSunDir", SUN_DIR).set1f("uTime", time);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      st.drawCalls++; st.tris += 1;

      // ---- Water (planar reflection, main pass only) ----
      if (!isRefl) {
        gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true);
        this._commonUniforms(this.waterShader, cam, fogD, q.baked, false);
        const rTex = info.reflTex || this.post.fallbackReflTex;
        this.waterShader
          .bindTex("uReflTex", 0, rTex)
          .setMat4("uReflVP", info.reflVP || E.M4.identity())
          .set1f("uReflOn", info.reflTex && q.reflection ? 1.0 : 0.0)
          .set1f("uWaterZ", cam.eye.z - 62)
          .set1f("uFogDensity", fogD);
        gl.bindVertexArray(this.waterVao);
        gl.drawArrays(gl.TRIANGLES, 0, 6);
        st.drawCalls++; st.tris += 2;
      }

      gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true);

      // ---- Gather visible chunks for this camera (behind-camera culling) ----
      const visible = [];
      for (const c of this.chunks.values()) {
        if (c.z1 < cam.eye.z - 3.0 || c.z0 > cam.eye.z + 150.0) continue;
        visible.push(c);
      }
      visible.sort((a, b) => a.z0 - b.z0);
      if (visible.length > st.drawnChunksMax) st.drawnChunksMax = visible.length;
      const culled = this.chunks.size - visible.length;
      if (culled > st.culledChunks) st.culledChunks = culled;

      // ---- Static chunk geometry (baked lighting + procedural wood texture) ----
      this._commonUniforms(this.staticShader, cam, fogD, q.baked, isRefl);
      this.staticShader.bindTex("uWood", 0, this.wood.tex);
      for (const c of visible) {
        gl.bindVertexArray(c.mesh.vao);
        gl.drawElements(gl.TRIANGLES, c.mesh.count, gl.UNSIGNED_INT, 0);
        st.drawCalls++; st.tris += c.mesh.tris;
      }

      // ---- Reset instanced batches and collect this view's instances ----
      const B = this.batches;
      for (const key in B) B[key].reset();
      for (const c of visible) {
        for (const key in c.inst) {
          const arr = c.inst[key];
          if (arr.length) B[key].addBlock(arr);
        }
        // animated crystals (emissive, floating)
        for (const cr of c.crystals) {
          const y = cr.y + Math.sin(time * 0.9 + cr.phase) * 0.08;
          addInst(B.octa, [cr.x, y, cr.z], [cr.tilt + Math.sin(time * 0.6 + cr.phase) * 0.12, time * 0.45 + cr.phase, 0], [cr.s, cr.h, cr.s], cr.color, 0.95, 0, cr.phase, 1);
        }
        // fireflies drifting and pulsing
        for (const f of c.fireflies) {
          const t = time * f.speed + f.phase;
          const fx = f.x + Math.sin(t * 1.3) * f.r + Math.sin(t * 2.7) * 0.12;
          const fy = f.y + Math.sin(t * 1.9) * 0.3;
          const fz = f.z + Math.cos(t * 1.1) * f.r;
          const pulse = 0.62 + 0.38 * Math.sin(t * 3.4 + f.phase);
          addInst(B.octa, [fx, fy, fz], [time * 1.3 + f.phase, time * 0.9, 0], [0.13, 0.13, 0.13],
            [f.color[0] * pulse, f.color[1] * pulse, f.color[2] * pulse], 1.0, 0, 0, 1);
        }
      }

      // ---- Obstacles (only the active/current ones in view) ----
      for (let lane = 0; lane < 2; lane++) {
        const o = this.obstacles[lane]; if (!o) continue;
        if (o.z < cam.eye.z - 4 || o.z > cam.eye.z + 100) continue;
        drawObstacle(this, lane, o, time);
        const x = lane === 0 ? -LANE_X : LANE_X;
        const shS = o.state === "clear" ? Math.max(0.05, 1 - o.t / 0.46) * 1.95 : 1.95;
        addInst(B.disc, [x, DECK_Y + 0.019, o.z], [0, 0, 0], [shS, 1, shS * 0.62], [0.02, 0.025, 0.035], 0, 0, 0, 1, 0.34);
      }

      // ---- Racers + their blob shadows ----
      for (let lane = 0; lane < 2; lane++) {
        const r = this.racers[lane];
        if (r.z < cam.eye.z - 4 || r.z > cam.eye.z + 135) continue;
        const jh = jumpHeightOf(r);
        // faint lane spotlight under each runner
        addInst(B.disc, [r.x, DECK_Y + 0.018, r.z], [0, 0, 0], [1.35, 1, 1.15], lane === 0 ? [1.5, 1.4, 1.0] : [1.5, 1.1, 0.85], 0, 0, 0, 1, 0.1);
        // blob shadow shrinks while airborne
        const ss = 1.08 * (1 - 0.22 * jh);
        addInst(B.disc, [r.x + jh * 0.1, DECK_Y + 0.024, r.z - jh * 0.25], [0, 0, 0], [ss, 1, ss * 1.15], [0.015, 0.02, 0.03], 0, 0, 0, 1, 0.4 - 0.12 * jh);
        drawRacer(this, lane, r, time);
      }

      // ---- Particles (confetti / sparkles / splashes) ----
      for (const p of this.particles) {
        if (p.life <= 0) continue;
        const fade = clamp(p.life / (p.maxLife * 0.35), 0, 1);
        if (p.kind === "box") {
          addInst(B.box, [p.x, p.y, p.z], [p.rx, p.ry, p.rz], [p.size, p.size * 0.55, p.size * 0.85],
            [p.color[0] * fade, p.color[1] * fade, p.color[2] * fade], 0.45, 0, 0, 1);
        } else {
          const sc = p.size * (0.5 + 0.5 * fade);
          addInst(B.octa, [p.x, p.y, p.z], [p.rx, p.ry, p.rz], [sc, sc, sc],
            [p.color[0] * fade, p.color[1] * fade, p.color[2] * fade], 1.0, 0, 0, 1);
        }
      }

      // ---- Draw instanced geometry ----
      this._commonUniforms(this.instShader, cam, fogD, q.baked, isRefl);
      const opaqueOrder = ["box", "cyl", "cone", "sphere", "leaf", "octa", "reed"];
      for (const key of opaqueOrder) {
        const b = B[key];
        if (!b.n) continue;
        b.upload(); b.draw();
        st.drawCalls++; st.instances += b.n; st.tris += b.n * (b.base.count / 3);
      }
      // transparent blob shadows last (blended, no depth write)
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
      const disc = B.disc;
      if (disc.n) {
        disc.upload(); disc.draw();
        st.drawCalls++; st.instances += disc.n; st.tris += disc.n * (disc.base.count / 3);
      }
      gl.depthMask(true); gl.disable(gl.BLEND);
      gl.bindVertexArray(null);
      // cache current eye for camera use
      this._lastEye = cam.eye;
    }
  }

  World.DECK_Y = DECK_Y;
  World.LANE_X = LANE_X;
  World.CHUNK = CHUNK;
  World.STEP = STEP;
  World.SUN_DIR = SUN_DIR;
  World.OBSTACLE_NAMES = OBSTACLE_NAMES;
  L.World = World;
})();
