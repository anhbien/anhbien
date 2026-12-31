import { buildShapes } from './shapes.js';
import { SKY_VERTEX, SKY_FRAGMENT, LIGHT_VERTEX, LIGHT_FRAGMENT } from './shaders.js';
import { getMotion } from './motion.js';

const TAU = Math.PI * 2;
const AWAY = -9; // pointer position meaning "nobody is touching"
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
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
  const headings = sections.map((s) => s.querySelector('h1,h2'));
  const step = TAU / stops.length;
  const landscapePhone = matchMedia('(max-height: 500px) and (orientation: landscape)'); // as in styles.css
  const abort = new AbortController();
  const on = (target, type, fn) => target.addEventListener(type, fn, { signal: abort.signal });
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false });
  root.classList.toggle('no-webgl', !gl);

  // ---------- layout: ring beside the text on wide screens and sideways phones, below it on upright phones
  let W, H, cx, cy, R, small, short, activeAngle, dpr;
  const LABEL_ROOM = 44; // upright phones: space for the active label between text and wheel
  let halfWidths = [];
  let quality = 1;
  const dockedR = () => Math.min(W * 0.34, H * 0.24);
  function resize() {
    W = root.clientWidth;
    H = innerHeight;
    short = landscapePhone.matches;
    small = !short && W <= 760;
    root.classList.toggle('wheel', small);
    root.style.setProperty('--h', `${H}px`);
    if (small) {
      // Half the wheel shows at the bottom edge; moveWheel() raises it at the last stop.
      cx = W / 2;
      cy ??= H;
      R = dockedR();
      root.style.setProperty('--room', `${H - R * 1.2 - LABEL_ROOM}px`);
    } else {
      R = Math.min(W * 0.205, H * 0.34);
      cx = W * 0.7;
      cy = H * 0.51;
    }
    if (short) {
      // Every label fits the height, and the ring sits as far right as its labels and
      // the resume link in the corner allow. Text gets the rest of the width.
      R = Math.min((H / 2 - 34) / 1.2, W * 0.14);
      const r = R * 1.2;
      cx = W - Math.max(r * 0.9 + 81, r * 0.225 + 170);
      cy = H / 2;
      root.style.setProperty('--column', `${cx - r - 40 - 45 - 32}px`);
    }
    activeAngle = small ? -Math.PI / 2 : Math.PI;
    measureLabels();
    dpr = Math.min(devicePixelRatio || 1, small || short ? 2 : 1.5) * quality;
    canvas.width = W * dpr;
    canvas.height = canvas.clientHeight * dpr; // taller than H on phones, to reach behind the toolbar
    placeRing();
  }
  function placeRing() {
    ring.setAttribute('cx', cx);
    ring.setAttribute('cy', cy);
    ring.setAttribute('r', R * 1.1);
    ring.setAttribute('stroke-width', Math.max(small ? 72 : 44, R * 0.28));
  }
  // Half of each label's text width, to keep names beside the ring on screen.
  function measureLabels() {
    const text = document.createRange();
    halfWidths = labels.map((l) => {
      text.selectNodeContents(l);
      return text.getBoundingClientRect().width / 2;
    });
  }
  resize();
  document.fonts?.ready.then(measureLabels);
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
  const count = gl ? (small ? 8000 : 11000) : 0;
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
    if (holding && hold > 0.3 && !getMotion().paused) {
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
    if (e.gamma === null || getMotion().paused || !getMotion().tilt || !small) return;
    aim = [clamp(e.gamma / 28, -1, 1), clamp((e.beta - 45) / 28, -1, 1)];
    lastInput = performance.now();
  });

  // ---------- travel
  // On upright phones each section starts one screen early, so its text can fade
  // in already in place (see .wheel in styles.css).
  const startOf = (i) => sections[i].offsetTop + (small && i ? H : 0);
  const endOf = (i) =>
    small && i < sections.length - 1 ? sections[i + 1].offsetTop : sections[i].offsetTop + sections[i].offsetHeight - H;
  const goTo = (i) => scrollTo({ top: startOf(i), behavior: getMotion().paused ? 'auto' : 'smooth' });
  labels.forEach((label, i) =>
    on(label, 'click', (e) => {
      e.preventDefault();
      goTo(i);
      // Keyboard and screen reader users continue from the section, not the label.
      headings[i].focus({ preventScroll: true });
    }),
  );
  // The angle under the pointer. Only the top of the phone wheel shows, so there a
  // sideways swipe counts instead: just over half the screen's width is one stop.
  const dragPosition = (e) => {
    if (small) return (e.clientX / (W * 0.55)) * step;
    const [x, y] = local(e);
    return Math.atan2(y, x);
  };
  // Tabbing into text that is still waiting unseen brings its stop into view.
  on(document, 'focusin', (e) => {
    const i = panels.findIndex((p) => p.contains(e.target));
    if (small && i >= 0 && i !== current) goTo(i);
  });
  on(ring, 'pointerdown', (e) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    drag = dragPosition(e);
    ring.setPointerCapture(e.pointerId);
    dial.classList.add('on');
  });
  on(ring, 'pointermove', (e) => {
    if (drag === null) return;
    const now = dragPosition(e);
    scrollBy(0, (-wrap(now - drag) / step) * H);
    drag = now;
  });
  const drop = () => {
    if (drag === null) return false;
    drag = null;
    dial.classList.remove('on');
    return true;
  };
  on(ring, 'pointerup', () => drop() && goTo(Math.round(journey())));
  // A vertical swipe is handed to the browser as a normal scroll, so don't snap.
  on(ring, 'pointercancel', drop);

  // Scroll position as a fractional stop. Long sections hold still until their end is
  // reached.
  function journey() {
    const y = scrollY;
    let at = 0;
    sections.forEach((s, i) => {
      if (y < startOf(i) - 1) return;
      const leaving = clamp((y - endOf(i)) / H, 0, 1);
      at = i + (i < sections.length - 1 ? leaving : 0);
    });
    return at;
  }

  // Upright phones: the wheel stays half below the bottom edge and only turns. On the way
  // to the last stop it rises until all of it shows, shrinking if the text leaves less room.
  const textBottom = (i) => panels[i].lastElementChild.getBoundingClientRect().bottom;
  function moveWheel(at, dt) {
    const end = stops.length - 1;
    const rise = smooth(end - 0.6, end, at);
    const bottom = innerHeight; // follows the phone's toolbar, unlike H
    let targetR = dockedR();
    let targetY = bottom;
    if (rise > 0) {
      const fullR = Math.min(targetR, (bottom - 16 - textBottom(end) - LABEL_ROOM) / 2.4);
      targetR += (Math.max(fullR, W * 0.2) - targetR) * rise;
      targetY -= (16 + targetR * 1.2) * rise;
    }
    const ease = getMotion().paused ? 1 : Math.min(1, 0.3 * dt);
    R += (targetR - R) * ease;
    cy += (targetY - cy) * ease;
    placeRing();
  }

  // Text longer than the space above the wheel fades out before reaching it.
  function fadeAbove(panel, edge, box) {
    const long = panel.lastElementChild.getBoundingClientRect().bottom > edge + 4;
    const y = edge - box.top;
    panel.style.maskImage = long ? `linear-gradient(#000 ${y - 12}px, #0000 ${y + 16}px)` : '';
    // Clipped as well, so hidden links can't be tapped through the wheel.
    panel.style.clipPath = long ? `inset(-8px -20px ${box.bottom - edge - 16}px)` : '';
  }

  // ---------- frame
  let current = -1;
  let last = 0;
  let time = 4;
  let angle = -0.6;
  let slow = 0;
  let raf = 0;
  const A = [...stops[0].colors[0]];
  const B = [...stops[0].colors[1]];

  function arrive(i) {
    labels.forEach((l, k) => (k === i ? l.setAttribute('aria-current', 'true') : l.removeAttribute('aria-current')));
    if (current >= 0) {
      history.replaceState(null, '', i ? `#${stops[i].id}` : location.pathname);
      if (!getMotion().paused) {
        for (let k = 0; k < count; k++) {
          const s = 0.03 + Math.random() * 0.04;
          vel[k * 2] -= pos[k * 3 + 1] * s;
          vel[k * 2 + 1] += pos[k * 3] * s;
        }
      }
    }
    current = i;
  }

  function placeText(at) {
    labels.forEach((l, k) => {
      const a = activeAngle + (k - at) * step;
      const r = R * 1.2 + (small ? 22 : short ? 20 + 20 * Math.abs(Math.cos(a)) : 34);
      const edge = halfWidths[k] + 6;
      const x = clamp(cx + Math.cos(a) * r, edge, W - edge);
      l.style.transform = `translate(${x}px,${cy + Math.sin(a) * r}px) translate(-50%,-50%)`;
      // On wide screens the first label would sit on the wordmark, so it fades at home.
      const shown = small ? clamp((1.5 - Math.abs(k - at)) * 4, 0, 1) : k || short ? 1 : clamp(Math.abs(at) * 2, 0, 1);
      l.style.opacity = shown;
      // Hidden, not just transparent, so focus never lands on a label nobody can see. On
      // phones only the nearest labels fit, so the rest stay focusable and show on focus.
      l.style.visibility = shown > 0.1 || small ? '' : 'hidden';
      l.style.pointerEvents = shown > 0.1 ? '' : 'none';
    });
    // Beside the ring, text cross-fades. On phones it leaves upward with the scroll, and the
    // next text fades in already in place.
    let under = 0; // how much text is sliding beneath the buttons at the top
    panels.forEach((p, k) => {
      let shown = clamp(1.15 - Math.abs(at - k) * 2.4, 0, 1);
      if (small) {
        shown = 1 - smooth(at < k ? 0.15 : 0.3, 0.5, Math.abs(at - k));
        if (shown) {
          const box = p.getBoundingClientRect();
          under = shown * clamp((70 - box.top) / 24, 0, 1);
          fadeAbove(p, cy - R * 1.2 - LABEL_ROOM, box);
        }
      } else if (p.style.clipPath) p.style.maskImage = p.style.clipPath = '';
      p.style.opacity = shown;
      p.classList.toggle('away', shown < 0.1);
    });
    root.style.setProperty('--under', under);
  }

  function moveParticles(dt) {
    const target = shapes[stops[current].shape];
    const damping = Math.pow(0.86, dt);
    const { paused } = getMotion();
    const pull = paused ? 0.2 : 0.018;
    for (let k = 0; k < count; k++) {
      const a = k * 2;
      const b = k * 3;
      const x = pos[b];
      const y = pos[b + 1];
      const z = pos[b + 2];
      let tx = target[a];
      let ty = target[a + 1];
      if (!paused) {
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
    gl.uniform1f(u.t, time);
    gl.uniform1f(u.hold, hold);
    gl.uniform1f(u.wash, small ? 0.35 : 0);
    gl.uniform1f(u.rot, -at * step);
    gl.bindBuffer(gl.ARRAY_BUFFER, skyBuffer);
    attribute(sky.p, 'p', 2);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    u = use(light);
    gl.uniform1f(u.ds, dpr * 1.1);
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
    if (!getMotion().paused) time += dt / 60;

    const at = journey();
    if (Math.round(at) !== current) arrive(Math.round(at));
    if (small) moveWheel(at, dt);
    placeText(at);
    if (!gl || gl.isContextLost()) return;

    // Slow device: lower the resolution rather than drop frames.
    slow = elapsed > 24 && elapsed < 200 ? slow + 1 : Math.max(0, slow - 2);
    if (slow > 50 && quality > 0.5) {
      quality *= 0.75;
      slow = 0;
      resize();
    }

    const idle = ms - lastInput > 2500;
    if (idle && !getMotion().paused) aim = [Math.cos(time * 0.35), Math.sin(time * 0.35) * 0.8];
    for (let k = 0; k < 2; k++) tilt[k] += (aim[k] - tilt[k]) * 0.06 * dt;
    const toward = idle || px === AWAY ? Math.atan2(tilt[1], tilt[0]) : Math.atan2(py, px);
    angle += wrap(toward - angle) * 0.07 * dt;
    hold += ((holding ? 1 : 0) - hold) * (holding ? 0.045 : 0.12) * dt;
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
  // The phone layout changes where stops are, so redo the browser's jump to a linked stop.
  const linked = stops.findIndex((s) => `#${s.id}` === location.hash);
  if (small && linked > 0) scrollTo({ top: startOf(linked), behavior: 'instant' });
  raf = requestAnimationFrame(frame);

  return () => {
    cancelAnimationFrame(raf);
    abort.abort();
  };
}
