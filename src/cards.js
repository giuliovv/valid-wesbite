// "What we solve": four small animated scenes built from the hero scene's own arm, materials and lighting.
// buildCard(name) returns { scene, camera, update(t) } where update is a pure function of time, so the same code makes the static posters (tools/render-cards.mjs).
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const M = {
  steel: new THREE.MeshStandardMaterial({ color: 0x8c9b91, metalness: .87, roughness: .29, envMapIntensity: .8 }), dark: new THREE.MeshStandardMaterial({ color: 0x101a15, metalness: .72, roughness: .32 }),
  casing: new THREE.MeshStandardMaterial({ color: 0x4d6253, metalness: .8, roughness: .35 }), brass: new THREE.MeshStandardMaterial({ color: 0x98866a, metalness: .8, roughness: .26 }),
  rubber: new THREE.MeshStandardMaterial({ color: 0x080c09, roughness: .86 }), light: new THREE.MeshStandardMaterial({ color: 0xc6e5ad, emissive: 0xb8f59c, emissiveIntensity: 1.5, roughness: .5 }),
  glass: new THREE.MeshStandardMaterial({ color: 0x9fc4b0, metalness: .1, roughness: .08, transparent: true, opacity: .22 }),
  alert: new THREE.MeshStandardMaterial({ color: 0xe8c27a, emissive: 0xd89a3a, emissiveIntensity: 1.1, roughness: .5 }),
};
const mesh = (g, m, p, pos = [0, 0, 0]) => { const o = new THREE.Mesh(g, m); o.position.set(...pos); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
const box = (p, s, pos, m = M.dark) => mesh(new THREE.BoxGeometry(...s), m, p, pos);
const cyl = (p, r, h, pos, m = M.steel, seg = 40) => mesh(new THREE.CylinderGeometry(r, r, h, seg), m, p, pos);
const ring = (p, r, t, pos, m = M.steel) => { const o = mesh(new THREE.TorusGeometry(r, t, 10, 56), m, p, pos); o.rotation.x = Math.PI / 2; return o; };
const bolt = (p, pos, r = .028) => cyl(p, r, .025, pos, M.steel, 6);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const ease = THREE.MathUtils.smootherstep;
// position along keyframes [[u, Vector3], ...] with eased segments
function along(u, keys) {
  if (u <= keys[0][0]) return keys[0][1].clone(); if (u >= keys[keys.length - 1][0]) return keys[keys.length - 1][1].clone();
  for (let i = 1; i < keys.length; i++) if (u < keys[i][0]) return keys[i - 1][1].clone().lerp(keys[i][1], ease((u - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0]), 0, 1));
  return keys[keys.length - 1][1].clone();
}
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

function gear(r, m, teeth) {
  const g = new THREE.Group(); ring(g, r * .72, r * .16, [0, 0, 0], m); ring(g, .07, .025, [0, 0, 0], m);
  for (let i = 0; i < teeth; i++) { const a = i / teeth * Math.PI * 2; const t = box(g, [r * .25, .085, r * .19], [Math.cos(a) * r * .92, 0, Math.sin(a) * r * .92], m); t.rotation.y = -a; }
  for (let i = 0; i < 5; i++) { const a = i * Math.PI * 2 / 5; const s = box(g, [r * .8, .06, .045], [Math.cos(a) * r * .4, 0, Math.sin(a) * r * .4], m); s.rotation.y = -a; }
  return g;
}
function bench(scene, x, z, w, d, h) {
  const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
  box(g, [w, .12, d], [0, h - .06, 0]); box(g, [w - .025, .015, d - .025], [0, h + .007, 0], M.casing);
  for (const bx of [-w * .38, w * .38]) for (const bz of [-d * .35, d * .35]) { box(g, [.065, h - .12, .065], [bx, (h - .12) / 2, bz]); cyl(g, .06, .04, [bx, .02, bz], M.rubber); }
  return g;
}
function arm(scene, x, z) {
  const base = new THREE.Group(); base.position.set(x, 0, z); scene.add(base);
  box(base, [.85, .1, .85], [0, .05, 0], M.casing); for (const bx of [-.33, .33]) for (const bz of [-.33, .33]) bolt(base, [bx, .12, bz], .034);
  cyl(base, .29, .2, [0, .2, 0]); cyl(base, .215, .65, [0, .58, 0], M.casing); cyl(base, .225, .055, [0, .85, 0], M.light); cyl(base, .24, .16, [0, .95, 0]);
  const yaw = new THREE.Group(); yaw.position.y = 1.12; base.add(yaw); const upper = new THREE.Group(); yaw.add(upper); const UL = 1.5, LL = 1.4;
  function link(p, len, wd) {
    const s = new THREE.Shape(), r = .09; s.moveTo(r, -wd / 2); s.lineTo(len - r, -wd / 2); s.quadraticCurveTo(len, -wd / 2, len, -wd / 2 + r); s.lineTo(len, wd / 2 - r); s.quadraticCurveTo(len, wd / 2, len - r, wd / 2);
    s.lineTo(r, wd / 2); s.quadraticCurveTo(0, wd / 2, 0, wd / 2 - r); s.lineTo(0, -wd / 2 + r); s.quadraticCurveTo(0, -wd / 2, r, -wd / 2);
    mesh(new THREE.ExtrudeGeometry(s, { depth: .26, bevelEnabled: true, bevelThickness: .035, bevelSize: .035, bevelSegments: 3, steps: 1 }), M.steel, p, [0, 0, -.13]);
    box(p, [len * .61, .07, .285], [len / 2, 0, 0]); box(p, [len * .36, .013, .015], [len / 2, .075, .167], M.light);
  }
  function joint(p, r) {
    cyl(p, r, .4, [0, 0, 0]).rotation.x = Math.PI / 2;
    for (const side of [-1, 1]) { cyl(p, r * .81, .035, [0, 0, side * .218], M.casing).rotation.x = Math.PI / 2; cyl(p, r * .52, .038, [0, 0, side * .24]).rotation.x = Math.PI / 2; cyl(p, r * .12, .041, [0, 0, side * .265], M.light).rotation.x = Math.PI / 2; }
  }
  link(upper, UL, .3); joint(upper, .26); const lower = new THREE.Group(); lower.position.x = UL; upper.add(lower); link(lower, LL, .24); joint(lower, .22);
  const wrist = new THREE.Group(); wrist.position.x = LL; lower.add(wrist);
  cyl(wrist, .14, .14, [0, -.02, 0]); cyl(wrist, .145, .045, [0, -.105, 0], M.brass); box(wrist, [.29, .1, .2], [0, -.18, 0], M.casing);
  const fingers = [-1, 1].map(s => box(wrist, [.035, .24, .11], [s * .13, -.33, 0], M.steel)); fingers.forEach((f, i) => box(f, [.04, .055, .12], [i ? -.015 : .015, -.09, 0], M.rubber));
  return { wrist, fingers, reach(p, grip = 0) {   // two-link IK, same as the hero animation
    const tool = p.clone(); tool.y += .39; const dx = tool.x - x, dz = tool.z - z, radial = Math.hypot(dx, dz), dy = tool.y - 1.12, d = Math.min(UL + LL - .001, Math.hypot(radial, dy));
    yaw.rotation.y = -Math.atan2(dz, dx);
    const sh = Math.atan2(dy, radial) + Math.acos(THREE.MathUtils.clamp((UL ** 2 + d ** 2 - LL ** 2) / (2 * UL * d), -1, 1)), el = -Math.acos(THREE.MathUtils.clamp((d ** 2 - UL ** 2 - LL ** 2) / (2 * UL * LL), -1, 1));
    upper.rotation.z = sh; lower.rotation.z = el; wrist.rotation.z = -(sh + el); const spread = THREE.MathUtils.lerp(.14, .079, grip); fingers[0].position.x = -spread; fingers[1].position.x = spread; } };
}
function conveyor(scene, x, z, len) {
  const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
  box(g, [len, .12, .62], [0, .72, 0]); box(g, [len - .04, .02, .5], [0, .79, 0], M.rubber); for (const s of [-1, 1]) box(g, [len, .07, .05], [0, .81, s * .3], M.casing);
  for (let i = 0; i <= Math.round(len / .9); i++) { const lx = -len / 2 + .12 + i * (len - .24) / Math.round(len / .9); box(g, [.07, .66, .07], [lx, .33, .26]); box(g, [.07, .66, .07], [lx, .33, -.26]); }
  return g;
}
const screenMat = () => new THREE.MeshStandardMaterial({ color: 0x0c1a12, emissive: 0x2f7a4a, emissiveIntensity: .8, roughness: .4 });

const builders = {
  'machine-tending'(s) {   // a robot loads a machining centre from a tray of blanks; the machine door stays open while it works
    const cnc = new THREE.Group(); cnc.position.set(2.15, 0, -.3); s.add(cnc);
    box(cnc, [1.5, 1.9, 1.5], [0, .95, 0], M.casing); box(cnc, [1.52, .08, 1.52], [0, 1.94, 0]); box(cnc, [1.5, .12, 1.5], [0, .06, 0]);
    box(cnc, [.04, 1.1, 1.0], [-.76, 1.05, 0], M.dark); box(cnc, [.02, 1.0, .9], [-.78, 1.05, 0], M.glass); box(cnc, [.025, 1.0, .02], [-.775, 1.05, 0], M.dark);
    const scr = screenMat(); box(cnc, [.5, .55, .06], [-.42, 1.5, .78], M.dark); box(cnc, [.44, .4, .02], [-.42, 1.5, .815], scr); box(cnc, [.5, .012, .014], [-.42, 1.15, .79], M.light);
    cyl(cnc, .09, .25, [-.6, 1.05, 0], M.steel); box(cnc, [.2, .14, .2], [-.55, .92, 0], M.brass);
    const tray = bench(s, -.35, 1.15, 1.4, .7, .76); box(tray, [1.32, .016, .6], [0, .78, 0], M.rubber);
    const spots = [[-.4, -.12], [0, -.12], [.4, -.12], [-.4, .15], [0, .15]], gears = spots.map(([x, z]) => { const g = gear(.14, M.steel, 14); g.position.set(x, .83, z); tray.add(g); return g; });
    const a = arm(s, -1.3, -.25); const held = gear(.15, M.steel, 14); held.rotation.z = Math.PI / 2; s.add(held);
    const T = 9, home = V(-.1, 1.9, .3);
    return { cam: [-2.2, 2.6, 5.2], look: [.9, 1, -.15], poster: 4.4, update(t) {
      const c = Math.floor(t / T), u = (t % T) / T, i = c % 5, w = tray.position, g = V(w.x + spots[i][0], .95, w.z + spots[i][1]), up = g.clone().setY(1.55), door = V(1.0, 1.25, -.3), inside = V(1.55, 1.0, -.3);
      const p = along(u, [[0, home], [.12, up], [.24, g], [.3, g], [.42, up], [.6, door], [.72, inside], [.78, inside], [.9, door], [1, home]]);
      const grip = ease(u, .26, .31) * (1 - ease(u, .72, .77)); a.reach(p, grip);
      gears.forEach((m, k) => { m.visible = k > i || (k === i && u < .28); });
      held.visible = u >= .26 && u < .78; held.position.copy(p).add(V(0, -.06, 0));
      scr.emissiveIntensity = .8 + (u > .78 && u < .98 ? .6 * Math.sin((u - .78) / .2 * Math.PI) : 0); } };
  },
  'assembly'(s) {   // one arm fits and removes a collar on a spindle, the other works beside it
    const st = bench(s, .9, -.35, 1.45, 1.2, .8); box(st, [.78, .07, .75], [0, .85, 0], M.steel); cyl(st, .047, .37, [0, 1.055, 0], M.brass); box(st, [.85, .012, .014], [0, .65, .606], M.light);
    const tray = bench(s, .2, 1.45, 1.25, .65, .76); box(tray, [1.18, .016, .57], [0, .78, 0], M.rubber);
    const wheel = gear(.26, M.steel, 22); wheel.position.set(.9, .93, -.35); s.add(wheel); const collar = gear(.19, M.brass, 15); s.add(collar);
    const g2 = gear(.26, M.steel, 22); g2.position.set(.55, .84, 1.45); s.add(g2);
    const a1 = arm(s, -1.45, -.25), a2 = arm(s, 2.9, -.55); const T = 10, src = V(-.1, .98, 1.45), dst = V(.9, 1.07, -.35), home1 = V(-.4, 1.9, .2), home2 = V(1.9, 1.8, -.3);
    // arm 2 carries a soldering tool instead of a gripper: it works around the collar once arm 1 has fitted it
    a2.fingers.forEach(f => { f.visible = false; });
    const hot = new THREE.MeshStandardMaterial({ color: 0xffd9a0, emissive: 0xff8a2a, emissiveIntensity: 0, roughness: .4 });
    cyl(a2.wrist, .035, .24, [0, -.26, 0], M.casing, 16); cyl(a2.wrist, .05, .05, [0, -.16, 0], M.dark, 16); const tip = mesh(new THREE.ConeGeometry(.02, .07, 12), hot, a2.wrist, [0, -.415, 0]); tip.rotation.z = Math.PI; tip.castShadow = false;
    const sparks = Array.from({ length: 7 }, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(.012, 6, 6), new THREE.MeshBasicMaterial({ color: 0xffc46a })); m.visible = false; s.add(m); return m; });
    const ring0 = (th, up) => V(.9 + Math.cos(th) * .23, up ? 1.42 : 1.16, -.35 + Math.sin(th) * .23), ready = V(1.75, 1.55, -.3);
    return { cam: [3.8, 3.1, 5.4], look: [.8, 1, .1], poster: 10.1, update(t) {
      const c = Math.floor(t / T), u = (t % T) / T, rev = c % 2 === 1, A = rev ? dst : src, B = rev ? src : dst, up = x => x.clone().setY(1.55);
      const p = along(u, [[0, home1], [.12, up(A)], [.24, A], [.3, A], [.42, up(A)], [.6, up(B)], [.72, B], [.78, B], [.9, up(B)], [1, home1]]);
      a1.reach(p, ease(u, .26, .31) * (1 - ease(u, .74, .79))); const carry = u >= .3 && u < .76; collar.position.copy(carry ? p : (u >= .76 ? B : A)).add(V(0, carry ? -.05 : 0, 0));
      const q = (t / T) % 2;   // 0..2: soldering happens just after the collar is fitted (q about 1)
      const p2 = along(q, [[0, home2], [.78, home2], [.88, ready], [.95, ring0(0, true)], [.985, ring0(0)], [1.015, ring0(Math.PI / 2)], [1.045, ring0(Math.PI)], [1.075, ring0(Math.PI * 1.5)], [1.1, ring0(Math.PI * 1.5, true)], [1.2, ready], [1.35, home2], [2, home2]]);
      a2.reach(p2, 0); const work = q > .985 && q < 1.08, glow = work ? .6 + .4 * Math.sin(t * 40) : 0; hot.emissiveIntensity = .15 + glow * 3;
      sparks.forEach((m, i) => { m.visible = work; if (work) { const k = (t * 6 + i * .37) % 1, a = i * 2.4 + Math.floor(t * 6 + i * .37) * 1.7; m.position.copy(p2).add(V(Math.cos(a) * .14 * k, -.02 + .12 * k - .25 * k * k, Math.sin(a) * .14 * k)); m.scale.setScalar(1 - k); } });
      wheel.rotation.y = 0; } };
  },
  'material-handling'(s) {   // picking loose parts out of a bin onto a conveyor
    const bin = new THREE.Group(); bin.position.set(.9, 0, .5); s.add(bin);
    box(bin, [1.3, .06, .95], [0, .58, 0], M.casing); for (const [sx, sz, w, d] of [[0, .475, 1.3, .05], [0, -.475, 1.3, .05], [.625, 0, .05, .95], [-.625, 0, .05, .95]]) box(bin, [w, .5, d], [sx, .85, sz], M.casing);
    for (const bx of [-.55, .55]) for (const bz of [-.4, .4]) box(bin, [.08, .55, .08], [bx, .27, bz]);
    for (let i = 0; i < 70; i++) { const p = cyl(bin, .045 + rnd() * .02, .11 + rnd() * .06, [(rnd() - .5) * 1.1, .72 + rnd() * .2, (rnd() - .5) * .8], i % 9 === 0 ? M.brass : M.steel, 14); p.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3); }
    const cv = conveyor(s, -.4, -1.5, 3.4); const belt = V(-.4, 0, -1.5);
    const part = cyl(s, .05, .12, [0, 0, 0], M.brass, 14); part.rotation.z = Math.PI / 2;
    const a = arm(s, -1.15, .2); const T = 8, home = V(-.3, 1.9, -.3);
    return { cam: [2.9, 3.3, 5.6], look: [.1, .95, -.2], poster: 2.6, update(t) {
      const c = Math.floor(t / T), u = (t % T) / T, pick = V(.55 + ((c * .37) % 1) * .6 - .3, 1.02, .5 + (((c * .61) % 1) - .5) * .45), upP = pick.clone().setY(1.65), drop = V(-1.5, .95, -1.5), upD = drop.clone().setY(1.6);
      const p = along(u, [[0, home], [.14, upP], [.28, pick], [.34, pick], [.46, upP], [.64, upD], [.74, drop], [.8, drop], [.92, upD], [1, home]]);
      a.reach(p, ease(u, .3, .35) * (1 - ease(u, .76, .81)));
      part.visible = true; if (u < .3) part.position.copy(pick).add(V(0, -.06, 0)); else if (u < .78) part.position.copy(p).add(V(0, -.06, 0)); else { const k = (u - .78) / .22; part.position.set(drop.x + k * 2.3, .86, belt.z); }
      part.rotation.y = u < .3 ? 0 : 0; if (u > .98) part.visible = false; } };
  },
  'quality-control'(s) {   // parts pass a vision station; the result goes to a screen, an odd part is flagged
    conveyor(s, 0, 0, 5.4); const N = 5, L = 5.4, parts = [];
    for (let i = 0; i < N; i++) { const g = gear(.2, i === 3 ? M.brass : M.steel, 16); s.add(g); parts.push(g); if (i === 2) box(g, [.16, .02, .05], [0, .04, .05], M.alert); }
    const arch = new THREE.Group(); s.add(arch); for (const z of [-.5, .5]) box(arch, [.1, 1.9, .1], [0, .95, z]); box(arch, [.12, .1, 1.1], [0, 1.9, 0], M.casing);
    box(arch, [.3, .3, .3], [0, 1.65, 0], M.dark); cyl(arch, .13, .32, [0, 1.38, 0], M.steel); const rl = ring(arch, .21, .035, [0, 1.2, 0], M.light.clone());
    const beam = new THREE.Mesh(new THREE.ConeGeometry(.28, .85, 32, 1, true), new THREE.MeshBasicMaterial({ color: 0xb8f59c, transparent: true, opacity: .08, side: THREE.DoubleSide })); beam.position.set(0, .79, 0); arch.add(beam);
    const sb = bench(s, 1.7, -1.5, 1.2, .6, .7); box(sb, [.9, .6, .05], [0, 1.1, -.2], M.dark); const scr = screenMat(); box(sb, [.82, .5, .02], [0, 1.1, -.17], scr);
    box(s, [.5, .4, .5], [.9, .2, 1.0], M.casing); box(s, [.44, .02, .44], [.9, .41, 1.0], M.rubber);
    const green = new THREE.Color(0x2f7a4a), amber = new THREE.Color(0xd89a3a), speed = .45;
    return { cam: [3.4, 2.7, 4.6], look: [.4, .95, 0], poster: 1.4, update(t) {
      let seen = 0, flag = false;
      parts.forEach((g, i) => { const x = ((i * L / N + t * speed + L / 2) % L) - L / 2; g.position.set(x, .84, 0); const near = Math.abs(x) < .22; if (near) { seen = 1 - Math.abs(x) / .22; flag = i === 2; } });
      rl.material.emissiveIntensity = 1.5 + seen * 2.5; beam.material.opacity = .06 + seen * .22; scr.emissive.copy(flag && seen > 0 ? amber : green); scr.emissiveIntensity = .8 + seen * .8; } };
  },
};
export const CARD_NAMES = Object.keys(builders);
let envTexture = null;
export function buildCard(name, renderer, aspect = 1.5) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x080b0a); scene.fog = new THREE.FogExp2(0x080b0a, .05);
  if (!envTexture) { const pm = new THREE.PMREMGenerator(renderer); envTexture = pm.fromScene(new RoomEnvironment(), .04).texture; pm.dispose(); }
  scene.environment = envTexture; scene.environmentIntensity = .5; seed = 7;
  scene.add(new THREE.HemisphereLight(0xbbd2c1, 0x080b09, 1.0));
  const key = new THREE.SpotLight(0xf0f1dd, 85, 18, .6, .7, 2); key.position.set(1, 7, 4); key.target.position.set(.4, .8, 0); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -.0005; key.shadow.normalBias = .025; scene.add(key, key.target);
  const rim = new THREE.SpotLight(0xaadab1, 100, 16, .7, .9, 2); rim.position.set(-3, 4, -4); rim.target.position.set(.2, 1, 0); scene.add(rim, rim.target);
  const fill = new THREE.DirectionalLight(0xd2e5d8, 1.7); fill.position.set(4, 2, 2); scene.add(fill);
  const floor = mesh(new THREE.PlaneGeometry(80, 80), new THREE.MeshStandardMaterial({ color: 0x0a100c, metalness: .4, roughness: .55, envMapIntensity: .16 }), scene, [0, -.035, 0]); floor.rotation.x = -Math.PI / 2; floor.castShadow = false;
  const grid = new THREE.GridHelper(14, 56, 0x415143, 0x28372b); grid.position.y = -.028; grid.material.transparent = true; grid.material.opacity = .14; scene.add(grid);
  const v = builders[name](scene), camera = new THREE.PerspectiveCamera(36, aspect, .1, 45); camera.position.set(...v.cam); camera.lookAt(new THREE.Vector3(...v.look));
  v.update(0); return { scene, camera, update: v.update, poster: v.poster };
}

// Live version: one shared WebGL renderer draws each visible card in turn into that card's 2D canvas (so four cards cost one context).
export function initCards() {
  const cards = [...document.querySelectorAll('[data-card]')]; if (!cards.length) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;   // the poster images stay
  let renderer; try { renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'low-power' }); } catch { return; }
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
  const state = cards.map(el => { const canvas = el.querySelector('canvas'), name = el.dataset.card; return { el, canvas, ctx: canvas.getContext('2d'), name, built: null, visible: false }; });
  const io = new IntersectionObserver(entries => entries.forEach(e => { const c = state.find(s => s.el === e.target); if (c) c.visible = e.isIntersecting; }), { rootMargin: '80px' });
  state.forEach(c => io.observe(c.el));
  let w = 0, h = 0;
  function size() { const r = (state.find(x => x.el.offsetWidth) || state[0]).el.getBoundingClientRect(); if (r.width < 2) return; const dpr = Math.min(devicePixelRatio || 1, 1.5); const nw = Math.max(2, Math.round(r.width * dpr)), nh = Math.round(nw / 1.5); if (nw !== w) { w = nw; h = nh; renderer.setSize(w, h, false); state.forEach(c => { c.canvas.width = w; c.canvas.height = h; }); } }
  const ro = new ResizeObserver(size); state.forEach(x => ro.observe(x.el)); size();
  let last = 0, running = true; document.addEventListener('visibilitychange', () => { running = !document.hidden; if (running) requestAnimationFrame(tick); });
  function tick(now) {
    if (!running) return; requestAnimationFrame(tick); if (now - last < 1000 / 30) return; last = now;
    for (const c of state) {
      if (!c.visible) continue;
      try {
        c.built ??= buildCard(c.name, renderer, w / h); c.built.update(now / 1000);
        renderer.render(c.built.scene, c.built.camera); c.ctx.drawImage(renderer.domElement, 0, 0, w, h); c.canvas.classList.add('live');
      } catch (error) { console.error("card", c.name, String(error)); c.visible = false; }   // a card that fails keeps its poster
    }
  }
  requestAnimationFrame(tick);
}

// One still frame of a card at its poster time (used by tools/render-cards.mjs to make the poster images).
let posterRenderer = null;   // one renderer for all posters: the shared environment texture belongs to it
export function renderPoster(name, canvas) {
  if (!posterRenderer) { posterRenderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true }); posterRenderer.setSize(1200, 800, false);
    posterRenderer.shadowMap.enabled = true; posterRenderer.shadowMap.type = THREE.PCFSoftShadowMap; posterRenderer.toneMapping = THREE.ACESFilmicToneMapping; posterRenderer.toneMappingExposure = 1.1; }
  const renderer = posterRenderer;
  const card = buildCard(name, renderer, 1.5); card.update(card.poster); renderer.render(card.scene, card.camera);
}
