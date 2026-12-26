'use strict';

const el = id => document.getElementById(id);
const LANG_KEY = 'desk-stand.language';
const STATE_KEY = 'desk-stand.state.v1';
const OFFICIAL_URL = 'https://peterkuo.github.io/desk-stand/';

const DEFAULT_STATE = Object.freeze({
  schemaVersion: 1,
  mode: 'parking',
  phone: '0900-000-000',
  note: '',
  notePreset: 1,
  noteCustom: false,
  privacyFold: false,
  showBackup: false,
  backup: '',
  ssid: 'Guest-WiFi',
  password: 'welcome2026',
  encryption: 'WPA',
  hidden: false,
  wifiNote: '',
  wifiNoteCustom: false,
  showPassword: true
});

// Safe global error escape hatch
const errorBanner = el('errorBanner');
function showErrorBanner() {
  if (errorBanner) errorBanner.hidden = false;
}
window.addEventListener('error', showErrorBanner);
window.addEventListener('unhandledrejection', showErrorBanner);

const language = el('language');
const dialog = document.querySelector('dialog');
let choice = matchLanguage(new URLSearchParams(location.search).get('lang'));
try {
  choice ||= matchLanguage(localStorage.getItem(LANG_KEY));
} catch {}

if (el('versionNum')) el('versionNum').textContent = RELEASE;

language.add(new Option('', 'auto'));
for (const [code, text] of Object.entries(messages)) {
  language.add(new Option(text.name, code));
}

function currentLang() {
  return choice || detectLanguage(navigator.languages, navigator.language);
}

function dict() {
  return messages[currentLang()] || messages.en;
}

function normalizeState(raw) {
  const s = { ...DEFAULT_STATE };
  if (!raw || typeof raw !== 'object') return s;
  if (raw.mode === 'wifi' || raw.mode === 'parking') s.mode = raw.mode;
  if (typeof raw.phone === 'string') s.phone = raw.phone.slice(0, 32);
  if (typeof raw.note === 'string') s.note = raw.note.slice(0, 80);
  if (raw.notePreset === 1 || raw.notePreset === 2 || raw.notePreset === 3) s.notePreset = raw.notePreset;
  if (typeof raw.noteCustom === 'boolean') s.noteCustom = raw.noteCustom;
  if (typeof raw.privacyFold === 'boolean') s.privacyFold = raw.privacyFold;
  if (typeof raw.showBackup === 'boolean') s.showBackup = raw.showBackup;
  if (typeof raw.backup === 'string') s.backup = raw.backup.slice(0, 40);
  if (typeof raw.ssid === 'string') s.ssid = raw.ssid.slice(0, 64);
  if (typeof raw.password === 'string') s.password = raw.password.slice(0, 64);
  if (raw.encryption === 'WPA' || raw.encryption === 'WEP' || raw.encryption === 'nopass') {
    s.encryption = raw.encryption;
  }
  if (typeof raw.hidden === 'boolean') s.hidden = raw.hidden;
  if (typeof raw.wifiNote === 'string') s.wifiNote = raw.wifiNote.slice(0, 80);
  if (typeof raw.wifiNoteCustom === 'boolean') s.wifiNoteCustom = raw.wifiNoteCustom;
  if (typeof raw.showPassword === 'boolean') s.showPassword = raw.showPassword;
  return s;
}

function loadState() {
  try {
    const raw = localStorage.getItem(STATE_KEY);
    if (!raw) return normalizeState(null);
    return normalizeState(JSON.parse(raw));
  } catch {
    return normalizeState(null);
  }
}

let state = loadState();
let undoSnapshot = null;
let toastTimer = null;

function saveState() {
  try {
    localStorage.setItem(STATE_KEY, JSON.stringify({ ...state, schemaVersion: 1 }));
  } catch {}
}

function activeNote() {
  if (state.noteCustom) return state.note;
  const t = dict();
  return t['preset' + state.notePreset] || t.preset1;
}

function activeWifiNote() {
  return state.wifiNoteCustom ? state.wifiNote : dict().wifiNoteDefault;
}

function renderRichText(node, raw) {
  node.replaceChildren();
  const parts = String(raw || '').split(/(\*\*[^*]+\*\*)/g);
  for (const part of parts) {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      const strong = document.createElement('strong');
      strong.textContent = part.slice(2, -2);
      node.append(strong);
    } else if (part) {
      node.append(document.createTextNode(part));
    }
  }
}

function hideToast() {
  const toast = el('toast');
  const undoBtn = el('undoBtn');
  if (!toast) return;
  try {
    if (typeof toast.hidePopover === 'function' && toast.matches(':popover-open')) {
      toast.hidePopover();
    }
  } catch {}
  toast.hidden = true;
  if (undoBtn) undoBtn.hidden = true;
}

function showToast(text, allowUndo = false) {
  const toast = el('toast');
  const toastText = el('toastText');
  const undoBtn = el('undoBtn');
  if (!toast || !toastText) return;
  toastText.textContent = text;
  if (undoBtn) undoBtn.hidden = !allowUndo;
  toast.hidden = false;
  try {
    if (typeof toast.showPopover === 'function') {
      if (!toast.matches(':popover-open')) toast.showPopover();
    }
  } catch {}
  clearTimeout(toastTimer);
  toastTimer = setTimeout(hideToast, allowUndo ? 4500 : 1800);
}

function syncClearButtons() {
  const t = dict();
  const clearPhone = el('clearPhoneBtn');
  const clearSsid = el('clearSsidBtn');
  const clearPwd = el('clearPwdBtn');
  if (clearPhone) {
    clearPhone.hidden = !state.phone;
    clearPhone.setAttribute('aria-label', t.clear);
  }
  if (clearSsid) {
    clearSsid.hidden = !state.ssid;
    clearSsid.setAttribute('aria-label', t.clear);
  }
  if (clearPwd) {
    clearPwd.hidden = !state.password || state.encryption === 'nopass';
    clearPwd.setAttribute('aria-label', t.clear);
  }
}

function syncFormFromState() {
  const t = dict();
  const isParking = state.mode === 'parking';
  el('tabParking').classList.toggle('active', isParking);
  el('tabParking').setAttribute('aria-selected', String(isParking));
  el('tabWifi').classList.toggle('active', !isParking);
  el('tabWifi').setAttribute('aria-selected', String(!isParking));
  el('parkingFields').hidden = !isParking;
  el('wifiFields').hidden = isParking;
  if (el('copyBtn')) el('copyBtn').hidden = isParking;

  el('phoneInput').value = state.phone;
  el('phoneInput').placeholder = t.phonePlaceholder;
  el('noteInput').value = activeNote();
  el('privacyFold').checked = state.privacyFold;
  el('showBackup').checked = state.showBackup;
  el('backupWrap').hidden = !state.showBackup;
  el('backupInput').value = state.backup;
  el('backupInput').placeholder = t.backupPlaceholder;

  el('ssidInput').value = state.ssid;
  el('encryptionSelect').value = state.encryption;
  const isOpen = state.encryption === 'nopass';
  el('passwordWrap').hidden = isOpen;
  el('passwordInput').disabled = isOpen;
  el('passwordInput').value = state.password;
  el('passwordInput').type = state.showPassword ? 'text' : 'password';
  el('togglePwdBtn').setAttribute('aria-pressed', String(state.showPassword));
  el('togglePwdBtn').setAttribute('aria-label', state.showPassword ? t.hidePassword : t.showPassword);
  el('wifiNoteInput').value = activeWifiNote();
  el('hiddenNetwork').checked = state.hidden;
  syncClearButtons();
}

function createQrSvg(qr) {
  const quiet = 2;
  const total = qr.size + quiet * 2;
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', `0 0 ${total} ${total}`);
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', 'Wi-Fi QR Code');

  const bg = document.createElementNS(NS, 'rect');
  bg.setAttribute('width', String(total));
  bg.setAttribute('height', String(total));
  bg.setAttribute('fill', '#ffffff');
  svg.append(bg);

  let d = '';
  for (let r = 0; r < qr.size; r++) {
    const row = qr.modules[r];
    for (let c = 0; c < qr.size; c++) {
      if (row[c]) {
        d += `M${c + quiet},${r + quiet}h1v1h-1z`;
      }
    }
  }
  const path = document.createElementNS(NS, 'path');
  path.setAttribute('d', d);
  path.setAttribute('fill', '#161816');
  svg.append(path);
  return svg;
}

function buildParkingFace(t, isBack) {
  const frag = document.createDocumentFragment();
  if (isBack && state.privacyFold) {
    const box = document.createElement('div');
    box.className = 'privacy-cover-box';

    const badge = document.createElement('span');
    badge.className = 'card-badge';
    badge.textContent = t.parkingBadge;

    const title = document.createElement('p');
    title.className = 'privacy-cover-title';
    title.textContent = t.privacyBackTitle;

    const sub = document.createElement('p');
    sub.className = 'privacy-cover-sub';
    sub.textContent = t.privacyBackSub;

    box.append(badge, title, sub);
    frag.append(box);

    const crease = document.createElement('div');
    crease.className = 'privacy-crease';
    crease.textContent = t.privacyCreaseHint;
    frag.append(crease);
    return frag;
  }

  const badge = document.createElement('span');
  badge.className = 'card-badge';
  badge.textContent = t.parkingBadge;
  frag.append(badge);

  const noteText = activeNote().trim();
  if (noteText) {
    const note = document.createElement('p');
    note.className = 'card-note';
    note.textContent = noteText;
    frag.append(note);
  }

  const phone = document.createElement('p');
  const displayPhone = state.phone.trim() || t.phonePlaceholder;
  phone.className = 'card-phone';
  if (displayPhone.length > 18) phone.classList.add('is-xlong');
  else if (displayPhone.length > 13) phone.classList.add('is-long');
  phone.dir = 'ltr';
  phone.textContent = displayPhone;
  frag.append(phone);

  if (state.showBackup && state.backup.trim()) {
    const backup = document.createElement('div');
    backup.className = 'card-backup';
    const lbl = document.createElement('span');
    lbl.className = 'card-backup-label';
    lbl.textContent = t.backupPrefix + ':';
    const val = document.createElement('span');
    val.dir = 'ltr';
    val.textContent = state.backup.trim();
    backup.append(lbl, val);
    frag.append(backup);
  }

  if (state.privacyFold && !isBack) {
    const crease = document.createElement('div');
    crease.className = 'privacy-crease';
    crease.textContent = t.privacyCreaseHint;
    frag.append(crease);
  }

  return frag;
}

function getWifiQrState() {
  const t = dict();
  const ssid = state.ssid.trim();
  if (!ssid) return { ok: false, error: t.qrEmptySsid, warn: '', qr: null, payload: '' };
  const payload = buildWifiPayload({
    ssid,
    password: state.encryption === 'nopass' ? '' : state.password,
    encryption: state.encryption,
    hidden: state.hidden
  });
  const warn = state.encryption !== 'nopass' && !state.password ? (t.qrEmptyPwd || '') : '';
  try {
    const qr = QrEncode(payload, 'M');
    return { ok: true, error: '', warn, qr, payload };
  } catch {
    return { ok: false, error: t.qrTooLong, warn: '', qr: null, payload };
  }
}

function buildWifiFace(t, qrState) {
  const frag = document.createDocumentFragment();
  const badge = document.createElement('span');
  badge.className = 'card-badge';
  badge.textContent = t.wifiBadge;
  frag.append(badge);

  const qrBox = document.createElement('div');
  qrBox.className = 'wifi-qr-box';
  if (qrState.ok && qrState.qr) {
    qrBox.append(createQrSvg(qrState.qr));
  } else {
    const msg = document.createElement('span');
    msg.className = 'wifi-qr-placeholder';
    msg.textContent = qrState.error;
    qrBox.append(msg);
  }
  frag.append(qrBox);

  const hint = document.createElement('p');
  hint.className = 'wifi-scan-hint';
  hint.textContent = t.scanToJoin;
  frag.append(hint);

  const creds = document.createElement('div');
  creds.className = 'wifi-creds';

  const ssidRow = document.createElement('div');
  ssidRow.className = 'wifi-cred-row';
  const ssidK = document.createElement('span');
  ssidK.className = 'wifi-cred-key';
  ssidK.textContent = t.wifiNameShort || 'Wi-Fi';
  const ssidV = document.createElement('span');
  ssidV.className = 'wifi-cred-val';
  ssidV.dir = 'ltr';
  ssidV.textContent = state.ssid.trim() || '—';
  ssidRow.append(ssidK, ssidV);
  creds.append(ssidRow);

  const pwdRow = document.createElement('div');
  pwdRow.className = 'wifi-cred-row';
  const pwdK = document.createElement('span');
  pwdK.className = 'wifi-cred-key';
  pwdK.textContent = t.passwordLabel;
  const pwdV = document.createElement('span');
  pwdV.className = 'wifi-cred-val';
  pwdV.dir = state.encryption === 'nopass' ? 'auto' : 'ltr';
  pwdV.textContent = state.encryption === 'nopass' ? t.openNetworkTag : (state.password || '—');
  pwdRow.append(pwdK, pwdV);
  creds.append(pwdRow);

  frag.append(creds);

  const noteText = activeWifiNote().trim();
  if (noteText) {
    const note = document.createElement('p');
    note.className = 'wifi-note';
    note.textContent = noteText;
    frag.append(note);
  }

  return frag;
}

function renderPreview() {
  const t = dict();
  const back = el('sheetBack');
  const front = el('sheetFront');
  const qrWarn = el('qrError');
  back.replaceChildren();
  front.replaceChildren();

  if (state.mode === 'parking') {
    qrWarn.hidden = true;
    back.append(buildParkingFace(t, true));
    front.append(buildParkingFace(t, false));
  } else {
    const qrState = getWifiQrState();
    const notice = qrState.ok ? qrState.warn : qrState.error;
    qrWarn.textContent = notice;
    qrWarn.hidden = !notice;
    back.append(buildWifiFace(t, qrState));
    front.append(buildWifiFace(t, qrState));
  }
}

function translate() {
  const code = currentLang();
  const t = messages[code] || messages.en;
  document.documentElement.lang = code;
  document.documentElement.dir = code === 'ar' ? 'rtl' : 'ltr';
  document.title = t.appName;
  language.options[0].textContent = t.auto;
  language.value = choice || 'auto';

  for (const id of ['language', 'help', 'close']) {
    const node = el(id);
    if (node) node.setAttribute('aria-label', t[id]);
  }
  const otherApps = el('otherApps');
  if (otherApps) otherApps.setAttribute('aria-label', t.otherAppsAria);

  for (const node of document.querySelectorAll('[data-text]')) {
    const key = node.dataset.text;
    if (t[key]) node.textContent = t[key];
  }
  for (const node of document.querySelectorAll('[data-rich]')) {
    const key = node.dataset.rich;
    if (t[key]) renderRichText(node, t[key]);
  }
  const metaDesc = document.querySelector('meta[name="description"]');
  if (metaDesc && t.appDesc) metaDesc.setAttribute('content', t.appDesc);

  syncFormFromState();
  renderPreview();
}

function updateState(patch, skipFormSync = false) {
  state = normalizeState({ ...state, ...patch });
  saveState();
  if (!skipFormSync) syncFormFromState();
  else syncClearButtons();
  renderPreview();
}

// 300 dpi A4 Canvas export (2480 x 3508 px)
function fitFont(ctx, text, maxWidth, startPx, minPx, weight, family) {
  let size = startPx;
  while (size > minPx) {
    ctx.font = `${weight} ${size}px ${family}`;
    if (ctx.measureText(text).width <= maxWidth) break;
    size -= 4;
  }
  ctx.font = `${weight} ${size}px ${family}`;
  return size;
}

function wrapLines(ctx, text, maxWidth, maxLines = 3) {
  const words = text.split(/(\s+)/);
  const lines = [];
  let line = '';
  for (const part of words) {
    const test = line + part;
    if (ctx.measureText(test).width <= maxWidth || !line) {
      line = test;
    } else {
      lines.push(line.trim());
      line = part.trimStart();
    }
  }
  if (line.trim()) lines.push(line.trim());
  // Character wrap fallback for CJK long strings without spaces
  const finalLines = [];
  for (const raw of lines) {
    if (ctx.measureText(raw).width <= maxWidth) {
      finalLines.push(raw);
    } else {
      let buf = '';
      for (const ch of raw) {
        if (ctx.measureText(buf + ch).width <= maxWidth || !buf) buf += ch;
        else { finalLines.push(buf); buf = ch; }
      }
      if (buf) finalLines.push(buf);
    }
  }
  return finalLines.slice(0, maxLines);
}

function drawCanvasBadge(ctx, text, cx, y, sans) {
  ctx.font = `600 54px ${sans}`;
  ctx.fillStyle = '#545952';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const spaced = text.split('').join('\u2009');
  ctx.fillText(spaced, cx, y);
  const w = Math.min(460, Math.max(180, ctx.measureText(spaced).width));
  ctx.fillStyle = '#2f4f42';
  ctx.fillRect(cx - w / 2, y + 48, w, 8);
}

function drawCanvasHalf(ctx, W, H, t, isBack, qrState) {
  const sans = "system-ui, -apple-system, 'Noto Sans TC', 'PingFang TC', 'Microsoft JhengHei', sans-serif";
  const mono = "ui-monospace, 'SFMono-Regular', 'Cascadia Mono', Menlo, Consolas, monospace";
  const cx = W / 2;

  if (state.mode === 'parking') {
    if (isBack && state.privacyFold) {
      ctx.save();
      ctx.strokeStyle = '#c8c4b9';
      ctx.lineWidth = 4;
      ctx.setLineDash([18, 14]);
      ctx.strokeRect(230, 320, W - 460, H - 640);
      ctx.restore();

      drawCanvasBadge(ctx, t.parkingBadge, cx, 640, sans);
      fitFont(ctx, t.privacyBackTitle, W - 640, 128, 72, '600', sans);
      ctx.fillStyle = '#2f332e';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(t.privacyBackTitle, cx, 900);

      ctx.font = `400 62px ${sans}`;
      ctx.fillStyle = '#6d7068';
      const subLines = wrapLines(ctx, t.privacyBackSub, W - 680, 3);
      subLines.forEach((ln, i) => ctx.fillText(ln, cx, 1080 + i * 88));

      // Inner privacy fold crease
      ctx.save();
      ctx.strokeStyle = '#a4a096';
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 10]);
      ctx.beginPath();
      ctx.moveTo(180, H - 150);
      ctx.lineTo(W - 180, H - 150);
      ctx.stroke();
      ctx.restore();
      ctx.font = `400 40px ${sans}`;
      ctx.fillStyle = '#7d7970';
      ctx.fillText(t.privacyCreaseHint, cx, H - 95);
      return;
    }

    drawCanvasBadge(ctx, t.parkingBadge, cx, 360, sans);

    const noteText = activeNote().trim();
    const hasBackup = state.showBackup && Boolean(state.backup.trim());
    let phoneY = hasBackup ? 930 : 980;
    if (noteText) {
      ctx.font = `500 102px ${sans}`;
      ctx.fillStyle = '#2c302b';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const noteLines = wrapLines(ctx, noteText, W - 400, 2);
      const startY = noteLines.length > 1 ? 600 : 650;
      noteLines.forEach((ln, i) => ctx.fillText(ln, cx, startY + i * 136));
      phoneY = noteLines.length > 1 ? 1010 : 960;
    }

    const displayPhone = state.phone.trim() || t.phonePlaceholder;
    fitFont(ctx, displayPhone, W - 260, 232, 92, '700', mono);
    ctx.fillStyle = '#161816';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(displayPhone, cx, phoneY);

    if (hasBackup) {
      ctx.strokeStyle = '#d9d6cc';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(360, 1210);
      ctx.lineTo(W - 360, 1210);
      ctx.stroke();
      const backupStr = `${t.backupPrefix}: ${state.backup.trim()}`;
      fitFont(ctx, backupStr, W - 360, 72, 42, '600', mono);
      ctx.fillStyle = '#4b5049';
      ctx.fillText(backupStr, cx, 1320);
    }

    if (state.privacyFold && !isBack) {
      ctx.save();
      ctx.strokeStyle = '#a4a096';
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 10]);
      ctx.beginPath();
      ctx.moveTo(180, H - 150);
      ctx.lineTo(W - 180, H - 150);
      ctx.stroke();
      ctx.restore();
      ctx.font = `400 40px ${sans}`;
      ctx.fillStyle = '#7d7970';
      ctx.fillText(t.privacyCreaseHint, cx, H - 95);
    }
    return;
  }

  // Wi-Fi Mode
  drawCanvasBadge(ctx, t.wifiBadge, cx, 200, sans);

  const boxSize = 840;
  const boxX = cx - boxSize / 2;
  const boxY = 310;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(boxX, boxY, boxSize, boxSize);
  ctx.strokeStyle = '#e2dfd6';
  ctx.lineWidth = 4;
  ctx.strokeRect(boxX, boxY, boxSize, boxSize);

  if (qrState.ok && qrState.qr) {
    const qr = qrState.qr;
    const pad = 44;
    const drawArea = boxSize - pad * 2;
    const cell = drawArea / qr.size;
    ctx.fillStyle = '#161816';
    for (let r = 0; r < qr.size; r++) {
      for (let c = 0; c < qr.size; c++) {
        if (qr.modules[r][c]) {
          const x = Math.floor(boxX + pad + c * cell);
          const y = Math.floor(boxY + pad + r * cell);
          const w = Math.ceil(boxX + pad + (c + 1) * cell) - x;
          const h = Math.ceil(boxY + pad + (r + 1) * cell) - y;
          ctx.fillRect(x, y, w, h);
        }
      }
    }
  } else {
    ctx.font = `400 54px ${sans}`;
    ctx.fillStyle = '#7b7d76';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const lines = wrapLines(ctx, qrState.error, boxSize - 100, 3);
    lines.forEach((ln, i) => ctx.fillText(ln, cx, boxY + boxSize / 2 - (lines.length - 1) * 38 + i * 76));
  }

  ctx.font = `500 54px ${sans}`;
  ctx.fillStyle = '#60645d';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(t.scanToJoin, cx, 1220);

  const credLeft = 220;
  const credRight = W - 220;
  const ssidLabel = t.wifiNameShort || 'Wi-Fi';
  const pwdLabel = t.passwordLabel;
  const labelMaxW = 540;
  const ssidLabelSize = fitFont(ctx, ssidLabel, labelMaxW, 48, 34, '600', sans);
  const ssidLabelW = ctx.measureText(ssidLabel).width;
  const pwdLabelSize = fitFont(ctx, pwdLabel, labelMaxW, 48, 34, '600', sans);
  const pwdLabelW = ctx.measureText(pwdLabel).width;
  const labelSize = Math.min(ssidLabelSize, pwdLabelSize);
  ctx.font = `600 ${labelSize}px ${sans}`;
  const labelColW = Math.min(labelMaxW, Math.max(ssidLabelW, pwdLabelW));
  const valMaxW = Math.max(600, (credRight - 10) - (credLeft + 10 + labelColW + 48));

  function layoutCredValue(val, family) {
    const singleSize = fitFont(ctx, val, valMaxW, 72, 42, '700', family);
    if (ctx.measureText(val).width <= valMaxW) {
      return { size: singleSize, lines: [val], lineH: Math.round(singleSize * 1.18) };
    }
    ctx.font = `700 42px ${family}`;
    const lines = wrapLines(ctx, val, valMaxW, 2);
    return { size: 42, lines, lineH: 52 };
  }

  const ssidVal = state.ssid.trim() || '—';
  const pwdVal = state.encryption === 'nopass' ? t.openNetworkTag : (state.password || '—');
  const ssidLayout = layoutCredValue(ssidVal, mono);
  const pwdFamily = state.encryption === 'nopass' ? sans : mono;
  const pwdLayout = layoutCredValue(pwdVal, pwdFamily);

  const topRuleY = 1280;
  const rowGap = 28;
  const padY = 34;
  const ssidBlockH = ssidLayout.lines.length * ssidLayout.lineH;
  const pwdBlockH = pwdLayout.lines.length * pwdLayout.lineH;
  const ssidTopY = topRuleY + padY;
  const pwdTopY = ssidTopY + ssidBlockH + rowGap;
  const bottomRuleY = pwdTopY + pwdBlockH + padY;

  ctx.strokeStyle = '#d9d6cc';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(credLeft, topRuleY);
  ctx.lineTo(credRight, topRuleY);
  ctx.moveTo(credLeft, bottomRuleY);
  ctx.lineTo(credRight, bottomRuleY);
  ctx.stroke();

  ctx.font = `600 ${labelSize}px ${sans}`;
  ctx.fillStyle = '#6b7068';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(ssidLabel, credLeft + 10, ssidTopY + ssidBlockH / 2);
  ctx.fillText(pwdLabel, credLeft + 10, pwdTopY + pwdBlockH / 2);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#161816';
  ctx.font = `700 ${ssidLayout.size}px ${mono}`;
  ssidLayout.lines.forEach((ln, i) => {
    ctx.fillText(ln, credRight - 10, ssidTopY + ssidLayout.lineH * (i + 0.5));
  });

  ctx.font = `700 ${pwdLayout.size}px ${pwdFamily}`;
  pwdLayout.lines.forEach((ln, i) => {
    ctx.fillText(ln, credRight - 10, pwdTopY + pwdLayout.lineH * (i + 0.5));
  });

  const noteText = activeWifiNote().trim();
  if (noteText) {
    const noteMaxW = W - 400;
    const availH = Math.max(80, H - 44 - (bottomRuleY + 26));
    let noteSize = 52;
    ctx.font = `400 ${noteSize}px ${sans}`;
    let noteLines = wrapLines(ctx, noteText, noteMaxW, 3);
    if (noteLines.length >= 3 || noteLines.length * (noteSize * 1.32) > availH) {
      noteSize = 40;
      ctx.font = `400 ${noteSize}px ${sans}`;
      noteLines = wrapLines(ctx, noteText, noteMaxW, 3);
    } else if (noteLines.length === 2 && noteLines.length * (noteSize * 1.32) > availH) {
      noteSize = 44;
      ctx.font = `400 ${noteSize}px ${sans}`;
      noteLines = wrapLines(ctx, noteText, noteMaxW, 2);
    }
    const lineH = Math.round(noteSize * 1.3);
    const totalH = noteLines.length * lineH;
    const startY = bottomRuleY + 24 + Math.max(0, (availH - totalH) / 2) + lineH / 2;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#4f544d';
    noteLines.forEach((ln, i) => ctx.fillText(ln, cx, startY + i * lineH));
  }
}

function exportPng300Dpi() {
  const t = dict();
  try {
    const W = 2480;
    const H = 3508;
    const halfH = H / 2;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw Error('Canvas unavailable');

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, W, H);

    const qrState = state.mode === 'wifi' ? getWifiQrState() : null;

    // Top half rotated 180 deg
    ctx.save();
    ctx.translate(W, halfH);
    ctx.rotate(Math.PI);
    drawCanvasHalf(ctx, W, halfH, t, true, qrState);
    ctx.restore();

    // Bottom half upright
    ctx.save();
    ctx.translate(0, halfH);
    drawCanvasHalf(ctx, W, halfH, t, false, qrState);
    ctx.restore();

    // Center dashed fold line + edge ticks
    ctx.save();
    ctx.strokeStyle = '#b4afa3';
    ctx.lineWidth = 3;
    ctx.setLineDash([22, 16]);
    ctx.beginPath();
    ctx.moveTo(0, halfH);
    ctx.lineTo(W, halfH);
    ctx.stroke();
    ctx.restore();

    ctx.strokeStyle = '#8a867c';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, halfH);
    ctx.lineTo(86, halfH);
    ctx.moveTo(W - 86, halfH);
    ctx.lineTo(W, halfH);
    ctx.stroke();

    // Fold hint label inside break gap
    ctx.font = "400 42px system-ui, -apple-system, 'Noto Sans TC', sans-serif";
    const foldText = t.foldHint;
    const labelW = ctx.measureText(foldText).width + 90;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(W / 2 - labelW / 2, halfH - 30, labelW, 60);
    ctx.fillStyle = '#7c786e';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(foldText, W / 2, halfH);

    // Subtle corner crop ticks
    ctx.strokeStyle = '#b9b5aa';
    ctx.lineWidth = 3;
    const m = 72, len = 84;
    ctx.beginPath();
    ctx.moveTo(m, m + len); ctx.lineTo(m, m); ctx.lineTo(m + len, m);
    ctx.moveTo(W - m - len, m); ctx.lineTo(W - m, m); ctx.lineTo(W - m, m + len);
    ctx.moveTo(m, H - m - len); ctx.lineTo(m, H - m); ctx.lineTo(m + len, H - m);
    ctx.moveTo(W - m - len, H - m); ctx.lineTo(W - m, H - m); ctx.lineTo(W - m, H - m - len);
    ctx.stroke();

    const filename = `desk-stand-${state.mode}.png`;
    const link = document.createElement('a');
    link.download = filename;
    link.href = canvas.toDataURL('image/png');
    document.body.append(link);
    link.click();
    link.remove();
    showToast(t.exportedToast);
  } catch {
    showToast(t.exportFailed);
  }
}

async function copyText(text, successMsg) {
  const t = dict();
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      showToast(successMsg);
      return true;
    }
  } catch {}
  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.append(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    if (ok) {
      showToast(successMsg);
      return true;
    }
  } catch {}
  showToast(t.copyFailed);
  return false;
}

function buildCopyPayload() {
  const t = dict();
  if (state.mode === 'parking') {
    const lines = [activeNote(), state.phone.trim()].filter(Boolean);
    if (state.showBackup && state.backup.trim()) {
      lines.push(`${t.backupPrefix}: ${state.backup.trim()}`);
    }
    return lines.join('\n');
  }
  const lines = [`${t.wifiNameShort || 'Wi-Fi'}: ${state.ssid.trim()}`];
  if (state.encryption === 'nopass') lines.push(t.openNetworkTag);
  else lines.push(`${t.passwordLabel}: ${state.password}`);
  const noteText = activeWifiNote().trim();
  if (noteText) lines.push(noteText);
  return lines.join('\n');
}

async function shareTool() {
  const t = dict();
  const lang = currentLang();
  // Privacy rule: share ONLY the clean tool URL, never personal phone or Wi-Fi data.
  const shareUrl = `${OFFICIAL_URL}?lang=${encodeURIComponent(lang)}`;
  if (navigator.share) {
    try {
      await navigator.share({
        title: t.appName,
        text: t.appDesc,
        url: shareUrl
      });
      return;
    } catch (err) {
      if (err && err.name === 'AbortError') return;
    }
  }
  await copyText(shareUrl, t.sharedToast);
}

// Event bindings
language.onchange = () => {
  choice = matchLanguage(language.value);
  try {
    if (choice) localStorage.setItem(LANG_KEY, choice);
    else localStorage.removeItem(LANG_KEY);
  } catch {}
  if (location.protocol !== 'file:') {
    const url = new URL(location.href);
    url.searchParams.delete('lang');
    history.replaceState(null, '', url);
  }
  translate();
};

window.addEventListener('languagechange', () => {
  if (!choice) translate();
});

el('help').onclick = () => dialog.showModal();
el('tabParking').onclick = () => updateState({ mode: 'parking' });
el('tabWifi').onclick = () => updateState({ mode: 'wifi' });

function selectIfDefault(input, defaultVal) {
  input.addEventListener('focus', () => {
    if (input.value === defaultVal) {
      requestAnimationFrame(() => input.select());
    }
  });
}

selectIfDefault(el('phoneInput'), DEFAULT_STATE.phone);
selectIfDefault(el('ssidInput'), DEFAULT_STATE.ssid);
selectIfDefault(el('passwordInput'), DEFAULT_STATE.password);

el('clearPhoneBtn').onclick = () => {
  updateState({ phone: '' });
  el('phoneInput').focus();
};
el('clearSsidBtn').onclick = () => {
  updateState({ ssid: '' });
  el('ssidInput').focus();
};
el('clearPwdBtn').onclick = () => {
  updateState({ password: '' });
  el('passwordInput').focus();
};

el('phoneInput').oninput = e => updateState({ phone: e.target.value }, true);
el('noteInput').oninput = e => updateState({ note: e.target.value, noteCustom: true }, true);
el('preset1').onclick = () => updateState({ note: dict().preset1, notePreset: 1, noteCustom: false });
el('preset2').onclick = () => updateState({ note: dict().preset2, notePreset: 2, noteCustom: false });
el('preset3').onclick = () => updateState({ note: dict().preset3, notePreset: 3, noteCustom: false });

el('privacyFold').onchange = e => updateState({ privacyFold: e.target.checked });
el('showBackup').onchange = e => updateState({ showBackup: e.target.checked });
el('backupInput').oninput = e => updateState({ backup: e.target.value }, true);

el('ssidInput').oninput = e => updateState({ ssid: e.target.value }, true);
el('encryptionSelect').onchange = e => updateState({ encryption: e.target.value });
el('passwordInput').oninput = e => updateState({ password: e.target.value }, true);
el('togglePwdBtn').onclick = () => updateState({ showPassword: !state.showPassword });
el('wifiNoteInput').oninput = e => updateState({ wifiNote: e.target.value, wifiNoteCustom: true }, true);
el('hiddenNetwork').onchange = e => updateState({ hidden: e.target.checked });

el('printBtn').onclick = () => window.print();
el('exportPngBtn').onclick = exportPng300Dpi;
el('copyBtn').onclick = () => copyText(buildCopyPayload(), dict().copiedToast);
el('shareBtn').onclick = shareTool;

el('resetBtn').onclick = () => {
  undoSnapshot = { ...state };
  state = normalizeState({ ...DEFAULT_STATE, mode: state.mode });
  saveState();
  syncFormFromState();
  renderPreview();
  showToast(dict().resetToast, true);
};

el('undoBtn').onclick = () => {
  if (!undoSnapshot) return;
  state = normalizeState(undoSnapshot);
  undoSnapshot = null;
  saveState();
  syncFormFromState();
  renderPreview();
  showToast(dict().undoneToast, false);
};

el('reloadBtn').onclick = () => {
  errorBanner.hidden = true;
  state = loadState();
  translate();
};
el('wipeReloadBtn').onclick = () => {
  try { localStorage.removeItem(STATE_KEY); } catch {}
  state = normalizeState(null);
  saveState();
  errorBanner.hidden = true;
  translate();
};

// Keyboard shortcuts: '?' opens Help when not editing a field; Escape closes dialog
document.addEventListener('keydown', e => {
  if (e.defaultPrevented) return;
  if (e.key === 'Escape' && dialog.open) {
    dialog.close();
    return;
  }
  const tag = document.activeElement?.tagName;
  const typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
  if (!typing && e.key === '?' && !e.ctrlKey && !e.metaKey && !e.altKey) {
    e.preventDefault();
    if (!dialog.open) dialog.showModal();
  }
});

translate();
