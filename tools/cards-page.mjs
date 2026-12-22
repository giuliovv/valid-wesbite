// Concept images for "What we solve": built from the same primitives, materials and arm as the hero scene (src/scene.js), posed statically.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
const W = 1200, H = 800;
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); renderer.setSize(W, H);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1; document.body.append(renderer.domElement);
const M = {
  steel: new THREE.MeshStandardMaterial({ color: 0x8c9b91, metalness: .87, roughness: .29, envMapIntensity: .8 }), dark: new THREE.MeshStandardMaterial({ color: 0x101a15, metalness: .72, roughness: .32 }),
  casing: new THREE.MeshStandardMaterial({ color: 0x4d6253, metalness: .8, roughness: .35 }), brass: new THREE.MeshStandardMaterial({ color: 0x98866a, metalness: .8, roughness: .26 }),
  rubber: new THREE.MeshStandardMaterial({ color: 0x080c09, roughness: .86 }), light: new THREE.MeshStandardMaterial({ color: 0xc6e5ad, emissive: 0xb8f59c, emissiveIntensity: 1.5, roughness: .5 }),
  glass: new THREE.MeshStandardMaterial({ color: 0x9fc4b0, metalness: .1, roughness: .08, transparent: true, opacity: .22 }), screen: new THREE.MeshStandardMaterial({ color: 0x0c1a12, emissive: 0x2f7a4a, emissiveIntensity: .8, roughness: .4 }),
  alert: new THREE.MeshStandardMaterial({ color: 0xe8c27a, emissive: 0xd89a3a, emissiveIntensity: 1.1, roughness: .5 }),
};
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const mesh = (g, m, p, pos = [0, 0, 0]) => { const o = new THREE.Mesh(g, m); o.position.set(...pos); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
const box = (p, s, pos, m = M.dark) => mesh(new THREE.BoxGeometry(...s), m, p, pos);
const cyl = (p, r, h, pos, m = M.steel, seg = 40) => mesh(new THREE.CylinderGeometry(r, r, h, seg), m, p, pos);
const ring = (p, r, t, pos, m = M.steel) => { const o = mesh(new THREE.TorusGeometry(r, t, 10, 56), m, p, pos); o.rotation.x = Math.PI / 2; return o; };
const bolt = (p, pos, r = .028) => cyl(p, r, .025, pos, M.steel, 6);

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
// The articulated arm of the hero scene. reach() solves the same two-link IK as the animation.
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
  return { base, reach(p, grip = 0) {   // p: world position the fingertips should reach
    const tool = p.clone(); tool.y += .39; const dx = tool.x - x, dz = tool.z - z, radial = Math.hypot(dx, dz), dy = tool.y - 1.12, d = Math.min(UL + LL - .001, Math.hypot(radial, dy));
    yaw.rotation.y = -Math.atan2(dz, dx);
    const sh = Math.atan2(dy, radial) + Math.acos(THREE.MathUtils.clamp((UL ** 2 + d ** 2 - LL ** 2) / (2 * UL * d), -1, 1)), el = -Math.acos(THREE.MathUtils.clamp((d ** 2 - UL ** 2 - LL ** 2) / (2 * UL * LL), -1, 1));
    upper.rotation.z = sh; lower.rotation.z = el; wrist.rotation.z = -(sh + el); const spread = THREE.MathUtils.lerp(.14, .079, grip); fingers[0].position.x = -spread; fingers[1].position.x = spread; } };
}
const V = (x, y, z) => new THREE.Vector3(x, y, z);
function conveyor(scene, x, z, len, rot = 0) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; scene.add(g);
  box(g, [len, .12, .62], [0, .72, 0]); box(g, [len - .04, .02, .5], [0, .79, 0], M.rubber); for (const s of [-1, 1]) box(g, [len, .07, .05], [0, .81, s * .3], M.casing);
  for (let i = 0; i <= Math.round(len / .9); i++) { const lx = -len / 2 + .12 + i * (len - .24) / Math.round(len / .9); box(g, [.07, .66, .07], [lx, .33, .26]); box(g, [.07, .66, .07], [lx, .33, -.26]); }
  return g;
}
const scenes = {
  'machine-tending'(s) {   // a robot loads a machining centre from a tray of blanks
    const cnc = new THREE.Group(); cnc.position.set(2.15, 0, -.3); s.add(cnc);
    box(cnc, [1.5, 1.9, 1.5], [0, .95, 0], M.casing); box(cnc, [1.52, .08, 1.52], [0, 1.94, 0]); box(cnc, [1.5, .12, 1.5], [0, .06, 0]);
    box(cnc, [.04, 1.1, 1.0], [-.76, 1.05, 0], M.dark); box(cnc, [.02, 1.0, .9], [-.78, 1.05, 0], M.glass); box(cnc, [.025, 1.0, .02], [-.775, 1.05, 0], M.dark);
    box(cnc, [.5, .55, .06], [-.42, 1.5, .78], M.dark); box(cnc, [.44, .4, .02], [-.42, 1.5, .815], M.screen); box(cnc, [.5, .012, .014], [-.42, 1.15, .79], M.light);
    cyl(cnc, .09, .25, [-.6, 1.05, 0], M.steel); box(cnc, [.2, .14, .2], [-.55, .92, 0], M.brass);
    const tray = bench(s, -.35, 1.15, 1.4, .7, .76); box(tray, [1.32, .016, .6], [0, .78, 0], M.rubber);
    [[-.4, -.12], [0, -.12], [.4, -.12], [-.4, .15], [0, .15]].forEach(([x, z]) => { const g = gear(.14, M.steel, 14); g.position.set(x, .83, z); tray.add(g); });
    const a = arm(s, -1.3, -.25); a.reach(V(1.55, 1.0, -.3), .85); const held = gear(.15, M.steel, 14); held.position.set(1.52, 1.0, -.3); held.rotation.z = Math.PI / 2; s.add(held);
    return { cam: [-2.2, 2.6, 5.2], look: [.9, 1.0, -.15] };
  },
  'assembly'(s) {   // two arms fit a part onto a spindle at a shared station
    const st = bench(s, .9, -.35, 1.45, 1.2, .8); box(st, [.78, .07, .75], [0, .85, 0], M.steel); cyl(st, .047, .37, [0, 1.055, 0], M.brass); box(st, [.85, .012, .014], [0, .65, .606], M.light);
    const tray = bench(s, .2, 1.45, 1.25, .65, .76); box(tray, [1.18, .016, .57], [0, .78, 0], M.rubber);
    const w = gear(.26, M.steel, 22); w.position.set(.9, .93, -.35); s.add(w); const c = gear(.19, M.brass, 15); c.position.set(.9, 1.02, -.35); s.add(c);
    const g2 = gear(.26, M.steel, 22); g2.position.set(.55, .84, 1.45); s.add(g2); const g3 = gear(.19, M.brass, 15); g3.position.set(-.1, .84, 1.45); s.add(g3);
    const a1 = arm(s, -1.45, -.25); a1.reach(V(.9, 1.5, -.35), .9); const cap = new THREE.Group(); ring(cap, .15, .045, [0, 0, 0], M.dark); ring(cap, .08, .025, [0, .02, 0]); cap.position.set(.9, 1.5, -.35); s.add(cap);
    const a2 = arm(s, 2.9, -.55); a2.reach(V(1.4, 1.1, -.2), .1);
    return { cam: [3.8, 3.1, 5.4], look: [.8, 1.0, .1] };
  },
  'material-handling'(s) {   // picking loose parts out of a bin onto a conveyor
    const bin = new THREE.Group(); bin.position.set(.9, 0, .5); s.add(bin);
    box(bin, [1.3, .06, .95], [0, .03 + .55, 0], M.casing); for (const [sx, sz, w, d] of [[0, .475, 1.3, .05], [0, -.475, 1.3, .05], [.625, 0, .05, .95], [-.625, 0, .05, .95]]) box(bin, [w, .5, d], [sx, .85, sz], M.casing);
    for (const bx of [-.55, .55]) for (const bz of [-.4, .4]) box(bin, [.08, .55, .08], [bx, .27, bz]);
    for (let i = 0; i < 70; i++) { const p = cyl(bin, .045 + rnd() * .02, .11 + rnd() * .06, [(rnd() - .5) * 1.1, .72 + rnd() * .2, (rnd() - .5) * .8], i % 9 === 0 ? M.brass : M.steel, 14); p.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3); }
    const cv = conveyor(s, -.4, -1.5, 3.4, 0);
    for (const px of [-1.0, -.45]) cyl(cv, .05, .12, [px, .86, 0], M.steel, 14).rotation.z = Math.PI / 2;
    const a = arm(s, -1.15, .2); a.reach(V(.7, 1.35, .35), .9); const held = cyl(s, .05, .12, [.7, 1.34, .35], M.steel, 14); held.rotation.z = Math.PI / 2;
    return { cam: [2.9, 3.3, 5.6], look: [.1, .95, -.2] };
  },
  'quality-control'(s) {   // parts pass a vision station; the result goes to a screen
    conveyor(s, 0, 0, 5.4, 0);
    [[-2.0, 0], [-.9, 0], [1.9, 0]].forEach(([x], i) => { const g = gear(.2, i === 2 ? M.brass : M.steel, 16); g.position.set(x, .84, 0); s.add(g); });
    const odd = gear(.2, M.steel, 16); odd.position.set(.9, .84, 0); s.add(odd); box(s, [.16, .02, .05], [.9, .88, .05], M.alert);
    const arch = new THREE.Group(); arch.position.set(0, 0, 0); s.add(arch);
    for (const z of [-.5, .5]) box(arch, [.1, 1.9, .1], [0, .95, z]); box(arch, [.12, .1, 1.1], [0, 1.9, 0], M.casing);
    box(arch, [.3, .3, .3], [0, 1.65, 0], M.dark); cyl(arch, .13, .32, [0, 1.38, 0], M.steel); ring(arch, .21, .035, [0, 1.2, 0], M.light);
    const beam = new THREE.Mesh(new THREE.ConeGeometry(.28, .85, 32, 1, true), new THREE.MeshBasicMaterial({ color: 0xb8f59c, transparent: true, opacity: .08, side: THREE.DoubleSide })); beam.position.set(0, .79, 0); arch.add(beam);
    const sb = bench(s, 1.7, -1.5, 1.2, .6, .7); box(sb, [.9, .6, .05], [0, 1.1, -.2], M.dark); box(sb, [.82, .5, .02], [0, 1.1, -.17], M.screen);
    const rej = box(s, [.5, .4, .5], [.9, .2, 1.0], M.casing); box(s, [.44, .02, .44], [.9, .41, 1.0], M.rubber);
    return { cam: [3.4, 2.7, 4.6], look: [.4, .95, 0] };
  },
};
window.render = (name) => {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x080b0a); scene.fog = new THREE.FogExp2(0x080b0a, .05);
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .5;
  scene.add(new THREE.HemisphereLight(0xbbd2c1, 0x080b09, 1.0));
  const key = new THREE.SpotLight(0xf0f1dd, 85, 18, .6, .7, 2); key.position.set(1, 7, 4); key.target.position.set(.4, .8, 0); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -.0005; key.shadow.normalBias = .025; scene.add(key, key.target);
  const rim = new THREE.SpotLight(0xaadab1, 100, 16, .7, .9, 2); rim.position.set(-3, 4, -4); rim.target.position.set(.2, 1, 0); scene.add(rim, rim.target);
  const fill = new THREE.DirectionalLight(0xd2e5d8, 1.7); fill.position.set(4, 2, 2); scene.add(fill);
  const floor = mesh(new THREE.PlaneGeometry(80, 80), new THREE.MeshStandardMaterial({ color: 0x0a100c, metalness: .4, roughness: .55, envMapIntensity: .16 }), scene, [0, -.035, 0]); floor.rotation.x = -Math.PI / 2; floor.castShadow = false;
  const grid = new THREE.GridHelper(14, 56, 0x415143, 0x28372b); grid.position.y = -.028; grid.material.transparent = true; grid.material.opacity = .14; scene.add(grid);
  const v = scenes[name](scene); const cam = new THREE.PerspectiveCamera(36, W / H, .1, 45); cam.position.set(...v.cam); cam.lookAt(new THREE.Vector3(...v.look)); renderer.render(scene, cam);
};
window.__ready = true;
