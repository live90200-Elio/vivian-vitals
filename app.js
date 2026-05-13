// ============ 設定 ============
// 部署 Apps Script 為 Web App 後，把網址貼這裡：
const SHEETS_API_URL = 'https://script.google.com/macros/s/AKfycbxM0TXvzFk1s9W4zEZDWZNpVkL6efktmpWJXK21uj-hT_OgAEKJudq9lQtTfbgGKgg7/exec'
const TARGET_COUNT = 50;

// ============ 狀態 ============
const state = {
  mode: 'hr',        // 'hr' = 心跳, 'rr' = 呼吸
  count: 0,
  startedAt: null,
  hr: null,          // 已測得的心跳 (下/分)
  rr: null,          // 已測得的呼吸 (下/分)
  measuredAt: null,
  weight: null,      // 已輸入的體重 (kg)
};

// ============ DOM ============
const $ = (id) => document.getElementById(id);
const views = document.querySelectorAll('.view');
const tabs = document.querySelectorAll('.tabbar button');

// ============ 視圖切換 ============
function showView(id) {
  views.forEach(v => v.classList.toggle('active', v.id === id));
  tabs.forEach(t => t.classList.toggle('active', t.dataset.view === id));
  if (id === 'view-history') renderHistory();
}
tabs.forEach(t => t.addEventListener('click', () => showView(t.dataset.view)));

// ============ 模式切換（心跳 / 呼吸）============
$('mode-switch').addEventListener('click', () => {
  state.mode = state.mode === 'hr' ? 'rr' : 'hr';
  $('mode-title').textContent = state.mode === 'hr' ? '💗 心跳計次' : '🫁 呼吸計次';
  $('mode-switch').textContent = state.mode === 'hr' ? '切到呼吸' : '切到心跳';
  resetCounter();
});

// ============ 計次邏輯 ============
function resetCounter() {
  state.count = 0;
  state.startedAt = null;
  $('count').textContent = '0';
  $('estimate').textContent = '--';
  $('elapsed').textContent = '0.0';
}

function tap() {
  if (state.count === 0) state.startedAt = Date.now();
  state.count++;
  $('count').textContent = state.count;

  const elapsedSec = (Date.now() - state.startedAt) / 1000;
  $('elapsed').textContent = elapsedSec.toFixed(1);
  if (elapsedSec > 0) {
    const perMin = Math.round((state.count / elapsedSec) * 60);
    $('estimate').textContent = perMin;
  }

  // 觸覺回饋
  if (navigator.vibrate) navigator.vibrate(10);

  if (state.count >= TARGET_COUNT) finishMeasure();
}

function finishMeasure() {
  if (state.count === 0) return;
  const elapsedSec = (Date.now() - state.startedAt) / 1000;
  const perMin = Math.round((state.count / elapsedSec) * 60);
  if (state.mode === 'hr') state.hr = perMin;
  else state.rr = perMin;
  state.measuredAt = new Date();

  // 顯示結果
  $('r-time').textContent = formatDateTime(state.measuredAt);
  $('r-hr').textContent = state.hr ?? '尚未測';
  $('r-rr').textContent = state.rr ?? '尚未測';
  showView('view-result');
  resetCounter();
}

$('tap-btn').addEventListener('click', tap);
$('reset-btn').addEventListener('click', resetCounter);
$('finish-btn').addEventListener('click', finishMeasure);
$('weight-only-btn').addEventListener('click', () => {
  // 不數心跳呼吸，直接跳到結果頁只記體重
  state.hr = null; state.rr = null; state.measuredAt = new Date();
  $('r-time').textContent = formatDateTime(state.measuredAt);
  $('r-hr').textContent = '—';
  $('r-rr').textContent = '—';
  showView('view-result');
  setTimeout(() => $('r-weight').focus(), 100);
});

// ============ 結果頁 ============
$('redo-btn').addEventListener('click', () => {
  if (state.mode === 'hr') state.hr = null;
  else state.rr = null;
  showView('view-count');
});

$('save-btn').addEventListener('click', saveRecord);

async function saveRecord() {
  const record = {
    date: formatDate(state.measuredAt),
    time: formatTime(state.measuredAt),
    hr: state.hr ?? '',
    rr: state.rr ?? '',
    note: $('r-note').value.trim(),
    weight: $('r-weight').value.trim(),
  };

  // 本地先存一份（離線也能用）
  saveLocal(record);

  const status = $('save-status');
  if (!SHEETS_API_URL) {
    status.textContent = '已存本地（尚未設定 Sheets 網址，部署後就會同步）';
    status.className = 'save-status ok';
    return;
  }

  status.textContent = '上傳中…';
  status.className = 'save-status';
  try {
    const res = await fetch(SHEETS_API_URL, {
      method: 'POST',
      body: JSON.stringify(record),
      headers: { 'Content-Type': 'text/plain' }, // 避開 CORS preflight
    });
    const data = await res.json();
    if (data.ok) {
      status.textContent = '✅ 已寫入 Sheets';
      status.className = 'save-status ok';
      // 清空本筆狀態以便下一輪
      state.hr = null; state.rr = null; state.weight = null;
      $('r-note').value = ''; $('r-weight').value = '';
    } else {
      throw new Error(data.error || 'unknown');
    }
  } catch (e) {
    status.textContent = '⚠️ 上傳失敗，已存本地：' + e.message;
    status.className = 'save-status err';
  }
}

// ============ 本地儲存 ============
const LS_KEY = 'vivian-vitals';
function saveLocal(record) {
  const arr = JSON.parse(localStorage.getItem(LS_KEY) || '[]');
  arr.push(record);
  localStorage.setItem(LS_KEY, JSON.stringify(arr));
}
function loadLocal() {
  return JSON.parse(localStorage.getItem(LS_KEY) || '[]');
}

// ============ 歷史 ============
function renderHistory() {
  const list = loadLocal();
  const ul = $('history-list');
  const empty = $('history-empty');
  ul.innerHTML = '';
  if (list.length === 0) {
    empty.style.display = 'block';
    drawChart([]);
    return;
  }
  empty.style.display = 'none';

  list.slice().reverse().forEach(r => {
    const li = document.createElement('li');
    li.innerHTML = `
      <div>
        <div class="date">${r.date} ${r.time}</div>
        <div class="vals">心跳 <b>${r.hr || '-'}</b> / 呼吸 <b>${r.rr || '-'}</b>${r.weight ? ` · ⚖️ <b>${r.weight}</b> kg` : ''}</div>
        ${r.note ? `<div class="date">📝 ${r.note}</div>` : ''}
      </div>
    `;
    ul.appendChild(li);
  });

  drawChart(list);
  drawWeightChart(list);
}

function drawChart(list) {
  const c = $('chart');
  const ctx = c.getContext('2d');
  const dpr = window.devicePixelRatio || 1;
  const w = c.clientWidth, h = 220;
  c.width = w * dpr; c.height = h * dpr;
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, w, h);

  if (list.length < 2) {
    ctx.fillStyle = '#9ca3af';
    ctx.font = '14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('累積 2 筆以上才會畫折線圖', w / 2, h / 2);
    return;
  }

  const pad = 36;
  const pts = list.map(r => ({ hr: Number(r.hr) || 0, rr: Number(r.rr) || 0 }));
  const allVals = pts.flatMap(p => [p.hr, p.rr]).filter(v => v > 0);
  const max = Math.max(...allVals) * 1.1;
  const min = Math.max(0, Math.min(...allVals) * 0.9);

  // 軸
  ctx.strokeStyle = '#e5e7eb';
  ctx.beginPath();
  ctx.moveTo(pad, 10); ctx.lineTo(pad, h - 20);
  ctx.lineTo(w - 10, h - 20);
  ctx.stroke();

  // y 標
  ctx.fillStyle = '#6b7280'; ctx.font = '11px sans-serif'; ctx.textAlign = 'right';
  ctx.fillText(max.toFixed(0), pad - 4, 14);
  ctx.fillText(min.toFixed(0), pad - 4, h - 22);

  const xStep = (w - pad - 20) / (pts.length - 1);
  const yScale = (v) => h - 20 - ((v - min) / (max - min)) * (h - 40);

  // 心跳線
  drawLine(ctx, pts.map((p, i) => [pad + i * xStep, yScale(p.hr)]), '#ec4899');
  // 呼吸線
  drawLine(ctx, pts.map((p, i) => [pad + i * xStep, yScale(p.rr)]), '#3b82f6');

  // 圖例
  ctx.font = '12px sans-serif'; ctx.textAlign = 'left';
  ctx.fillStyle = '#ec4899'; ctx.fillText('● 心跳', w - 110, 18);
  ctx.fillStyle = '#3b82f6'; ctx.fillText('● 呼吸', w - 55, 18);
}

function drawLine(ctx, pts, color) {
  ctx.strokeStyle = color; ctx.lineWidth = 2;
  ctx.beginPath();
  pts.forEach(([x, y], i) => i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y));
  ctx.stroke();
  ctx.fillStyle = color;
  pts.forEach(([x, y]) => { ctx.beginPath(); ctx.arc(x, y, 3, 0, Math.PI * 2); ctx.fill(); });
}

function drawWeightChart(list) {
  const c = $('chart-weight');
  const ctx = c.getContext('2d');
  const dpr = window.devicePixelRatio || 1;
  const w = c.clientWidth, h = 160;
  c.width = w * dpr; c.height = h * dpr;
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, w, h);

  const pts = list
    .map(r => Number(r.weight))
    .filter(v => v > 0);

  if (pts.length === 0) {
    ctx.fillStyle = '#9ca3af'; ctx.font = '14px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('尚無體重紀錄', w / 2, h / 2);
    return;
  }
  if (pts.length === 1) {
    ctx.fillStyle = '#10b981'; ctx.font = '28px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(`⚖️ ${pts[0]} kg`, w / 2, h / 2 + 10);
    return;
  }

  const pad = 36;
  const max = Math.max(...pts) * 1.05;
  const min = Math.max(0, Math.min(...pts) * 0.95);
  const range = max - min || 1;

  ctx.strokeStyle = '#e5e7eb';
  ctx.beginPath();
  ctx.moveTo(pad, 10); ctx.lineTo(pad, h - 20);
  ctx.lineTo(w - 10, h - 20);
  ctx.stroke();

  ctx.fillStyle = '#6b7280'; ctx.font = '11px sans-serif'; ctx.textAlign = 'right';
  ctx.fillText(max.toFixed(2), pad - 4, 14);
  ctx.fillText(min.toFixed(2), pad - 4, h - 22);

  const xStep = (w - pad - 20) / (pts.length - 1);
  const yScale = (v) => h - 20 - ((v - min) / range) * (h - 40);
  drawLine(ctx, pts.map((v, i) => [pad + i * xStep, yScale(v)]), '#10b981');

  ctx.font = '12px sans-serif'; ctx.textAlign = 'left';
  ctx.fillStyle = '#10b981'; ctx.fillText('● 體重 (kg)', w - 95, 18);
}

// ============ 時間格式 ============
function pad(n) { return n.toString().padStart(2, '0'); }
function formatDate(d)     { return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; }
function formatTime(d)     { return `${pad(d.getHours())}:${pad(d.getMinutes())}`; }
function formatDateTime(d) { return `${pad(d.getMonth() + 1)}/${pad(d.getDate())} ${formatTime(d)}`; }
