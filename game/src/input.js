// Mouse and keyboard: clicks resolve against the hit boxes render.js
// registered last frame (topmost last), keys mirror the same actions.
export function attachInput(canvas, ui, actions) {
  const toLogical = (ev) => {
    const r = canvas.getBoundingClientRect();
    return {
      x: ((ev.clientX - r.left) / r.width) * 1280,
      y: ((ev.clientY - r.top) / r.height) * 720,
    };
  };
  canvas.addEventListener('pointermove', (ev) => {
    const p = toLogical(ev);
    ui.mx = p.x; ui.my = p.y;
    actions.hover(p.x, p.y);
  });
  canvas.addEventListener('pointerdown', (ev) => {
    const p = toLogical(ev);
    ui.mx = p.x; ui.my = p.y;
    actions.click(p.x, p.y);
  });
  window.addEventListener('keydown', (ev) => {
    if (ev.key >= '1' && ev.key <= '7') actions.selectIndex(Number(ev.key) - 1);
    else if (ev.key === 'Enter') actions.confirm();
    else if (ev.key === 'Escape') actions.cancel();
    else if (ev.key === 'h' || ev.key === 'H') actions.toggleHelp();
    else if (ev.key === 'm' || ev.key === 'M') actions.toggleMute();
    else if (ev.key === 'r' || ev.key === 'R') actions.restart();
  });
}

export function hitAt(ui, x, y) {
  for (let i = ui.hits.length - 1; i >= 0; i--) {
    const h = ui.hits[i];
    if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) return h;
  }
  return null;
}
