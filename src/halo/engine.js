import { buildShapes } from './shapes.js';
import { SKY_VERTEX, SKY_FRAGMENT, LIGHT_VERTEX, LIGHT_FRAGMENT } from './shaders.js';

const TAU = Math.PI * 2;
const AWAY = -9; // pointer position meaning "nobody is touching"
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

/**
 * Runs the halo. Scroll position is the single source of truth: dragging the ring
 * and tapping a label both scroll the page, and everything else follows.
 *
 * stops: [{ id, shape, colors: [rgb, rgb] }] in page order, matching labels and sections.
 */
export function startHalo({ canvas, dial, labels, sections, stops }) {
  const root = document.documentElement;
  const ring = dial.querySelector('circle');
  const panels = sections.map((s) => s.firstElementChild);
  const step = TAU / stops.length;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const abort = new AbortController();
  const on = (target, type, fn) => target.addEventListener(type, fn, { signal: abort.signal });
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false });
  root.classList.toggle('no-webgl', !gl);

  // ---------- layout: ring beside the text on wide screens, above it on phones
  let W, H, cx, cy, R, small, activeAngle, dpr;
  let quality = 1;
  function resize() {
    W = root.clientWidth;
    H = innerHeight;
    small = W <= 760;
    R = small ? Math.min(W * 0.31, H * 0.19) : Math.min(W * 0.205, H * 0.34);
    cx = small ? W / 2 : W * 0.7;
    cy = small ? 58 + R * 1.38 : H * 0.51;
    activeAngle = small ? Math.PI / 2 : Math.PI;
    root.style.setProperty('--top', `${cy + R * 1.3 + 34}px`);
    dpr = Math.min(devicePixelRatio || 1, small ? 2 : 1.5) * quality;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ring.setAttribute('cx', cx);
    ring.setAttribute('cy', cy);
    ring.setAttribute('r', R * 1.1);
    ring.setAttribute('stroke-width', Math.max(44, R * 0.28));
  }
  resize();
  let lastW = innerWidth;
  let lastH = innerHeight;
  on(window, 'resize', () => {
    // Phone toolbars sliding away also fire resize; ignore those small changes.
    if (small && innerWidth === lastW && Math.abs(innerHeight - lastH) < 120) return;
    lastW = innerWidth;
    lastH = innerHeight;
    resize();
  });

  // ---------- particles
  const count = gl ? (small ? 6500 : 11000) : 0;
  const shapes = gl ? buildShapes(count) : null;
  const pos = new Float32Array(count * 3); // x, y, depth
  const vel = new Float32Array(count * 2);
  for (let i = 0; i < count; i++) {
    const a = Math.random() * TAU;
    pos[i * 3] = Math.cos(a);
    pos[i * 3 + 1] = Math.sin(a);
    pos[i * 3 + 2] = Math.random();
  }

  // ---------- GPU
  let sky, light, skyBuffer, lightBuffer;
  function program(vertex, fragment) {
    const p = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(p, shader);
    }
    gl.linkProgram(p);
    const u = {};
    for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0; i < n; i++) {
      const { name } = gl.getActiveUniform(p, i);
      u[name] = gl.getUniformLocation(p, name);
    }
    return { p, u };
  }
  function setup() {
    sky = program(SKY_VERTEX, SKY_FRAGMENT);
    light = program(LIGHT_VERTEX, LIGHT_FRAGMENT);
    skyBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, skyBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    lightBuffer = gl.createBuffer();
  }
  if (gl) {
    setup();
    on(canvas, 'webglcontextlost', (e) => e.preventDefault());
    on(canvas, 'webglcontextrestored', setup);
  }

  // ---------- input
  const tilt = [0, 0]; // eased light direction, -1..1
  let aim = [0, 0];
  let px = AWAY;
  let py = AWAY;
  let lastInput = -Infinity;
  let holding = false;
  let hold = 0;
  let drag = null;
  const local = (e) => [(e.clientX - cx) / R, (e.clientY - cy) / R];

  function point(e) {
    [px, py] = local(e);
    lastInput = performance.now();
    aim = [clamp((e.clientX / W - 0.5) * 2, -1, 1), clamp((e.clientY / H - 0.5) * 2, -1, 1)];
  }
  function release() {
    if (holding && hold > 0.3 && !calm) {
      for (let i = 0; i < count; i++) {
        const a = Math.atan2(pos[i * 3 + 1], pos[i * 3]);
        const s = hold * (0.02 + Math.random() * 0.07);
        vel[i * 2] -= Math.cos(a) * s;
        vel[i * 2 + 1] -= Math.sin(a) * s;
      }
    }
    holding = false;
  }
  on(window, 'pointermove', point);
  on(window, 'pointerdown', (e) => {
    point(e);
    if (e.button === 0 && !e.target.closest('a,button,details,p,h2,dl')) holding = true;
  });
  on(window, 'pointerup', (e) => {
    release();
    if (e.pointerType !== 'mouse') px = AWAY;
  });
  on(window, 'pointercancel', () => {
    release();
    px = AWAY;
  });
  on(window, 'blur', release);
  on(document, 'contextmenu', (e) => {
    if (hold > 0.1) e.preventDefault();
  });
  on(window, 'deviceorientation', (e) => {
    if (e.gamma === null || calm || !small) return;
    aim = [clamp(e.gamma / 28, -1, 1), clamp((e.beta - 45) / 28, -1, 1)];
    lastInput = performance.now();
  });

  // ---------- travel
  const goTo = (i) => scrollTo({ top: sections[i].offsetTop, behavior: calm ? 'auto' : 'smooth' });
  labels.forEach((label, i) =>
    on(label, 'click', (e) => {
      e.preventDefault();
      goTo(i);
    }),
  );
  on(ring, 'pointerdown', (e) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    const [x, y] = local(e);
    drag = Math.atan2(y, x);
    ring.setPointerCapture(e.pointerId);
    dial.classList.add('on');
  });
  on(ring, 'pointermove', (e) => {
    if (drag === null) return;
    const [x, y] = local(e);
    const a = Math.atan2(y, x);
    scrollBy(0, (-wrap(a - drag) / step) * H);
    drag = a;
  });
  const drop = () => {
    if (drag === null) return;
    drag = null;
    dial.classList.remove('on');
    goTo(Math.round(journey().at));
  };
  on(ring, 'pointerup', drop);
  on(ring, 'pointercancel', drop);

  // Scroll position as a fractional stop. Long sections hold still until their end is
  // reached; `reading` says how far text has scrolled up over the ring on phones.
  function journey() {
    const y = scrollY;
    let at = 0;
    let reading = 0;
    sections.forEach((s, i) => {
      if (y < s.offsetTop - 1) return;
      const end = s.offsetTop + s.offsetHeight - H;
      const leaving = clamp((y - end) / H, 0, 1);
      at = i + (i < sections.length - 1 ? leaving : 0);
      reading = clamp((Math.min(y, end) - s.offsetTop) / 70, 0, 1) * (1 - clamp(leaving * 3, 0, 1));
    });
    return { at, reading };
  }

  // ---------- frame
  let current = -1;
  let last = 0;
  let time = 0;
  let angle = -0.6;
  let dim = 0;
  let slow = 0;
  let raf = 0;
  const A = [...stops[0].colors[0]];
  const B = [...stops[0].colors[1]];

  function arrive(i) {
    labels.forEach((l, k) => (k === i ? l.setAttribute('aria-current', 'true') : l.removeAttribute('aria-current')));
    if (current >= 0) {
      history.replaceState(null, '', i ? `#${stops[i].id}` : location.pathname);
      if (!calm) {
        for (let k = 0; k < count; k++) {
          const s = 0.03 + Math.random() * 0.04;
          vel[k * 2] -= pos[k * 3 + 1] * s;
          vel[k * 2 + 1] += pos[k * 3] * s;
        }
      }
    }
    current = i;
  }

  function placeText(at, reading) {
    labels.forEach((l, k) => {
      const a = activeAngle + (k - at) * step;
      const r = R * 1.2 + (small ? 22 : 34);
      l.style.transform = `translate(${cx + Math.cos(a) * r}px,${cy + Math.sin(a) * r}px)`;
      // On wide screens the first label would sit on the wordmark, so it fades at home.
      const shown = small ? 1 - reading : k ? 1 : clamp(Math.abs(at) * 2, 0, 1);
      l.style.opacity = shown;
      l.style.pointerEvents = shown > 0.1 ? '' : 'none';
    });
    panels.forEach((p, k) => (p.style.opacity = clamp(1.15 - Math.abs(at - k) * 2.4, 0, 1)));
  }

  function moveParticles(dt) {
    const target = shapes[stops[current].shape];
    const damping = Math.pow(0.86, dt);
    const pull = calm ? 0.2 : 0.018;
    for (let k = 0; k < count; k++) {
      const a = k * 2;
      const b = k * 3;
      const x = pos[b];
      const y = pos[b + 1];
      const z = pos[b + 2];
      let tx = target[a];
      let ty = target[a + 1];
      if (!calm) {
        tx += Math.sin(time * 1.1 + y * 7 + z * 6) * 0.004;
        ty += Math.cos(time * 0.9 + x * 7 + z * 6) * 0.004;
      }
      if (hold > 0.02) {
        const g = Math.atan2(y, x) + 0.35;
        const r = 0.93 + z * 0.06;
        tx += (Math.cos(g) * r - tx) * hold;
        ty += (Math.sin(g) * r - ty) * hold;
      }
      const s = pull * (0.6 + z * 0.8);
      let ax = (tx - x) * s;
      let ay = (ty - y) * s;
      const dx = x - px;
      const dy = y - py;
      const d2 = dx * dx + dy * dy;
      if (d2 < 0.07 && hold < 0.2) {
        const push = ((1 - d2 / 0.07) * 0.011) / (Math.sqrt(d2) + 0.05);
        ax += dx * push;
        ay += dy * push;
      }
      vel[a] = (vel[a] + ax * dt) * damping;
      vel[a + 1] = (vel[a + 1] + ay * dt) * damping;
      pos[b] = x + vel[a] * dt;
      pos[b + 1] = y + vel[a + 1] * dt;
    }
  }

  function use({ p, u }) {
    gl.useProgram(p);
    gl.uniform2f(u.res, canvas.width, canvas.height);
    gl.uniform2f(u.c, cx * dpr, cy * dpr);
    gl.uniform2f(u.ptr, tilt[0], tilt[1]);
    gl.uniform1f(u.R, R * dpr);
    gl.uniform1f(u.ang, angle);
    gl.uniform1f(u.dim, dim);
    gl.uniform3fv(u.A, A);
    gl.uniform3fv(u.B, B);
    return u;
  }
  function attribute(p, name, size) {
    const l = gl.getAttribLocation(p, name);
    gl.enableVertexAttribArray(l);
    gl.vertexAttribPointer(l, size, gl.FLOAT, false, 0, 0);
  }
  function render(at) {
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.disable(gl.BLEND);
    let u = use(sky);
    gl.uniform1f(u.t, calm ? 4 : time);
    gl.uniform1f(u.hold, hold);
    gl.uniform1f(u.rot, -at * step);
    gl.bindBuffer(gl.ARRAY_BUFFER, skyBuffer);
    attribute(sky.p, 'p', 2);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    u = use(light);
    gl.uniform1f(u.ds, dpr * (small ? 0.95 : 1.1));
    gl.bindBuffer(gl.ARRAY_BUFFER, lightBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, pos, gl.DYNAMIC_DRAW);
    attribute(light.p, 'x', 3);
    gl.drawArrays(gl.POINTS, 0, count);
  }

  function frame(ms) {
    raf = requestAnimationFrame(frame);
    const elapsed = ms - last;
    const dt = clamp(elapsed / 16.67, 0.2, 2.5);
    last = ms;
    time += dt / 60;

    const { at, reading } = journey();
    if (Math.round(at) !== current) arrive(Math.round(at));
    placeText(at, reading);
    if (!gl || gl.isContextLost()) return;

    // Slow device: lower the resolution rather than drop frames.
    slow = elapsed > 24 && elapsed < 200 ? slow + 1 : Math.max(0, slow - 2);
    if (slow > 50 && quality > 0.5) {
      quality *= 0.75;
      slow = 0;
      resize();
    }

    const idle = ms - lastInput > 2500;
    if (idle && !calm) aim = [Math.cos(time * 0.35), Math.sin(time * 0.35) * 0.8];
    for (let k = 0; k < 2; k++) tilt[k] += (aim[k] - tilt[k]) * 0.06 * dt;
    const toward = idle || px === AWAY ? Math.atan2(tilt[1], tilt[0]) : Math.atan2(py, px);
    angle += wrap(toward - angle) * 0.07 * dt;
    hold += ((holding ? 1 : 0) - hold) * (holding ? 0.045 : 0.12) * dt;
    dim += ((small ? reading : 0) - dim) * 0.15 * dt;
    const split = 2 + hold * 7;
    root.style.setProperty('--dx', `${(Math.cos(angle) * split).toFixed(2)}px`);
    root.style.setProperty('--dy', `${(Math.sin(angle) * split).toFixed(2)}px`);
    for (let k = 0; k < 3; k++) {
      A[k] += (stops[current].colors[0][k] - A[k]) * 0.05 * dt;
      B[k] += (stops[current].colors[1][k] - B[k]) * 0.05 * dt;
    }
    moveParticles(dt);
    render(at);
  }
  raf = requestAnimationFrame(frame);

  return () => {
    cancelAnimationFrame(raf);
    abort.abort();
  };
}
