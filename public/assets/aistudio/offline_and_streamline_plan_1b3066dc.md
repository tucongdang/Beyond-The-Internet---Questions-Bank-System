# Kế Hoạch Tinh Gọn UX - UI & Bổ Sung Chế Độ Làm Việc Ngoại Tuyến

## Goal Description

Sau đợt đại tu nền tảng và xây dựng Database Văn bản Luật, hệ thống vẫn còn hai điểm nghẽn lớn về trải nghiệm:
1. **Trùng lặp chức năng & nhiễu thị giác**:
   - `QuestionBankOverviewTab.tsx` đang lặp lại 12 thẻ **"Tác vụ nhanh"** ở cuối trang, trùng hoàn toàn với `WorkspaceSidebar.tsx`, thanh công cụ trên `QuestionBankDashboard.tsx` và `CommandPaletteModal` (`Ctrl+K`).
   - `WorkspaceSidebar.tsx` tách quá nhiều mục AI riêng lẻ (`AI Studio`, `AutoPilot Soạn Đề`, `Gemini Studio Pro`) gây phân tán.
   - `OfflineBanner.tsx` dùng thẻ đỏ `rounded-[8px]` kèm dải gradient trên cùng và **tự động đếm ngược 5 giây kết nối lại liên tục** mỗi khi không có Firebase — gây khó chịu khi người dùng muốn làm việc cục bộ/ngoại tuyến.
2. **Thiếu chế độ Làm việc Ngoại tuyến (Offline Working Mode) thực thụ**:
   - Thư mục `public/` chưa có Service Worker (`sw.js`) để cache App Shell & Fonts khi mất mạng.
   - Chưa có hàng đợi **Offline Outbox** (IndexedDB) và công tắc **Chế độ Ngoại tuyến (`Offline-First`)** giúp biên soạn viên chủ động làm việc không cần mạng và tự đồng bộ khi có kết nối trở lại.

---

## Kiến Trúc Chế Độ Ngoại Tuyến (Offline-First)

```mermaid
flowchart LR
    User["Biên soạn viên"] --> Toggle["Navbar / OfflineBanner (Offline Mode Toggle)"]
    User --> Actions["Soạn câu hỏi / Nạp văn bản luật"]
    Actions -->|Online| ServerSync["Server Vault + Firebase Sync"]
    Actions -->|Offline / Offline Mode ON| LocalDB["IndexedDB (Drafts + Legal DB)"]
    Actions -->|Offline / Offline Mode ON| Outbox["Offline Outbox Queue (IndexedDB)"]
    SW["public/sw.js (App Shell + Fonts Cache)"] --> User
    Outbox -->|Mạng khôi phục / Đồng bộ ngay| ServerSync
```

---

## Proposed Changes

### 1. Tinh gọn Giao diện & Loại bỏ Trùng lặp

#### [MODIFY] [QuestionBankOverviewTab.tsx](file:///d:/Beyond-The-Internet---Questions-Bank-System/src/components/questionBank/QuestionBankOverviewTab.tsx)
- Gỡ bỏ `quickActions` (12 thẻ shortcut trùng lặp) và khối JSX Section 5 (`TÁC VỤ NHANH BIÊN TẬP & QUẢN TRỊ`), dọn dẹp các icon/props không còn dùng để Overview tập trung thuần túy vào KPIs, Biểu đồ, Phân bổ 4 phần thi và Ma trận độ phủ.

#### [MODIFY] [WorkspaceSidebar.tsx](file:///d:/Beyond-The-Internet---Questions-Bank-System/src/components/WorkspaceSidebar.tsx)
- Tinh gọn nhóm **Soạn Thảo & AI**: giữ 2 mục cốt lõi rõ ràng là **AI Studio** (soạn đề & AutoPilot) và **Nghiệp Vụ Khảo Thí** (bộ 7 công cụ), giảm số nút cạnh tranh sự chú ý (Gemini Studio Pro vẫn mở nhanh qua `Ctrl+K` hoặc từ trong AI Studio).

---

### 2. Hạ Tầng Làm Việc Ngoại Tuyến (Service Worker + Offline Outbox)

#### [NEW] [sw.js](file:///d:/Beyond-The-Internet---Questions-Bank-System/public/sw.js)
- Service Worker chuẩn PWA cho NHCH:
  - Precache App Shell (`/`, `/index.html`, `/manifest.json`, `/favicon.svg`, `/icon.svg`).
  - `CACHE_FIRST` cho `/fonts/*` (`SVN-Gilroy`).
  - `STALE_WHILE_REVALIDATE` cho static assets & JS/CSS bundles.
  - `BYPASS` cho `/api/*` để không làm sai lệch dữ liệu API động.

#### [NEW] [offlineModeService.ts](file:///d:/Beyond-The-Internet---Questions-Bank-System/src/services/offlineModeService.ts)
- Quản lý trạng thái `isOfflineWorkMode` (lưu trong `localStorage`: `bti_qb_offline_mode`) và theo dõi `navigator.onLine`.
- Quản lý **Offline Outbox** trong IndexedDB (`bti_qb_offline_outbox_db`):
  - `enqueueOfflineMutation(type, payload)`
  - `getOutboxItems()` / `getPendingCount()`
  - `flushOutbox()` (tự động đẩy các mục chờ lên Server Vault `/api/legal-docs/upsert` hoặc đánh dấu đã đồng bộ khi mạng online).
- Cung cấp React Hook `useOfflineWorkMode()` cho `Navbar`, `OfflineBanner` và `App`.

#### [MODIFY] [main.tsx](file:///d:/Beyond-The-Internet---Questions-Bank-System/src/main.tsx)
- Đăng ký `/sw.js` an toàn khi trình duyệt hỗ trợ `serviceWorker`.

---

### 3. Nâng Cấp `OfflineBanner.tsx` & Công Tắc Ngoại Tuyến Trên `Navbar.tsx`

#### [MODIFY] [OfflineBanner.tsx](file:///d:/Beyond-The-Internet---Questions-Bank-System/src/components/OfflineBanner.tsx)
- Đồng bộ giao diện Fluent Acrylic `rounded-[4px]`, bỏ dải gradient trên cùng.
- Nếu `isOfflineWorkMode === true` hoặc `!navigator.onLine`:
  - **Tắt vòng lặp đếm ngược 5s gây phiền**.
  - Hiển thị thông báo nhẹ nhàng: **"Đang làm việc Ngoại tuyến (Offline-First)"**, kèm số thay đổi đang lưu cục bộ và nút **"Đồng bộ ngay"** (khi có mạng) hoặc **"Tắt chế độ Ngoại tuyến"**.
- Khi mất kết nối Firebase ở chế độ thường: cung cấp nút **"Chuyển sang Ngoại tuyến"** bên cạnh nút **"Thử lại"**.

#### [MODIFY] [Navbar.tsx](file:///d:/Beyond-The-Internet---Questions-Bank-System/src/components/Navbar.tsx)
- Bổ sung nút trạng thái **Online / Ngoại tuyến** gọn nhẹ ngay trên thanh điều hướng (hoặc trong cụm trạng thái bên phải) để người dùng bật/tắt `Offline-First Mode` chỉ với 1 click và theo dõi số mục chờ đồng bộ.

---

## Verification Plan

### Automated Tests
```powershell
npm run lint
npm run build
```

### Manual Verification
1. **Tinh gọn UI**: Kiểm tra tab `Tổng Quan` và `Sidebar` — không còn khối 12 thẻ Tác vụ nhanh trùng lặp; thao tác tạo/nhập/AI vẫn truy cập mượt qua Sidebar, Header Toolbar và `Ctrl+K`.
2. **Chế độ Ngoại tuyến**:
   - Bấm nút **Ngoại tuyến** trên `Navbar` (hoặc trong `OfflineBanner`) -> xác nhận `OfflineBanner` ngừng đếm ngược 5s và chuyển sang trạng thái **Offline-First** dịu mắt.
   - Bật chế độ Offline trong DevTools Network -> tải lại trang -> xác nhận App Shell & Font vẫn tải từ Service Worker (`sw.js`), các câu hỏi/bản nháp/văn bản luật vẫn đọc và chỉnh sửa được qua IndexedDB.
   - Khôi phục mạng và bấm **Đồng bộ ngay** -> xác nhận hàng đợi Outbox được đẩy lên và về `0`.
