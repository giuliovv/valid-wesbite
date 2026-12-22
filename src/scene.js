import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export function initScene() {
  const container = document.getElementById('stage');
  const button = document.getElementById('motion-button');
  const caption = document.getElementById('process-label');
  const tr = k => window.validI18n ? window.validI18n.t(k) : ({ lblRetrieve: 'Reconfigure / Retrieve', lblReTransfer: 'Reconfigure / Transfer', lblReady: 'Ready for what’s next', lblAcquire: 'Assembly / Acquire', lblTransfer: 'Assembly / Transfer', lblFit: 'Assembly / Fit' })[k];
  let labelKey = null; window.addEventListener('langchange', () => { if (labelKey) caption.textContent = tr(labelKey); });
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const mobile = window.matchMedia('(max-width: 850px)');
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile.matches ? 1.4 : 1.7));
  renderer.setClearColor(0x080b0a, 0);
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
  const bolt = (parent, position, radius = .028) => cylinder(parent, radius, .025, position, steel, 6);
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

  const floor = mesh(new THREE.PlaneGeometry(80, 80), new THREE.MeshStandardMaterial({ color: 0x0a100c, metalness: .4, roughness: .55, envMapIntensity: .16 }), scene, [0, -.035, 0]);
  floor.rotation.x = -Math.PI / 2; floor.castShadow = false;
  const grid = new THREE.GridHelper(14, 56, 0x415143, 0x28372b); grid.position.y = -.028;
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
  const wheel=gear(.26,steel,22);scene.add(wheel);parts.push(wheel);
  const collar=gear(.19,brass,15);scene.add(collar);parts.push(collar);
  const cap=new THREE.Group();ring(cap,.15,.045,[0,0,0],dark);ring(cap,.08,.025,[0,.02,0],steel);
  for(let i=0;i<6;i++){const a=i*Math.PI/3;bolt(cap,[Math.cos(a)*.15,.05,Math.sin(a)*.15],.018);}
  scene.add(cap);parts.push(cap);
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
    const key = op.reverse ? (u<.31?'lblRetrieve':u<.82?'lblReTransfer':'lblReady') : (u<.31?'lblAcquire':u<.66?'lblTransfer':'lblFit'); labelKey = key; const label = tr(key);
    if(caption.textContent!==label)caption.textContent=label;
  }
  const dustGeometry=new THREE.BufferGeometry();const dust=new Float32Array(150);
  for(let i=0;i<150;i+=3){dust[i]=(Math.random()-.5)*7;dust[i+1]=Math.random()*4;dust[i+2]=(Math.random()-.5)*5;}
  dustGeometry.setAttribute('position',new THREE.BufferAttribute(dust,3));
  scene.add(new THREE.Points(dustGeometry,new THREE.PointsMaterial({color:0xc6dac1,size:.009,transparent:true,opacity:.2,depthWrite:false})));

  let time=reduced.matches?23.5:1.2,paused=reduced.matches,last=0,request=null,inView=true;
  const pointer={x:0,y:0};
  function resize(){const w=container.clientWidth,h=container.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();render();}
  function render(){const narrow=mobile.matches;const distance=narrow?8.9:7.1;camera.position.set(-distance*.55+pointer.x*.22,3.7+pointer.y*.12,distance*.85);camera.lookAt(-.05,1.02,0);pose(time);renderer.render(scene,camera);}
  function frame(now){request=null;if(last&&now-last<1000/30){if(!paused&&!document.hidden&&inView)request=requestAnimationFrame(frame);return;}const dt=last?Math.min((now-last)/1000,.08):0;last=now;if(!paused)time+=dt;render();if(!paused&&!document.hidden&&inView)request=requestAnimationFrame(frame);}
  function schedule(){if(request===null&&!paused&&!document.hidden&&inView){last=0;request=requestAnimationFrame(frame);}}
  function buttonState(){button.setAttribute('aria-pressed',String(paused));button.setAttribute('aria-label',window.validI18n?window.validI18n.t(paused?'play':'pause'):(paused?'Play animation':'Pause animation'));document.getElementById('pause-icon').toggleAttribute('hidden',paused);document.getElementById('play-icon').toggleAttribute('hidden',!paused);}
  button.disabled=false;
  button.addEventListener('click',()=>{paused=!paused;buttonState();if(paused){if(request!==null)cancelAnimationFrame(request);request=null;}else schedule();});
  container.addEventListener('pointermove',event=>{if(event.pointerType!=='mouse'||reduced.matches)return;const r=container.getBoundingClientRect();pointer.x=(event.clientX-r.left)/r.width-.5;pointer.y=(event.clientY-r.top)/r.height-.5;if(paused)render();});
  container.addEventListener('pointerleave',()=>{pointer.x=0;pointer.y=0;if(paused)render();});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){if(request!==null)cancelAnimationFrame(request);request=null;}else schedule();});
  reduced.addEventListener('change',()=>{paused=reduced.matches;buttonState();if(paused){if(request!==null)cancelAnimationFrame(request);request=null;render();}else schedule();});
  renderer.domElement.addEventListener('webglcontextlost',event=>{event.preventDefault();paused=true;buttonState();button.disabled=true;container.classList.remove('ready');caption.textContent=window.validI18n?window.validI18n.t('concept'):'Concept study';if(request!==null)cancelAnimationFrame(request);request=null;});
  renderer.domElement.addEventListener('webglcontextrestored',()=>window.location.reload());
  new ResizeObserver(resize).observe(container);
  if ('IntersectionObserver' in window) new IntersectionObserver(entries=>{
    inView=entries[0].isIntersecting;
    if(inView)schedule();
    else {if(request!==null)cancelAnimationFrame(request);request=null;}
  }).observe(container);
  resize();buttonState();container.classList.add('ready');schedule();
}
