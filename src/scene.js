import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export function initScene() {
  const container = document.getElementById('stage');
  const caption = document.getElementById('process-label');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const mobile = window.matchMedia('(max-width: 850px)');
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile.matches ? 1.4 : 1.7));
  renderer.setClearColor(0x080b0a, 0);
  renderer.localClippingEnabled = true;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.domElement.setAttribute('aria-hidden', 'true');
  container.prepend(renderer.domElement);
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x080b0a, .055);
  const camera = new THREE.PerspectiveCamera(37, 1, .1, 45);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const environment = pmrem.fromScene(room, .04);
  scene.environment = environment.texture;
  scene.environmentIntensity = .5;
  room.dispose(); pmrem.dispose();

  const steel = new THREE.MeshStandardMaterial({ color: 0x8c9b91, metalness: .87, roughness: .29, envMapIntensity: .8 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x101a15, metalness: .72, roughness: .32 });
  const casing = new THREE.MeshStandardMaterial({ color: 0x4d6253, metalness: .8, roughness: .35 });
  const brass = new THREE.MeshStandardMaterial({ color: 0x98866a, metalness: .8, roughness: .26 });
  const rubber = new THREE.MeshStandardMaterial({ color: 0x080c09, roughness: .86 });
  const light = new THREE.MeshStandardMaterial({ color: 0xc6e5ad, emissive: 0xb8f59c, emissiveIntensity: 1.5, roughness: .5 });
  const mesh = (geometry, material, parent, position = [0, 0, 0]) => {
    const object = new THREE.Mesh(geometry, material);
    object.position.set(...position); object.castShadow = true; object.receiveShadow = true;
    parent.add(object); return object;
  };
  const box = (parent, size, position, material = dark) => mesh(new THREE.BoxGeometry(...size), material, parent, position);
  const cylinder = (parent, radius, height, position, material = steel, segments = 40) => mesh(new THREE.CylinderGeometry(radius, radius, height, segments), material, parent, position);
  const bolt = (parent, position, radius = .028, material = steel) => cylinder(parent, radius, .025, position, material, 6);
  const ring = (parent, radius, tube, position, material = steel) => {
    const result = mesh(new THREE.TorusGeometry(radius, tube, 10, 56), material, parent, position);
    result.rotation.x = Math.PI / 2; return result;
  };

  scene.add(new THREE.HemisphereLight(0xbbd2c1, 0x080b09, 1.0));
  const key = new THREE.SpotLight(0xf0f1dd, 75, 16, .55, .7, 2);
  key.position.set(0, 6, 3); key.target.position.set(0, .8, 0); key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -.0005; key.shadow.normalBias = .025;
  scene.add(key, key.target);
  const rim = new THREE.SpotLight(0xaadab1, 90, 14, .65, .9, 2);
  rim.position.set(-3, 4, -3); rim.target.position.set(-.8, 1, 0); scene.add(rim, rim.target);
  const fill = new THREE.DirectionalLight(0xd2e5d8, 1.7); fill.position.set(4, 2, 0); scene.add(fill);
  const tableLight = new THREE.PointLight(0xb6db91, 1.4, 3); tableLight.position.set(1, 1.6, .2); scene.add(tableLight);

  // The floor fades out in a circle (alpha map), so the page background and the giant ghost word show through around the scene.
  const fade = document.createElement('canvas'); fade.width = fade.height = 256;
  const fctx = fade.getContext('2d'); const grad = fctx.createRadialGradient(128, 128, 20, 128, 128, 128);
  grad.addColorStop(0, '#fff'); grad.addColorStop(.35, '#fff'); grad.addColorStop(.97, '#000'); fctx.fillStyle = grad; fctx.fillRect(0, 0, 256, 256);
  const fadeTexture = new THREE.CanvasTexture(fade);
  const floor = mesh(new THREE.PlaneGeometry(7.4, 7.4), new THREE.MeshStandardMaterial({ color: 0x0a100c, metalness: .4, roughness: .55, envMapIntensity: .16, transparent: true, alphaMap: fadeTexture, depthWrite: false }), scene, [0, -.035, 0]);
  floor.rotation.x = -Math.PI / 2; floor.castShadow = false; floor.renderOrder = -1;
  const grid = new THREE.GridHelper(5.6, 28, 0x415143, 0x28372b); grid.position.y = -.028;
  grid.material.transparent = true; grid.material.opacity = .12; scene.add(grid);

  // Industrial concept geometry: the animation illustrates assembly, not a validated robot controller.
  const base = new THREE.Group(); base.position.set(-1.45, 0, -.25); scene.add(base);
  box(base, [.85, .1, .85], [0, .05, 0], casing);
  for (const x of [-.33, .33]) for (const z of [-.33, .33]) bolt(base, [x, .12, z], .034);
  cylinder(base, .29, .2, [0, .2, 0], dark);
  cylinder(base, .215, .65, [0, .58, 0], casing);
  cylinder(base, .225, .055, [0, .85, 0], light);
  cylinder(base, .24, .16, [0, .95, 0], steel);
  const yaw = new THREE.Group(); yaw.position.y = 1.12; base.add(yaw);
  const upper = new THREE.Group(); yaw.add(upper);
  const upperLength = 1.5, lowerLength = 1.4;
  function link(parent, length, width) {
    const shape = new THREE.Shape(); const r = .09;
    shape.moveTo(r, -width / 2); shape.lineTo(length-r, -width/2); shape.quadraticCurveTo(length, -width/2, length, -width/2+r);
    shape.lineTo(length, width/2-r); shape.quadraticCurveTo(length, width/2, length-r, width/2);
    shape.lineTo(r, width/2); shape.quadraticCurveTo(0, width/2, 0, width/2-r); shape.lineTo(0, -width/2+r); shape.quadraticCurveTo(0, -width/2, r, -width/2);
    const geometry = new THREE.ExtrudeGeometry(shape, { depth: .26, bevelEnabled: true, bevelThickness: .035, bevelSize: .035, bevelSegments: 3, steps: 1 });
    mesh(geometry, steel, parent, [0, 0, -.13]);
    box(parent, [length * .61, .07, .285], [length/2, 0, 0], dark);
    box(parent, [length * .36, .013, .015], [length/2, .075, .167], light);
  }
  function joint(parent, radius) {
    const axle = cylinder(parent, radius, .4, [0, 0, 0], dark); axle.rotation.x = Math.PI / 2;
    for (const side of [-1, 1]) {
      const cap = cylinder(parent, radius * .81, .035, [0, 0, side * .218], casing); cap.rotation.x = Math.PI / 2;
      const inset = cylinder(parent, radius * .52, .038, [0, 0, side * .24], dark); inset.rotation.x = Math.PI / 2;
      const dot = cylinder(parent, radius * .12, .041, [0, 0, side * .265], light); dot.rotation.x = Math.PI / 2;
      for (let i=0;i<6;i++) {
        const angle=i*Math.PI/3;
        const screw=mesh(new THREE.CylinderGeometry(.017,.017,.018,6),steel,parent,[Math.cos(angle)*radius*.65,Math.sin(angle)*radius*.65,side*.245]); screw.rotation.x=Math.PI/2;
      }
    }
  }
  link(upper, upperLength, .3); joint(upper, .26);
  const lower = new THREE.Group(); lower.position.x = upperLength; upper.add(lower);
  link(lower, lowerLength, .24); joint(lower, .22);
  const wrist = new THREE.Group(); wrist.position.x = lowerLength; lower.add(wrist);
  cylinder(wrist, .14, .14, [0, -.02, 0], dark);
  cylinder(wrist, .145, .045, [0, -.105, 0], brass);
  box(wrist, [.29, .1, .2], [0, -.18, 0], casing);
  const fingers = [-1, 1].map(side => box(wrist, [.035, .24, .11], [side*.13, -.33, 0], steel));
  fingers.forEach((finger, index) => box(finger, [.04, .055, .12], [index ? -.015 : .015, -.09, 0], rubber));

  function bench(x,z,width,depth,height) {
    const group=new THREE.Group(); group.position.set(x,0,z); scene.add(group);
    box(group,[width,.12,depth],[0,height-.06,0],dark);
    box(group,[width-.025,.015,depth-.025],[0,height+.007,0],casing);
    for(const bx of [-width*.38,width*.38]) for(const bz of [-depth*.35,depth*.35]) {
      box(group,[.065,height-.12,.065],[bx,(height-.12)/2,bz],dark);
      cylinder(group,.06,.04,[bx,.02,bz],rubber);
    }
    return group;
  }
  const station=bench(.9,-.35,1.45,1.2,.8);
  box(station,[.78,.07,.75],[0,.85,0],steel);
  for(const x of [-.29,.29]) for(const z of [-.28,.28]) bolt(station,[x,.9,z],.025);
  cylinder(station,.047,.37,[0,1.055,0],brass);
  box(station,[.85,.012,.014],[0,.65,.606],light);
  const tray=bench(.2,1.1,1.25,.65,.76);
  box(tray,[1.18,.016,.57],[0,.78,0],rubber);
  for(const x of [-.39,0,.39]) {
    const outline=ring(tray,.12,.002,[x,.795,0],casing); outline.castShadow=false;
  }
  // "Taking shape": the three parts are drawn twice, as a wireframe and as solid metal, and a horizontal scan plane sweeps up through
  // them as the visitor scrolls. Below the plane a part is solid, above it only its lines. Only the parts use these clipped materials.
  const solidPlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), .5);
  const wirePlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -.5);
  const clipped = (material) => { const c = material.clone(); c.clippingPlanes = [solidPlane]; c.clipShadows = true; return c; };
  const pSteel = clipped(steel), pBrass = clipped(brass), pDark = clipped(dark);
  const wireMaterial = new THREE.LineBasicMaterial({ color: 0xb8f59c, transparent: true, opacity: .6, depthWrite: false, clippingPlanes: [wirePlane] });
  const parts=[];
  function gear(radius, material, teeth) {
    const group=new THREE.Group();
    ring(group,radius*.72,radius*.16,[0,0,0],material);
    ring(group,.07,.025,[0,0,0],material);
    for(let i=0;i<teeth;i++) {
      const a=i/teeth*Math.PI*2;
      const tooth=box(group,[radius*.25,.085,radius*.19],[Math.cos(a)*radius*.92,0,Math.sin(a)*radius*.92],material); tooth.rotation.y=-a;
    }
    for(let i=0;i<5;i++) { const a=i*Math.PI*2/5; const spoke=box(group,[radius*.8,.06,.045],[Math.cos(a)*radius*.4,0,Math.sin(a)*radius*.4],material);spoke.rotation.y=-a; }
    return group;
  }
  const wheel=gear(.26,pSteel,22);scene.add(wheel);parts.push(wheel);
  const collar=gear(.19,pBrass,15);scene.add(collar);parts.push(collar);
  const cap=new THREE.Group();ring(cap,.15,.045,[0,0,0],pDark);ring(cap,.08,.025,[0,.02,0],pSteel);
  for(let i=0;i<6;i++){const a=i*Math.PI/3;bolt(cap,[Math.cos(a)*.15,.05,Math.sin(a)*.15],.018,pSteel);}
  scene.add(cap);parts.push(cap);
  for (const part of parts) {
    const solids = []; part.traverse((o) => { if (o.isMesh) solids.push(o); });
    for (const o of solids) {
      const lines = new THREE.LineSegments(new THREE.WireframeGeometry(o.geometry), wireMaterial);
      lines.position.copy(o.position); lines.quaternion.copy(o.quaternion); lines.scale.copy(o.scale);
      o.parent.add(lines);
    }
  }
  const beamMaterial = (opacity) => new THREE.MeshBasicMaterial({ color: 0xb8f59c, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const beam = new THREE.Group(); beam.position.set(.45, 0, .3); scene.add(beam);
  const beamDisc = new THREE.Mesh(new THREE.CircleGeometry(1.9, 72), beamMaterial(0)); beamDisc.rotation.x = -Math.PI / 2;
  const beamEdge = new THREE.Mesh(new THREE.RingGeometry(1.86, 1.9, 96), beamMaterial(0)); beamEdge.rotation.x = -Math.PI / 2;
  beam.add(beamDisc, beamEdge);
  const sources=[new THREE.Vector3(-.19,.84,1.1),new THREE.Vector3(.2,.84,1.1),new THREE.Vector3(.59,.84,1.1)];
  const destinations=[new THREE.Vector3(.9,.93,-.35),new THREE.Vector3(.9,1.02,-.35),new THREE.Vector3(.9,1.105,-.35)];
  const ops=[{part:0,reverse:false},{part:1,reverse:false},{part:2,reverse:false},{part:2,reverse:true},{part:1,reverse:true},{part:0,reverse:true}];
  const home=new THREE.Vector3(-.1,1.75,-.45), tool=new THREE.Vector3(), up=new THREE.Vector3(0,.59,0);
  const lerp=(a,b,t)=>a.clone().lerp(b,THREE.MathUtils.smootherstep(t,0,1));
  function pose(seconds) {
    const duration=8.8;
    const index=Math.floor(seconds/duration)%ops.length;
    const u=(seconds%duration)/duration;
    const op=ops[index];
    for(let i=0;i<3;i++)parts[i].position.copy(sources[i]);
    for(let j=0;j<index;j++){const done=ops[j];parts[done.part].position.copy(done.reverse?sources[done.part]:destinations[done.part]);}
    const from=(op.reverse?destinations:sources)[op.part], to=(op.reverse?sources:destinations)[op.part];
    const aboveFrom=from.clone().add(up),aboveTo=to.clone().add(up);
    let point;
    if(u<.16)point=lerp(home,aboveFrom,u/.16);
    else if(u<.28)point=lerp(aboveFrom,from,(u-.16)/.12);
    else if(u<.34)point=from.clone();
    else if(u<.46)point=lerp(from,aboveFrom,(u-.34)/.12);
    else if(u<.66)point=lerp(aboveFrom,aboveTo,(u-.46)/.2);
    else if(u<.79)point=lerp(aboveTo,to,(u-.66)/.13);
    else if(u<.85)point=to.clone();
    else point=lerp(to,home,(u-.85)/.15);
    const carrying=u>=.31&&u<.82;
    if(carrying)parts[op.part].position.copy(point);
    else if(u>=.82)parts[op.part].position.copy(to);
    tool.copy(point);tool.y+=.39;
    const dx=tool.x-base.position.x,dz=tool.z-base.position.z;
    const radial=Math.hypot(dx,dz),dy=tool.y-1.12;
    const distance=Math.min(upperLength+lowerLength-.001,Math.hypot(radial,dy));
    yaw.rotation.y=-Math.atan2(dz,dx);
    const shoulder=Math.atan2(dy,radial)+Math.acos(THREE.MathUtils.clamp((upperLength**2+distance**2-lowerLength**2)/(2*upperLength*distance),-1,1));
    const elbow=-Math.acos(THREE.MathUtils.clamp((distance**2-upperLength**2-lowerLength**2)/(2*upperLength*lowerLength),-1,1));
    upper.rotation.z=shoulder;lower.rotation.z=elbow;wrist.rotation.z=-(shoulder+elbow);
    const grip=THREE.MathUtils.smootherstep(u,.28,.33)*(1-THREE.MathUtils.smootherstep(u,.8,.85));
    const spread=THREE.MathUtils.lerp(.14,.079,grip);
    fingers[0].position.x=-spread;fingers[1].position.x=spread;
    const label = op.reverse ? (u<.31?'Reconfigure / Retrieve':u<.82?'Reconfigure / Transfer':'Ready for what’s next') : (u<.31?'Assembly / Acquire':u<.66?'Assembly / Transfer':'Assembly / Fit');
    if(caption.textContent!==label)caption.textContent=label;
  }
  const dustGeometry=new THREE.BufferGeometry();const dust=new Float32Array(150);
  for(let i=0;i<150;i+=3){dust[i]=(Math.random()-.5)*7;dust[i+1]=Math.random()*4;dust[i+2]=(Math.random()-.5)*5;}
  dustGeometry.setAttribute('position',new THREE.BufferAttribute(dust,3));
  scene.add(new THREE.Points(dustGeometry,new THREE.PointsMaterial({color:0xc6dac1,size:.009,transparent:true,opacity:.2,depthWrite:false})));

  // ---- scroll-driven runtime ----
  // The page owns the scroll position and calls controller.setProgress(0..1) for the pinned story. Progress drives the arm's
  // assembly sequence (the three placements), the scan plane that gives the parts their shape, and a camera flight.
  const ease = THREE.MathUtils.smootherstep;
  const clamp01 = (x) => THREE.MathUtils.clamp(x, 0, 1);
  const SWEEP_FROM = .05, SWEEP_LEN = .42, ASSEMBLE_BY = .82, ASSEMBLY_SECONDS = 26.3;
  // camera keyframes: azimuth around the target (rad), distance, height, target x/y/z
  const keys = [
    { p: 0,   az: -.57, r: 7.2, y: 3.7, tx: -.05, ty: 1.02, tz: 0 },
    { p: .32, az: -.2,  r: 6.0, y: 2.8, tx: .3,   ty: .95,  tz: .5 },
    { p: .62, az: .38,  r: 5.2, y: 2.3, tx: .7,   ty: 1.0,  tz: -.2 },
    { p: 1,   az: .08,  r: 7.0, y: 3.3, tx: -.05, ty: 1.02, tz: 0 },
  ];
  function flight(p) {
    let a = keys[0], b = keys[1];
    for (let i = 0; i < keys.length - 1; i++) if (p >= keys[i].p) { a = keys[i]; b = keys[i + 1]; }
    const u = ease(clamp01((p - a.p) / (b.p - a.p)), 0, 1), m = (k) => THREE.MathUtils.lerp(a[k], b[k], u);
    return { az: m('az'), r: m('r'), y: m('y'), tx: m('tx'), ty: m('ty'), tz: m('tz') };
  }
  let target = reduced.matches ? 1 : 0, shown = target, request = null, inView = true, last = 0, born = performance.now();
  const pointer = { x: 0, y: 0 };
  function render(now = performance.now()) {
    const p = shown, idle = reduced.matches ? 0 : (1 - ease(p / .03, 0, 1)) * Math.max(0, 1 - (now - born) / 9000); // a few seconds of breathing, then still
    const sweep = reduced.matches ? 1 : clamp01((p - SWEEP_FROM) / SWEEP_LEN);
    const h = THREE.MathUtils.lerp(.5, 2.4, ease(sweep, 0, 1));
    solidPlane.constant = h; wirePlane.constant = -h; beam.position.y = h;
    const glow = sweep > 0 && sweep < 1 ? Math.sin(Math.PI * sweep) : 0;
    beamDisc.material.opacity = glow * .085; beamEdge.material.opacity = Math.min(.75, glow * .9);
    const assembly = reduced.matches ? ASSEMBLY_SECONDS : clamp01(p / ASSEMBLE_BY) * ASSEMBLY_SECONDS + idle * (.5 + .4 * Math.sin(now / 700));
    const f = flight(p), narrow = mobile.matches, scale = narrow ? 1.95 : 1;
    camera.position.set(
      f.tx + Math.sin(f.az + pointer.x * .12) * f.r * scale,
      f.y + pointer.y * .12 + (narrow ? .4 : 0),
      f.tz + Math.cos(f.az + pointer.x * .12) * f.r * scale,
    );
    camera.lookAt(f.tx, f.ty, f.tz);
    pose(assembly);
    renderer.render(scene, camera);
  }
  function resize() { const w = container.clientWidth, h = container.clientHeight; renderer.setSize(w, h, false); camera.aspect = w / h;
    // the canvas spans the whole page width (so nothing is cropped at a hard left edge); keep the mechanism where the layout wants it
    if (!mobile.matches) camera.setViewOffset(w, h, -w * .0787, 0, w, h); else camera.setViewOffset(w, h, 0, h * .17, w, h); // phones: the canvas runs to the bottom, the mechanism is lifted above the text
    camera.updateProjectionMatrix(); render(); }
  function frame(now) {
    request = null;
    if (last && now - last < 1000 / 30) { request = requestAnimationFrame(frame); return; }
    last = now;
    shown += (target - shown) * .14; if (Math.abs(target - shown) < .0004) shown = target; // spring-like follow, so scrolling feels weighted
    render(now);
    const settling = shown !== target || (now - born) < 9500;
    if (settling && !document.hidden && inView) request = requestAnimationFrame(frame);
  }
  function schedule() { if (request === null && !document.hidden && inView) { last = 0; request = requestAnimationFrame(frame); } }
  container.addEventListener('pointermove', (event) => { if (event.pointerType !== 'mouse' || reduced.matches) return; const r = container.getBoundingClientRect(); pointer.x = (event.clientX - r.left) / r.width - .5; pointer.y = (event.clientY - r.top) / r.height - .5; schedule(); born = Math.max(born, performance.now() - 8000); });
  container.addEventListener('pointerleave', () => { pointer.x = 0; pointer.y = 0; schedule(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { if (request !== null) cancelAnimationFrame(request); request = null; } else schedule(); });
  reduced.addEventListener('change', () => { target = reduced.matches ? 1 : target; shown = reduced.matches ? 1 : shown; render(); });
  renderer.domElement.addEventListener('webglcontextlost', (event) => { event.preventDefault(); container.classList.remove('ready'); caption.textContent = 'Concept study'; if (request !== null) cancelAnimationFrame(request); request = null; });
  renderer.domElement.addEventListener('webglcontextrestored', () => window.location.reload());
  new ResizeObserver(resize).observe(container);
  if ('IntersectionObserver' in window) new IntersectionObserver((entries) => { inView = entries[0].isIntersecting; if (inView) schedule(); else if (request !== null) { cancelAnimationFrame(request); request = null; } }).observe(container);
  resize(); container.classList.add('ready'); schedule();
  return {
    /** progress 0..1 through the pinned story */
    setProgress(p) { target = reduced.matches ? 1 : clamp01(p); schedule(); },
    /** render at an exact progress with no smoothing (tests and screenshots) */
    jump(p) { target = shown = clamp01(p); render(); },
  };
}
