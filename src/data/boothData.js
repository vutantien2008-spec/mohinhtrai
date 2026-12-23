export const EVENT_META = {
  name: 'S-Creative Zone – Không gian Sáng tạo Sinh viên 2027',
  code: 'HSV-ACT-2027-5J4Z6D',
  conceptName: 'TRẠM VŨ TRỤ 5 TỐT — UET S-TECH STATION',
  tagline: '5 Cánh Sao Công Nghệ – Kiến Tạo Tương Lai',
  organizer: 'Trung ương Hội Sinh viên Việt Nam',
  date: 'Thứ Bảy, 09/01/2027 • 08:00 – 17:30',
  deadline: '25/12/2026',
  venue: 'Sân vận động Học viện An ninh nhân dân (C500), Hà Nội',
  dimensions: '3m × 6m × cao 3,6m (18m²)',
  teamLimit: 'Tối đa 20 thành viên (5SS: 7 • RC: 7 • uetX: 6)',
  scoring: '50% Ban Giám khảo + 50% Bình chọn trực tiếp'
};

export const CAMERA_PRESETS = {
  overview: {
    id: 'overview',
    label: 'Toàn cảnh',
    pos: [5.2, 3.8, 6.4],
    target: [0, 1.45, 0.2],
    title: 'Tổng thể Gian trại UET S-Tech Station (3m × 6m × 3,6m)',
    badge: '5SS × RC × uetX',
    club: 'Liên quân 3 CLB VNU-UET',
    summary:
      'Kết hợp phần cứng chuyển động thật (Robot Nhện, Mê cung Micromouse, Lồng ươm IoT, Cánh tay Robot) cùng mô hình 5 Trạm SV5T & Đa ngôn ngữ không lỗi điện, phủ kín mặt tiền 3D ngoài trời ban ngày.',
    specs: [
      'Khung chuẩn BTC: ngang 6,0m × sâu 3,0m × cao 3,6m',
      'Cổng vòm 3D fomex CNC đa lớp gắn Ngôi sao 5 cánh & Chim bồ câu mạch điện tử 77 năm',
      'Thảm navy toàn sàn 18m² + thảm đường đua mở rộng phía trước cổng',
      'Phễu trải nghiệm 90 giây: chơi 2/5 trạm → quét QR Vote → nhận quà ngay'
    ],
    judgePoint: 'Cân bằng hoàn hảo 50% điểm BGK (ý tưởng SV5T + bản sắc công nghệ UET) và 50% Bình chọn trực tiếp.'
  },
  facade: {
    id: 'facade',
    label: 'Mặt tiền 3D',
    pos: [0.0, 2.2, 6.6],
    target: [0, 1.95, 1.1],
    title: 'Kiến trúc Mặt tiền 3D — Cổng Vòm Trạm Không Gian 3,6m',
    badge: 'Ăn điểm 50% BGK',
    club: '5SS Thiết kế • uetX Gia cố',
    summary:
      'Khắc phục điểm yếu bạt phẳng dễ chìm giữa sân vận động: vòm fomex 5–8mm cắt CNC 2 lớp rộng trọn 6m, cao 0,9m buộc thẳng lên xà sắt 3,6m của BTC.',
    specs: [
      'Bảng màu tương phản cao dưới nắng: Navy #0B1F4B • Trắng • Vàng sao #FFC82C • Cyan #00D2FF',
      'Biểu tượng Chim bồ câu trắng 77 năm cách điệu đường mạch PCB kết hợp Ngôi sao 5 Tốt',
      'Mép trái: Standee Phi hành gia UET cao 1,7m + khung check-in cầm tay 77 năm',
      'Mép phải: Cột QR Bình chọn khổ A1 dễ quét ngay từ hàng chờ'
    ],
    judgePoint: 'Nhận diện bản sắc ĐH Công nghệ ngay từ khoảng cách 50m giữa bãi cỏ sân vận động.'
  },
  topdown: {
    id: 'topdown',
    label: 'Góc chim bay',
    pos: [0.0, 8.6, 2.6],
    target: [0, 0.4, 0.25],
    title: 'Bố cục Mặt bằng 3m × 6m (Chia 5 Trạm hình chữ U không tắc hàng)',
    badge: 'Layout 18m²',
    club: 'Điều phối luồng khách 5SS',
    summary:
      'Mở rộng lối đi chữ U thông thoáng cho 2 chiều khách vào – ra. Khu hậu cần sạc pin & dự phòng đặt kín sau backdrop để mặt trại luôn sạch gọn khi BGK chấm.',
    specs: [
      'Cánh trái (1,6m): Trạm 1 uetX – Map Micromouse 1,44m trải sàn + bàn nhỏ góc sau (Drone, laptop)',
      'Trung tâm (1,8m): Trạm 4 Eco-Tech (Lồng ươm IoT) – Cây Công Nghệ 5 Tốt dời ra ngoài cạnh phải trại',
      'Cánh phải (1,6m): Trạm 2 RC (Luồn dây LED, Rubik, Tay Robot) & Trạm 3 5SS (Visa 8 ngôn ngữ)',
      'Mép trước: Thảm đua Robot Nhện (1,5m × 2,5m) + Quầy Passport & QR Vote'
    ],
    judgePoint: 'Đạt công suất phục vụ 3–4 khách/phút (800–1.200 lượt bình chọn/ngày).'
  },
  station1: {
    id: 'station1',
    label: 'Trạm 1: Học tập',
    pos: [-2.9, 2.5, 2.8],
    target: [-1.6, 0.2, 0.3],
    title: 'Trạm 1: Học tập tốt — Giải Mã Mê Cung (MAZE & AI)',
    badge: 'Tiêu chí 1/5 • uetX',
    club: 'CLB Điện tử & Tự động hóa (uetX)',
    summary:
      'Trình diễn trực tiếp Robot Micromouse tự hành giải mê cung thật và xe dò line — tiền trạm nóng hổi cho Chung kết UET Makerthon ngày 17/01/2027.',
    specs: [
      'Map Micromouse trải sàn 1,44m × 1,44m (8×8 ô chuẩn 18cm) – khách đứng quanh xem robot tự tìm tâm mê cung',
      'Bàn nhỏ góc sau: Drone trưng bày + laptop tuning; robot dò line chạy xen kẽ trên map',
      'Thử thách 30–45s: Quan sát robot tìm đường + trả lời nhanh 1 câu hỏi AI/Công nghệ/9-1',
      'Lưu ý kỹ thuật: Đặt lùi vào bóng râm bên trong trại để nắng gắt không nhiễu cảm biến hồng ngoại',
      'Chi phí phát sinh: ~0đ (tận dụng 100% tài nguyên chuẩn bị Makerthon)'
    ],
    judgePoint: 'Chứng minh năng lực NCKH & lập trình nhúng thực chất của sinh viên UET.'
  },
  station2: {
    id: 'station2',
    label: 'Trạm 2: Thể lực',
    pos: [3.1, 2.0, 1.6],
    target: [1.65, 1.05, -0.35],
    title: 'Trạm 2: Thể lực tốt — Phản Xạ & Bền Bỉ (STEADY HAND)',
    badge: 'Tiêu chí 2/5 • RC',
    club: 'UET Robotics Club (RC)',
    summary:
      'Tận dụng bộ game luồn dây điện khéo tay có sẵn của RC (nâng cấp đèn LED đỏ báo chạm rõ ngoài nắng) kết hợp bóp kìm lực tay / xoay Rubik bấm giờ.',
    specs: [
      'Thiết bị sẵn có: Bộ luồn dây điện rung chuông, Rubik bấm giờ, Cánh tay Robot in 3D',
      'Cơ chế chống tắc: Giới hạn 30 giây hoặc 3 mạng chạm dây, có đèn LED đỏ sáng rõ bất chấp tiếng ồn',
      'Chiến lược bảo vệ Cánh tay Robot: Chạy biểu diễn đón BGK & mở khung giờ vàng gắp bóng nhẹ đổi quà VIP',
      'Chi phí phát sinh: ~100.000đ (pin dự phòng + đèn LED đỏ + kìm lực tay)'
    ],
    judgePoint: 'Vừa bền bỉ chịu tải 800 lượt khách, vừa giữ được “wow moment” Cánh tay Robot đúng lúc BGK chấm.'
  },
  station3: {
    id: 'station3',
    label: 'Trạm 3: Hội nhập',
    pos: [3.0, 2.0, 2.9],
    target: [1.65, 1.05, 0.8],
    title: 'Trạm 3: Hội nhập tốt — Hello, World! Visa × Code (Đa ngôn ngữ)',
    badge: 'Tiêu chí 3/5 • 0% Điện',
    club: 'CLB Sinh viên 5 Tốt (5SS)',
    summary:
      'Phương án tối ưu không phụ thuộc điện: Vòng quay Visa 8 ngôn ngữ + Bảng dịch mã vui “Ngôn ngữ Thế giới × Ngôn ngữ Code” cực hút sinh viên các trường bạn.',
    specs: [
      'Vòng quay 8 múi (Anh, Nhật, Hàn, Trung, Pháp, Đức, TBN, Nga) + 45 thẻ câu chào có phiên âm Latin',
      'Bảng ghép thẻ hài hước: “Hello, World!” ↔ “Bonjour!” ↔ print("Hello 9/1") cực ăn ảnh Story',
      'Đóng dấu Visa trực tiếp lên cuốn Hộ chiếu 5 Sao trong 25–35 giây/lượt',
      'Chi phí phát sinh: ~200.000đ (vòng quay mini, bộ thẻ, bảng fomex, con dấu Visa)'
    ],
    judgePoint: 'Đánh trúng 100% trọng tâm tiêu chí Hội nhập quốc tế & ngoại ngữ mà vẫn đậm chất dân Công nghệ.'
  },
  station4: {
    id: 'station4',
    label: 'Trạm 4: Tình nguyện',
    pos: [1.4, 2.4, 4.4],
    target: [1.8, 1.15, -0.1],
    title: 'Trạm 4: Tình nguyện tốt — Mầm Xanh Số (ECO-TECH)',
    badge: 'Tiêu chí 4/5 • Vũ khí BGK',
    club: 'uetX (IoT) × 5SS (Cộng đồng)',
    summary:
      'Kể câu chuyện “Tình nguyện bằng Công nghệ – Tech for Good”: Lồng ươm mầm tự động IoT nuôi cây thật trong trại, kết nối với Cây Công Nghệ 5 Tốt đứng ngoài trại nở kín hàng trăm lá cam kết sống xanh.',
    specs: [
      'Lồng ươm mầm IoT uetX: trồng rau mầm thật trước 4–5 ngày, màn hình OLED hiện nhiệt/ẩm (24°C | 78%)',
      'Tương tác 10s: Khách tự tay chạm cảm biến / bấm nút bật đèn – phun sương thử nghiệm ngay tại chỗ',
      'Cây Công Nghệ 5 Tốt đặt riêng BÊN NGOÀI trại (cạnh phải, cao ~2,6m): 600–800 lá giấy dán sẵn keo 2 mặt để khách viết cam kết 9/1, không chắn lối đi trong trại',
      'Quà xanh tùy chọn: 250 gói hạt giống rau mầm/hướng dương in QR Bình chọn gian trại UET'
    ],
    judgePoint: 'Ghi điểm tuyệt đối với BGK TW Hội ở 2 từ khóa vàng: Chuyển đổi số xanh & Lan tỏa cộng đồng.'
  },
  station5: {
    id: 'station5',
    label: 'Trạm 5: Đạo đức & Vote',
    pos: [-0.9, 1.9, 4.4],
    target: [0.1, 0.9, 1.45],
    title: 'Trạm 5: Bản sắc 5 Tốt — Check-in, Robot Nhện & Quét QR Bình chọn',
    badge: 'Chuyển đổi 50% Vote',
    club: '5SS × RC (Robot Nhện)',
    summary:
      'Đầu vào và đầu ra quyết định chiến thắng 50% bình chọn trực tiếp: Robot Nhện 4 chân thu hút từ xa, quầy 5SS kiểm tra 2 dấu Hộ chiếu → quét QR Vote → mở hộp quà bí ẩn.',
    specs: [
      'Bàn thuyết trình trại (bàn phủ khăn xanh): nơi đại diện trại thuyết trình với BGK và đón khách',
      'Thảm trước cổng: Robot Nhện 4 chân & xe RC tương tác sống dừng bước khách đi qua sân vận động',
      'Quy tắc thông minh: Chỉ cần chơi 2/5 trạm (60–90s) + Quét QR Vote là nhận quà ngay',
      'Quà thực tế: Móc khóa RCUET, sticker die-cut 3 CLB, bánh kẹo snack, gói hạt giống xanh',
      'Nhân sự 5SS cầm bảng QR di động đi dọc hàng chờ hướng dẫn vote trước khi vào nhận quà'
    ],
    judgePoint: 'Biến 80%+ khách ghé thăm thành lượt bình chọn hợp lệ ngay tại sân vận động.'
  }
};

export const CLUB_ASSETS = [
  {
    id: 'uetx',
    short: 'uetX',
    name: 'CLB Điện tử và Tự động hóa',
    followers: '4,1K followers',
    color: '#0284C7',
    bgSoft: '#E0F2FE',
    role: 'Chiều sâu Công nghệ & Thi công khung điện',
    count: 6,
    assets: [
      'Mê cung & Robot Micromouse thật (đang chạy đà Chung kết UET Makerthon 17/01)',
      'Xe dò line tự hành + sa bàn lưới thực tế',
      'Lồng ươm mầm tự động IoT có cảm biến nhiệt/ẩm & Rover địa hình',
      'Drone trưng bày, tay điều khiển RC, kỹ thuật điện & gia cố cổng 3D chịu gió'
    ],
    shifts: '2 người trực Trạm 1 (Micromouse), 2 người trực Trạm 4 (Lồng ươm IoT & Rover), 2 người kỹ thuật điện – kết cấu – luân phiên.'
  },
  {
    id: 'rc',
    short: 'RC',
    name: 'UET Robotics Club (RCUET)',
    followers: '3,4K followers',
    color: '#D97706',
    bgSoft: '#FEF3C7',
    role: 'Nam châm Robot chuyển động & Minigame bền bỉ',
    count: 7,
    assets: [
      'Robot Nhện 4 chân (quadruped) & xe RC chạy tương tác trên thảm trước cổng',
      'Cánh tay Robot in 3D/servo (bật biểu diễn đón BGK & khung giờ vàng kéo vote)',
      'Game luồn dây điện khéo tay rung chuông + Rubik bấm giờ sẵn sàng chạy cả ngày',
      'Móc khóa RCUET làm quà, Bằng khen Giải Nhất trưng bày & đội hình Gen 5.0 năng lượng cao'
    ],
    shifts: '2 người điều khiển Robot Nhện trước cổng, 2 người trọng tài Trạm 2 (Luồn dây & Rubik), 2 người vận hành Cánh tay Robot giờ vàng/BGK, 1 kỹ thuật trực sạc pin & sửa nhanh.'
  },
  {
    id: '5ss',
    short: '5SS',
    name: 'CLB Sinh viên 5 Tốt UET',
    followers: '569 followers',
    color: '#0B1F4B',
    bgSoft: '#E2E8F0',
    role: 'Đầu mối Hồ sơ, Đa ngôn ngữ, MC & Phễu kéo Vote',
    count: 7,
    assets: [
      'Trạm 3 Đa ngôn ngữ (Vòng quay Visa 8 tiếng + Bảng dịch mã Thế giới × Code)',
      'Hệ thống Hộ chiếu 5 Sao, Cây Công Nghệ 5 Tốt & khung check-in 77 năm HSSV',
      'Đầu mối hồ sơ thiết kế nộp BTC trước 25/12/2026 & thuyết trình BGK 3 phút',
      'Ekip Media quay Reels thực chiến, điều phối QR Bình chọn & hoạt náo mặt tiền'
    ],
    shifts: '1 Trại trưởng điều phối chung, 2 MC hoạt náo & thuyết trình BGK, 2 người trực Trạm 3 (Visa 8 ngôn ngữ) & Cây 5 Tốt, 2 người trực Quầy Passport – QR Vote – Media.'
  }
];

export const TIMELINE_ITEMS = [
  {
    date: '22/12 – 23/12',
    phase: 'Chốt Concept & Đội hình 20 người',
    owner: '3 Ban Chủ nhiệm',
    urgent: false,
    tasks: 'Chốt Phương án 1 (đã nâng cấp Trạm 3 Đa ngôn ngữ), chốt danh sách đúng 20 thành viên, kiểm kê robot/pin/móc khóa hiện có.'
  },
  {
    date: '23/12 – 24/12',
    phase: 'Hoàn thiện Hồ sơ Thiết kế 3m×6m',
    owner: '5SS + duyệt RC, uetX',
    urgent: false,
    tasks: 'Xuất phối cảnh mặt tiền 3D, sơ đồ 5 trạm, bảng thuyết minh ý tưởng, danh mục thiết bị an toàn & dự toán gửi BTC.'
  },
  {
    date: 'Sáng 25/12/2026',
    phase: 'DEADLINE NỘP HỒ SƠ BTC TW HỘI',
    owner: 'Trại trưởng 5SS',
    urgent: true,
    tasks: 'Nộp bản thiết kế & kế hoạch hoạt động đúng hạn để được duyệt và nhận kinh phí hỗ trợ trang trí từ BTC. Xác nhận đầu điện tại SVĐ HV An ninh.'
  },
  {
    date: '26/12 – 02/01',
    phase: 'Thi công Vật tư & Truyền thông Pre-event',
    owner: 'Toàn liên quân',
    urgent: false,
    tasks: 'Cắt CNC fomex cổng 3D, in backdrop Cây 5 Tốt + thẻ Passport + Vòng quay Visa; RC & uetX test bền pin 4 tiếng; đăng bài Teaser chéo 3 fanpage.'
  },
  {
    date: '03/01 – 06/01',
    phase: 'Tổng duyệt (Dry-run) & Gieo mầm xanh',
    owner: 'Toàn liên quân',
    urgent: false,
    tasks: 'Dựng thử cổng vòm tại sân Xuân Thủy, gieo hạt rau mầm trong lồng ươm IoT (trước 4–5 ngày để xanh mướt đúng 09/01), diễn tập thuyết trình BGK 3 phút.'
  },
  {
    date: '07/01 – 08/01',
    phase: 'Đóng gói & Tiền trạm SVĐ HV An ninh',
    owner: 'Ban Hậu cần 3 CLB',
    urgent: false,
    tasks: 'Sạc 100% toàn bộ pin dự phòng/ắc-quy, bọc chống sốc robot, chốt xe tải nhỏ vận chuyển Xuân Thủy ↔ Hà Đông (~10km).'
  },
  {
    date: '09/01/2027',
    phase: 'NGÀY THI CHÍNH THỨC (08:00 – 17:30)',
    owner: '20 thành viên (2 ca)',
    urgent: true,
    tasks: '06:00 dựng hoàn thiện • 07:30 check-in GPS • 08:00–11:30 đón khách & BGK chấm • 13:30–16:30 nước rút bình chọn trực tiếp • 17:30 trao giải.'
  }
];

export const BUDGET_ITEMS = [
  {
    category: '1. Mặt tiền 3D & In ấn chống chói',
    detail: 'Cắt CNC fomex 5–8mm cổng vòm 6m×0,9m + Backdrop Cây 5 Tốt (hiflex đế xám) + Standee Phi hành gia 1,7m + 2 khung check-in + bảng QR A1',
    cost: 3000000
  },
  {
    category: '2. Trải sàn & Gia cố chịu gió',
    detail: 'Thảm nỉ navy 18m² + thảm đua mini + dây rút bản to, thanh PVC/nẹp gỗ đỡ fomex, băng keo cường lực',
    cost: 850000
  },
  {
    category: '3. Đạo cụ Trạm 2, 3, 4',
    detail: 'Vòng quay Visa 8 ngôn ngữ, bảng dịch mã Đa ngôn ngữ × Code, 700 lá dán Cây 5 Tốt, đèn LED đỏ, rau mầm gieo trong lồng IoT',
    cost: 550000
  },
  {
    category: '4. Quà kéo Vote (~900 suất)',
    detail: '800 thẻ Hộ chiếu 5 Sao + 1.000 sticker die-cut 3 CLB + móc khóa (ghép kho RC) + bánh kẹo snack',
    cost: 1400000
  },
  {
    category: '5. Điện dự phòng, Vận chuyển & Hậu cần',
    detail: 'Pin sơ cua, keo nến, ổ cắm kéo dài, xe vận chuyển 2 chiều Xuân Thủy ↔ HV An ninh, nước uống & đồ ăn 20 người',
    cost: 1600000
  }
];

export const RISKS = [
  {
    title: 'Gió lớn SVĐ làm đổ/rách cổng vòm 3,6m',
    level: 'Cao',
    fix: 'Chia cổng thành 3 mảnh nẹp ống PVC phía sau, khoan lỗ buộc dây rút bản to thẳng vào xà sắt khung BTC + tạo khe thoát gió ẩn.'
  },
  {
    title: 'Nắng gắt làm nhiễu cảm biến hồng ngoại (Micromouse/dò line)',
    level: 'Cao',
    fix: 'Đặt bàn Trạm 1 lùi sâu vào phần bóng râm trong khung trại, chuẩn bị tấm che nắng phụ bên hông & che hộp carton cho màn hình laptop.'
  },
  {
    title: 'Quá tải/cháy servo Cánh tay Robot khi khách bấm liên tục',
    level: 'Đã triệt tiêu',
    fix: 'Chuyển luồng khách đại trà Trạm 3 sang Đa ngôn ngữ 0% điện; Cánh tay Robot chỉ bật đón BGK & giờ vàng (kèm nguồn riêng 5V/5A + 3 servo dự phòng).'
  },
  {
    title: 'BTC không cấp đủ ổ điện 220V trên mặt cỏ sân vận động',
    level: 'Trung bình',
    fix: 'Xác nhận ngay khi nộp hồ sơ 25/12; mang sẵn trạm sạc di động / ắc-quy 12V + 5 sạc dự phòng công suất lớn để 5 trạm chạy độc lập 100%.'
  },
  {
    title: 'Ùn tắc hàng chờ khiến khách bỏ đi chưa kịp Vote',
    level: 'Cao',
    fix: 'Chỉ cần chơi 2/5 trạm (60–90s) là được đổi quà; 2 thành viên 5SS cầm bảng QR di động đi dọc hàng chờ hướng dẫn quét vote trước.'
  }
];

export const PITCH_SEGMENTS = [
  {
    time: '0:00 – 0:30',
    seconds: 30,
    title: 'Màn Chào Sống “Wow Moment”',
    camera: 'station5',
    cue: 'Robot Nhện 4 chân tiến ra chào + Cánh tay Robot gắp trao Trưởng BGK thiệp kỷ niệm 77 năm HSSV.',
    script:
      '“Kính chào Ban Giám khảo đến với Trạm Vũ Trụ 5 Tốt – UET S-Tech Station, không gian sáng tạo được đồng kiến tạo bởi 3 CLB đại diện cho trí tuệ và bản sắc Đại học Công nghệ – ĐHQGHN: 5SS, UET Robotics Club và uetX.”'
  },
  {
    time: '0:30 – 1:45',
    seconds: 75,
    title: 'Giải Mã “5 Cánh Sao Công Nghệ × Đa Ngôn Ngữ”',
    camera: 'topdown',
    cue: 'Dẫn BGK đi đúng 1 vòng chữ U (Trạm 1 uetX → Trạm 4 Eco-Tech → Trạm 2 RC → Trạm 3 Đa ngôn ngữ).',
    script:
      '“Thay vì đưa 5 tiêu chí Sinh viên 5 Tốt lên những tấm áp phích chữ khô khan, chúng em biến mỗi tiêu chí thành một trạm trải nghiệm sống: Học tập tốt với mê cung Micromouse tự hành; Thể lực & Phản xạ với thử thách luồn dây và Cánh tay robot Make in UET; Hội nhập tốt với vòng quay Visa 8 ngôn ngữ kết hợp ngôn ngữ lập trình Hello, World!; và Tình nguyện tốt bằng công nghệ xanh.”'
  },
  {
    time: '1:45 – 2:30',
    seconds: 45,
    title: 'Điểm Nhấn Xanh & Kết Nối 77 Năm 09/01',
    camera: 'station4',
    cue: 'Chỉ trực tiếp vào rau mầm thật trong Lồng ươm IoT và tán lá rực rỡ trên Cây Công Nghệ 5 Tốt đứng ngoài trại.',
    script:
      '“Thưa BGK, với sinh viên Công nghệ, tình nguyện không chỉ bằng đôi tay mà còn bằng tri thức. Đây là lồng ươm mầm tự động IoT đang nuôi mầm xanh thật ngay tại sân vận động; còn phía sau là Cây Công Nghệ 5 Tốt — sáng nay chỉ là những đường mạch khô khan, nhưng nhờ hàng trăm cam kết sống xanh của sinh viên các trường bạn dán lên, công nghệ đã thực sự nở hoa vì cộng đồng.”'
  },
  {
    time: '2:30 – 3:00',
    seconds: 30,
    title: 'Mời BGK Trải Nghiệm & Chốt Slogan',
    camera: 'facade',
    cue: 'Mời 1 giám khảo dán 1 chiếc lá kỷ niệm lên Cây Công Nghệ hoặc xoay vòng quay Visa; cả đội hô đồng thanh.',
    script:
      '“Xin trân trọng kính mời Ban Giám khảo dán chiếc lá kỷ niệm đầu tiên lên Cây Công Nghệ UET! UET S-Tech Station — Sinh viên Công nghệ, Sáng tạo để Phụng sự!”'
  }
];
