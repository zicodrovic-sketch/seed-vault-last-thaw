// Game state, input, HUD, screens and screenshot states.

import {
  VAULTS, DIFFS_PER_VAULT, THAW_START_MINUTES, WRONG_CLICK_MINUTES,
  HINT_MINUTES, buildVault,
} from './vaults.js';
import { renderPanel, drawLoupe } from './render.js';
import * as audio from './audio.js';

const $ = (id) => document.getElementById(id);
const pad = (n) => String(n).padStart(2, '0');
const fmtTime = (s) => `${Math.floor(s / 60)}:${pad(Math.floor(s % 60))}`;

const S = {
  vaultIndex: 0, scene: null, diffs: [],
  foundOrder: [], sealed: new Set(),
  score: 0, vaultScore: 0, streak: 0, wrong: 0, hintsUsed: 0,
  thawUsed: 0, elapsed: 0, playing: false, finished: false,
  crackJarId: null, hint: null, hintUntil: 0,
  blinkOn: false, blinkHeld: false, blinkPhase: false,
  loupeOn: false, mouse: null, // {panel:'left'|'right', px, py}
  crosshair: { x: 50, y: 50 }, crosshairOn: false,
  soundOn: true, log: [],
};

let cvL, cvR, needsDraw = true;
const multiplier = () => Math.min(5, 1 + Math.floor(S.streak / 3));
const thawLeft = () => Math.max(0, THAW_START_MINUTES - S.thawUsed);
const melt01 = () => Math.min(1, S.thawUsed / THAW_START_MINUTES);

function markers() {
  return S.foundOrder.map((id, i) => {
    const d = S.diffs.find((x) => x.id === id);
    return { x: d.x, y: d.y, label: i + 1 };
  });
}

function drawPanel(canvas, live) {
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  if (!W || !H || !S.scene) return;
  const blinking = live && (S.blinkOn || S.blinkHeld) && S.blinkPhase;
  renderPanel(ctx, W, H, S.scene, S.diffs, {
    live: live && !blinking,
    melt01: melt01(),
    crackJarId: live ? S.crackJarId : null,
    markers: markers(),
    hint: S.hint && performance.now() < S.hintUntil
      ? { x: S.hint.x, y: S.hint.y, t: performance.now() / 1000 } : null,
    crosshair: live && S.crosshairOn ? S.crosshair : null,
    flash: blinking,
  });
  const side = live ? 'right' : 'left';
  if (S.loupeOn && S.mouse && S.mouse.panel === side) {
    const snap = document.createElement('canvas');
    snap.width = W; snap.height = H;
    snap.getContext('2d').drawImage(canvas, 0, 0);
    drawLoupe(ctx, snap, W, H, S.mouse.px, S.mouse.py);
  }
}

function draw() {
  drawPanel(cvL, false);
  drawPanel(cvR, true);
}

function loop() {
  const animating = (S.hint && performance.now() < S.hintUntil) ||
    S.blinkOn || S.blinkHeld;
  if (needsDraw || animating) { draw(); needsDraw = false; }
  requestAnimationFrame(loop);
}

function sizeCanvases() {
  [cvL, cvR].forEach((cv) => {
    const rect = cv.parentElement.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.max(50, Math.round(rect.width * dpr));
    cv.height = Math.max(50, Math.round(rect.height * dpr));
  });
  needsDraw = true;
}

function addLog(html, bad = false) {
  S.log.push({ html, bad });
  const el = $('log');
  const div = document.createElement('div');
  div.className = 'logItem' + (bad ? ' bad' : '');
  div.innerHTML = html;
  el.appendChild(div);
  el.scrollTop = el.scrollHeight;
}

function clearLog() {
  S.log = [];
  $('log').innerHTML = '';
}

function setBanner(text) {
  const b = $('banner');
  b.textContent = text || '';
  b.classList.toggle('show', Boolean(text));
}

function updateHud() {
  const v = VAULTS[S.vaultIndex];
  $('hudVault').textContent = `${pad(S.vaultIndex + 1)}/12`;
  $('hudFound').textContent = `${pad(S.foundOrder.length)}/${DIFFS_PER_VAULT}`;
  $('hudThaw').textContent = `${thawLeft()} min`;
  $('hudThawStat').className = 'stat' +
    (thawLeft() <= 14 ? ' danger' : thawLeft() <= 35 ? ' warn' : '');
  $('thawFill').style.width = `${melt01() * 100}%`;
  $('hudScore').textContent = S.score.toLocaleString('en-US');
  $('hudCombo').textContent = `x${multiplier()}`;
  $('hudTime').textContent = fmtTime(S.elapsed);
  $('vaultName').textContent = `Vault ${pad(S.vaultIndex + 1)} · ${v.crop}`;
  $('vaultMeta').textContent =
    `Origin: ${v.origin} · stored at ${v.temp}°C · ` +
    `${S.sealed.has(S.vaultIndex) ? 'SEALED' : 'unsealed'} · ` +
    `${S.sealed.size} of 12 vaults sealed`;
  $('unfound').textContent =
    `${DIFFS_PER_VAULT - S.foundOrder.length} still unfound`;
}

function enterVault(index, { keepLog = false } = {}) {
  S.vaultIndex = ((index % 12) + 12) % 12;
  const built = buildVault(S.vaultIndex);
  S.scene = built.scene;
  S.diffs = built.diffs;
  S.foundOrder = [];
  S.vaultScore = 0;
  S.streak = 0;
  S.wrong = 0;
  S.hintsUsed = 0;
  S.thawUsed = 0;
  S.elapsed = 0;
  S.finished = false;
  S.crackJarId = null;
  S.hint = null;
  setBanner('');
  if (!keepLog) {
    clearLog();
    const v = VAULTS[S.vaultIndex];
    addLog(`<b>Vault ${pad(S.vaultIndex + 1)} opened.</b> ${v.crop} from ` +
      `${v.origin}. 14 alterations hide between the panels. ` +
      `Thaw clock: ${THAW_START_MINUTES} minutes.`);
  }
  hideOverlays();
  updateHud();
  needsDraw = true;
}

function hideOverlays() {
  ['ovTitle', 'ovMap', 'ovReport'].forEach((id) => $(id).classList.remove('show'));
}

function rankFor(wrong, hints, seconds) {
  const penalty = wrong * 2 + hints * 3 + Math.floor(seconds / 60);
  if (penalty <= 2) return 'S — Keeper of the Last Thaw';
  if (penalty <= 6) return 'A — Frost Warden';
  if (penalty <= 12) return 'B — Night Keeper';
  if (penalty <= 20) return 'C — Thaw Watcher';
  return 'D — Still Standing';
}

function showReport(html) {
  $('reportCard').innerHTML = html;
  $('ovReport').classList.add('show');
  const next = $('btnNext');
  if (next) next.addEventListener('click', () => {
    audio.ensureAudio();
    if (S.sealed.size >= 12) { showMap(); return; }
    let i = S.vaultIndex;
    do { i = (i + 1) % 12; } while (S.sealed.has(i));
    S.playing = true;
    enterVault(i);
  });
  const retry = $('btnRetry');
  if (retry) retry.addEventListener('click', () => {
    S.playing = true;
    enterVault(S.vaultIndex);
  });
  const map = $('btnReportMap');
  if (map) map.addEventListener('click', showMap);
}

function sealVault() {
  S.finished = true;
  S.sealed.add(S.vaultIndex);
  audio.sealChord();
  const v = VAULTS[S.vaultIndex];
  const allDone = S.sealed.size >= 12;
  const stats = `
    <div class="statsGrid">
      <div><b>${fmtTime(S.elapsed)}</b><i>TIME</i></div>
      <div><b>${S.wrong}</b><i>WRONG CLICKS</i></div>
      <div><b>${S.thawUsed} min</b><i>THAW SPENT</i></div>
      <div><b>${S.vaultScore}</b><i>VAULT SCORE</i></div>
    </div>`;
  showReport(allDone ? `
    <h3>VAULT 12 SEALED — SHIFT COMPLETE</h3>
    <div class="scale">12 Vaults · 168 Differences · All Sealed</div>
    <p>The last panel matches its archive. ${v.crop} from ${v.origin} sleeps
      again at ${v.temp}°C, and the thaw clock stops with ${thawLeft()} minutes
      to spare. Total score <b>${S.score.toLocaleString('en-US')}</b>.</p>
    ${stats}
    <p>Keeper rank: <b>${rankFor(S.wrong, S.hintsUsed, S.elapsed)}</b></p>
    <button class="primary" id="btnNext" type="button">View the sealed vault map</button>`
  : `
    <h3>Vault ${pad(S.vaultIndex + 1)} Sealed — ${v.crop}</h3>
    <div class="scale">14 / 14 alterations corrected</div>
    <p>The live panel matches the archive again. ${S.sealed.size} of 12 vaults
      sealed; ${12 - S.sealed.size} still thawing in the dark.</p>
    ${stats}
    <p>Keeper rank: <b>${rankFor(S.wrong, S.hintsUsed, S.elapsed)}</b></p>
    <button class="primary" id="btnNext" type="button">Next vault [N]</button>
    <button id="btnReportMap" type="button" style="margin-left:8px">Vault map</button>`);
  updateHud();
}

function meltdown() {
  S.finished = true;
  audio.meltSound();
  const v = VAULTS[S.vaultIndex];
  setBanner(`MELTDOWN — Vault ${pad(S.vaultIndex + 1)} reached 0 minutes.`);
  showReport(`
    <h3>Vault ${pad(S.vaultIndex + 1)} Melted</h3>
    <div class="rule">The thaw clock hit zero. ${v.crop} is awake and sprouting.</div>
    <p>You found ${S.foundOrder.length} of 14 alterations with ${S.wrong} wrong
      clicks and ${S.hintsUsed} hints. The archive panel still remembers how
      this vault should look — run it back.</p>
    <div class="statsGrid">
      <div><b>${S.foundOrder.length}/14</b><i>FOUND</i></div>
      <div><b>${S.wrong}</b><i>WRONG CLICKS</i></div>
      <div><b>${S.thawUsed} min</b><i>THAW SPENT</i></div>
      <div><b>${fmtTime(S.elapsed)}</b><i>TIME</i></div>
    </div>
    <button class="primary" id="btnRetry" type="button">Retry this vault</button>
    <button id="btnReportMap" type="button" style="margin-left:8px">Vault map</button>`);
  updateHud();
}

function spendThaw(minutes, reason) {
  S.thawUsed += minutes;
  if (thawLeft() <= 21 && thawLeft() > 0) {
    setBanner(`WARNING — only ${thawLeft()} minutes to meltdown. ` +
      `Frost is retreating from the panel edges.`);
  }
  updateHud();
  needsDraw = true;
  if (thawLeft() <= 0 && !S.finished) { meltdown(); return true; }
  return false;
}

function handleClick(x, y) {
  if (!S.playing || S.finished) return;
  if ($('ovTitle').classList.contains('show') ||
      $('ovMap').classList.contains('show') ||
      $('ovReport').classList.contains('show')) return;
  audio.ensureAudio();
  const hit = S.diffs.find((d) => !S.foundOrder.includes(d.id) &&
    Math.hypot((x - d.x) / (d.r + 1.5), (y - d.y) / (d.r * 1.35 + 2)) <= 1);
  if (hit) {
    S.foundOrder.push(hit.id);
    S.streak += 1;
    const points = 100 * multiplier();
    S.score += points;
    S.vaultScore += points;
    if (S.hint && S.hint.id === hit.id) S.hint = null;
    audio.chime(S.streak);
    addLog(`<b>#${S.foundOrder.length} found (+${points}).</b> ${hit.tell}`);
    updateHud();
    needsDraw = true;
    if (S.foundOrder.length >= DIFFS_PER_VAULT) sealVault();
    return;
  }
  // Wrong click: the thaw clock jumps 7 minutes and a seed jar cracks.
  S.wrong += 1;
  S.streak = 0;
  const jars = S.scene.jars;
  S.crackJarId = jars[Math.floor(Math.random() * jars.length)].id;
  audio.thud();
  addLog(`<b>Wrong click.</b> Thaw clock +${WRONG_CLICK_MINUTES} minutes — ` +
    `${thawLeft() - WRONG_CLICK_MINUTES > 0 ? thawLeft() - WRONG_CLICK_MINUTES : 0} ` +
    `minutes to meltdown. A seed jar cracks in the warm air.`, true);
  spendThaw(WRONG_CLICK_MINUTES, 'wrong');
}

function useHint() {
  if (!S.playing || S.finished) return;
  const unfound = S.diffs.filter((d) => !S.foundOrder.includes(d.id));
  if (!unfound.length) return;
  audio.ensureAudio();
  audio.ping();
  S.hintsUsed += 1;
  S.hint = unfound[(S.hintsUsed * 5 + S.foundOrder.length) % unfound.length];
  S.hintUntil = performance.now() + 4200;
  addLog(`<b>Hint used (+${HINT_MINUTES} thaw minutes).</b> ` +
    `Watch the amber pulse — something there is not as archived.`);
  spendThaw(HINT_MINUTES, 'hint');
}

function showMap() {
  hideOverlays();
  $('mapCount').textContent = `${S.sealed.size} of 12 sealed`;
  const grid = $('mapGrid');
  grid.innerHTML = '';
  VAULTS.forEach((v, i) => {
    const cell = document.createElement('button');
    cell.type = 'button';
    cell.className = 'vaultCell' +
      (S.sealed.has(i) ? ' sealed' : '') +
      (i === S.vaultIndex ? ' current' : '');
    cell.innerHTML = `<b>Vault ${pad(i + 1)} · ${v.crop}</b>` +
      `${v.origin} · ${v.temp}°C<br>` +
      `<span class="st">${S.sealed.has(i) ? 'SEALED — 14/14' : 'UNSEALED — 14 HIDDEN'}</span>`;
    cell.addEventListener('click', () => {
      audio.ensureAudio();
      S.playing = true;
      enterVault(i);
    });
    grid.appendChild(cell);
  });
  $('ovMap').classList.add('show');
}

function panelCoords(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * 100,
    y: ((event.clientY - rect.top) / rect.height) * 100,
    px: ((event.clientX - rect.left) / rect.width) * canvas.width,
    py: ((event.clientY - rect.top) / rect.height) * canvas.height,
  };
}

function wirePanel(canvas, side) {
  canvas.addEventListener('click', (event) => {
    const c = panelCoords(canvas, event);
    S.crosshair = { x: c.x, y: c.y };
    handleClick(c.x, c.y);
  });
  canvas.addEventListener('mousemove', (event) => {
    const c = panelCoords(canvas, event);
    S.mouse = { panel: side, px: c.px, py: c.py };
    if (S.loupeOn) needsDraw = true;
  });
  canvas.addEventListener('mouseleave', () => {
    S.mouse = null;
    needsDraw = true;
  });
}

function setToggle(id, on) { $(id).classList.toggle('on', on); }

function toggleBlink() {
  S.blinkOn = !S.blinkOn;
  setToggle('btnBlink', S.blinkOn);
  needsDraw = true;
}

function toggleLoupe() {
  S.loupeOn = !S.loupeOn;
  setToggle('btnLoupe', S.loupeOn);
  needsDraw = true;
}

// Deterministic screenshot states (?shot=play|thaw|map|sealed&vault=N).
function applyShot(shot, vaultNum) {
  const index = Math.min(11, Math.max(0, (vaultNum || 1) - 1));
  S.playing = true;
  if (shot === 'map') {
    [0, 1, 2, 3, 4].forEach((i) => S.sealed.add(i));
    S.score = 6850;
    enterVault(5);
    S.foundOrder = S.diffs.slice(0, 3).map((d) => d.id);
    updateHud();
    showMap();
    return;
  }
  enterVault(index);
  const markFound = (count) => {
    S.foundOrder = S.diffs.slice(0, count).map((d) => d.id);
    clearLog();
    S.foundOrder.forEach((id, i) => {
      const d = S.diffs.find((x) => x.id === id);
      addLog(`<b>#${i + 1} found.</b> ${d.tell}`);
    });
  };
  if (shot === 'play') {
    markFound(6);
    S.score = 1450; S.vaultScore = 1450; S.streak = 6;
    S.wrong = 2; S.thawUsed = 14; S.elapsed = 161;
  } else if (shot === 'thaw') {
    markFound(4);
    S.score = 620; S.vaultScore = 620; S.streak = 0;
    S.wrong = 9; S.thawUsed = 63; S.elapsed = 402;
    S.crackJarId = 'jar-0-2';
    addLog('<b>Wrong click.</b> Thaw clock +7 minutes — 21 minutes to ' +
      'meltdown. A seed jar cracks in the warm air.', true);
    setBanner('WARNING — 21 minutes to meltdown. Frost has retreated from ' +
      'the panel edges and a seed jar has cracked.');
  } else if (shot === 'sealed') {
    for (let i = 0; i < 12; i++) S.sealed.add(i);
    markFound(14);
    S.score = 16840; S.vaultScore = 1750; S.streak = 9;
    S.wrong = 1; S.hintsUsed = 1; S.thawUsed = 10; S.elapsed = 238;
    S.finished = true;
    updateHud();
    sealVault();
    return;
  }
  updateHud();
  needsDraw = true;
}

export function initGame() {
  cvL = $('cvLeft');
  cvR = $('cvRight');
  wirePanel(cvL, 'left');
  wirePanel(cvR, 'right');
  sizeCanvases();
  window.addEventListener('resize', sizeCanvases);

  $('btnStart').addEventListener('click', () => {
    audio.ensureAudio();
    S.playing = true;
    enterVault(S.vaultIndex);
  });
  $('btnHint').addEventListener('click', useHint);
  $('btnBlink').addEventListener('click', toggleBlink);
  $('btnLoupe').addEventListener('click', toggleLoupe);
  $('btnMap').addEventListener('click', showMap);
  $('btnMapClose').addEventListener('click', hideOverlays);
  $('btnSound').addEventListener('click', () => {
    S.soundOn = !S.soundOn;
    audio.setMuted(!S.soundOn);
    $('btnSound').textContent = `Sound: ${S.soundOn ? 'on' : 'off'}`;
    setToggle('btnHum', false);
  });
  $('btnHum').addEventListener('click', () => {
    setToggle('btnHum', audio.toggleHum());
  });

  setInterval(() => { // blink-compare phase
    if (S.blinkOn || S.blinkHeld) { S.blinkPhase = !S.blinkPhase; needsDraw = true; }
  }, 450);
  setInterval(() => { // shift timer
    if (S.playing && !S.finished &&
        !$('ovTitle').classList.contains('show')) {
      S.elapsed += 1;
      $('hudTime').textContent = fmtTime(S.elapsed);
    }
  }, 1000);

  document.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (key.startsWith('arrow')) {
      event.preventDefault();
      S.crosshairOn = true;
      const step = event.shiftKey ? 0.8 : 2.6;
      if (key === 'arrowleft') S.crosshair.x -= step;
      if (key === 'arrowright') S.crosshair.x += step;
      if (key === 'arrowup') S.crosshair.y -= step;
      if (key === 'arrowdown') S.crosshair.y += step;
      S.crosshair.x = Math.min(99, Math.max(1, S.crosshair.x));
      S.crosshair.y = Math.min(99, Math.max(1, S.crosshair.y));
      needsDraw = true;
    } else if (key === 'enter') {
      S.crosshairOn = true;
      handleClick(S.crosshair.x, S.crosshair.y);
    } else if (key === 'h') useHint();
    else if (key === 'b') { S.blinkHeld = true; needsDraw = true; }
    else if (key === 'l') toggleLoupe();
    else if (key === 'n' && S.finished && S.sealed.has(S.vaultIndex)) {
      const next = $('btnNext');
      if (next) next.click();
    }
  });
  document.addEventListener('keyup', (event) => {
    if (event.key.toLowerCase() === 'b') { S.blinkHeld = false; needsDraw = true; }
  });

  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (shot) {
    applyShot(shot, parseInt(params.get('vault') || '1', 10));
  } else {
    enterVault(0);
    S.playing = false;
    $('ovTitle').classList.add('show');
  }
  sizeCanvases();
  requestAnimationFrame(loop);
}
