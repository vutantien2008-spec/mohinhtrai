import './styles.css';
import {
  EVENT_META,
  CAMERA_PRESETS,
  CLUB_ASSETS,
  TIMELINE_ITEMS,
  BUDGET_ITEMS,
  RISKS,
  PITCH_SEGMENTS
} from './data/boothData.js';
import { initBoothScene } from './scene/boothScene.js';
import { loadRemoteBoothContent, onAuthChange } from './services/supabaseService.js';
import { createStudioController } from './ui/studioModal.js';

const formatVND = (n) => `${Math.round(n).toLocaleString('vi-VN')}đ`;

function buildDefaultState() {
  return structuredClone({
    meta: EVENT_META,
    presets: CAMERA_PRESETS,
    clubs: CLUB_ASSETS,
    timeline: TIMELINE_ITEMS,
    budget: BUDGET_ITEMS,
    risks: RISKS,
    pitch: PITCH_SEGMENTS
  });
}

let appState = buildDefaultState();
let activePreset = 'overview';
let activeClubFilter = 'all';
let sceneApi = null;

// DOM Refs
const presetBar = document.getElementById('presetBar');
const inspBadge = document.getElementById('inspBadge');
const inspClub = document.getElementById('inspClub');
const inspTitle = document.getElementById('inspTitle');
const inspSummary = document.getElementById('inspSummary');
const inspSpecs = document.getElementById('inspSpecs');
const inspJudge = document.getElementById('inspJudge');
const btnUserStudio = document.getElementById('btnUserStudio');

// =========================================================
// 1. RENDERERS (DRIVEN BY REACTIVE appState FOR LIVE CMS)
// =========================================================
function renderHeroMeta() {
  document.getElementById('heroTitle').textContent = appState.meta.conceptName;
  document.getElementById('heroTagline').textContent = `“${appState.meta.tagline}”`;
  document.getElementById('heroVenue').textContent = appState.meta.venue;
  document.getElementById('heroDateChip').textContent = `📅 ${appState.meta.date}`;
  document.getElementById('heroScoringChip').textContent = `⚖️ ${appState.meta.scoring}`;
  document.getElementById('heroDeadlineText').textContent = `Hạn BTC: ${appState.meta.deadline}`;
  const totalMembers = appState.clubs.reduce((sum, c) => sum + (Number(c.count) || 0), 0);
  document.getElementById('heroTeamChip').textContent = `👥 ${totalMembers} Thành viên (${appState.clubs.map((c) => c.short).join(' • ')})`;
}

function renderInspector(presetId) {
  const data = appState.presets[presetId] || appState.presets.overview;
  activePreset = data.id;
  inspBadge.textContent = data.badge;
  inspClub.textContent = data.club;
  inspTitle.textContent = data.title;
  inspSummary.textContent = data.summary;
  inspSpecs.innerHTML = data.specs.map((s) => `<li>${s}</li>`).join('');
  inspJudge.textContent = data.judgePoint;

  presetBar.querySelectorAll('.preset-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.preset === activePreset);
  });
}

function selectPreset(presetId, shouldScroll = false) {
  renderInspector(presetId);
  if (sceneApi) sceneApi.flyTo(presetId);
  if (shouldScroll) {
    document.getElementById('stage')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

function renderPresetBar() {
  presetBar.innerHTML = '';
  Object.values(appState.presets).forEach((p) => {
    const btn = document.createElement('button');
    btn.className = `preset-btn${p.id === activePreset ? ' active' : ''}`;
    btn.dataset.preset = p.id;
    btn.textContent = p.label;
    btn.addEventListener('click', () => selectPreset(p.id));
    presetBar.appendChild(btn);
  });
}

function renderClubCards() {
  const clubCardsEl = document.getElementById('clubCards');
  clubCardsEl.innerHTML = appState.clubs
    .map(
      (c) => `
      <article class="card club-card">
        <div class="club-card-top">
          <span class="club-badge" style="background:${c.bgSoft};color:${c.color};">${c.short} • ${c.count} người</span>
          <span style="font-size:0.75rem;color:var(--text-muted);font-weight:600;">${c.followers}</span>
        </div>
        <h3 style="margin:0 0 4px;font-size:1.02rem;color:var(--navy);">${c.name}</h3>
        <p style="margin:0;font-size:0.82rem;color:var(--cyan);font-weight:700;">${c.role}</p>
        <ul>
          ${c.assets.map((a) => `<li>${a}</li>`).join('')}
        </ul>
      </article>
    `
    )
    .join('');
}

function renderStationCards() {
  const stationKeys = ['station1', 'station2', 'station3', 'station4', 'station5'];
  const stationCardsEl = document.getElementById('stationCards');
  stationCardsEl.innerHTML = stationKeys
    .map((key, idx) => {
      const s = appState.presets[key];
      return `
        <article class="station-card">
          <div>
            <div class="station-num">⭐ Trạm ${idx + 1} • ${s.club}</div>
            <h3>${s.title.replace(/^Trạm \d:\s*/, '')}</h3>
            <p>${s.summary}</p>
            <ul style="margin:10px 0 0;padding-left:16px;font-size:0.8rem;color:var(--text);">
              ${s.specs.slice(0, 2).map((sp) => `<li style="margin-bottom:4px;">${sp}</li>`).join('')}
            </ul>
          </div>
          <button class="fly-btn" data-fly="${key}">Xem vị trí trên mô hình 3D ↑</button>
        </article>
      `;
    })
    .join('');

  document.querySelectorAll('[data-fly]').forEach((btn) => {
    btn.addEventListener('click', () => selectPreset(btn.dataset.fly, true));
  });
}

function renderRoster(clubId = activeClubFilter) {
  activeClubFilter = clubId;
  const rosterDisplay = document.getElementById('rosterDisplay');
  const list = clubId === 'all' ? appState.clubs : appState.clubs.filter((c) => c.id === clubId);
  rosterDisplay.style.gridTemplateColumns = list.length === 1 ? '1fr' : '';
  rosterDisplay.innerHTML = list
    .map(
      (c) => `
      <div class="card">
        <div class="club-card-top">
          <span class="club-badge" style="background:${c.bgSoft};color:${c.color};">${c.short} — ${c.count} thành viên</span>
          <span style="font-size:0.76rem;color:var(--text-muted);font-weight:600;">Chia 2 ca (Sáng / Chiều)</span>
        </div>
        <h4 style="margin:0 0 6px;color:var(--navy);">${c.name}</h4>
        <p style="margin:0;font-size:0.84rem;color:var(--text);">${c.shifts}</p>
      </div>
    `
    )
    .join('');
}

function renderTimeline() {
  document.getElementById('timelineGrid').innerHTML = appState.timeline
    .map(
      (t) => `
      <div class="timeline-item${t.urgent ? ' urgent' : ''}">
        <div class="timeline-date">${t.date} • ${t.owner}</div>
        <h4>${t.phase}</h4>
        <p>${t.tasks}</p>
      </div>
    `
    )
    .join('');
}

function renderBudgetTableAndCalc() {
  const budgetTbody = document.getElementById('budgetTbody');
  budgetTbody.innerHTML = appState.budget
    .map(
      (b) => `
      <tr>
        <td><strong>${b.category}</strong></td>
        <td style="color:var(--text-muted);">${b.detail}</td>
        <td class="mono"><strong>${formatVND(b.cost)}</strong></td>
      </tr>
    `
    )
    .join('');
  updateBudget();
}

function renderRisks() {
  document.getElementById('riskList').innerHTML = appState.risks
    .map(
      (r) => `
      <div class="risk-item">
        <div class="risk-head">
          <strong>${r.title}</strong>
          <span class="risk-level${r.level === 'Đã triệt tiêu' ? ' done' : ''}">${r.level}</span>
        </div>
        <p>${r.fix}</p>
      </div>
    `
    )
    .join('');
}

function renderPitchCards() {
  const pitchGrid = document.getElementById('pitchGrid');
  pitchGrid.innerHTML = appState.pitch
    .map(
      (seg, idx) => `
      <article class="pitch-card" data-seg="${idx}">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
          <span class="badge-pill mono">${seg.time}</span>
          <button class="fly-btn" data-pitch-cam="${seg.camera}">Góc 3D tương ứng ↑</button>
        </div>
        <h4 style="margin:0 0 8px;color:var(--navy);font-size:0.98rem;">${seg.title}</h4>
        <p style="margin:0;font-size:0.84rem;color:var(--text);font-style:italic;">${seg.script}</p>
        <div class="pitch-cue">🎬 Hành động minh họa: ${seg.cue}</div>
      </article>
    `
    )
    .join('');

  pitchGrid.querySelectorAll('[data-pitch-cam]').forEach((btn) => {
    btn.addEventListener('click', () => selectPreset(btn.dataset.pitchCam, true));
  });
}

function renderAllSections() {
  renderHeroMeta();
  renderPresetBar();
  renderInspector(activePreset);
  renderClubCards();
  renderStationCards();
  renderRoster(activeClubFilter);
  renderTimeline();
  renderBudgetTableAndCalc();
  renderRisks();
  renderPitchCards();
}

// =========================================================
// 2. INTERACTIVE CONTROLS (3D, THROUGHPUT, BUDGET, PITCH)
// =========================================================
sceneApi = initBoothScene({
  container: document.getElementById('canvasWrap'),
  tooltipEl: document.getElementById('hoverTooltip'),
  fallbackEl: document.getElementById('webglFallback'),
  presets: appState.presets,
  onSelectPreset: (id) => selectPreset(id)
});

let flowOn = true;
let dimsOn = true;
let roofOpen = false;

const btnFlow = document.getElementById('toggleFlow');
const btnDims = document.getElementById('toggleDims');
const btnRoof = document.getElementById('toggleRoof');

btnFlow.addEventListener('click', () => {
  flowOn = !flowOn;
  btnFlow.classList.toggle('active', flowOn);
  sceneApi?.setFlowVisible(flowOn);
});

btnDims.addEventListener('click', () => {
  dimsOn = !dimsOn;
  btnDims.classList.toggle('active', dimsOn);
  sceneApi?.setDimsVisible(dimsOn);
});

btnRoof.addEventListener('click', () => {
  roofOpen = !roofOpen;
  btnRoof.classList.toggle('active', roofOpen);
  btnRoof.textContent = roofOpen ? '⛺ Đóng mái bạt lại' : '⛺ Mở mái xem bên trong';
  sceneApi?.setRoofOpen(roofOpen);
});

document.getElementById('btnZoomIn').addEventListener('click', () => sceneApi?.zoomIn());
document.getElementById('btnZoomOut').addEventListener('click', () => sceneApi?.zoomOut());
document.getElementById('btnResetCam').addEventListener('click', () => selectPreset('overview'));

// Throughput calculator
const inpRate = document.getElementById('inpRate');
const inpConv = document.getElementById('inpConv');
const lblRate = document.getElementById('lblRate');
const lblConv = document.getElementById('lblConv');
const outVisitors = document.getElementById('outVisitors');
const outVotes = document.getElementById('outVotes');
const outGifts = document.getElementById('outGifts');

function updateThroughput() {
  const rate = parseFloat(inpRate.value);
  const conv = parseInt(inpConv.value, 10);
  const visitors = Math.round(rate * 480);
  const votes = Math.round((visitors * conv) / 100);
  const gifts = Math.ceil((votes * 1.1) / 50) * 50;

  lblRate.textContent = `${rate.toString().replace('.', ',')} khách / phút`;
  lblConv.textContent = `${conv}%`;
  outVisitors.textContent = visitors.toLocaleString('vi-VN');
  outVotes.textContent = votes.toLocaleString('vi-VN');
  outGifts.textContent = gifts.toLocaleString('vi-VN');
}

inpRate.addEventListener('input', updateThroughput);
inpConv.addEventListener('input', updateThroughput);

// Roster filter tabs
const filterTabs = document.getElementById('clubFilterTabs');
filterTabs.querySelectorAll('.filter-tab').forEach((tab) => {
  tab.addEventListener('click', () => {
    filterTabs.querySelectorAll('.filter-tab').forEach((t) => t.classList.remove('active'));
    tab.classList.add('active');
    renderRoster(tab.dataset.club);
  });
});

// Budget calculator
const chkSeeds = document.getElementById('chkSeeds');
const inpSupport = document.getElementById('inpSupport');
const lblSupport = document.getElementById('lblSupport');
const outTotalCost = document.getElementById('outTotalCost');
const outNetCost = document.getElementById('outNetCost');
const outPerClub = document.getElementById('outPerClub');

function updateBudget() {
  const baseBudget = appState.budget.reduce((acc, item) => acc + (Number(item.cost) || 0), 0);
  const seedsExtra = chkSeeds.checked ? 450000 : 0;
  const total = baseBudget + seedsExtra;
  const support = parseInt(inpSupport.value, 10);
  const net = Math.max(0, total - support);
  const perClub = Math.round(net / 3);

  lblSupport.textContent = formatVND(support);
  outTotalCost.textContent = formatVND(total);
  outNetCost.textContent = formatVND(net);
  outPerClub.textContent = formatVND(perClub);
}

chkSeeds.addEventListener('change', updateBudget);
inpSupport.addEventListener('input', updateBudget);

// 3-minute Judge Pitch Timer
const timerDisplay = document.getElementById('timerDisplay');
const btnPitchStart = document.getElementById('btnPitchStart');
const btnPitchReset = document.getElementById('btnPitchReset');

let pitchSec = 0;
let pitchTimer = null;
let lastSegmentIdx = -1;

function getSegmentIndex(sec) {
  let acc = 0;
  for (let i = 0; i < appState.pitch.length; i++) {
    acc += appState.pitch[i].seconds;
    if (sec < acc) return i;
  }
  return appState.pitch.length - 1;
}

function updatePitchUI() {
  const mm = String(Math.floor(pitchSec / 60)).padStart(2, '0');
  const ss = String(pitchSec % 60).padStart(2, '0');
  timerDisplay.textContent = `${mm}:${ss} / 03:00`;

  const segIdx = getSegmentIndex(pitchSec);
  document.querySelectorAll('#pitchGrid .pitch-card').forEach((card, i) => {
    card.classList.toggle('active', i === segIdx && pitchSec > 0);
  });

  if (pitchTimer && segIdx !== lastSegmentIdx) {
    lastSegmentIdx = segIdx;
    selectPreset(appState.pitch[segIdx].camera, false);
  }
}

btnPitchStart.addEventListener('click', () => {
  if (pitchTimer) {
    clearInterval(pitchTimer);
    pitchTimer = null;
    btnPitchStart.textContent = '▶ Tiếp tục bấm giờ';
    return;
  }
  if (pitchSec >= 180) pitchSec = 0;
  btnPitchStart.textContent = '⏸ Tạm dừng';
  updatePitchUI();
  pitchTimer = setInterval(() => {
    pitchSec += 1;
    updatePitchUI();
    if (pitchSec >= 180) {
      clearInterval(pitchTimer);
      pitchTimer = null;
      btnPitchStart.textContent = '✓ Hoàn thành 03:00';
    }
  }, 1000);
});

btnPitchReset.addEventListener('click', () => {
  if (pitchTimer) {
    clearInterval(pitchTimer);
    pitchTimer = null;
  }
  pitchSec = 0;
  lastSegmentIdx = -1;
  btnPitchStart.textContent = '▶ Bắt đầu bấm giờ';
  updatePitchUI();
});

// =========================================================
// 3. USER STUDIO, SUPABASE AUTH & CLOUD SYNC
// =========================================================
const studio = createStudioController({
  getState: () => appState,
  getDefaultState: () => buildDefaultState(),
  onApplyState: (nextState) => {
    appState = nextState;
    renderAllSections();
  },
  onAuthStatusChange: (st) => {
    if (!st.user) {
      btnUserStudio.textContent = '👤 Đăng nhập';
      btnUserStudio.classList.remove('authorized');
    } else if (st.isAuthorized) {
      btnUserStudio.textContent = st.isAdmin ? '👑 Studio (Admin)' : '✏️ Studio (Editor)';
      btnUserStudio.classList.add('authorized');
    } else {
      btnUserStudio.textContent = '🔒 Chờ cấp quyền';
      btnUserStudio.classList.remove('authorized');
    }
  }
});

btnUserStudio.addEventListener('click', () => studio.open());

// Initial render + load latest published content from Supabase Cloud if configured
renderAllSections();
updateThroughput();

(async function bootstrapCloud() {
  const remote = await loadRemoteBoothContent();
  if (remote?.data) {
    appState = {
      ...buildDefaultState(),
      ...remote.data
    };
    renderAllSections();
    const badge = document.getElementById('cloudSyncBadge');
    if (badge && remote.updated_at) {
      const dt = new Date(remote.updated_at).toLocaleString('vi-VN');
      badge.textContent = `☁️ Đồng bộ Cloud lúc ${dt}${remote.updated_by ? ` bởi ${remote.updated_by}` : ''}`;
    }
  }
  await studio.refreshAuth();
  onAuthChange(() => studio.refreshAuth());
})();
