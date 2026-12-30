# Project Rules — LaiberLab (AI or Behind 2026–2027)

## Bắt buộc kiểm thử toàn diện bằng đội Agents sau mỗi thay đổi

Sau khi hoàn thành bất kỳ tính năng mới, sửa lỗi, cập nhật bộ đề/UI hoặc triển khai nào trên dự án này:

1. **Build & Test logic:** Chạy `npm run build` (`tsc && vite build`) và script kiểm thử logic (phân bố câu hỏi, trùng ID, công thức chấm điểm, `analyzeQuestionMistake`, kiểm tra Firestore rules nếu có thay đổi).
2. **Huy động song song đội Agents kiểm toán độc lập** (UI Visual & Felt Puppet Design, Exam UX & Pedagogy, Registration/Auth/Admin UX, Performance & Accessibility).
3. **Kiểm thử trình duyệt thực tế (Desktop `1440×900` & Mobile `390×844`):** Xác nhận `0px` tràn ngang, ảnh tải đủ, `0` lỗi JS runtime mới, kiểm tra trực tiếp luồng chính (`Giới thiệu` → `Thi thử AI` → làm/nộp/Sổ lỗi → `Đăng ký` → `Footer`) và soi ảnh chụp thực tế.
4. **Chấm điểm & phân loại `P0` / `P1` / `P2`:** Báo cáo trung thực kèm vị trí `file:line`; tự vá lỗi `P0` phát hiện được trước khi bàn giao.

## Ràng buộc dự án cần giữ
- **Admin:** Chỉ `vuongnhatm@gmail.com` thấy tab `Quản trị`.
- **Riêng tư:** Không hiển thị SĐT Zalo/Email học sinh ở danh sách công khai.
- **Firestore dùng chung `ielts-e38b4`:** Tuyệt đối không ghi đè rule `/users/{userId}/{document=**}` của app `ielts`; chỉ tách các collection `laiberlab_*`.
- **Thương hiệu:** Phong cách Felt Puppet, logo xanh da trời chữ `L`, hotline hỗ trợ `0948403957`, linh vật `LAI`.
