// Lari Lari 3D — engine.js
// Tiny dependency-free WebGL2 engine: math, shaders, meshes, GPU instancing and
// the post-processing pipeline (planar reflection target, HDR bloom, camera
// motion blur, ACES tone map + colour grade).
(function () {
  "use strict";
  const L = (window.LARI3D = window.LARI3D || {});
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;

  // ---------------------------------------------------------------------------
  // Math
  // ---------------------------------------------------------------------------
  const M4 = {
    create() { const o = new Float32Array(16); o[0] = o[5] = o[10] = o[15] = 1; return o; },
    identity(out) {
      const o = out || new Float32Array(16);
      o[0] = 1; o[1] = 0; o[2] = 0; o[3] = 0; o[4] = 0; o[5] = 1; o[6] = 0; o[7] = 0;
      o[8] = 0; o[9] = 0; o[10] = 1; o[11] = 0; o[12] = 0; o[13] = 0; o[14] = 0; o[15] = 1;
      return o;
    },
    // Column-major multiply: out = a * b
    mul(aIn, bIn, out) {
      let a = aIn, b = bIn;
      if (out && (out === aIn || out === bIn)) { a = Array.from(aIn); b = Array.from(bIn); }
      const o = out || new Float32Array(16);
      for (let c = 0; c < 4; c++) {
        const b0 = b[c * 4], b1 = b[c * 4 + 1], b2 = b[c * 4 + 2], b3 = b[c * 4 + 3];
        o[c * 4]     = a[0] * b0 + a[4] * b1 + a[8]  * b2 + a[12] * b3;
        o[c * 4 + 1] = a[1] * b0 + a[5] * b1 + a[9]  * b2 + a[13] * b3;
        o[c * 4 + 2] = a[2] * b0 + a[6] * b1 + a[10] * b2 + a[14] * b3;
        o[c * 4 + 3] = a[3] * b0 + a[7] * b1 + a[11] * b2 + a[15] * b3;
      }
      return o;
    },
    perspective(fovy, aspect, near, far) {
      const f = 1 / Math.tan(fovy / 2), nf = 1 / (near - far);
      const o = new Float32Array(16);
      o[0] = f / aspect; o[5] = f; o[10] = (far + near) * nf; o[11] = -1;
      o[14] = 2 * far * near * nf;
      return o;
    },
    lookAt(eye, target, up) {
      let zx = eye[0] - target[0], zy = eye[1] - target[1], zz = eye[2] - target[2];
      let zl = Math.hypot(zx, zy, zz) || 1; zx /= zl; zy /= zl; zz /= zl;
      let xx = up[1] * zz - up[2] * zy, xy = up[2] * zx - up[0] * zz, xz = up[0] * zy - up[1] * zx;
      let xl = Math.hypot(xx, xy, xz) || 1; xx /= xl; xy /= xl; xz /= xl;
      const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
      const o = new Float32Array(16);
      o[0] = xx; o[1] = yx; o[2] = zx; o[3] = 0;
      o[4] = xy; o[5] = yy; o[6] = zy; o[7] = 0;
      o[8] = xz; o[9] = yz; o[10] = zz; o[11] = 0;
      o[12] = -(xx * eye[0] + xy * eye[1] + xz * eye[2]);
      o[13] = -(yx * eye[0] + yy * eye[1] + yz * eye[2]);
      o[14] = -(zx * eye[0] + zy * eye[1] + zz * eye[2]);
      o[15] = 1;
      return o;
    },
    // T(p) * Rz(rz) * Ry(ry) * Rx(rx) * S(s)
    compose(p, r, s, out) {
      const px = p[0], py = p[1], pz = p[2];
      const rx = r ? r[0] : 0, ry = r ? r[1] : 0, rz = r ? r[2] : 0;
      const sx = s ? s[0] : 1, sy = s ? s[1] : 1, sz = s ? s[2] : 1;
      const cx = Math.cos(rx), snx = Math.sin(rx);
      const cy = Math.cos(ry), sny = Math.sin(ry);
      const cz = Math.cos(rz), snz = Math.sin(rz);
      // Rotation matrix R = Rz * Ry * Rx (columns)
      const r00 = cz * cy, r10 = snz * cy, r20 = -sny;
      const r01 = cz * sny * snx - snz * cx, r11 = snz * sny * snx + cz * cx, r21 = cy * snx;
      const r02 = cz * sny * cx + snz * snx, r12 = snz * sny * cx - cz * snx, r22 = cy * cx;
      const o = out || new Float32Array(16);
      o[0] = r00 * sx; o[1] = r10 * sx; o[2] = r20 * sx; o[3] = 0;
      o[4] = r01 * sy; o[5] = r11 * sy; o[6] = r21 * sy; o[7] = 0;
      o[8] = r02 * sz; o[9] = r12 * sz; o[10] = r22 * sz; o[11] = 0;
      o[12] = px; o[13] = py; o[14] = pz; o[15] = 1;
      return o;
    },
    invert(m) {
      // Gauss-Jordan; only used a few times per frame so clarity wins.
      const A = new Float64Array(16), I = new Float64Array(16);
      for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) A[r * 4 + c] = m[c * 4 + r];
      for (let i = 0; i < 4; i++) I[i * 4 + i] = 1;
      for (let c = 0; c < 4; c++) {
        let piv = c, best = Math.abs(A[c * 4 + c]);
        for (let r = c + 1; r < 4; r++) {
          const v = Math.abs(A[r * 4 + c]);
          if (v > best) { best = v; piv = r; }
        }
        if (best < 1e-12) return M4.identity();
        if (piv !== c) {
          for (let k = 0; k < 4; k++) {
            let t = A[c * 4 + k]; A[c * 4 + k] = A[piv * 4 + k]; A[piv * 4 + k] = t;
            t = I[c * 4 + k]; I[c * 4 + k] = I[piv * 4 + k]; I[piv * 4 + k] = t;
          }
        }
        const d = 1 / A[c * 4 + c];
        for (let k = 0; k < 4; k++) { A[c * 4 + k] *= d; I[c * 4 + k] *= d; }
        for (let r = 0; r < 4; r++) {
          if (r === c) continue;
          const f = A[r * 4 + c];
          if (!f) continue;
          for (let k = 0; k < 4; k++) { A[r * 4 + k] -= f * A[c * 4 + k]; I[r * 4 + k] -= f * I[c * 4 + k]; }
        }
      }
      const o = new Float32Array(16);
      for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) o[c * 4 + r] = I[r * 4 + c];
      return o;
    },
    point(m, x, y, z) {
      return [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]];
    },
    dir(m, x, y, z) {
      return [m[0] * x + m[4] * y + m[8] * z, m[1] * x + m[5] * y + m[9] * z, m[2] * x + m[6] * y + m[10] * z];
    }
  };

  const V3 = {
    add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
    sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
    mul: (a, s) => [a[0] * s, a[1] * s, a[2] * s],
    dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
    cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    len: a => Math.hypot(a[0], a[1], a[2]),
    norm(a) { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
    lerp: (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]
  };

  // ---------- deterministic random helpers ----------
  function hashStr(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
    return h >>> 0;
  }
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // ---------- camera ----------
  function makeCamera(eye, target, up, fov, aspect, near = 0.12, far = 380) {
    const view = M4.lookAt(eye, target, up);
    const proj = M4.perspective(fov, Math.max(0.05, aspect), near, far);
    const vp = M4.mul(proj, view);
    const invVP = M4.invert(vp);
    return { eye: eye.slice(), target: target.slice(), up: up.slice(), fov, aspect, near, far, view, proj, vp, invVP };
  }
  function reflectCamera(cam) {
    const e = cam.eye, t = cam.target;
    return makeCamera([e[0], -e[1], e[2]], [t[0], -t[1], t[2]], [0, -1, 0], cam.fov, cam.aspect, cam.near, cam.far);
  }

  // ---------------------------------------------------------------------------
  // GL helpers
  // ---------------------------------------------------------------------------
  function compileShader(gl, type, src, name) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      const log = gl.getShaderInfoLog(sh);
      gl.deleteShader(sh);
      throw new Error("Shader compile failed (" + name + "): " + log);
    }
    return sh;
  }

  class Shader {
    constructor(gl, vsSrc, fsSrc, name = "shader") {
      this.gl = gl; this.name = name; this._loc = new Map();
      const vs = compileShader(gl, gl.VERTEX_SHADER, vsSrc, name + ".vs");
      const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSrc, name + ".fs");
      const p = gl.createProgram();
      gl.attachShader(p, vs); gl.attachShader(p, fs); gl.linkProgram(p);
      gl.deleteShader(vs); gl.deleteShader(fs);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
        const log = gl.getProgramInfoLog(p);
        gl.deleteProgram(p);
        throw new Error("Program link failed (" + name + "): " + log);
      }
      this.id = p;
    }
    use() { this.gl.useProgram(this.id); return this; }
    loc(name) {
      if (this._loc.has(name)) return this._loc.get(name);
      const l = this.gl.getUniformLocation(this.id, name);
      this._loc.set(name, l);
      return l;
    }
    set1i(name, v) { const l = this.loc(name); if (l) this.gl.uniform1i(l, v); return this; }
    set1f(name, v) { const l = this.loc(name); if (l) this.gl.uniform1f(l, v); return this; }
    set2f(name, x, y) { const l = this.loc(name); if (l) this.gl.uniform2f(l, x, y); return this; }
    set3f(name, x, y, z) { const l = this.loc(name); if (l) this.gl.uniform3f(l, x, y, z); return this; }
    set4f(name, x, y, z, w) { const l = this.loc(name); if (l) this.gl.uniform4f(l, x, y, z, w); return this; }
    set3fv(name, v) { const l = this.loc(name); if (l) this.gl.uniform3fv(l, v); return this; }
    set4fv(name, v) { const l = this.loc(name); if (l) this.gl.uniform4fv(l, v); return this; }
    setMat4(name, m) { const l = this.loc(name); if (l) this.gl.uniformMatrix4fv(l, false, m); return this; }
    bindTex(name, unit, tex, target) {
      const gl = this.gl;
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(target || gl.TEXTURE_2D, tex);
      this.set1i(name, unit);
      return this;
    }
  }

  function detectHDR(gl) {
    try {
      const has = !!(gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float"));
      if (!has) return false;
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, 4, 4, 0, gl.RGBA, gl.HALF_FLOAT, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      const fb = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.deleteFramebuffer(fb); gl.deleteTexture(tex);
      return ok;
    } catch (e) { return false; }
  }

  function createColorTexture(gl, w, h, hdr) {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    if (hdr) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return tex;
  }

  function createTarget(gl, w, h, hdr, depthKind = null) {
    w = Math.max(1, w | 0); h = Math.max(1, h | 0);
    const tex = createColorTexture(gl, w, h, hdr);
    const fb = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    let depthTex = null, depthRb = null;
    if (depthKind === "texture") {
      depthTex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, depthTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, w, h, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, depthTex, 0);
    } else if (depthKind === "renderbuffer") {
      depthRb = gl.createRenderbuffer();
      gl.bindRenderbuffer(gl.RENDERBUFFER, depthRb);
      gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depthRb);
    }
    const status = gl.checkFramebufferStatus(gl.FRAMEBUFFER);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    if (status !== gl.FRAMEBUFFER_COMPLETE) throw new Error("Framebuffer incomplete: 0x" + status.toString(16));
    return { fb, tex, depthTex, depthRb, w, h };
  }

  function deleteTarget(gl, t) {
    if (!t) return;
    try {
      if (t.fb) gl.deleteFramebuffer(t.fb);
      if (t.tex) gl.deleteTexture(t.tex);
      if (t.depthTex) gl.deleteTexture(t.depthTex);
      if (t.depthRb) gl.deleteRenderbuffer(t.depthRb);
    } catch (e) { /* ignore */ }
  }

  function createSolidTexture(gl, rgba) {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(rgba));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return tex;
  }

  // ---------------------------------------------------------------------------
  // Mesh creation
  // Base mesh (for instanced geometry): aPos(0) aNormal(1) aColor(2) aWind(3)
  // ---------------------------------------------------------------------------
  function createBaseMesh(gl, d) {
    const n = d.pos.length / 3;
    const inter = new Float32Array(n * 10);
    for (let i = 0; i < n; i++) {
      const o = i * 10;
      inter[o] = d.pos[i * 3]; inter[o + 1] = d.pos[i * 3 + 1]; inter[o + 2] = d.pos[i * 3 + 2];
      if (d.normal) { inter[o + 3] = d.normal[i * 3]; inter[o + 4] = d.normal[i * 3 + 1]; inter[o + 5] = d.normal[i * 3 + 2]; }
      else { inter[o + 4] = 1; }
      if (d.color) { inter[o + 6] = d.color[i * 3]; inter[o + 7] = d.color[i * 3 + 1]; inter[o + 8] = d.color[i * 3 + 2]; }
      else { inter[o + 6] = 1; inter[o + 7] = 1; inter[o + 8] = 1; }
      inter[o + 9] = d.wind ? d.wind[i] : 0;
    }
    const vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, inter, gl.STATIC_DRAW);
    const ibo = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
    const use32 = n > 65535;
    const idx = use32 ? new Uint32Array(d.index) : new Uint16Array(d.index);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
    return { vbo, ibo, count: d.index.length, indexType: use32 ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT };
  }

  // Static world mesh: aPos(0) aNormal(1) aColor(2) aUv(3) aWind(4) aBake(5)
  // data = { verts: Float32Array (15 floats/vertex), indices: Uint32Array }
  function createStaticMesh(gl, data) {
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, data.verts, gl.STATIC_DRAW);
    const stride = 15 * 4;
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, stride, 0);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, stride, 3 * 4);
    gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 3, gl.FLOAT, false, stride, 6 * 4);
    gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 2, gl.FLOAT, false, stride, 9 * 4);
    gl.enableVertexAttribArray(4); gl.vertexAttribPointer(4, 1, gl.FLOAT, false, stride, 11 * 4);
    gl.enableVertexAttribArray(5); gl.vertexAttribPointer(5, 3, gl.FLOAT, false, stride, 12 * 4);
    const ibo = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, data.indices, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    return { vao, vbo, ibo, count: data.indices.length, tris: data.indices.length / 3 };
  }

  // Dynamic object mesh: aPos(0) aNormal(1) aColor(2)
  // data = { verts: Float32Array (9 floats/vertex), indices: Uint32Array }
  function createObjectMesh(gl, data) {
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, data.verts, gl.STATIC_DRAW);
    const stride = 9 * 4;
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, stride, 0);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, stride, 3 * 4);
    gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 3, gl.FLOAT, false, stride, 6 * 4);
    const ibo = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, data.indices, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    return { vao, vbo, ibo, count: data.indices.length, tris: data.indices.length / 3 };
  }

  function deleteMesh(gl, m) {
    if (!m) return;
    try { gl.deleteVertexArray(m.vao); } catch (e) { /* ignore */ }
    try { gl.deleteBuffer(m.vbo); } catch (e) { /* ignore */ }
    try { gl.deleteBuffer(m.ibo); } catch (e) { /* ignore */ }
  }

  // ---------------------------------------------------------------------------
  // GPU instanced batches
  // Instance block = 24 floats: mat4 (columns) + rgba + data(vec4)
  // ---------------------------------------------------------------------------
  const INST_STRIDE = 24;
  class InstancedBatch {
    constructor(gl, base, capacity = 256, name = "batch") {
      this.gl = gl; this.base = base; this.name = name; this.capacity = Math.max(8, capacity);
      this.data = new Float32Array(this.capacity * INST_STRIDE);
      this.n = 0;
      this.vbo = gl.createBuffer();
      this.vao = gl.createVertexArray();
      gl.bindVertexArray(this.vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, base.vbo);
      const stride = 10 * 4;
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, stride, 0);
      gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, stride, 3 * 4);
      gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 3, gl.FLOAT, false, stride, 6 * 4);
      gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 1, gl.FLOAT, false, stride, 9 * 4);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, base.ibo);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo);
      const isz = INST_STRIDE * 4;
      for (let i = 0; i < 4; i++) {
        const loc = 4 + i;
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, 4, gl.FLOAT, false, isz, i * 16);
        gl.vertexAttribDivisor(loc, 1);
      }
      gl.enableVertexAttribArray(8); gl.vertexAttribPointer(8, 4, gl.FLOAT, false, isz, 64); gl.vertexAttribDivisor(8, 1);
      gl.enableVertexAttribArray(9); gl.vertexAttribPointer(9, 4, gl.FLOAT, false, isz, 80); gl.vertexAttribDivisor(9, 1);
      gl.bindVertexArray(null);
    }
    reset() { this.n = 0; return this; }
    _grow(need) {
      let cap = this.capacity;
      while (cap < need) cap *= 2;
      const data = new Float32Array(cap * INST_STRIDE);
      data.set(this.data.subarray(0, this.n * INST_STRIDE));
      this.data = data; this.capacity = cap;
    }
    // Add one instance from a Float32Array/array of 24 floats (or plain JS array of numbers)
    addBlock(block) {
      if (this.n + 1 > this.capacity) this._grow(this.n + 1);
      if (block.length !== INST_STRIDE) {
        // allow a whole multiple of 24
      }
      const count = block.length / INST_STRIDE;
      if (this.n + count > this.capacity) this._grow(this.n + count);
      this.data.set(block, this.n * INST_STRIDE);
      this.n += count;
      return this;
    }
    add(m, r, g, b, a = 1, d0 = 0, d1 = 0, d2 = 0, d3 = 1) {
      if (this.n >= this.capacity) this._grow(this.n + 1);
      const o = this.n * INST_STRIDE, d = this.data;
      for (let i = 0; i < 16; i++) d[o + i] = m[i];
      d[o + 16] = r; d[o + 17] = g; d[o + 18] = b; d[o + 19] = a;
      d[o + 20] = d0; d[o + 21] = d1; d[o + 22] = d2; d[o + 23] = d3;
      this.n++;
      return this;
    }
    upload() {
      if (this.n <= 0) return this;
      const gl = this.gl;
      gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo);
      gl.bufferData(gl.ARRAY_BUFFER, this.data.subarray(0, this.n * INST_STRIDE), gl.DYNAMIC_DRAW);
      return this;
    }
    draw() {
      if (this.n <= 0) return;
      const gl = this.gl;
      gl.bindVertexArray(this.vao);
      gl.drawElementsInstanced(gl.TRIANGLES, this.base.count, this.base.indexType, 0, this.n);
      gl.bindVertexArray(null);
    }
  }

  // Write a 24-float instance block into a plain array (used when building chunks).
  function pushInstance(arr, m, r, g, b, a = 1, d0 = 0, d1 = 0, d2 = 0, d3 = 1) {
    for (let i = 0; i < 16; i++) arr.push(m[i]);
    arr.push(r, g, b, a, d0, d1, d2, d3);
  }
  // Push a transformed primitive (box etc.) directly from TRS.
  const _tmpM = new Float32Array(16);
  function pushTRS(arr, p, r, s, color, a = 1, data = null) {
    M4.compose(p, r, s, _tmpM);
    pushInstance(arr, _tmpM, color[0], color[1], color[2], a,
      data ? data[0] : 0, data ? data[1] : 0, data ? data[2] : 0, data ? data[3] : 1);
  }

  // ---------------------------------------------------------------------------
  // Post-processing
  // ---------------------------------------------------------------------------
  const FS_TRI_VS = `#version 300 es
  precision highp float;
  out vec2 vUv;
  void main() {
    vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
    vUv = p;
    gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
  }`;

  const BRIGHT_FS = `#version 300 es
  precision highp float;
  in vec2 vUv; out vec4 outColor;
  uniform sampler2D uTex; uniform vec2 uTexel; uniform float uThreshold; uniform float uKnee;
  vec3 fetch(vec2 uv) { return min(texture(uTex, uv).rgb, vec3(12.0)); }
  void main() {
    vec3 c = fetch(vUv + uTexel * vec2(-0.5, -0.5)) + fetch(vUv + uTexel * vec2(0.5, -0.5))
           + fetch(vUv + uTexel * vec2(-0.5, 0.5)) + fetch(vUv + uTexel * vec2(0.5, 0.5));
    c *= 0.25;
    float br = max(c.r, max(c.g, c.b));
    float soft = clamp(br - uThreshold + uKnee, 0.0, 2.0 * uKnee);
    soft = soft * soft / (4.0 * uKnee + 1e-4);
    float contrib = max(soft, br - uThreshold) / max(br, 1e-4);
    outColor = vec4(c * contrib, 1.0);
  }`;

  const DOWN_FS = `#version 300 es
  precision highp float;
  in vec2 vUv; out vec4 outColor;
  uniform sampler2D uTex; uniform vec2 uTexel;
  void main() {
    vec3 c = texture(uTex, vUv + uTexel * vec2(-1.0, -1.0)).rgb
           + texture(uTex, vUv + uTexel * vec2( 1.0, -1.0)).rgb
           + texture(uTex, vUv + uTexel * vec2(-1.0,  1.0)).rgb
           + texture(uTex, vUv + uTexel * vec2( 1.0,  1.0)).rgb;
    outColor = vec4(c * 0.25, 1.0);
  }`;

  const UP_FS = `#version 300 es
  precision highp float;
  in vec2 vUv; out vec4 outColor;
  uniform sampler2D uLow; uniform sampler2D uHigh; uniform vec2 uLowTexel;
  void main() {
    vec2 t = uLowTexel;
    vec3 s = texture(uLow, vUv).rgb * 4.0;
    s += (texture(uLow, vUv + vec2(-t.x, 0.0)).rgb + texture(uLow, vUv + vec2(t.x, 0.0)).rgb
        + texture(uLow, vUv + vec2(0.0, -t.y)).rgb + texture(uLow, vUv + vec2(0.0, t.y)).rgb) * 2.0;
    s += texture(uLow, vUv + vec2(-t.x, -t.y)).rgb + texture(uLow, vUv + vec2(t.x, -t.y)).rgb
       + texture(uLow, vUv + vec2(-t.x, t.y)).rgb + texture(uLow, vUv + vec2(t.x, t.y)).rgb;
    s *= 0.0625;
    outColor = vec4(s + texture(uHigh, vUv).rgb, 1.0);
  }`;

  const COMPOSITE_FS = `#version 300 es
  precision highp float;
  in vec2 vUv; out vec4 outColor;
  uniform sampler2D uScene; uniform sampler2D uBloom; uniform sampler2D uDepth;
  uniform vec2 uResolution;
  uniform mat4 uInvViewProj; uniform mat4 uPrevViewProj;
  uniform float uMotion; uniform float uBloomStrength; uniform float uExposure;
  uniform float uColorGrade; uniform float uFlip; uniform float uTime; uniform float uVignette;

  float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }
  vec3 aces(vec3 x) {
    return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
  }
  void main() {
    vec2 uv = mix(vUv, 1.0 - vUv, uFlip);
    vec2 vel = vec2(0.0);
    if (uMotion > 0.0001) {
      float depth = texture(uDepth, uv).r;
      if (depth < 0.9999) {
        vec4 wp = uInvViewProj * vec4(uv * 2.0 - 1.0, depth * 2.0 - 1.0, 1.0);
        wp /= wp.w;
        vec4 pc = uPrevViewProj * vec4(wp.xyz, 1.0);
        if (abs(pc.w) > 1e-5) {
          vec2 prevUv = pc.xy / pc.w * 0.5 + 0.5;
          vel = uv - prevUv;
          // uv is in scene space; a 180-degree flipped output reverses the on-screen direction.
          if (uFlip > 0.5) vel = -vel;
        }
      }
      // clamp to sensible screen-space velocity
      float vl = length(vel);
      if (vl > 0.055) vel *= 0.055 / vl;
    }
    vec3 col = vec3(0.0);
    if (uMotion > 0.0001) {
      const int TAPS = 8;
      for (int i = 0; i < TAPS; i++) {
        float t = (float(i) + 0.5) / float(TAPS) - 0.5;
        vec2 suv = clamp(uv + vel * t * uMotion * 1.7, vec2(0.001), vec2(0.999));
        col += texture(uScene, suv).rgb;
      }
      col /= float(TAPS);
    } else {
      col = texture(uScene, uv).rgb;
    }
    if (uBloomStrength > 0.0001) col += texture(uBloom, uv).rgb * uBloomStrength;

    col *= uExposure;
    col = aces(col);
    col = pow(max(col, vec3(0.0)), vec3(1.0 / 2.2));
    if (uColorGrade > 0.5) {
      float l = dot(col, vec3(0.299, 0.587, 0.114));
      col = mix(vec3(l), col, 1.12);
      // split tone: teal shadows, warm highlights
      col += vec3(-0.018, 0.010, 0.036) * (1.0 - smoothstep(0.0, 0.55, l));
      col += vec3(0.034, 0.012, -0.028) * smoothstep(0.45, 1.0, l);
      col = (col - 0.5) * 1.06 + 0.5;
      vec2 q = vUv - 0.5;
      col *= 1.0 - dot(q, q) * 0.62 * uVignette;
      col += (hash12(gl_FragCoord.xy + fract(uTime) * 311.0) - 0.5) * 0.016;
    }
    outColor = vec4(clamp(col, 0.0, 1.0), 1.0);
  }`;

  class PostFX {
    constructor(gl) {
      this.gl = gl;
      this.hdr = detectHDR(gl);
      this.fsVao = gl.createVertexArray();
      this.blackTex = createSolidTexture(gl, [0, 0, 0, 255]);
      this.fallbackReflTex = createSolidTexture(gl, [92, 86, 112, 255]);
      this.bright = new Shader(gl, FS_TRI_VS, BRIGHT_FS, "post.bright");
      this.down = new Shader(gl, FS_TRI_VS, DOWN_FS, "post.down");
      this.up = new Shader(gl, FS_TRI_VS, UP_FS, "post.up");
      this.composite = new Shader(gl, FS_TRI_VS, COMPOSITE_FS, "post.composite");
      this.slots = [this._emptySlot(), this._emptySlot()];
      this.postDraws = 0;
      this._cam = null; this._rcam = null;
    }
    _emptySlot() { return { main: null, refl: null, downs: [], ups: [], bloomSig: "" }; }
    _clearSlot(s) {
      const gl = this.gl;
      deleteTarget(gl, s.main); s.main = null;
      deleteTarget(gl, s.refl); s.refl = null;
      s.downs.forEach(t => deleteTarget(gl, t)); s.downs = [];
      s.ups.forEach(t => deleteTarget(gl, t)); s.ups = [];
      s.bloomSig = "";
    }
    _ensureSlot(s, w, h, q) {
      const gl = this.gl;
      if (!s.main || s.main.w !== w || s.main.h !== h) {
        deleteTarget(gl, s.main);
        s.main = createTarget(gl, w, h, this.hdr, "texture");
        // normalize the sampled depth precision
        gl.bindTexture(gl.TEXTURE_2D, s.main.depthTex);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
        gl.bindTexture(gl.TEXTURE_2D, null);
      }
      if (q.reflection) {
        const rw = Math.max(2, Math.round(w * q.reflectionScale));
        const rh = Math.max(2, Math.round(h * q.reflectionScale));
        if (!s.refl || s.refl.w !== rw || s.refl.h !== rh) {
          deleteTarget(gl, s.refl);
          s.refl = createTarget(gl, rw, rh, this.hdr, "renderbuffer");
        }
      } else if (s.refl) {
        deleteTarget(gl, s.refl); s.refl = null;
      }
      if (q.bloom) {
        const L = Math.max(2, q.bloomLevels | 0);
        const sig = w + "x" + h + ":" + L;
        if (s.bloomSig !== sig) {
          s.downs.forEach(t => deleteTarget(gl, t)); s.ups.forEach(t => deleteTarget(gl, t));
          s.downs = []; s.ups = [];
          let cw = w, ch = h;
          for (let i = 0; i < L; i++) {
            cw = Math.max(2, cw >> 1); ch = Math.max(2, ch >> 1);
            s.downs.push(createTarget(gl, cw, ch, this.hdr, null));
          }
          for (let i = 0; i < L - 1; i++) {
            const d = s.downs[i];
            s.ups.push(createTarget(gl, d.w, d.h, this.hdr, null));
          }
          s.bloomSig = sig;
        }
      }
    }
    // view = { cam, prevVP, viewport:[x,y,w,h] in canvas px, flip, time, drawScene, quality }
    renderView(slotIndex, view) {
      const gl = this.gl, q = view.quality, s = this.slots[slotIndex];
      const w = Math.max(2, view.w | 0), h = Math.max(2, view.h | 0);
      this._ensureSlot(s, w, h, q);
      gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
      gl.colorMask(true, true, true, true);

      let reflTex = null, reflVP = null;
      if (q.reflection && s.refl) {
        reflTex = s.refl.tex;
        gl.bindFramebuffer(gl.FRAMEBUFFER, s.refl.fb);
        gl.viewport(0, 0, s.refl.w, s.refl.h);
        gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true);
        gl.clearColor(0.55, 0.42, 0.38, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        const rcam = reflectCamera(view.cam);
        view.drawScene(rcam, "reflection", { time: view.time, quality: q, hdr: this.hdr, reflTex: null, reflVP: null, fallbackReflTex: this.fallbackReflTex });
        reflTex = s.refl.tex; reflVP = rcam.vp;
      }

      // Main HDR pass
      gl.bindFramebuffer(gl.FRAMEBUFFER, s.main.fb);
      gl.viewport(0, 0, w, h);
      gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true);
      gl.clearColor(0.0, 0.0, 0.0, 1.0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      view.drawScene(view.cam, "main", {
        time: view.time, quality: q, hdr: this.hdr,
        reflTex, reflVP, fallbackReflTex: this.fallbackReflTex
      });

      // Bloom chain
      let bloomTex = this.blackTex;
      gl.disable(gl.DEPTH_TEST); gl.depthMask(false);
      gl.bindVertexArray(this.fsVao);
      gl.activeTexture(gl.TEXTURE0);
      if (q.bloom && s.downs.length) {
        const L = s.downs.length;
        // bright prefilter + downsample to level 0
        gl.bindFramebuffer(gl.FRAMEBUFFER, s.downs[0].fb);
        gl.viewport(0, 0, s.downs[0].w, s.downs[0].h);
        this.bright.use()
          .bindTex("uTex", 0, s.main.tex)
          .set2f("uTexel", 1 / w, 1 / h)
          .set1f("uThreshold", this.hdr ? q.bloomThreshold : 0.72)
          .set1f("uKnee", q.bloomKnee);
        gl.drawArrays(gl.TRIANGLES, 0, 3); this.postDraws++;
        // downsample
        this.down.use();
        for (let i = 1; i < L; i++) {
          const src = s.downs[i - 1], dst = s.downs[i];
          gl.bindFramebuffer(gl.FRAMEBUFFER, dst.fb);
          gl.viewport(0, 0, dst.w, dst.h);
          this.down.bindTex("uTex", 0, src.tex).set2f("uTexel", 1 / src.w, 1 / src.h);
          gl.drawArrays(gl.TRIANGLES, 0, 3); this.postDraws++;
        }
        // upsample + add
        this.up.use();
        for (let i = L - 2; i >= 0; i--) {
          const low = (i === L - 2) ? s.downs[L - 1] : s.ups[i + 1];
          const high = s.downs[i], dst = s.ups[i];
          gl.bindFramebuffer(gl.FRAMEBUFFER, dst.fb);
          gl.viewport(0, 0, dst.w, dst.h);
          this.up.bindTex("uLow", 0, low.tex).bindTex("uHigh", 1, high.tex).set2f("uLowTexel", 1 / low.w, 1 / low.h);
          gl.drawArrays(gl.TRIANGLES, 0, 3); this.postDraws++;
        }
        bloomTex = s.ups[0].tex;
      }

      // Composite straight to the canvas viewport
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(view.viewport[0], view.viewport[1], view.viewport[2], view.viewport[3]);
      gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
      this.composite.use()
        .bindTex("uScene", 0, s.main.tex)
        .bindTex("uBloom", 1, bloomTex)
        .bindTex("uDepth", 2, s.main.depthTex)
        .set2f("uResolution", w, h)
        .setMat4("uInvViewProj", view.cam.invVP)
        .setMat4("uPrevViewProj", view.prevVP || view.cam.vp)
        .set1f("uMotion", q.motionBlur ? (view.motionScale !== undefined ? view.motionScale : 1.0) : 0.0)
        .set1f("uBloomStrength", q.bloom ? q.bloomStrength : 0.0)
        .set1f("uExposure", q.exposure || 1.0)
        .set1f("uColorGrade", q.colorGrade ? 1.0 : 0.0)
        .set1f("uFlip", view.flip ? 1.0 : 0.0)
        .set1f("uTime", view.time)
        .set1f("uVignette", q.vignette !== undefined ? q.vignette : 1.0);
      gl.drawArrays(gl.TRIANGLES, 0, 3); this.postDraws++;
      gl.bindVertexArray(null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }
    beginFrame() {
      const gl = this.gl;
      this.postDraws = 0;
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, gl.canvas.width, gl.canvas.height);
      gl.disable(gl.SCISSOR_TEST);
      gl.clearColor(0.02, 0.03, 0.06, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
    }
  }

  L.Engine = {
    TAU, clamp, lerp, M4, V3, hashStr, mulberry32, makeCamera, reflectCamera,
    Shader, createBaseMesh, createStaticMesh, createObjectMesh, deleteMesh,
    InstancedBatch, pushInstance, pushTRS, INST_STRIDE, PostFX, createSolidTexture
  };
})();
