// The few WebGL 2 helpers the toy renderer needs.
export function program(gl, name, vs, fs, defines = '') {
  const head = `#version 300 es\nprecision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DShadow;\n${defines}\n`;
  const make = (type, src) => {
    const s = gl.createShader(type); gl.shaderSource(s, head + src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(`${name}: ${gl.getShaderInfoLog(s)}`);
    return s;
  };
  const p = gl.createProgram(); gl.attachShader(p, make(gl.VERTEX_SHADER, vs)); gl.attachShader(p, make(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(`${name}: ${gl.getProgramInfoLog(p)}`);
  const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0;
  for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i), k = a.name.replace(/\[0\]$/, ''); u[k] = { at: gl.getUniformLocation(p, a.name), type: a.type, size: a.size }; }
  return { p, u, name };
}

// Set uniforms by name; names a program does not use are skipped. Textures are given as [unit, texture].
export function uniforms(gl, prog, vals) {
  for (const k in vals) {
    const U = prog.u[k]; if (!U) continue; const v = vals[k];
    switch (U.type) {
      case gl.FLOAT: if (U.size > 1) gl.uniform1fv(U.at, v); else gl.uniform1f(U.at, v); break;
      case gl.INT: case gl.BOOL: gl.uniform1i(U.at, v); break;
      case gl.FLOAT_VEC2: gl.uniform2fv(U.at, v); break;
      case gl.FLOAT_VEC3: gl.uniform3fv(U.at, v); break;
      case gl.FLOAT_VEC4: gl.uniform4fv(U.at, v); break;
      case gl.FLOAT_MAT4: gl.uniformMatrix4fv(U.at, false, v); break;
      case gl.SAMPLER_2D: case gl.SAMPLER_2D_SHADOW: gl.activeTexture(gl.TEXTURE0 + v[0]); gl.bindTexture(gl.TEXTURE_2D, v[1]); gl.uniform1i(U.at, v[0]); break;
      default: throw new Error(`${prog.name}: uniform ${k} has a type the helper does not know`);
    }
  }
}

export function texture(gl, w, h, { internal = gl.RGBA8, format = gl.RGBA, type = gl.UNSIGNED_BYTE, data = null, min = gl.LINEAR, mag = gl.LINEAR, wrap = gl.CLAMP_TO_EDGE, mips = false, aniso = 0 } = {}) {
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.texImage2D(gl.TEXTURE_2D, 0, internal, w, h, 0, format, type, data);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : min); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, mag);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
  if (mips && data) gl.generateMipmap(gl.TEXTURE_2D);
  const ext = aniso && gl.getExtension('EXT_texture_filter_anisotropic');
  if (ext) gl.texParameterf(gl.TEXTURE_2D, ext.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(aniso, gl.getParameter(ext.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
  return t;
}

export function target(gl, color, depth = null) {
  const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f);
  if (color) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, color, 0); else { gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); }
  if (depth) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, depth, 0);
  return f;
}

const F = 5126, UB = 5121;   // gl.FLOAT, gl.UNSIGNED_BYTE

// A mesh, drawn once or many times. attrs: [slot, data, size, type, normalised]. Every copy takes 16 floats: a 3 x 4
// placement (slots 8, 9, 10) and a tint with a random number (slot 11).
export function geometry(gl, attrs, idx, instanced) {
  const vao = gl.createVertexArray(), bufs = []; gl.bindVertexArray(vao);
  for (const [slot, data, size, type = F, norm = false] of attrs) {
    const b = gl.createBuffer(); bufs.push(b); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(slot); gl.vertexAttribPointer(slot, size, type, norm, 0, 0);
  }
  let inst = null;
  if (instanced) {
    inst = gl.createBuffer(); bufs.push(inst); gl.bindBuffer(gl.ARRAY_BUFFER, inst);
    for (let k = 0; k < 4; k++) { gl.enableVertexAttribArray(8 + k); gl.vertexAttribPointer(8 + k, 4, F, false, 64, k * 16); gl.vertexAttribDivisor(8 + k, 1); }
  }
  const e = gl.createBuffer(); bufs.push(e); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, e); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
  gl.bindVertexArray(null);
  return { vao, inst, bufs, count: idx.length, type: idx instanceof Uint32Array ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, room: 0, n: 0 };
}
export const sculpted = (gl, M) => geometry(gl, [[0, M.pos, 3], [1, M.nor, 3], [2, M.col, 4, UB, true], [3, M.srf, 4, UB, true], ...(M.loc ? [[5, M.loc, 4]] : [])], M.idx, true);

export function place(gl, geo, data, n) {   // the copies to draw
  geo.n = n; if (!n) return;
  gl.bindBuffer(gl.ARRAY_BUFFER, geo.inst);
  if (n > geo.room) { geo.room = Math.ceil(n * 1.5); gl.bufferData(gl.ARRAY_BUFFER, geo.room * 64, gl.DYNAMIC_DRAW); }
  gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, n * 16);
}
export function draw(gl, geo) {
  if (geo.inst && !geo.n) return 0;
  gl.bindVertexArray(geo.vao);
  if (geo.inst) gl.drawElementsInstanced(gl.TRIANGLES, geo.count, geo.type, 0, geo.n); else gl.drawElements(gl.TRIANGLES, geo.count, geo.type, 0);
  return geo.count / 3 * (geo.inst ? geo.n : 1);
}
