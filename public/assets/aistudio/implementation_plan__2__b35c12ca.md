# Kế Hoạch Đại Tu UX-UI: Hợp Nhất Trung Tâm Nhập/Xuất & Tối Ưu Trình Biên Soạn Đa Tab

Kế hoạch này tập trung vào việc tinh gọn hệ thống Ngân Hàng Câu Hỏi BTI 2026, loại bỏ triệt để các hộp thoại trùng lặp bằng cách sáp nhập 4 công cụ nhập thành **Trung Tâm Nhập Đề Đa Năng**, gộp công cụ xuất file và in A4 thành **Trung Tâm Xuất Bản Đề Thi**, đồng thời tái cấu trúc **Trình Biên Soạn Câu Hỏi** sang dạng đa tab tinh gọn kèm hệ thống tự động kiểm tra ma trận theo thời gian thực.

---

### User Review & Critical Decisions

> [!IMPORTANT]
> **Các quyết định đã được người dùng xác nhận trong khảo sát làm rõ:**
> 1. **Hợp nhất nhập liệu**: Gộp cả 4 công cụ (`BulkQuestionImportModal`, `BulkQuestionGeneratorModal`, `GeminiCameraDocumentScannerModal`, `GoogleDrivePickerModal`) vào một modal duy nhất `QuestionImportHubModal` với 4 tab chuyên biệt.
> 2. **Hợp nhất xuất bản & in ấn**: Gộp `QuestionExportModal` (PDF, JSON, Text, CSV) và `PrintPreviewModal` (Chuẩn in A4 khảo thí) vào `QuestionPublishExportHubModal` với 2 tab đồng bộ bộ lọc.
> 3. **Tối ưu trình soạn thảo**: Tái cấu trúc `QuestionEditorModal` từ dạng cuộn dọc 1 trang dài sang kiến trúc đa tab (`Nội dung`, `Ma trận năng lực`, `Pháp lý & Giải thích`, `Tệp đính kèm & Nhãn`) tích hợp thanh tự động rà soát ô thiếu ma trận (Matrix Deficit Advisor).

- **Tương thích ngược**: Duy trì trọn vẹn logic lưu tự động IndexedDB, các phím tắt toàn cục (`Ctrl+N`, `Ctrl+I`, `Ctrl+P`, `Ctrl+E`), các trigger từ thanh menu đầu trang và thanh tác vụ hàng loạt.
- **Tiêu chuẩn thiết kế**: Tuân thủ chuẩn Fluent Cosmic Indigo, không dùng nhãn pill bo tròn tĩnh trên dữ liệu tĩnh, font mono chỉ dùng cho số liệu `tabular-nums` và mã định danh.

---

### 1. Overview & Core Concept

- **Mục tiêu**: Loại bỏ tình trạng phân mảnh công cụ quản trị khảo thí, giảm độ trễ nhận thức khi người dùng phải chuyển đổi giữa nhiều cửa sổ popup khác nhau.
- **Đối tượng sử dụng**: Hội đồng giám khảo, chuyên gia biên soạn đề thi, kiểm duyệt viên ngân hàng câu hỏi Hội thi Tin Học BTI 2026.
- **Giá trị cốt lõi**:
  - Thao tác nhập liệu đa nguồn (Excel, tệp thô, Agent AI, quét camera OCR, Google Drive) tại một điểm đến duy nhất.
  - Xuất bản đề thi chuẩn A4 hoặc trích xuất tệp dữ liệu chỉ trong 1 cú nhấp chuột.
  - Soạn câu hỏi không bao giờ lo lệch ma trận chuẩn Thông tư 02/2025/TT-BGDĐT và Nghị định 13/2023/NĐ-CP nhờ cơ chế phản hồi ma trận trực tiếp.

---

### 2. User Experience & Visual Design

#### A. Key User Flows

1. **Luồng Nhập Đề Đa Nguồn (`QuestionImportHubModal`)**:
   - Người dùng bấm nút **Nhập** trên thanh điều hướng hoặc ấn phím tắt `Ctrl+I`.
   - Cửa sổ `QuestionImportHubModal` hiển thị với 4 tab rõ ràng:
     - `EXCEL_TEXT`: Dán trực tiếp từ bảng tính Excel, TSV, CSV, JSON hoặc văn bản tự do kèm preview nhận diện tự động.
     - `AI_GENERATOR`: Chọn chủ đề, miền năng lực số và vòng thi để Agent Antigravity sinh hàng loạt 5–20 câu chuẩn cấu trúc.
     - `SCANNER`: Tải ảnh chụp đề thi hoặc tài liệu PDF để Gemini Vision bóc tách cấu trúc câu hỏi.
     - `DRIVE`: Kết nối Google Drive Picker để nạp văn bản và bảng tính đám mây trực tiếp.
   - Nhấn "Lưu vào ngân hàng" sẽ cập nhật kho đề tức thì và hiển thị thông báo kết quả.

2. **Luồng Xuất Bản & In Khảo Thí (`QuestionPublishExportHubModal`)**:
   - Người dùng bấm **Xuất & In** hoặc nhấn `Ctrl+P` / `Ctrl+E`.
   - Cửa sổ xuất bản mở ra với 2 chế độ:
     - `PRINT_A4`: Xem trước và in ấn A4 chuẩn đề thi chính thức kèm đáp án và ma trận (hỗ trợ chuyển đổi nhanh preset Đề học sinh, Đáp án giám khảo, Phiếu trắc nghiệm, Bảng ma trận).
     - `EXPORT_FILES`: Tùy biến xuất tệp JSON, CSV, Excel, TXT có mã hóa SHA-256.

3. **Luồng Soạn Thảo Đa Tab Thông Minh (`QuestionEditorModal`)**:
   - Mở khi bấm **Thêm Câu Hỏi** (`Ctrl+N`) hoặc nút **Sửa** trên thẻ/bảng câu hỏi.
   - Thanh tab 4 phần tinh gọn:
     - `Tab 1 - Nội dung`: Mã câu hỏi, Vòng thi (Khởi động, VCNV 7 hàng, Tăng tốc, Về đích, Vòng loại), hình thức (Trắc nghiệm 4 lựa chọn, Đúng/Sai 4 ý BGD, Trả lời ngắn), nội dung văn bản và đáp án đúng.
     - `Tab 2 - Ma trận BTI`: Chọn Miền năng lực số (1-6) và Mức độ nhận thức (Nhận biết, Thông hiểu, Vận dụng, Vận dụng cao).
     - *Thanh Live Matrix Deficit Ticker*: Cảnh báo trực quan nếu ô ma trận này đang thiếu hụt câu hỏi trong ngân hàng (`"Ô ma trận Miền 2 - Vận dụng đang thiếu 2 câu. Thêm câu này sẽ giúp cân bằng ma trận!"`).
     - `Tab 3 - Pháp lý & Lời giải`: Giải thích chi tiết và trích dẫn văn bản pháp quy (Nghị định 13/2023/NĐ-CP, Thông tư 02/2025/TT-BGDĐT...).
     - `Tab 4 - Đính kèm & Nhãn`: Quản lý hình ảnh VCNV, gắn thẻ Smart Tags, trạng thái duyệt.

#### B. Visual Identity & Theme
- **Bảng màu Cosmic Indigo**: Nền tối `#0D0420` / `#160A2A`, đường viền mờ `border-white/10`, điểm nhấn màu hoa anh đào `#F7CAC9` và hổ phách `#F59E0B`.
- **Kỷ luật giao diện**: Không dùng nhãn pill bo tròn (`rounded-full`) cho siêu dữ liệu tĩnh; chỉ dùng thẻ phân đoạn phẳng cho nút chọn tab tương tác (`rounded-[4px]`).
- **Typography**: Font sans tự nhiên cho văn bản tiếng Việt; `font-mono tabular-nums` cho mã câu, số điểm, thời gian, số lượng.

---

### 3. Key Product Decisions & Trade-Offs

- **Quyết định 1: Hợp nhất 4 modal nhập dữ liệu thành 1 Hub**:
  - *Lý do*: Giảm bớt 4 modal trôi nổi trên `QuestionBankDashboard.tsx`, chia sẻ chung quy trình hậu kiểm và lưu vào ngân hàng (`questionBankManager`).
  - *Đánh đổi*: Cần tích hợp xử lý trạng thái Google Drive Picker và Gemini Scanner trong tab con mà không gây xung đột z-index hay vòng lặp tải thư viện ngoài.
- **Quyết định 2: Hợp nhất Xuất file & In A4 thành 1 Hub**:
  - *Lý do*: Đều cùng thao tác trên tập câu hỏi đã lọc/chọn; người dùng in đề thường cũng có nhu cầu xuất tệp PDF/Word/JSON để lưu trữ.
  - *Đánh đổi*: Tối ưu lại bộ nhớ hiển thị khi xem trước nhiều trang A4 cùng lúc với cấu hình xuất dữ liệu.
- **Quyết định 3: Tái cấu trúc QuestionEditorModal sang tabbed layout**:
  - *Lý do*: Modal soạn thảo hiện tại quá dài khi cuộn, khiến việc biên soạn vòng 7 hàng VCNV hoặc kiểm tra pháp lý bị che khuất.
  - *Đánh đổi*: Cần duy trì tính hợp lệ của form (form validation) trên cả 4 tab trước khi cho phép bấm nút "Lưu câu hỏi".

---

### 4. Technical Architecture & Data Strategy

```
┌────────────────────────────────────────────────────────────────────────┐
│                        WorkspaceSidebar (8 Workspaces)                 │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
    ┌───────────────────────────────┴───────────────────────────────┐
    │                 QuestionBankDashboard.tsx                     │
    ├───────────────────────────────────────────────────────────────┤
    │  - Top Context Bar (Nhập, Xuất & In, Nghiệp Vụ, AutoPilot)     │
    │  - QuestionBankFilterBar                                      │
    │  - QuestionBankControlToolbar                                 │
    │  - Views: QuestionCompactTableView | DetailedCardGrid | Heatmap│
    └───────┬───────────────────────────────┬───────────────────────┘
            │                               │
            ▼                               ▼
┌───────────────────────────────┐ ┌───────────────────────────────────┐
│   QuestionImportHubModal      │ │  QuestionPublishExportHubModal    │
│  ┌─────────────────────────┐  │ │  ┌─────────────────────────────┐  │
│  │ Tab 1: Excel & Text Raw │  │ │  │ Tab 1: In Ấn A4 Khảo Thí     │  │
│  │ Tab 2: AI Batch Gen     │  │ │  │ Tab 2: Xuất Đa Tệp (JSON/PDF)│  │
│  │ Tab 3: Gemini OCR Scan  │  │ │  └─────────────────────────────┘  │
│  │ Tab 4: Google Drive     │  │ └───────────────────────────────────┘
│  └─────────────────────────┘  │
└───────────────────────────────┘
            │
            ▼
┌───────────────────────────────────────────────────────────────────────┐
│                      QuestionEditorModal (Tabbed)                     │
│  ┌───────────────┬───────────────┬─────────────────┬───────────────┐  │
│  │  1. Nội dung  │  2. Ma trận   │  3. Lời giải    │ 4. Tệp & Nhãn │  │
│  │ (Loại/Đ.án)   │ (Live Advisor)│ (Pháp quy BTI)  │ (VCNV media)  │  │
│  └───────────────┴───────────────┴─────────────────┴───────────────┘  │
└───────────────────────────────────────────────────────────────────────┘
```

#### Tiến Trình Thực Thi:
1. **Bước 1**: Xây dựng `QuestionImportHubModal.tsx` trên nền tảng `ResponsiveModal`, tích hợp cả 4 nguồn nhập liệu và thay thế các modal nhập riêng lẻ.
2. **Bước 2**: Xây dựng `QuestionPublishExportHubModal.tsx` hợp nhất chức năng in A4 chuẩn thi và xuất tệp dữ liệu.
3. **Bước 3**: Tái cấu trúc `QuestionEditorModal.tsx` sang kiến trúc 4 tab gọn gàng kèm thanh tự động kiểm tra ma trận thời gian thực.
4. **Bước 4**: Cập nhật các điểm gọi lệnh tại `QuestionBankDashboard.tsx`, menu đầu trang và phím tắt toàn cục.
5. **Bước 5**: Kiểm tra toàn diện hệ thống: kiểm tra kiểu TypeScript, kiểm lỗi lint và khởi động lại máy chủ phục vụ.
