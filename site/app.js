(() => {
  const panel = document.getElementById('robot-panel');
  const svg = document.getElementById('robot');
  const button = document.getElementById('motion-button');
  const parts = ['arm-outline', 'arm-body', 'arm-highlight'].map(id => document.getElementById(id));
  const elbow = document.getElementById('elbow');
  const wrist = document.getElementById('wrist');
  const target = document.getElementById('target');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let aim = { x: 454, y: 221 }, current = { ...aim }, moving = false, frame = null, step = 0;
  function draw() {
    const base = { x: 300, y: 430 }, upper = 211, lower = 202;
    const dx = current.x - base.x, dy = current.y - base.y;
    const distance = Math.min(upper + lower - 1, Math.max(Math.abs(upper - lower) + 1, Math.hypot(dx, dy)));
    const angle = Math.atan2(dy, dx) - Math.acos((upper * upper + distance * distance - lower * lower) / (2 * upper * distance));
    const joint = { x: base.x + upper * Math.cos(angle), y: base.y + upper * Math.sin(angle) };
    const path = `M${base.x} ${base.y}L${joint.x} ${joint.y}L${current.x} ${current.y}`;
    parts.forEach(part => part.setAttribute('d', path));
    elbow.setAttribute('transform', `translate(${joint.x} ${joint.y})`);
    wrist.setAttribute('transform', `translate(${current.x} ${current.y})`);
    target.setAttribute('transform', `translate(${current.x} ${current.y + 79})`);
  }
  function tick(now) {
    frame = null;
    if (moving) aim = { x: 430 + Math.sin(now / 1550) * 66, y: 233 + Math.cos(now / 1900) * 50 };
    current.x += (aim.x - current.x) * .09; current.y += (aim.y - current.y) * .09;
    draw();
    if (moving || Math.hypot(aim.x - current.x, aim.y - current.y) > .05) frame = requestAnimationFrame(tick);
  }
  function update() {
    if (reduced.matches) { current = { ...aim }; draw(); return; }
    if (frame === null) frame = requestAnimationFrame(tick);
  }
  function stop() { moving = false; button.setAttribute('aria-pressed', 'false'); button.innerHTML = '<span aria-hidden="true">↻</span> Move the arm'; }
  panel.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' || moving || reduced.matches || event.target.closest('button')) return;
    const bounds = svg.getBoundingClientRect();
    aim = { x: Math.min(515, Math.max(340, (event.clientX - bounds.left) / bounds.width * 660)), y: Math.min(325, Math.max(150, (event.clientY - bounds.top) / bounds.height * 600)) };
    update();
  });
  panel.addEventListener('pointerleave', () => { if (!moving) { aim = { x: 454, y: 221 }; update(); } });
  button.addEventListener('click', () => {
    if (reduced.matches) { aim = [{ x: 420, y: 280 }, { x: 480, y: 190 }, { x: 360, y: 225 }][step++ % 3]; update(); return; }
    moving = !moving; button.setAttribute('aria-pressed', String(moving));
    button.innerHTML = moving ? '<span aria-hidden="true">Ⅱ</span> Pause motion' : '<span aria-hidden="true">↻</span> Move the arm'; update();
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { stop(); if (frame !== null) cancelAnimationFrame(frame); frame = null; } });
  reduced.addEventListener('change', () => { stop(); update(); });
  draw();
})();
