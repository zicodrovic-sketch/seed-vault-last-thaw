// Canvas rendering for one vault panel. All scene coordinates are panel
// percentages (0-100 x 0-100); the archive panel draws base values, the live
// panel substitutes each difference's `alt` value for its target object.

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function circle(ctx, x, y, r, fill, stroke, lw) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 2; ctx.stroke(); }
}

// Deterministic pseudo-random from an integer seed (for frost blobs/seeds).
function prand(seed, i) {
  let t = (seed * 374761393 + i * 668265263) >>> 0;
  t = (t ^ (t >> 13)) >>> 0;
  t = Math.imul(t, 1274126177) >>> 0;
  return ((t ^ (t >> 16)) >>> 0) / 4294967296;
}

function drawWall(ctx, W, H, vault) {
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, vault.wall[0]);
  grad.addColorStop(1, vault.wall[1]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
  // Wall panel seams + rivets.
  ctx.strokeStyle = 'rgba(186,230,253,0.10)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 4; i++) {
    ctx.beginPath(); ctx.moveTo((W / 4) * i, 0); ctx.lineTo((W / 4) * i, H); ctx.stroke();
  }
  ctx.fillStyle = 'rgba(226,232,240,0.35)';
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) {
    ctx.beginPath();
    ctx.arc(10 + i * (W - 20) / 3, 10 + j * (H - 20) / 2, 2, 0, Math.PI * 2);
    ctx.fill();
  }
  // Floor.
  ctx.fillStyle = 'rgba(2,6,16,0.55)';
  ctx.fillRect(0, H * 0.965, W, H * 0.035);
  ctx.fillStyle = 'rgba(186,230,253,0.18)';
  ctx.fillRect(0, H * 0.965, W, 2);
}

// Centrepiece silhouette painted large on the back wall, one per vault.
function drawCentrepiece(ctx, W, H, vault) {
  const cx = W / 2, cy = H * 0.63, s = Math.min(W, H) / 100;
  ctx.save();
  ctx.globalAlpha = 0.16;
  ctx.strokeStyle = vault.accent;
  ctx.fillStyle = vault.accent;
  ctx.lineWidth = 3 * s;
  ctx.lineCap = 'round';
  const kind = vault.piece;
  if (kind === 'wheat' || kind === 'grain' || kind === 'fern') {
    ctx.beginPath(); ctx.moveTo(cx, cy + 26 * s); ctx.lineTo(cx, cy - 26 * s); ctx.stroke();
    for (let i = 0; i < 7; i++) {
      const y = cy + 20 * s - i * 7 * s, len = (16 - i * 1.6) * s;
      ctx.beginPath();
      ctx.moveTo(cx, y); ctx.quadraticCurveTo(cx - len, y - 6 * s, cx - len, y - 13 * s);
      ctx.moveTo(cx, y); ctx.quadraticCurveTo(cx + len, y - 6 * s, cx + len, y - 13 * s);
      ctx.stroke();
    }
  } else if (kind === 'leaf' || kind === 'vine' || kind === 'moss') {
    ctx.beginPath();
    ctx.moveTo(cx, cy + 26 * s);
    ctx.bezierCurveTo(cx - 30 * s, cy + 6 * s, cx - 22 * s, cy - 26 * s, cx, cy - 30 * s);
    ctx.bezierCurveTo(cx + 22 * s, cy - 26 * s, cx + 30 * s, cy + 6 * s, cx, cy + 26 * s);
    ctx.fill();
    ctx.globalAlpha = 0.28;
    ctx.beginPath(); ctx.moveTo(cx, cy + 24 * s); ctx.lineTo(cx, cy - 28 * s); ctx.stroke();
  } else if (kind === 'flower' || kind === 'berry' || kind === 'bulb') {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      circle(ctx, cx + Math.cos(a) * 17 * s, cy + Math.sin(a) * 17 * s, 10 * s, vault.accent);
    }
    circle(ctx, cx, cy, 9 * s, '#FDE68A');
  } else { // tuber / pod / root: clustered ovals with root hairs
    [[-14, 2, 13], [12, -4, 15], [0, 14, 12], [-4, -16, 10]].forEach(([dx, dy, r]) => {
      ctx.beginPath();
      ctx.ellipse(cx + dx * s, cy + dy * s, r * s, r * 0.72 * s, dx * 0.02, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.beginPath();
    for (let i = -2; i <= 2; i++) {
      ctx.moveTo(cx + i * 8 * s, cy + 22 * s);
      ctx.quadraticCurveTo(cx + i * 11 * s, cy + 30 * s, cx + i * 13 * s, cy + 34 * s);
    }
    ctx.stroke();
  }
  ctx.restore();
}

function drawFrostPatch(ctx, W, H, patch, scaleMul, melt01) {
  const x = (patch.x / 100) * W, y = (patch.y / 100) * H;
  const base = Math.min(W, H) * 0.16 * patch.scale * scaleMul * (1 - melt01 * 0.45);
  ctx.save();
  for (let i = 0; i < 9; i++) {
    const a = prand(patch.seed, i) * Math.PI * 2;
    const d = prand(patch.seed, i + 20) * base * 0.75;
    const r = base * (0.35 + prand(patch.seed, i + 40) * 0.45);
    const g = ctx.createRadialGradient(x + Math.cos(a) * d, y + Math.sin(a) * d, 0,
      x + Math.cos(a) * d, y + Math.sin(a) * d, r);
    g.addColorStop(0, 'rgba(224,242,254,0.75)');
    g.addColorStop(1, 'rgba(186,230,253,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Ice crystal spokes.
  ctx.strokeStyle = 'rgba(240,249,255,0.8)';
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + prand(patch.seed, i + 60);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a) * base * 0.8, y + Math.sin(a) * base * 0.8);
    ctx.stroke();
  }
  ctx.restore();
}

// Thaw damage at the panel edges: frost retreats, meltwater sheen creeps in.
function drawMeltEdges(ctx, W, H, melt01) {
  if (melt01 <= 0.02) return;
  const depth = Math.min(W, H) * 0.22 * melt01;
  const edges = [
    [0, 0, W, depth, 0, 0, 0, depth],
    [0, H - depth, W, depth, 0, H, 0, H - depth],
    [0, 0, depth, H, 0, 0, depth, 0],
    [W - depth, 0, depth, H, W, 0, W - depth, 0],
  ];
  edges.forEach(([x, y, w, h, gx0, gy0, gx1, gy1]) => {
    const g = ctx.createLinearGradient(gx0, gy0, gx1, gy1);
    g.addColorStop(0, `rgba(245,158,11,${0.34 * melt01})`);
    g.addColorStop(0.55, `rgba(56,189,248,${0.20 * melt01})`);
    g.addColorStop(1, 'rgba(56,189,248,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x, y, w, h);
  });
  // Drips running down from the top edge.
  ctx.strokeStyle = `rgba(186,230,253,${0.55 * melt01})`;
  ctx.lineWidth = 2;
  for (let i = 0; i < 7; i++) {
    const x = W * (0.08 + i * 0.14) + prand(77, i) * 14;
    const len = depth * (0.5 + prand(78, i) * 0.9);
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, len); ctx.stroke();
    circle(ctx, x, len + 3, 3, `rgba(186,230,253,${0.6 * melt01})`);
  }
}

function drawPipeAndValves(ctx, W, H, scene, alt) {
  const y = H * 0.09;
  const grad = ctx.createLinearGradient(0, y - 7, 0, y + 7);
  grad.addColorStop(0, '#7C8DA6'); grad.addColorStop(0.5, '#C7D2E0'); grad.addColorStop(1, '#54657C');
  ctx.fillStyle = grad;
  ctx.fillRect(0, y - 7, W, 14);
  ctx.fillStyle = 'rgba(15,23,42,0.35)';
  for (let i = 0; i < 6; i++) ctx.fillRect(W * (0.06 + i * 0.176), y - 9, 5, 18);
  scene.valves.forEach((v) => {
    const x = (v.x / 100) * W;
    const color = alt(v.id, 'valve-color') ?? v.color;
    ctx.fillStyle = '#3E4E66';
    ctx.fillRect(x - 3, y - 16, 6, 12);
    circle(ctx, x, y - 20, 13, null, color, 5);
    ctx.strokeStyle = color;
    ctx.lineWidth = 4;
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.4;
      ctx.beginPath();
      ctx.moveTo(x, y - 20);
      ctx.lineTo(x + Math.cos(a) * 12, y - 20 + Math.sin(a) * 12);
      ctx.stroke();
    }
    circle(ctx, x, y - 20, 4, color);
  });
}

function drawGauge(ctx, W, H, g, alt) {
  const x = (g.x / 100) * W, y = (g.y / 100) * H;
  const r = (g.r / 100) * W;
  circle(ctx, x, y, r, '#0B1220', '#94A3B8', 3);
  circle(ctx, x, y, r * 0.86, '#F1F5F9');
  // Red danger arc.
  ctx.beginPath();
  ctx.arc(x, y, r * 0.72, -0.5, 0.35);
  ctx.strokeStyle = '#EF4444'; ctx.lineWidth = 4; ctx.stroke();
  ctx.strokeStyle = '#334155'; ctx.lineWidth = 2;
  for (let i = 0; i <= 8; i++) {
    const a = Math.PI * 0.75 + (i / 8) * Math.PI * 1.5;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62);
    ctx.lineTo(x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 0.8);
    ctx.stroke();
  }
  const angle = alt(g.id, 'gauge') ?? g.angle;
  const na = -Math.PI / 2 + angle;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + Math.cos(na) * r * 0.74, y + Math.sin(na) * r * 0.74);
  ctx.strokeStyle = '#DC2626'; ctx.lineWidth = 3.5; ctx.lineCap = 'round'; ctx.stroke();
  circle(ctx, x, y, 4, '#1E293B');
  ctx.fillStyle = '#334155';
  ctx.font = `700 ${Math.max(9, r * 0.3)}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText(g.label, x, y + r * 0.52);
}

function drawChart(ctx, W, H, chart, alt, accent) {
  const w = W * 0.24, h = H * 0.19;
  const x = (chart.x / 100) * W - w / 2, y = (chart.y / 100) * H - h / 2;
  rr(ctx, x, y, w, h, 5);
  ctx.fillStyle = '#F8FAFC'; ctx.fill();
  ctx.strokeStyle = '#64748B'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#1E293B';
  ctx.font = `700 ${Math.max(8, h * 0.13)}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText('GERMINATION %', x + w / 2, y + h * 0.17);
  const change = alt('chart', 'chart-bar');
  const bw = w / 7.5;
  chart.bars.forEach((bar, i) => {
    const bh = (change && change.bar === i ? change.height : bar) * h * 0.62;
    ctx.fillStyle = change && change.bar === i ? '#059669' : '#1E3A5F';
    ctx.fillRect(x + bw * (0.8 + i * 1.25), y + h * 0.88 - bh, bw * 0.85, bh);
  });
  ctx.fillStyle = accent;
  ctx.fillRect(x + 4, y + h - 5, w - 8, 3);
}

function drawTag(ctx, W, H, tag, alt) {
  const x = (tag.x / 100) * W, y = (tag.y / 100) * H;
  const flipped = alt(tag.id, 'tag-flip') ?? tag.flip;
  ctx.strokeStyle = 'rgba(226,232,240,0.7)';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(x, H * 0.09 + 7); ctx.lineTo(x, y); ctx.stroke();
  ctx.save();
  ctx.translate(x, y + 11);
  ctx.rotate(flipped ? 0.5 : -0.06);
  if (flipped) ctx.scale(-1, 1);
  rr(ctx, -30, -11, 60, 22, 4);
  ctx.fillStyle = flipped ? '#E2E8F0' : tag.color; ctx.fill();
  ctx.strokeStyle = '#475569'; ctx.lineWidth = 1.5; ctx.stroke();
  circle(ctx, -23, 0, 3.5, '#0F172A');
  ctx.fillStyle = '#1E293B';
  ctx.font = '700 10.5px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(flipped ? '— — —' : tag.text, 3, 4);
  ctx.restore();
}

function drawThermo(ctx, W, H, thermo, alt) {
  const x = (thermo.x / 100) * W, top = H * 0.38, bot = H * 0.74;
  rr(ctx, x - 8, top - 8, 16, bot - top + 22, 8);
  ctx.fillStyle = '#F1F5F9'; ctx.fill();
  ctx.strokeStyle = '#64748B'; ctx.lineWidth = 2; ctx.stroke();
  const level = Math.min(0.97, alt('thermo', 'thermo') ?? thermo.level);
  const fillTop = bot - level * (bot - top);
  ctx.fillStyle = level > 0.6 ? '#EF4444' : '#38BDF8';
  ctx.fillRect(x - 3, fillTop, 6, bot - fillTop);
  circle(ctx, x, bot + 5, 7, level > 0.6 ? '#EF4444' : '#38BDF8');
  ctx.strokeStyle = '#334155'; ctx.lineWidth = 1.5;
  for (let i = 0; i <= 6; i++) {
    const ty = bot - (i / 6) * (bot - top);
    ctx.beginPath(); ctx.moveTo(x + 4, ty); ctx.lineTo(x + 8, ty); ctx.stroke();
  }
}

function drawSeedSilhouettes(ctx, x, y, w, h, shape, seedBase) {
  ctx.fillStyle = 'rgba(30,20,8,0.55)';
  const cols = 4, rows = 3;
  for (let i = 0; i < cols * rows; i++) {
    const sx = x + (0.16 + (i % cols) * 0.23) * w + (prand(seedBase, i) - 0.5) * 4;
    const sy = y + (0.2 + Math.floor(i / cols) * 0.3) * h;
    const r = Math.min(w, h) * 0.075;
    ctx.beginPath();
    if (shape === 'round') ctx.arc(sx, sy, r, 0, Math.PI * 2);
    else if (shape === 'long') ctx.ellipse(sx, sy, r * 0.5, r * 1.5, 0.5, 0, Math.PI * 2);
    else if (shape === 'crescent') ctx.arc(sx, sy, r, 0.6, Math.PI * 1.7);
    else ctx.ellipse(sx, sy, r * 0.75, r * 1.15, prand(seedBase, i + 9), 0, Math.PI * 2);
    ctx.fill();
    if (shape === 'speckled') {
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.beginPath(); ctx.arc(sx + r * 0.3, sy - r * 0.3, r * 0.28, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(30,20,8,0.55)';
    }
  }
}

function drawJar(ctx, W, H, jar, alt, cracked) {
  const w = (jar.w / 100) * W * (jar.shape === 'squat' ? 1.12 : jar.shape === 'tall' ? 0.86 : 1);
  const h = (jar.h / 100) * H * (jar.shape === 'squat' ? 0.85 : jar.shape === 'tall' ? 1.12 : 1);
  const x = (jar.x / 100) * W - w / 2;
  const baseY = (jar.y / 100) * H;
  const y = baseY - h;
  if (alt(jar.id, 'jar-missing') !== undefined) {
    // Empty slot: dust ring + faint outline where the jar stood.
    ctx.save();
    ctx.strokeStyle = 'rgba(226,232,240,0.4)';
    ctx.setLineDash([4, 4]);
    ctx.lineWidth = 1.5;
    rr(ctx, x, y, w, h, 6); ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.ellipse(x + w / 2, baseY - 2, w * 0.44, 4, 0, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(254,243,199,0.65)'; ctx.stroke();
    ctx.restore();
    return;
  }
  const color = alt(jar.id, 'jar-color') ?? jar.color;
  const lid = alt(jar.id, 'jar-lid') ?? jar.lid;
  const stripe = alt(jar.id, 'jar-label') ?? jar.stripe;
  const seedShape = alt(jar.id, 'jar-seed') ?? jar.seed;
  const fill = alt(jar.id, 'jar-fill') ?? jar.fill;
  // Glass body.
  rr(ctx, x, y + 7, w, h - 7, 7);
  ctx.fillStyle = 'rgba(186,230,253,0.16)'; ctx.fill();
  ctx.strokeStyle = 'rgba(226,242,254,0.85)'; ctx.lineWidth = 2; ctx.stroke();
  // Seed fill.
  const fillH = (h - 14) * fill;
  ctx.save();
  rr(ctx, x + 2, y + 9, w - 4, h - 11, 6); ctx.clip();
  ctx.fillStyle = color;
  ctx.fillRect(x + 2, baseY - 2 - fillH, w - 4, fillH);
  drawSeedSilhouettes(ctx, x + 3, baseY - 4 - fillH, w - 6, fillH, seedShape,
    jar.id.charCodeAt(4) * 31 + jar.id.charCodeAt(6) * 7);
  // Glass shine.
  ctx.fillStyle = 'rgba(255,255,255,0.20)';
  ctx.fillRect(x + w * 0.14, y + 10, w * 0.13, h - 16);
  ctx.restore();
  // Label with stripe.
  const lw = w * 0.72, lh = h * 0.3;
  rr(ctx, x + (w - lw) / 2, y + h * 0.42, lw, lh, 3);
  ctx.fillStyle = '#F8FAFC'; ctx.fill();
  ctx.strokeStyle = '#94A3B8'; ctx.lineWidth = 1; ctx.stroke();
  ctx.fillStyle = stripe;
  ctx.fillRect(x + (w - lw) / 2, y + h * 0.42, lw, lh * 0.34);
  ctx.fillStyle = '#475569';
  ctx.fillRect(x + w * 0.3, y + h * 0.42 + lh * 0.55, w * 0.4, 2);
  ctx.fillRect(x + w * 0.36, y + h * 0.42 + lh * 0.74, w * 0.28, 2);
  // Lid.
  rr(ctx, x + w * 0.08, y, w * 0.84, 10, 3);
  ctx.fillStyle = lid; ctx.fill();
  ctx.strokeStyle = 'rgba(15,23,42,0.5)'; ctx.lineWidth = 1.5; ctx.stroke();
  if (cracked) {
    ctx.strokeStyle = 'rgba(248,250,252,0.95)';
    ctx.lineWidth = 1.8;
    const cxp = x + w * 0.55, cyp = y + h * 0.3;
    [[-0.3, -0.22], [0.32, -0.1], [0.1, 0.34], [-0.34, 0.2], [0.36, 0.3]].forEach(([dx, dy]) => {
      ctx.beginPath();
      ctx.moveTo(cxp, cyp);
      ctx.lineTo(cxp + dx * w * 0.7, cyp + dy * h * 0.8);
      ctx.lineTo(cxp + dx * w, cyp + dy * h * 1.15);
      ctx.stroke();
    });
    circle(ctx, cxp, cyp, 3, '#F8FAFC');
  }
}

function drawShelves(ctx, W, H, scene) {
  scene.rowsY.forEach((rowY) => {
    const y = (rowY / 100) * H;
    ctx.fillStyle = scene.vault.shelf;
    ctx.fillRect(W * 0.02, y, W * 0.9, 8);
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(W * 0.02, y, W * 0.9, 2);
    ctx.fillStyle = 'rgba(2,6,16,0.5)';
    [0.05, 0.45, 0.88].forEach((fx) => {
      ctx.beginPath();
      ctx.moveTo(W * fx, y + 8); ctx.lineTo(W * fx + 12, y + 8); ctx.lineTo(W * fx, y + 22);
      ctx.closePath(); ctx.fill();
    });
  });
}

function drawSproutTray(ctx, W, H, tray, alt) {
  const w = W * 0.15, x = (tray.x / 100) * W - w / 2, baseY = (tray.y / 100) * H + H * 0.045;
  const count = alt(tray.id, 'sprout-count') ?? tray.count;
  for (let i = 0; i < count; i++) {
    const sx = x + (0.12 + (i / Math.max(1, count - 1)) * 0.76) * w;
    const sh = H * (0.055 + prand(31, i + tray.x) * 0.03);
    ctx.strokeStyle = '#22C55E'; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(sx, baseY - 8); ctx.lineTo(sx, baseY - 8 - sh); ctx.stroke();
    ctx.fillStyle = '#4ADE80';
    [[-1, 0], [1, 0]].forEach(([dir]) => {
      ctx.beginPath();
      ctx.ellipse(sx + dir * 6, baseY - 10 - sh, 7, 3.6, dir * -0.6, 0, Math.PI * 2);
      ctx.fill();
    });
  }
  rr(ctx, x, baseY - 10, w, 12, 3);
  ctx.fillStyle = '#334155'; ctx.fill();
  ctx.fillStyle = '#1E293B'; ctx.fillRect(x + 3, baseY - 12, w - 6, 5);
}

function drawCrate(ctx, W, H, crate, alt) {
  const w = W * 0.14, h = H * 0.115;
  const x = (crate.x / 100) * W - w / 2, y = (crate.y / 100) * H + H * 0.045 - h;
  rr(ctx, x, y, w, h, 3);
  ctx.fillStyle = crate.color; ctx.fill();
  ctx.strokeStyle = 'rgba(20,12,4,0.7)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.strokeStyle = 'rgba(20,12,4,0.45)'; ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x, y); ctx.lineTo(x + w, y + h);
  ctx.moveTo(x + w, y); ctx.lineTo(x, y + h);
  ctx.stroke();
  ctx.fillStyle = 'rgba(254,243,199,0.92)';
  ctx.font = `800 ${h * 0.52}px system-ui, sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(alt(crate.id, 'crate-letter') ?? crate.letter, x + w / 2, y + h / 2 + 1);
  ctx.textBaseline = 'alphabetic';
}

function drawWheel(ctx, W, H, wheel, alt, accent) {
  const x = (wheel.x / 100) * W, y = (wheel.y / 100) * H;
  const r = (wheel.r / 100) * W;
  circle(ctx, x, y, r * 1.18, 'rgba(2,6,16,0.45)', 'rgba(148,163,184,0.5)', 2);
  const spokes = alt('wheel', 'wheel-spokes') ?? wheel.spokes;
  circle(ctx, x, y, r, null, accent, 6);
  ctx.strokeStyle = accent; ctx.lineWidth = 5; ctx.lineCap = 'round';
  for (let i = 0; i < spokes; i++) {
    const a = wheel.angle + (i / spokes) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    ctx.stroke();
    circle(ctx, x + Math.cos(a) * r, y + Math.sin(a) * r, 4.5, accent);
  }
  circle(ctx, x, y, r * 0.2, '#0F172A', accent, 3);
}

// Render one full panel.
// opts: { live, melt01, crackJarId, markers:[{x,y,label}], hint:{x,y,t}|null,
//         crosshair:{x,y}|null, flash:boolean }
export function renderPanel(ctx, W, H, scene, diffs, opts = {}) {
  const byTarget = new Map();
  if (opts.live) diffs.forEach((d) => byTarget.set(`${d.target}|${d.type}`, d.alt));
  const alt = (target, type) => byTarget.get(`${target}|${type}`);
  const melt01 = opts.melt01 || 0;

  drawWall(ctx, W, H, scene.vault);
  drawCentrepiece(ctx, W, H, scene.vault);
  scene.frost.forEach((f) => {
    const scaleMul = (alt(f.id, 'frost-shape') ?? f.scale) / f.scale;
    drawFrostPatch(ctx, W, H, f, scaleMul, melt01);
  });
  drawPipeAndValves(ctx, W, H, scene, alt);
  scene.gauges.forEach((g) => drawGauge(ctx, W, H, g, alt));
  drawChart(ctx, W, H, scene.chart, alt, scene.vault.accent);
  // Tags hang in front of the chart so a flipped tag is always visible.
  scene.tags.forEach((t) => drawTag(ctx, W, H, t, alt));
  drawThermo(ctx, W, H, scene.thermo, alt);
  drawShelves(ctx, W, H, scene);
  scene.jars.forEach((jar) =>
    drawJar(ctx, W, H, jar, alt, opts.crackJarId === jar.id));
  scene.sprouts.forEach((s) => drawSproutTray(ctx, W, H, s, alt));
  scene.crates.forEach((c) => drawCrate(ctx, W, H, c, alt));
  drawWheel(ctx, W, H, scene.wheel, alt, scene.vault.accent);
  drawMeltEdges(ctx, W, H, melt01);

  if (opts.flash) {
    ctx.strokeStyle = 'rgba(245,158,11,0.9)';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, W - 4, H - 4);
  }

  // Hint pulse: expanding rings around one unfound region.
  if (opts.hint) {
    const hx = (opts.hint.x / 100) * W, hy = (opts.hint.y / 100) * H;
    for (let i = 0; i < 3; i++) {
      const phase = (opts.hint.t * 0.9 + i / 3) % 1;
      ctx.beginPath();
      ctx.arc(hx, hy, 10 + phase * 34, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(245,158,11,${0.85 * (1 - phase)})`;
      ctx.lineWidth = 3;
      ctx.stroke();
    }
  }

  // Numbered marker rings on found differences.
  (opts.markers || []).forEach((m) => {
    const x = (m.x / 100) * W, y = (m.y / 100) * H;
    circle(ctx, x, y, 17, 'rgba(5,150,105,0.18)', '#10B981', 3);
    circle(ctx, x, y, 20.5, null, 'rgba(255,255,255,0.75)', 1.5);
    circle(ctx, x + 15, y - 15, 10, '#059669', '#ECFDF5', 2);
    ctx.fillStyle = '#fff';
    ctx.font = '800 11px system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(m.label), x + 15, y - 14.5);
    ctx.textBaseline = 'alphabetic';
  });

  // Keyboard crosshair.
  if (opts.crosshair) {
    const x = (opts.crosshair.x / 100) * W, y = (opts.crosshair.y / 100) * H;
    ctx.strokeStyle = '#F59E0B'; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - 16, y); ctx.lineTo(x - 5, y);
    ctx.moveTo(x + 5, y); ctx.lineTo(x + 16, y);
    ctx.moveTo(x, y - 16); ctx.lineTo(x, y - 5);
    ctx.moveTo(x, y + 5); ctx.lineTo(x, y + 16);
    ctx.stroke();
    circle(ctx, x, y, 4, null, '#F59E0B', 2);
  }
}

// Loupe: magnify a circular region of an already-rendered canvas 2x.
// `source` must be a snapshot copy, not the canvas being drawn on.
export function drawLoupe(ctx, source, W, H, px, py) {
  const R = Math.min(W, H) * 0.24;
  const srcR = R / 2;
  ctx.save();
  ctx.beginPath();
  ctx.arc(px, py, R, 0, Math.PI * 2);
  ctx.clip();
  ctx.drawImage(source, px - srcR, py - srcR, srcR * 2, srcR * 2,
    px - R, py - R, R * 2, R * 2);
  ctx.restore();
  circle(ctx, px, py, R, null, '#F59E0B', 3);
  circle(ctx, px, py, R + 3, null, 'rgba(15,23,42,0.8)', 2);
  ctx.strokeStyle = '#F59E0B'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(px + R * 0.72, py + R * 0.72);
  ctx.lineTo(px + R * 1.05, py + R * 1.05);
  ctx.stroke();
}
