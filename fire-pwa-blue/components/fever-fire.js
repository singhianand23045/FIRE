// ─────────────────────────────────────────────────────────────
// FEVER mode — the fire
//
// The green room is lit softly from above. In FEVER the same room is lit
// from below by a real fire. This is one WebGL shader (flames, firelight,
// the red room) plus a 2D layer for sparks. No images, no libraries.
//
//   heat   0–1.4  how high the flames stand (0.3 = the empty bottom third)
//   room   0–1    how far the red room has climbed over the green one
//   light  0–1    how brightly the fire lights the room (0 = black room)
//
// It sits behind every screen, so it never blinks when screens change.
// ─────────────────────────────────────────────────────────────

const VERT = 'attribute vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }';

const FRAG = `
precision highp float;
uniform vec2  u_res;
uniform float u_t, u_heat, u_room, u_light, u_flare;

float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  f = f*f*f*(f*(f*6.-15.)+10.);
  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y);
}
float fbm(vec2 p){
  float v = 0., a = .5;
  mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
  for (int i = 0; i < 5; i++){ v += a * noise(p); p = m * p; a *= .5; }
  return v;
}

// Colour of hot gas: deep red, then orange, then yellow, near-white only at the core.
vec3 hot(float t){
  t = clamp(t, 0., 1.25);
  return vec3(1.30 * pow(t, .95), .66 * pow(t, 2.2), .13 * pow(t, 5.));
}

// One sheet of flame. Gas rises fast, stretches into tongues, and is torn by turbulence.
// Returns heat: 0 outside, about 1 in the core. Thin bright veins, dark gaps between them.
float flame(vec2 uv, float h, float scale, float speed, float seed){
  float y = uv.y / max(h, .001);
  if (y > 1.9) return 0.;
  vec2 q = vec2(uv.x * scale + seed, uv.y * scale * .40 - u_t * speed);
  float sway = fbm(vec2(uv.x * 1.6 + seed, uv.y * 1.2 - u_t * .55)) - .5;
  q.x += sway * (.5 + 2.6 * y);
  vec2 w = vec2(fbm(q * .8 + 3.1), fbm(q * .8 + vec2(7.7, -u_t * .3)));
  float n = fbm(q + (w - .5) * 1.5);
  float vein = 1. - abs(2. * fbm(q * vec2(1.7, .9) + (w - .5) * 2.2 + 19.) - 1.);
  vein = pow(clamp(vein, 0., 1.), 3.2);
  float tall = .45 + 1.05 * fbm(vec2(uv.x * 3.1 + seed * 3., u_t * .55 + seed)); // some tongues stand higher
  float body = 1. - y / tall;
  float f = body * .95 + (n - .54) * (1.7 + 1.1 * min(y, 1.));
  f = smoothstep(.0, 1.15, f);
  return f * (.42 + .85 * vein);
}

void main(){
  vec2 uv = gl_FragCoord.xy / u_res;           // y = 0 at the bottom
  vec2 p  = vec2((uv.x - .5) * u_res.x / u_res.y, uv.y);
  float heat = u_heat * (1. + u_flare * .38);

  // ── The red room: same shape as the green one, light source moved to the floor ──
  float flick = .93 + .07 * noise(vec2(u_t * 5.3, 1.)) + .05 * (noise(vec2(u_t * 11., 7.)) - .5);
  float d = length(vec2(p.x * 1.15, uv.y * .92 + .04));
  float wash = exp(-d * 1.75);
  vec3 room = mix(vec3(.150, .014, .018), vec3(.600, .062, .030), clamp(wash * 1.55, 0., 1.));
  room += vec3(.40, .115, .022) * pow(wash, 2.6) * (1. + u_flare * .9);
  room *= (.30 + .70 * u_light) * mix(1., flick, .8) * (1. + u_flare * .22) * step(.0001, u_light) ;
  room *= smoothstep(0., .25, u_light + .02);
  room *= .84 - .30 * smoothstep(.18, .62, abs(uv.x - .5) * 1.25) * smoothstep(.05, .6, uv.y); // dark at the sides, like the green room

  // The room climbs like fire through paper: a ragged edge with a glowing rim.
  float edge = u_room * 1.5 - .22 + (fbm(vec2(p.x * 5., uv.y * 3. - u_t * .9)) - .5) * .30;
  float cover = u_room >= .999 ? 1. : smoothstep(edge, edge - .10, uv.y) * step(.001, u_room);
  float rim = u_room >= .999 ? 0. : cover * (1. - smoothstep(0., .16, edge - uv.y)) * step(.001, u_room);

  // ── Flames: a soft sheet behind, a sharper one in front ──
  vec3 fire = vec3(0.);
  if (heat > .005) {
    float sc = mix(1.5, 1., smoothstep(.1, .5, heat)); // a small fire has small tongues
    float back  = flame(p, heat * 1.35, 4.2 * sc, 1.10, 4.7);
    float front = flame(p, heat, 7.0 * sc, 1.70, 11.3);
    fire  = hot(back * .80) * .70;
    fire += hot(front * (1.02 + .22 * u_flare)) * 1.05;
    // Coals on the floor: dark crust, cracks glowing between the lumps.
    vec2 c = vec2(p.x * 15., uv.y * 30.);
    float lump = fbm(c + 40.), crack = pow(1. - abs(2. * fbm(c * .8 + 9. + .2 * fbm(vec2(u_t * .25, p.x * 3.))) - 1.), 5.);
    float floorH = .028 + .022 * fbm(vec2(p.x * 6., 3.));
    float bed = smoothstep(floorH, floorH * .35, uv.y);
    float breathe = .72 + .28 * noise(vec2(p.x * 5., u_t * .7));
    fire = mix(fire, fire * .35 + hot((.20 + .85 * crack) * breathe) * (.55 + .5 * lump), bed * smoothstep(.0, .05, heat));
    fire *= flick;
  }

  // Firelight that spills on whatever is behind (this is what tints the green room).
  vec3 spill = vec3(.62, .13, .03) * exp(-uv.y * mix(7., 2.6, clamp(heat, 0., 1.))) * smoothstep(0., .3, heat) * .55 * (1. - cover);

  vec3 col = room * cover + hot(.72) * rim * .85 + fire + spill;
  col = 1. - exp(-col * 1.55);                               // soft shoulder: bright, never clipped flat
  col = max(col, 0.);
  float a = clamp(max(cover, max(col.r, max(col.g, col.b))), 0., 1.); // never brighter than its own alpha: Safari is strict about it
  col += (hash(gl_FragCoord.xy + fract(u_t)) - .5) / 160.;   // breaks up banding in the dark reds
  gl_FragColor = vec4(min(clamp(col, 0., 1.), vec3(a)), a);
}`;

const reduced = () => !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
const inOut = (t) => t * t * (3 - 2 * t);

export function createFire(app) {
  const wrap = document.createElement('div');
  wrap.className = 'fv-fire';
  wrap.innerHTML = '<div class="fv-fire__green"></div><canvas class="fv-fire__gl"></canvas><canvas class="fv-fire__sparks"></canvas>';
  app.insertBefore(wrap, app.firstChild);
  const green = wrap.children[0], cv = wrap.children[1], sv = wrap.children[2];
  const gl = cv.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: false });
  const sx = sv.getContext('2d');

  // Without a graphics chip, or when the phone takes it away in the background, a plain red room stands in.
  let U = null;
  function light() {
    const sh = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error('fire shader: ' + gl.getShaderInfoLog(s));
      return s;
    };
    try {
      const pr = gl.createProgram();
      gl.attachShader(pr, sh(gl.VERTEX_SHADER, VERT));
      gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG));
      gl.linkProgram(pr); gl.useProgram(pr);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(pr, 'p');
      gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      U = Object.fromEntries(['res', 't', 'heat', 'room', 'light', 'flare'].map((k) => [k, gl.getUniformLocation(pr, 'u_' + k)]));
    } catch (e) { U = null; console.warn('[FIRE]', e.message); }
    wrap.classList.toggle('no-gl', !U);
  }
  if (gl) light(); else wrap.classList.add('no-gl');
  cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); U = null; wrap.classList.add('no-gl'); });
  cv.addEventListener('webglcontextrestored', () => { light(); size(); });

  let W = 0, H = 0, sharp = 0.66;
  function size() {
    W = app.clientWidth || innerWidth; H = app.clientHeight || innerHeight;
    // Fire is soft: two thirds of a CSS pixel is plenty, and it keeps phones cool.
    cv.width = Math.round(W * sharp); cv.height = Math.round(H * sharp);
    sv.width = W * 2; sv.height = H * 2;
    if (U) gl.viewport(0, 0, cv.width, cv.height);
  }
  size();
  addEventListener('resize', size);

  // ── Values that glide ──
  const v = { heat: 0, room: 0, light: 0, dim: 0 }; // dim darkens the green room (1 = black)
  const glides = {};
  function set(target, ms = 0) {
    for (const k in target) {
      if (!ms) { v[k] = target[k]; delete glides[k]; } else glides[k] = { from: v[k], to: target[k], t0: performance.now(), ms };
    }
    wake();
  }
  let flare = 0, flareTo = 0;
  const leap = (k = 1) => { flareTo = Math.max(flareTo, k); wake(); };

  // ── Sparks: thrown up by the flames, so you can see where they come from ──
  const sparks = [];
  function spark(burst) {
    const top = Math.min(v.heat, 1) * H;
    sparks.push({
      x: W * (0.5 + (Math.random() - 0.5) * 0.95), y: H - top * (0.15 + Math.random() * 0.45),
      vx: (Math.random() - 0.5) * 26, vy: -(90 + Math.random() * 150) * (burst ? 1.5 : 1),
      life: 0, max: 0.9 + Math.random() * 1.5, r: 0.5 + Math.random() * 1.0, w: Math.random() * 6.3,
    });
  }
  let owed = 0;
  function drawSparks(dt) {
    sx.setTransform(2, 0, 0, 2, 0, 0);
    sx.clearRect(0, 0, W, H);
    if (v.heat > 0.1) owed += dt * (5 + 20 * v.heat + 55 * flare);
    while (owed > 1) { owed--; if (sparks.length < 90) spark(flare > 0.3); }
    sx.globalCompositeOperation = 'lighter';
    sx.lineCap = 'round';
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.life += dt;
      const q = s.life / s.max;
      if (q >= 1) { sparks.splice(i, 1); continue; }
      s.vx += Math.sin(s.w + s.life * 7) * 90 * dt;
      s.vy *= 1 - 0.35 * dt;
      const px = s.x, py = s.y;
      s.x += s.vx * dt; s.y += s.vy * dt;
      const a = (1 - q) * (0.6 + 0.4 * Math.sin(s.life * 31 + s.w));
      // White-gold when it leaves the fire, dull red as it cools.
      sx.strokeStyle = `rgba(255,${Math.round(205 - 130 * q)},${Math.round(120 - 105 * q)},${a.toFixed(3)})`;
      sx.lineWidth = s.r * (1.3 - 0.6 * q);
      sx.beginPath(); sx.moveTo(px - s.vx * 0.022, py - s.vy * 0.022); sx.lineTo(s.x, s.y); sx.stroke();
    }
    sx.globalCompositeOperation = 'source-over';
  }

  // ── Loop: only runs while there is something burning ──
  let raf = 0, last = 0, clock = Math.random() * 40, pace = 16, seen = 0;
  function frame(t) {
    // If the phone falls behind (under ~45 frames a second), paint fewer pixels, not fewer frames.
    pace += (Math.min(100, t - last) - pace) * 0.05;
    if (++seen > 50 && pace > 22 && sharp > 0.3) { sharp *= 0.75; seen = 0; pace = 16; size(); }
    const dt = Math.min(0.05, (t - last) / 1000 || 0.016); last = t;
    clock += dt * (reduced() ? 0.25 : 1);
    for (const k in glides) {
      const g = glides[k], q = Math.min(1, (t - g.t0) / g.ms);
      v[k] = g.from + (g.to - g.from) * inOut(Math.max(0, q));
      if (q >= 1) delete glides[k];
    }
    // A flare leaps up quickly and sinks back slowly, the way fire takes fuel.
    if (flareTo > flare) { flare += (flareTo - flare) * Math.min(1, dt * 9); if (flareTo - flare < 0.04) flareTo = 0; } else { flareTo = 0; flare *= Math.exp(-dt * 1.7); }
    green.style.filter = v.dim > 0.001 ? `brightness(${(1 - v.dim).toFixed(3)})` : '';
    if (U) {
      gl.uniform2f(U.res, cv.width, cv.height);
      gl.uniform1f(U.t, clock); gl.uniform1f(U.heat, v.heat); gl.uniform1f(U.room, v.room);
      gl.uniform1f(U.light, v.light); gl.uniform1f(U.flare, flare);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    drawSparks(dt);
    const alive = v.heat > 0.001 || v.room > 0.001 || flare > 0.01 || sparks.length || Object.keys(glides).length;
    raf = alive ? requestAnimationFrame(frame) : 0;
  }
  function wake() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }

  return {
    set, leap, values: v,
    reset() { for (const k in glides) delete glides[k]; Object.assign(v, { heat: 0, room: 0, light: 0, dim: 0 }); flare = flareTo = owed = 0; sparks.length = 0; wake(); },
  };
}
