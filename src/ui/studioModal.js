import {
  getSupabaseConfig,
  saveSupabaseConfig,
  clearSupabaseConfig,
  getSessionAndRole,
  signInWithEmail,
  signUpWithEmail,
  signOut,
  saveRemoteBoothContent,
  listAuthorizedUsers,
  addAuthorizedUser,
  removeAuthorizedUser
} from '../services/supabaseService.js';
import { REPO_INFO, REPO_FILES, fetchRepoFileSource, getGithubFileUrl } from '../services/sourceViewer.js';
import schemaSqlRaw from '../../supabase/schema.sql?raw';

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function createStudioController({ getState, getDefaultState, onApplyState, onAuthStatusChange }) {
  const backdrop = document.getElementById('studioBackdrop');
  const drawer = document.getElementById('studioDrawer');
  const bodyEl = document.getElementById('studioBody');
  const headerSubEl = document.getElementById('studioHeaderSub');
  const closeBtn = document.getElementById('btnCloseStudio');

  let authState = { configured: false, user: null, authRecord: null, isAuthorized: false, isAdmin: false };
  let activeStudioTab = 'editor'; // 'editor' | 'source' | 'users' | 'setup'
  let activeEditorSection = 'meta';
  let activeAuthMode = 'login'; // 'login' | 'signup'
  let activeSourceFile = 'src/data/boothData.js';
  let sourceCodeContent = '';
  let sourceLoading = false;
  let sourceError = '';
  let userList = [];
  let statusBanner = { type: '', text: '' };
  let busy = false;

  function setStatus(type, text) {
    statusBanner = { type, text };
    render();
  }

  function open(defaultTab) {
    if (defaultTab) activeStudioTab = defaultTab;
    backdrop.classList.add('open');
    drawer.classList.add('open');
    document.body.style.overflow = 'hidden';
    refreshAuthAndRender();
  }

  function close() {
    backdrop.classList.remove('open');
    drawer.classList.remove('open');
    document.body.style.overflow = '';
  }

  closeBtn.addEventListener('click', close);
  backdrop.addEventListener('click', close);
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && drawer.classList.contains('open')) close();
  });

  async function refreshAuthAndRender() {
    authState = await getSessionAndRole();
    onAuthStatusChange?.(authState);
    if (authState.isAdmin && activeStudioTab === 'users') {
      await loadUsersSafe();
    }
    if (authState.isAuthorized && activeStudioTab === 'source' && !sourceCodeContent) {
      loadSourceFile(activeSourceFile);
    }
    render();
  }

  async function loadUsersSafe() {
    try {
      userList = await listAuthorizedUsers();
    } catch (err) {
      statusBanner = { type: 'error', text: `Không tải được danh sách user: ${err.message}` };
    }
  }

  async function loadSourceFile(path) {
    activeSourceFile = path;
    sourceLoading = true;
    sourceError = '';
    render();
    try {
      sourceCodeContent = await fetchRepoFileSource(path);
    } catch (err) {
      sourceError = err.message;
      sourceCodeContent = '';
    } finally {
      sourceLoading = false;
      render();
    }
  }

  function renderStatusBanner() {
    if (!statusBanner.text) return '';
    return `<div class="studio-alert ${statusBanner.type}">${escapeHtml(statusBanner.text)}</div>`;
  }

  function renderSetupView(isStandalone) {
    const cfg = getSupabaseConfig();
    return `
      <div class="studio-section">
        <h3 class="studio-h3">⚙️ Kết nối Supabase (Email/Mật khẩu + Bảo mật RLS)</h3>
        <p class="studio-desc">
          Hệ thống dùng <strong>Supabase miễn phí</strong> để quản lý tài khoản Email/Mật khẩu và lưu thay đổi trực tiếp. Chỉ email có trong bảng <code>authorized_users</code> mới được phép chỉnh sửa web & truy cập mã nguồn.
        </p>

        <div class="setup-steps">
          <div class="setup-step">
            <strong>Bước 1:</strong> Tạo project miễn phí tại <a href="https://supabase.com/dashboard" target="_blank" rel="noreferrer">supabase.com</a> → mở <strong>SQL Editor</strong> → dán đoạn SQL bên dưới (nhớ thay <code>admin-cua-ban@gmail.com</code> bằng email thật của bạn) rồi bấm <strong>Run</strong>.
            <div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap;">
              <button id="btnCopySql" class="studio-btn secondary">📋 Copy toàn bộ SQL khởi tạo</button>
              <button id="btnDownloadSql" class="studio-btn secondary">⬇️ Tải file schema.sql</button>
            </div>
          </div>
          <div class="setup-step">
            <strong>Bước 2:</strong> Vào <strong>Authentication → Providers → Email</strong> (bật sẵn; có thể tắt <em>Confirm email</em> để thành viên đăng ký vào được ngay).
          </div>
          <div class="setup-step">
            <strong>Bước 3:</strong> Vào <strong>Project Settings → API</strong>, copy <strong>Project URL</strong> & <strong>anon public key</strong> dán vào đây (hoặc lưu vào GitHub Secrets <code>VITE_SUPABASE_URL</code> & <code>VITE_SUPABASE_ANON_KEY</code> để mọi người tự kết nối sẵn!).
          </div>
        </div>

        <form id="formSupabaseConfig" class="studio-form" style="margin-top:14px;">
          <label>
            <span>Supabase Project URL</span>
            <input type="url" id="inpSbUrl" required placeholder="https://xxxxxxxx.supabase.co" value="${escapeHtml(cfg.url)}" />
          </label>
          <label>
            <span>Supabase Anon Public Key</span>
            <input type="text" id="inpSbKey" required placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..." value="${escapeHtml(cfg.anonKey)}" />
          </label>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="submit" class="studio-btn primary">🔗 Lưu kết nối Supabase</button>
            ${
              cfg.source === 'local'
                ? '<button type="button" id="btnClearSb" class="studio-btn danger">Ngắt kết nối cục bộ</button>'
                : ''
            }
          </div>
          ${
            cfg.source === 'env'
              ? '<p class="studio-hint">Đang dùng cấu hình cố định từ biến môi trường (.env / GitHub Secrets).</p>'
              : ''
          }
        </form>
        ${!isStandalone ? '' : '<p class="studio-hint" style="margin-top:12px;">Sau khi bấm Lưu kết nối, màn hình đăng nhập Email/Mật khẩu sẽ hiện ra ngay lập tức.</p>'}
      </div>
    `;
  }

  function renderAuthView() {
    return `
      <div class="studio-section">
        <div class="studio-subtabs">
          <button class="studio-subtab ${activeAuthMode === 'login' ? 'active' : ''}" data-auth-mode="login">Đăng nhập</button>
          <button class="studio-subtab ${activeAuthMode === 'signup' ? 'active' : ''}" data-auth-mode="signup">Đăng ký tài khoản</button>
          <button class="studio-subtab" id="btnOpenSetupFromAuth">⚙️ Cấu hình Supabase</button>
        </div>

        <p class="studio-desc">
          ${
            activeAuthMode === 'login'
              ? 'Đăng nhập bằng Email/Mật khẩu. Nếu email của bạn đã được Admin thêm vào danh sách, bạn sẽ mở khóa quyền <strong>Chỉnh sửa Web</strong> & <strong>Truy cập Mã nguồn mở</strong>.'
              : 'Tạo tài khoản Email mới. Sau khi đăng ký, hãy nhắn Admin thêm email này vào danh sách <strong>Quản lý User</strong> để được cấp quyền chỉnh sửa.'
          }
        </p>

        <form id="formAuth" class="studio-form">
          ${
            activeAuthMode === 'signup'
              ? `<label><span>Họ và tên</span><input type="text" id="authFullName" required placeholder="Nguyễn Văn A (5SS / RC / uetX)" /></label>`
              : ''
          }
          <label>
            <span>Email</span>
            <input type="email" id="authEmail" required placeholder="ten-cua-ban@gmail.com" autocomplete="email" />
          </label>
          <label>
            <span>Mật khẩu (tối thiểu 6 ký tự)</span>
            <input type="password" id="authPassword" required minlength="6" placeholder="••••••••" autocomplete="${activeAuthMode === 'login' ? 'current-password' : 'new-password'}" />
          </label>
          <button type="submit" class="studio-btn primary" ${busy ? 'disabled' : ''}>
            ${busy ? 'Đang xử lý...' : activeAuthMode === 'login' ? '🔐 Đăng nhập Studio' : '✨ Tạo tài khoản'}
          </button>
        </form>
      </div>
    `;
  }

  function renderUnauthorizedView() {
    return `
      <div class="studio-section" style="text-align:center;padding:24px 12px;">
        <div style="font-size:2.4rem;margin-bottom:8px;">🔒</div>
        <h3 class="studio-h3">Tài khoản chưa được cấp quyền chỉnh sửa</h3>
        <p class="studio-desc">
          Bạn đã đăng nhập bằng email <strong>${escapeHtml(authState.user.email)}</strong>, nhưng email này chưa có trong danh sách <code>authorized_users</code> do Admin thêm.
        </p>
        <p class="studio-desc">
          Hãy gửi email này cho <strong>Admin (Trại trưởng)</strong> để được thêm vào danh sách User, sau đó bấm <em>Kiểm tra lại quyền</em>.
        </p>
        <div style="display:flex;justify-content:center;gap:10px;margin-top:16px;flex-wrap:wrap;">
          <button id="btnRecheckRole" class="studio-btn primary">🔄 Kiểm tra lại quyền</button>
          <button id="btnSignOut" class="studio-btn secondary">Đăng xuất</button>
        </div>
      </div>
    `;
  }

  function renderEditorTab() {
    const st = getState();
    const sections = [
      { id: 'meta', label: 'Thông tin chung' },
      { id: 'stations', label: '5 Trạm' },
      { id: 'clubs', label: '3 CLB' },
      { id: 'timeline', label: 'Timeline' },
      { id: 'budget', label: 'Ngân sách' },
      { id: 'pitch', label: 'BGK 3p' }
    ];

    let formHtml = '';
    if (activeEditorSection === 'meta') {
      formHtml = `
        <div class="studio-form">
          <label><span>Tên Concept chính (Tiêu đề lớn)</span><input type="text" data-edit-meta="conceptName" value="${escapeHtml(st.meta.conceptName)}" /></label>
          <label><span>Tagline (Khẩu hiệu)</span><input type="text" data-edit-meta="tagline" value="${escapeHtml(st.meta.tagline)}" /></label>
          <label><span>Thời gian sự kiện</span><input type="text" data-edit-meta="date" value="${escapeHtml(st.meta.date)}" /></label>
          <label><span>Hạn nộp hồ sơ BTC</span><input type="text" data-edit-meta="deadline" value="${escapeHtml(st.meta.deadline)}" /></label>
          <label><span>Địa điểm tổ chức</span><input type="text" data-edit-meta="venue" value="${escapeHtml(st.meta.venue)}" /></label>
          <label><span>Cơ cấu chấm điểm</span><input type="text" data-edit-meta="scoring" value="${escapeHtml(st.meta.scoring)}" /></label>
        </div>
      `;
    } else if (activeEditorSection === 'stations') {
      const keys = ['station1', 'station2', 'station3', 'station4', 'station5'];
      formHtml = keys
        .map((k, idx) => {
          const s = st.presets[k];
          return `
            <div class="edit-block">
              <div class="edit-block-title">⭐ Trạm ${idx + 1} (${escapeHtml(s.club)})</div>
              <div class="studio-form">
                <label><span>Tiêu đề trạm</span><input type="text" data-edit-station="${k}" data-field="title" value="${escapeHtml(s.title)}" /></label>
                <label><span>CLB phụ trách</span><input type="text" data-edit-station="${k}" data-field="club" value="${escapeHtml(s.club)}" /></label>
                <label><span>Mô tả ngắn</span><textarea rows="2" data-edit-station="${k}" data-field="summary">${escapeHtml(s.summary)}</textarea></label>
                <label><span>Chi tiết (mỗi dòng 1 ý)</span><textarea rows="3" data-edit-station="${k}" data-field="specs">${escapeHtml(s.specs.join('\n'))}</textarea></label>
                <label><span>Điểm ăn tiền BGK</span><input type="text" data-edit-station="${k}" data-field="judgePoint" value="${escapeHtml(s.judgePoint)}" /></label>
              </div>
            </div>
          `;
        })
        .join('');
    } else if (activeEditorSection === 'clubs') {
      formHtml = st.clubs
        .map(
          (c, i) => `
          <div class="edit-block">
            <div class="edit-block-title">${escapeHtml(c.short)} — ${escapeHtml(c.name)}</div>
            <div class="studio-form">
              <div style="display:grid;grid-template-columns:1fr 100px;gap:8px;">
                <label><span>Vai trò chính</span><input type="text" data-edit-club="${i}" data-field="role" value="${escapeHtml(c.role)}" /></label>
                <label><span>Quân số</span><input type="number" min="1" max="20" data-edit-club="${i}" data-field="count" value="${c.count}" /></label>
              </div>
              <label><span>Tài nguyên có sẵn (mỗi dòng 1 ý)</span><textarea rows="3" data-edit-club="${i}" data-field="assets">${escapeHtml(c.assets.join('\n'))}</textarea></label>
              <label><span>Phân ca trực ngày 09/01</span><textarea rows="2" data-edit-club="${i}" data-field="shifts">${escapeHtml(c.shifts)}</textarea></label>
            </div>
          </div>
        `
        )
        .join('');
    } else if (activeEditorSection === 'timeline') {
      formHtml = st.timeline
        .map(
          (t, i) => `
          <div class="edit-block">
            <div class="edit-block-title">Mốc ${i + 1}: ${escapeHtml(t.date)}</div>
            <div class="studio-form">
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
                <label><span>Thời gian</span><input type="text" data-edit-tl="${i}" data-field="date" value="${escapeHtml(t.date)}" /></label>
                <label><span>Đầu mối</span><input type="text" data-edit-tl="${i}" data-field="owner" value="${escapeHtml(t.owner)}" /></label>
              </div>
              <label><span>Tên giai đoạn</span><input type="text" data-edit-tl="${i}" data-field="phase" value="${escapeHtml(t.phase)}" /></label>
              <label><span>Công việc cụ thể</span><textarea rows="2" data-edit-tl="${i}" data-field="tasks">${escapeHtml(t.tasks)}</textarea></label>
            </div>
          </div>
        `
        )
        .join('');
    } else if (activeEditorSection === 'budget') {
      formHtml = st.budget
        .map(
          (b, i) => `
          <div class="edit-block">
            <div class="studio-form">
              <div style="display:grid;grid-template-columns:1fr 130px;gap:8px;">
                <label><span>Hạng mục</span><input type="text" data-edit-budget="${i}" data-field="category" value="${escapeHtml(b.category)}" /></label>
                <label><span>Chi phí (VNĐ)</span><input type="number" step="50000" data-edit-budget="${i}" data-field="cost" value="${b.cost}" /></label>
              </div>
              <label><span>Chi tiết vật tư</span><textarea rows="2" data-edit-budget="${i}" data-field="detail">${escapeHtml(b.detail)}</textarea></label>
            </div>
          </div>
        `
        )
        .join('');
    } else if (activeEditorSection === 'pitch') {
      formHtml = st.pitch
        .map(
          (p, i) => `
          <div class="edit-block">
            <div class="edit-block-title">Đoạn ${i + 1} (${escapeHtml(p.time)})</div>
            <div class="studio-form">
              <label><span>Tiêu đề đoạn</span><input type="text" data-edit-pitch="${i}" data-field="title" value="${escapeHtml(p.title)}" /></label>
              <label><span>Lời thoại thuyết trình</span><textarea rows="3" data-edit-pitch="${i}" data-field="script">${escapeHtml(p.script)}</textarea></label>
              <label><span>Hành động minh họa</span><input type="text" data-edit-pitch="${i}" data-field="cue" value="${escapeHtml(p.cue)}" /></label>
            </div>
          </div>
        `
        )
        .join('');
    }

    return `
      <div class="studio-section">
        <div class="studio-subtabs">
          ${sections
            .map(
              (s) =>
                `<button class="studio-subtab ${activeEditorSection === s.id ? 'active' : ''}" data-ed-sec="${s.id}">${s.label}</button>`
            )
            .join('')}
        </div>
        <div class="editor-scroll-area">${formHtml}</div>
        <div class="studio-footer-actions">
          <button id="btnSaveCloud" class="studio-btn primary" ${busy ? 'disabled' : ''}>
            ${busy ? 'Đang xuất bản...' : '💾 Lưu & Xuất bản lên Web (Cloud)'}
          </button>
          <button id="btnResetDefault" class="studio-btn secondary">↺ Khôi phục bản gốc</button>
        </div>
      </div>
    `;
  }

  function renderSourceTab() {
    return `
      <div class="studio-section">
        <div class="source-hero">
          <div>
            <h3 class="studio-h3" style="margin:0 0 4px;">💻 Truy cập Mã nguồn mở (GitHub)</h3>
            <p class="studio-desc" style="margin:0;">
              Dành cho thành viên được cấp quyền: xem trực tiếp toàn bộ mã nguồn dự án <code>${REPO_INFO.owner}/${REPO_INFO.repo}</code> hoặc mở thẳng trình soạn thảo VS Code trên trình duyệt.
            </p>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px;">
            <a href="${REPO_INFO.githubUrl}" target="_blank" rel="noreferrer" class="studio-btn primary" style="text-decoration:none;">🐙 Mở GitHub Repo</a>
            <a href="${REPO_INFO.vscodeWebUrl}" target="_blank" rel="noreferrer" class="studio-btn secondary" style="text-decoration:none;">⚡ Mở VS Code Web (github.dev)</a>
            <a href="${getGithubFileUrl(activeSourceFile)}" target="_blank" rel="noreferrer" class="studio-btn secondary" style="text-decoration:none;">📝 Sửa file này trên GitHub</a>
          </div>
        </div>

        <div class="source-file-pills">
          ${REPO_FILES.map(
            (f) => `
            <button class="studio-subtab ${activeSourceFile === f.path ? 'active' : ''}" data-src-file="${f.path}" title="${escapeHtml(f.desc)}">
              ${escapeHtml(f.path)}
            </button>
          `
          ).join('')}
        </div>

        <div class="source-meta-bar">
          <span class="mono" style="font-size:0.76rem;">${escapeHtml(activeSourceFile)}</span>
          <div style="display:flex;gap:6px;">
            <button id="btnCopySource" class="studio-btn secondary" style="padding:4px 10px;font-size:0.74rem;">📋 Copy code</button>
            <button id="btnDownloadSource" class="studio-btn secondary" style="padding:4px 10px;font-size:0.74rem;">⬇️ Tải về</button>
          </div>
        </div>

        <pre class="source-code-box"><code>${
          sourceLoading
            ? 'Đang tải mã nguồn từ GitHub...'
            : sourceError
              ? escapeHtml(sourceError)
              : escapeHtml(sourceCodeContent || 'Chọn một file ở trên để xem mã nguồn.')
        }</code></pre>
      </div>
    `;
  }

  function renderUsersTab() {
    if (!authState.isAdmin) {
      return `<div class="studio-section"><p class="studio-desc">Chỉ tài khoản <strong>Admin</strong> mới có quyền thêm hoặc gỡ User.</p></div>`;
    }
    return `
      <div class="studio-section">
        <h3 class="studio-h3">👥 Quản lý User được cấp quyền (${userList.length} thành viên)</h3>
        <p class="studio-desc">
          Thêm email thành viên của 5SS, RC hoặc uetX tại đây. Sau khi thêm, họ chỉ cần đăng ký/đăng nhập đúng email này là tự động có quyền <strong>chỉnh sửa web</strong> và <strong>truy cập mã nguồn mở</strong>.
        </p>

        <form id="formAddUser" class="studio-form edit-block">
          <div class="edit-block-title">➕ Cấp quyền cho thành viên mới</div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
            <label><span>Email thành viên</span><input type="email" id="newUserEmail" required placeholder="thanhvien@gmail.com" /></label>
            <label><span>Họ và tên</span><input type="text" id="newUserName" required placeholder="Trần Minh B" /></label>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
            <label>
              <span>Câu lạc bộ</span>
              <select id="newUserClub">
                <option value="5SS">5SS (Sinh viên 5 Tốt)</option>
                <option value="RC">RC (UET Robotics Club)</option>
                <option value="uetX">uetX (Điện tử & Tự động hóa)</option>
                <option value="Khác">Khác</option>
              </select>
            </label>
            <label>
              <span>Vai trò</span>
              <select id="newUserRole">
                <option value="editor">Editor (Sửa web + Xem mã nguồn)</option>
                <option value="admin">Admin (Toàn quyền + Quản lý User)</option>
              </select>
            </label>
          </div>
          <button type="submit" class="studio-btn primary" ${busy ? 'disabled' : ''}>➕ Thêm User vào danh sách</button>
        </form>

        <div class="user-list">
          ${userList
            .map((u) => {
              const isSelf = u.email.toLowerCase() === (authState.user?.email || '').toLowerCase();
              return `
                <div class="user-row">
                  <div>
                    <div style="font-weight:700;font-size:0.86rem;color:var(--navy);">
                      ${escapeHtml(u.full_name || u.email)}
                      <span class="badge-pill" style="margin-left:6px;font-size:0.68rem;">${escapeHtml(u.club)}</span>
                      <span class="badge-pill" style="margin-left:4px;font-size:0.68rem;background:${u.role === 'admin' ? '#fef3c7' : '#e0f2fe'};color:${u.role === 'admin' ? '#92400e' : '#0b1f4b'};">${u.role === 'admin' ? 'ADMIN' : 'EDITOR'}</span>
                    </div>
                    <div class="mono" style="font-size:0.75rem;color:var(--text-muted);">${escapeHtml(u.email)}</div>
                  </div>
                  <div>
                    ${
                      isSelf
                        ? '<span style="font-size:0.74rem;color:var(--text-muted);font-weight:600;">Bạn</span>'
                        : `<button class="studio-btn danger" style="padding:5px 10px;font-size:0.74rem;" data-del-user="${escapeHtml(u.email)}">🗑️ Gỡ quyền</button>`
                    }
                  </div>
                </div>
              `;
            })
            .join('')}
        </div>
      </div>
    `;
  }

  function render() {
    if (!authState.configured) {
      headerSubEl.textContent = 'Thiết lập kết nối Supabase';
      bodyEl.innerHTML = renderStatusBanner() + renderSetupView(true);
      bindEvents();
      return;
    }

    if (!authState.user) {
      headerSubEl.textContent = 'Đăng nhập Email / Mật khẩu';
      bodyEl.innerHTML =
        renderStatusBanner() +
        (activeStudioTab === 'setup' ? renderSetupView(false) + `<div style="margin-top:12px;"><button class="studio-btn secondary" id="btnBackToAuth">← Quay lại Đăng nhập</button></div>` : renderAuthView());
      bindEvents();
      return;
    }

    if (!authState.isAuthorized) {
      headerSubEl.textContent = authState.user.email;
      bodyEl.innerHTML = renderStatusBanner() + renderUnauthorizedView();
      bindEvents();
      return;
    }

    headerSubEl.textContent = `${authState.authRecord.full_name || authState.user.email} • ${authState.isAdmin ? 'Admin' : 'Editor'} (${authState.authRecord.club})`;

    const mainTabs = `
      <div class="studio-main-tabs">
        <button class="studio-tab ${activeStudioTab === 'editor' ? 'active' : ''}" data-studio-tab="editor">✏️ Sửa Web</button>
        <button class="studio-tab ${activeStudioTab === 'source' ? 'active' : ''}" data-studio-tab="source">💻 Mã nguồn mở</button>
        ${authState.isAdmin ? `<button class="studio-tab ${activeStudioTab === 'users' ? 'active' : ''}" data-studio-tab="users">👥 Quản lý User</button>` : ''}
        ${authState.isAdmin ? `<button class="studio-tab ${activeStudioTab === 'setup' ? 'active' : ''}" data-studio-tab="setup">⚙️</button>` : ''}
        <button class="studio-tab" id="btnSignOut" style="margin-left:auto;color:var(--danger);">Đăng xuất</button>
      </div>
    `;

    let tabBody = '';
    if (activeStudioTab === 'editor') tabBody = renderEditorTab();
    else if (activeStudioTab === 'source') tabBody = renderSourceTab();
    else if (activeStudioTab === 'users') tabBody = renderUsersTab();
    else if (activeStudioTab === 'setup') tabBody = renderSetupView(false);

    bodyEl.innerHTML = mainTabs + renderStatusBanner() + tabBody;
    bindEvents();
  }

  function bindEvents() {
    // Setup form
    const formSb = document.getElementById('formSupabaseConfig');
    if (formSb) {
      formSb.addEventListener('submit', async (e) => {
        e.preventDefault();
        const url = document.getElementById('inpSbUrl').value;
        const key = document.getElementById('inpSbKey').value;
        saveSupabaseConfig(url, key);
        activeStudioTab = 'editor';
        statusBanner = { type: 'success', text: 'Đã lưu kết nối Supabase! Bạn có thể đăng nhập ngay.' };
        await refreshAuthAndRender();
      });
    }

    document.getElementById('btnClearSb')?.addEventListener('click', async () => {
      clearSupabaseConfig();
      statusBanner = { type: 'info', text: 'Đã ngắt kết nối Supabase cục bộ.' };
      await refreshAuthAndRender();
    });

    document.getElementById('btnCopySql')?.addEventListener('click', async () => {
      await navigator.clipboard.writeText(schemaSqlRaw);
      setStatus('success', 'Đã copy toàn bộ SQL schema.sql vào clipboard!');
    });

    document.getElementById('btnDownloadSql')?.addEventListener('click', () => {
      const blob = new Blob([schemaSqlRaw], { type: 'text/sql;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'supabase-schema-uet-stech.sql';
      a.click();
    });

    // Auth tabs & form
    bodyEl.querySelectorAll('[data-auth-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeAuthMode = btn.dataset.authMode;
        statusBanner = { type: '', text: '' };
        render();
      });
    });

    document.getElementById('btnOpenSetupFromAuth')?.addEventListener('click', () => {
      activeStudioTab = 'setup';
      render();
    });

    document.getElementById('btnBackToAuth')?.addEventListener('click', () => {
      activeStudioTab = 'editor';
      render();
    });

    const formAuth = document.getElementById('formAuth');
    if (formAuth) {
      formAuth.addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('authEmail').value;
        const password = document.getElementById('authPassword').value;
        const fullName = document.getElementById('authFullName')?.value || '';
        busy = true;
        statusBanner = { type: '', text: '' };
        render();
        try {
          if (activeAuthMode === 'login') {
            await signInWithEmail(email, password);
            statusBanner = { type: 'success', text: 'Đăng nhập thành công!' };
          } else {
            const res = await signUpWithEmail(email, password, fullName);
            statusBanner = {
              type: 'success',
              text: res.session
                ? 'Đăng ký & đăng nhập thành công!'
                : 'Đăng ký thành công! Hãy kiểm tra email xác nhận (hoặc tắt Confirm Email trong Supabase Auth).'
            };
          }
          activeStudioTab = 'editor';
          await refreshAuthAndRender();
        } catch (err) {
          setStatus('error', err.message || 'Lỗi xác thực, vui lòng kiểm tra lại Email/Mật khẩu.');
        } finally {
          busy = false;
          render();
        }
      });
    }

    document.getElementById('btnRecheckRole')?.addEventListener('click', async () => {
      statusBanner = { type: '', text: '' };
      await refreshAuthAndRender();
    });

    document.getElementById('btnSignOut')?.addEventListener('click', async () => {
      await signOut();
      statusBanner = { type: 'info', text: 'Đã đăng xuất.' };
      await refreshAuthAndRender();
    });

    // Studio main tabs
    bodyEl.querySelectorAll('[data-studio-tab]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        activeStudioTab = btn.dataset.studioTab;
        statusBanner = { type: '', text: '' };
        if (activeStudioTab === 'users' && authState.isAdmin) {
          await loadUsersSafe();
        }
        if (activeStudioTab === 'source' && !sourceCodeContent) {
          loadSourceFile(activeSourceFile);
          return;
        }
        render();
      });
    });

    // Editor sub-sections
    bodyEl.querySelectorAll('[data-ed-sec]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeEditorSection = btn.dataset.edSec;
        render();
      });
    });

    // Live editing inputs -> update state & main page immediately
    const cloneState = () => structuredClone(getState());

    bodyEl.querySelectorAll('[data-edit-meta]').forEach((el) => {
      el.addEventListener('input', () => {
        const next = cloneState();
        next.meta[el.dataset.editMeta] = el.value;
        onApplyState(next);
      });
    });

    bodyEl.querySelectorAll('[data-edit-station]').forEach((el) => {
      el.addEventListener('input', () => {
        const next = cloneState();
        const k = el.dataset.editStation;
        const f = el.dataset.field;
        next.presets[k][f] = f === 'specs' ? el.value.split('\n').filter((x) => x.trim()) : el.value;
        onApplyState(next);
      });
    });

    bodyEl.querySelectorAll('[data-edit-club]').forEach((el) => {
      el.addEventListener('input', () => {
        const next = cloneState();
        const i = Number(el.dataset.editClub);
        const f = el.dataset.field;
        if (f === 'assets') next.clubs[i][f] = el.value.split('\n').filter((x) => x.trim());
        else if (f === 'count') next.clubs[i][f] = Number(el.value) || 0;
        else next.clubs[i][f] = el.value;
        onApplyState(next);
      });
    });

    bodyEl.querySelectorAll('[data-edit-tl]').forEach((el) => {
      el.addEventListener('input', () => {
        const next = cloneState();
        next.timeline[Number(el.dataset.editTl)][el.dataset.field] = el.value;
        onApplyState(next);
      });
    });

    bodyEl.querySelectorAll('[data-edit-budget]').forEach((el) => {
      el.addEventListener('input', () => {
        const next = cloneState();
        const i = Number(el.dataset.editBudget);
        const f = el.dataset.field;
        next.budget[i][f] = f === 'cost' ? Number(el.value) || 0 : el.value;
        onApplyState(next);
      });
    });

    bodyEl.querySelectorAll('[data-edit-pitch]').forEach((el) => {
      el.addEventListener('input', () => {
        const next = cloneState();
        next.pitch[Number(el.dataset.editPitch)][el.dataset.field] = el.value;
        onApplyState(next);
      });
    });

    document.getElementById('btnSaveCloud')?.addEventListener('click', async () => {
      busy = true;
      render();
      try {
        await saveRemoteBoothContent(getState(), authState.user?.email);
        setStatus('success', '✅ Đã lưu & xuất bản lên Cloud! Mọi người truy cập web sẽ thấy bản mới ngay.');
      } catch (err) {
        setStatus('error', `Lưu thất bại (kiểm tra quyền RLS): ${err.message}`);
      } finally {
        busy = false;
        render();
      }
    });

    document.getElementById('btnResetDefault')?.addEventListener('click', () => {
      onApplyState(structuredClone(getDefaultState()));
      setStatus('info', 'Đã khôi phục dữ liệu mặc định (bấm Lưu lên Cloud nếu muốn ghi đè bản online).');
    });

    // Source viewer events
    bodyEl.querySelectorAll('[data-src-file]').forEach((btn) => {
      btn.addEventListener('click', () => loadSourceFile(btn.dataset.srcFile));
    });

    document.getElementById('btnCopySource')?.addEventListener('click', async () => {
      if (!sourceCodeContent) return;
      await navigator.clipboard.writeText(sourceCodeContent);
      setStatus('success', `Đã copy nội dung file ${activeSourceFile}!`);
    });

    document.getElementById('btnDownloadSource')?.addEventListener('click', () => {
      if (!sourceCodeContent) return;
      const blob = new Blob([sourceCodeContent], { type: 'text/plain;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = activeSourceFile.split('/').pop();
      a.click();
    });

    // User Management events (Admin)
    const formAdd = document.getElementById('formAddUser');
    if (formAdd) {
      formAdd.addEventListener('submit', async (e) => {
        e.preventDefault();
        busy = true;
        render();
        try {
          await addAuthorizedUser(
            {
              email: document.getElementById('newUserEmail').value,
              full_name: document.getElementById('newUserName').value,
              club: document.getElementById('newUserClub').value,
              role: document.getElementById('newUserRole').value
            },
            authState.user?.email
          );
          await loadUsersSafe();
          setStatus('success', '✅ Đã thêm User vào danh sách có quyền chỉnh sửa & xem mã nguồn!');
        } catch (err) {
          setStatus('error', `Không thể thêm user: ${err.message}`);
        } finally {
          busy = false;
          render();
        }
      });
    }

    bodyEl.querySelectorAll('[data-del-user]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const targetEmail = btn.dataset.delUser;
        busy = true;
        render();
        try {
          await removeAuthorizedUser(targetEmail);
          await loadUsersSafe();
          setStatus('info', `Đã gỡ quyền chỉnh sửa của ${targetEmail}.`);
        } catch (err) {
          setStatus('error', `Không thể gỡ quyền: ${err.message}`);
        } finally {
          busy = false;
          render();
        }
      });
    });
  }

  return {
    open,
    close,
    refreshAuth: refreshAuthAndRender
  };
}
