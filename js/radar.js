// Desenha o radar como um disco de vinil: os sulcos são os níveis 0–4, o selo é o centro.
export const PALETTE = {
  cobalt: '#2238cc',
  cobaltDeep: '#16249a',
  paper: '#f3efe6',
  ink: '#151515',
  vinyl: '#121212',
  accent: '#ff5a36',
};

const FONT = '"Archivo", "Arial Narrow", Arial, sans-serif';

// Desenha o disco centrado em (cx, cy) com raio R. t = 0..1 anima o polígono.
export function drawDisc(ctx, cx, cy, R, axes, values, { t = 1, label = '', labels = true, fontPx = 15 } = {}) {
  const n = axes.length;
  const r0 = R * 0.2; // borda do selo = nível 0
  const rad = level => r0 + (Math.max(0, Math.min(4, level)) / 4) * (R * 0.94 - r0);
  const ang = i => -Math.PI / 2 + (i * 2 * Math.PI) / n;

  // disco e brilho
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2);
  const g = ctx.createRadialGradient(cx - R * 0.3, cy - R * 0.35, R * 0.1, cx, cy, R);
  g.addColorStop(0, '#2a2a2a'); g.addColorStop(0.55, PALETTE.vinyl); g.addColorStop(1, '#050505');
  ctx.fillStyle = g; ctx.fill();

  // sulcos finos
  ctx.lineWidth = 1;
  for (let r = r0 + 3; r < R * 0.97; r += Math.max(2.2, R / 90)) {
    ctx.strokeStyle = 'rgba(255,255,255,0.035)';
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
  }
  // reflexo diagonal
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.clip();
  const sheen = ctx.createLinearGradient(cx - R, cy - R, cx + R, cy + R);
  sheen.addColorStop(0.35, 'rgba(255,255,255,0)');
  sheen.addColorStop(0.5, 'rgba(255,255,255,0.07)');
  sheen.addColorStop(0.65, 'rgba(255,255,255,0)');
  ctx.fillStyle = sheen; ctx.fillRect(cx - R, cy - R, 2 * R, 2 * R);
  ctx.restore();

  // anéis dos níveis 1–4 e raios dos eixos
  ctx.strokeStyle = 'rgba(243,239,230,0.22)';
  ctx.lineWidth = Math.max(1, R / 220);
  for (let lv = 1; lv <= 4; lv++) { ctx.beginPath(); ctx.arc(cx, cy, rad(lv), 0, Math.PI * 2); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(243,239,230,0.14)';
  for (let i = 0; i < n; i++) {
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(ang(i)) * r0, cy + Math.sin(ang(i)) * r0);
    ctx.lineTo(cx + Math.cos(ang(i)) * rad(4), cy + Math.sin(ang(i)) * rad(4));
    ctx.stroke();
  }

  // números dos níveis, discretos, no primeiro raio
  ctx.fillStyle = 'rgba(243,239,230,0.45)';
  ctx.font = `500 ${Math.max(10, R * 0.045)}px ${FONT}`;
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  for (let lv = 1; lv <= 4; lv++) ctx.fillText(String(lv), cx + 4, cy - rad(lv) + R * 0.03);

  // polígono
  const ease = 1 - Math.pow(1 - t, 3);
  const pts = axes.map((a, i) => {
    const r = r0 + (rad(values[a.id] || 0) - r0) * ease;
    return [cx + Math.cos(ang(i)) * r, cy + Math.sin(ang(i)) * r];
  });
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fillStyle = 'rgba(255,90,54,0.82)'; ctx.fill();
  ctx.lineJoin = 'round';
  ctx.strokeStyle = PALETTE.paper; ctx.lineWidth = Math.max(1.5, R / 110); ctx.stroke();
  for (const [x, y] of pts) {
    ctx.beginPath(); ctx.arc(x, y, Math.max(3, R / 55), 0, Math.PI * 2);
    ctx.fillStyle = PALETTE.paper; ctx.fill();
  }

  // selo
  ctx.beginPath(); ctx.arc(cx, cy, r0, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.paper; ctx.fill();
  ctx.beginPath(); ctx.arc(cx, cy, r0 * 0.86, 0, Math.PI * 2);
  ctx.strokeStyle = PALETTE.accent; ctx.lineWidth = Math.max(1, r0 * 0.05); ctx.stroke();
  if (label) {
    ctx.fillStyle = PALETTE.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    let fs = r0 * 0.3;
    ctx.font = `700 ${fs}px ${FONT}`;
    while (ctx.measureText(label).width > r0 * 1.5 && fs > 6) { fs -= 0.5; ctx.font = `700 ${fs}px ${FONT}`; }
    ctx.fillText(label, cx, cy - r0 * 0.38);
  }
  ctx.beginPath(); ctx.arc(cx, cy, Math.max(2.5, r0 * 0.09), 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.vinyl; ctx.fill();

  // rótulos dos eixos, fora do disco
  if (labels) {
    for (let i = 0; i < n; i++) {
      const a = ang(i), c = Math.cos(a), s = Math.sin(a);
      const lx = cx + c * (R + fontPx * 0.9), ly = cy + s * (R + fontPx * 0.9);
      ctx.textAlign = Math.abs(c) < 0.2 ? 'center' : c > 0 ? 'left' : 'right';
      ctx.textBaseline = s < -0.5 ? 'bottom' : s > 0.5 ? 'top' : 'middle';
      const v = (values[axes[i].id] || 0).toFixed(1).replace('.', ',');
      ctx.fillStyle = PALETTE.paper;
      ctx.font = `800 ${fontPx * 1.5}px ${FONT}`;
      const vy = ctx.textBaseline === 'bottom' ? ly - fontPx * 1.15 : ly;
      const ny = ctx.textBaseline === 'bottom' ? ly : ly + fontPx * 1.6;
      if (ctx.textBaseline === 'middle') {
        ctx.fillText(v, lx, ly - fontPx * 0.55);
        ctx.font = `600 ${fontPx}px ${FONT}`;
        ctx.fillStyle = 'rgba(243,239,230,0.85)';
        ctx.fillText(axes[i].short, lx, ly + fontPx * 0.75);
      } else {
        ctx.fillText(v, lx, vy);
        ctx.font = `600 ${fontPx}px ${FONT}`;
        ctx.fillStyle = 'rgba(243,239,230,0.85)';
        ctx.fillText(axes[i].short, lx, ctx.textBaseline === 'bottom' ? ny : ny);
      }
    }
  }
  ctx.restore();
}

// Ajusta um <canvas> à largura do contêiner (com densidade de pixels) e desenha.
export function mountRadar(canvas, axes, getState) {
  const ctx = canvas.getContext('2d');
  let t = 1, raf = 0;
  function draw() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const size = Math.min(w, h);
    const fontPx = Math.max(11, Math.min(16, size * 0.034));
    ctx.font = `600 ${fontPx}px "Archivo", "Arial Narrow", Arial, sans-serif`;
    const widest = Math.max(...axes.map(a => ctx.measureText(a.short).width));
    // rótulos laterais ficam a ~18° da horizontal: o raio precisa deixar espaço para o texto
    const R = Math.min(size / 2 - fontPx * 4.2, (w / 2 - fontPx * 1.6 - widest) / 0.951);
    const { values, label } = getState();
    drawDisc(ctx, w / 2, h / 2, R, axes, values, { t, label, fontPx });
  }
  const ro = new ResizeObserver(draw);
  ro.observe(canvas);
  return {
    draw,
    animate() {
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      cancelAnimationFrame(raf);
      if (reduce) { t = 1; draw(); return; }
      const start = performance.now();
      const step = now => { t = Math.min(1, (now - start) / 1100); draw(); if (t < 1) raf = requestAnimationFrame(step); };
      raf = requestAnimationFrame(step);
    },
  };
}

// Cartão 1080x1350 para compartilhar.
export function renderCard(axes, { values, user, periodLabel, profile, identity, site }) {
  const W = 1080, H = 1350;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  ctx.fillStyle = PALETTE.cobalt; ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = PALETTE.paper;
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.font = `900 64px ${FONT}`;
  ctx.fillText('RUÍDO', 72, 128);
  ctx.font = `500 30px ${FONT}`;
  ctx.fillStyle = 'rgba(243,239,230,0.8)';
  ctx.fillText(`${user} · ${periodLabel}`, 72, 178);

  ctx.fillStyle = PALETTE.paper;
  ctx.font = `800 52px ${FONT}`;
  ctx.fillText(profile, 72, 262);

  drawDisc(ctx, W / 2, 720, 330, axes, values, { label: user, fontPx: 26 });

  ctx.font = `500 26px ${FONT}`;
  ctx.fillStyle = 'rgba(243,239,230,0.8)';
  ctx.fillText(`Peso identitário: ${identity} de 4 (descritivo, fora do radar)`, 72, H - 120);
  ctx.fillText(site, 72, H - 72);
  return c;
}
