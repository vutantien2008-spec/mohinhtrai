export const REPO_INFO = {
  owner: 'thanhtungwork11-spec',
  repo: 'mohinhtrai',
  branch: 'main',
  githubUrl: 'https://github.com/thanhtungwork11-spec/mohinhtrai',
  vscodeWebUrl: 'https://github.dev/thanhtungwork11-spec/mohinhtrai',
  pagesUrl: 'https://thanhtungwork11-spec.github.io/mohinhtrai/'
};

export const REPO_FILES = [
  { path: 'index.html', desc: 'Cấu trúc giao diện trang chính' },
  { path: 'src/data/boothData.js', desc: 'Dữ liệu mặc định 5 Trạm, 3 CLB, Ngân sách, Timeline, BGK' },
  { path: 'src/scene/boothScene.js', desc: 'Mô hình 3D Three.js chuẩn 3m × 5m × 3,6m' },
  { path: 'src/main.js', desc: 'Logic điều khiển tương tác & bộ tính toán' },
  { path: 'src/styles.css', desc: 'Hệ thống giao diện & responsive' },
  { path: 'src/services/supabaseService.js', desc: 'Kết nối Supabase Auth, RLS & Cloud Database' },
  { path: 'src/ui/studioModal.js', desc: 'Studio chỉnh sửa trực tiếp, Quản lý User & Mã nguồn mở' },
  { path: 'supabase/schema.sql', desc: 'SQL tạo bảng & Row-Level Security bảo mật' },
  { path: 'package.json', desc: 'Cấu hình thư viện (Three.js, Vite, Supabase)' },
  { path: '.github/workflows/deploy.yml', desc: 'Tự động deploy lên GitHub Pages' }
];

const sourceCache = new Map();

export async function fetchRepoFileSource(filePath) {
  if (sourceCache.has(filePath)) return sourceCache.get(filePath);
  const rawUrl = `https://raw.githubusercontent.com/${REPO_INFO.owner}/${REPO_INFO.repo}/${REPO_INFO.branch}/${filePath}`;
  const res = await fetch(rawUrl);
  if (!res.ok) {
    throw new Error(`Không tải được ${filePath} (HTTP ${res.status}). Hãy đảm bảo repo đã được push bản mới nhất.`);
  }
  const text = await res.text();
  sourceCache.set(filePath, text);
  return text;
}

export function getGithubFileUrl(filePath) {
  return `${REPO_INFO.githubUrl}/blob/${REPO_INFO.branch}/${filePath}`;
}
