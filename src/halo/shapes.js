import { PORTRAIT } from './portrait.js';

// Every shape is a list of [x, y] points in ring units: 0,0 is the centre, 1 is the ring.
const TAU = Math.PI * 2;

function portrait(count) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  const paths = PORTRAIT.map((d) => {
    const path = document.createElementNS(ns, 'path');
    path.setAttribute('d', d);
    svg.append(path);
    return path;
  });
  const lengths = paths.map((p) => p.getTotalLength());
  const total = lengths.reduce((a, b) => a + b, 0);
  const points = [];
  paths.forEach((path, i) => {
    const n = Math.ceil((count * lengths[i]) / total);
    for (let k = 0; k < n; k++) {
      const q = path.getPointAtLength((lengths[i] * (k + 0.5)) / n);
      points.push([q.x, q.y]);
    }
  });
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const scale = 1.56 / (y1 - y0);
  return points.map(([x, y]) => [(x - (x0 + x1) / 2) * scale, (y - (y0 + y1) / 2) * scale]);
}

// Draws with canvas 2D, then keeps every painted pixel as a possible point.
function trace(paint) {
  const size = 300;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const g = canvas.getContext('2d', { willReadFrequently: true });
  g.translate(size / 2, size / 2);
  g.scale(size / 2, size / 2);
  g.strokeStyle = g.fillStyle = '#fff';
  g.lineWidth = 0.014;
  g.lineCap = g.lineJoin = 'round';
  paint(g);
  const { data } = g.getImageData(0, 0, size, size);
  const points = [];
  for (let i = 0; i < size * size; i++) {
    if (data[i * 4 + 3] > 110) points.push([((i % size) / size) * 2 - 1, (Math.floor(i / size) / size) * 2 - 1]);
  }
  return points;
}

const line=(g,...p)=>{g.beginPath();p.forEach((q,i)=>i?g.lineTo(...q):g.moveTo(...q));g.stroke()};
const signedPage=g=>{
  line(g,[-.46,-.7],[.26,-.7],[.46,-.5],[.46,.7],[-.46,.7],[-.46,-.7]);line(g,[.26,-.7],[.26,-.5],[.46,-.5]);
  [[-.42,.05],[-.3,.3],[-.18,.22],[-.06,.3]].forEach(([y,x])=>line(g,[-.32,y],[x,y]));
  g.lineWidth=.034;g.beginPath();g.moveTo(-.36,.42);g.bezierCurveTo(-.2,.3,-.12,-.02,-.05,.12);g.bezierCurveTo(0,.26,-.18,.5,-.14,.42);g.bezierCurveTo(-.06,.26,.04,.24,.03,.36);g.bezierCurveTo(.02,.5,.12,.2,.16,.3);g.bezierCurveTo(.18,.46,.3,.3,.62,.22);g.stroke();
  g.lineWidth=.01;line(g,[-.34,.52],[.34,.52]);
};
const portal=g=>{
  for(let k=0;k<5;k++){const w=.52-k*.085,t=-.18+k*.03;g.lineWidth=.026-k*.004;g.beginPath();g.moveTo(-w,.56);g.lineTo(-w,t);g.arc(0,t,w,Math.PI,0);g.lineTo(w,.56);g.stroke()}
  g.lineWidth=.014;[.56,.63,.7].forEach((y,i)=>line(g,[-.58-i*.05+.04,y],[.54+i*.05,y]));
  g.beginPath();g.arc(0,-.06,.07,0,TAU);g.fill();
  for(let a=0;a<12;a++){const t=a/12*TAU;line(g,[Math.cos(t)*.1,-.06+Math.sin(t)*.1],[Math.cos(t)*.145,-.06+Math.sin(t)*.145])}
};
const leaf=(g,x,y,tx,ty,bend)=>{
  const nx=-(ty-y)*bend,ny=(tx-x)*bend,mx=(x+tx)/2,my=(y+ty)/2;
  g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(mx+nx,my+ny,tx,ty);g.quadraticCurveTo(mx-nx,my-ny,x,y);g.stroke();line(g,[x,y],[x+(tx-x)*.82,y+(ty-y)*.82]);
};
const sprout=g=>{
  g.lineWidth=.03;g.beginPath();g.moveTo(0,.3);g.bezierCurveTo(-.05,.08,.05,-.12,0,-.36);g.stroke();
  g.lineWidth=.02;leaf(g,0,-.34,.02,-.76,.42);leaf(g,.01,-.12,.56,-.42,.42);leaf(g,-.01,.06,-.56,-.22,.42);
  g.lineWidth=.026;line(g,[-.42,.3],[.42,.3],[.42,.42],[-.42,.42],[-.42,.3]);line(g,[-.35,.42],[-.26,.74],[.26,.74],[.35,.42]);
};
const CREATURE_PIXELS=['..#.....#..','.##.....##.','.#########.','##..###..##','##.####.###','###########','.###...###.','..#######..','.#.#...#.#.','##.......##'];
const creature=g=>CREATURE_PIXELS.forEach((r,y)=>[...r].forEach((c,x)=>{if(c=='#')g.fillRect(-.63+x*.115,-.56+y*.115,.092,.092)}));

// Four identical ovals sharing one centre, turned by equal steps.
function orbits(count) {
  const rings = 4;
  const long = 0.76;
  const short = 0.27;
  const points = [];
  while (points.length < count) {
    const a = Math.random() * TAU;
    // Keep points in proportion to arc length, so light doesn't bunch up at the tips.
    if (Math.random() * long > Math.hypot(long * Math.sin(a), short * Math.cos(a))) continue;
    const glow = (Math.random() - 0.5) * 0.035;
    const x = Math.cos(a) * (long + glow);
    const y = Math.sin(a) * (short + glow);
    const turn = ((points.length % rings) * Math.PI) / rings;
    points.push([x * Math.cos(turn) - y * Math.sin(turn), x * Math.sin(turn) + y * Math.cos(turn)]);
  }
  return points;
}

// Spreads exactly `count` particles over a shape, with a little jitter so it reads as light.
function spread(points, count, ordered) {
  const out = new Float32Array(count * 2);
  const jitter = ordered ? 0.004 : 0.007;
  for (let i = 0; i < count; i++) {
    const p = points[Math.floor((ordered ? i / count : Math.random()) * points.length)];
    out[i * 2] = p[0] + (Math.random() - 0.5) * jitter;
    out[i * 2 + 1] = p[1] + (Math.random() - 0.5) * jitter;
  }
  return out;
}

export function buildShapes(count) {
  return {
    portrait: spread(portrait(count), count, true),
    signedPage: spread(trace(signedPage), count),
    portal: spread(trace(portal), count),
    sprout: spread(trace(sprout), count),
    creature: spread(trace(creature), count),
    orbits: spread(orbits(count), count),
  };
}
