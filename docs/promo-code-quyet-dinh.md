# Quyết định Promo Code — Final

> Trạng thái: Final (bạn đã chấp nhận scope ngày 29/11/2026).
> Chấp nhận nguyên văn của bạn: "Đồng ý scope trên" (chat, 29/11/2026).
> Nguồn repo đã khảo sát: `backend/prisma/schema.prisma` (Order đã có `discountAmount`, chưa có model promo), `backend/src/modules` (chưa có module promo), `frontend/src/app/features/cart`, `features/checkout`, `admin/src/app/features` (12 module), `docs/quy-trinh-nghiep-vu.md`.

## 1. Mục tiêu (dự thảo)

- Shop tự tạo/quản lý mã giảm giá mà không cần sửa code.
- Khách nhập mã ở front-end và thấy ngay giá giảm trước khi đặt hàng.
- Backend là nguồn chốt giảm giá khi tạo đơn (không tin giá client), tương thích transaction tạo đơn hiện tại.

## 2. Non-goals (đã chốt theo Q5)

- Không cộng dồn nhiều mã: mỗi đơn 1 mã.
- Được cộng dồn với `salePrice` (không loại trừ hàng sale).
- Chỉ giảm tiền hàng, không freeship / tặng quà.

## 3. Quyết định đã chốt

- Q1 (đã chốt 29/11/2026 theo trả lời user): hỗ trợ cả 2 loại giảm — giảm % (có trần) và giảm tiền cố định. Trong module promo cho phép chọn product để áp dụng mức giảm % hay trần/tiền cố định.
- Q2 (đã chốt 29/11/2026 — chọn A): % chỉ tính trên dòng thuộc danh sách product của mã (trần trên tổng giảm của mã); tiền cố định trừ vào tổng đơn khi giỏ có ít nhất 1 product thuộc danh sách.
- Q3 (đã chốt 29/11/2026 — chọn A): module Promos trong admin; ADMIN toàn quyền, STAFF tạo/sửa/khóa (không xóa); mã nhiều lần, có tổng lượt + giới hạn mỗi user.
- Q4 (đã chốt 29/11/2026 — chọn A): nhập mã ở checkout, API preview hiện tiền giảm + tổng phải trả; khi tạo đơn backend tính lại từ DB và trừ thật vào `discountAmount`.
- Q5 (đã chốt 29/11/2026 — chọn A): mã hợp lệ khi còn hạn + còn tổng lượt + user chưa quá giới hạn + đạt đơn tối thiểu (tính sau `salePrice`); mỗi đơn 1 mã, được cộng với `salePrice`; hủy đơn hoàn 1 lượt.

## 4. Câu hỏi chưa chốt

- [ĐÃ CHỐT Q1] Loại mã: cả % có trần + tiền cố định, chọn product áp dụng. Còn mở: điều kiện đơn tối thiểu, thời hạn, giới hạn lượt dùng (chuyển sang Q5).
- [ĐÃ CHỐT Q2 29/11/2026 — chọn A] Phạm vi theo danh sách product: % chỉ tính trên dòng thuộc danh sách (trần trên tổng giảm của mã); tiền cố định trừ vào tổng đơn khi giỏ có ít nhất 1 product thuộc danh sách.
- [ĐÃ CHỐT Q3 29/11/2026 — chọn A] Module Promos trong admin; ADMIN toàn quyền, STAFF tạo/sửa/khóa (không xóa); mã nhiều lần, có tổng lượt + giới hạn mỗi user.
- [ĐÃ CHỐT Q4 29/11/2026 — chọn A] Nhập mã ở checkout, API preview hiện tiền giảm + tổng phải trả; khi tạo đơn backend tính lại từ DB và trừ thật vào `discountAmount`.
- [ĐÃ CHỐT Q5 29/11/2026 — chọn A] Mã hợp lệ khi còn hạn + còn tổng lượt + user chưa quá giới hạn + đạt đơn tối thiểu (tính sau `salePrice` trên hàng thuộc danh sách); mỗi đơn 1 mã, được cộng với `salePrice`; hủy đơn hoàn 1 lượt.
- [ĐÃ CHỐT Q6 29/11/2026 — bạn nhắn "Đồng ý scope trên"] Chấp nhận nguyên văn scope ở mục 6.

## 5. Rủi ro / ràng buộc (sơ bộ)

- `Order.discountAmount` đã tồn tại nhưng chưa rõ ai điền — promo phải điền đúng chỗ này.
- Giá checkout hiện lấy từ DB (`salePrice` nếu có) — promo phải tính sau bước này để tránh double-discount ngoài ý muốn.
- Đa ngôn ngữ EN/VI: mọi text promo mới cần key dịch, không hard-code.

## 6. Scope contract (đã chấp nhận — Q6)

- Ranh giới artifact: tài liệu quyết định này + (khi triển khai riêng) backend module promo (Prisma + API preview/apply trong transaction tạo đơn), admin module Promos, ô nhập mã + hiển thị giá giảm ở checkout storefront. Ngoài phạm vi: freeship/quà tặng, nhiều mã/đơn, báo cáo promo, sửa luồng đơn/thanh toán hiện tại.
- Done nghĩa là: tài liệu này được bạn chấp nhận chữ rõ ràng; code chỉ bắt đầu khi bạn yêu cầu riêng, mỗi giai đoạn duyệt riêng.
- Giai đoạn sau (spec/code/test) là đề xuất hoãn, duyệt tài liệu này không đồng nghĩa duyệt code.

## 7. Kiểm chứng + việc còn mở

- Kiểm chứng sau này (khi có code): nhập mã % và cố định ở checkout thấy giảm đúng; mã sai/hết hạn/hết lượt/đơn chưa tối thiểu bị từ chối; hủy đơn hoàn lượt và hoàn kho; EN/VI hiển thị đúng.
- Không còn câu hỏi mở. Mọi thay đổi phạm vi (freeship, nhiều mã/đơn, báo cáo) phải chốt bổ sung riêng.

## 8. Triển khai (29/11/2026, theo yêu cầu riêng của bạn)

- Backend: `backend/prisma/schema.prisma` (enum `PromoType`, model `Promo`/`PromoProduct`/`PromoUsage`, `Order.promoId`/`promoCode`); module mới `backend/src/modules/promos` (CRUD + `POST /promos/preview`); `OrdersService.create` nhận `promoCode`, trừ `discountAmount` trong transaction, ghi `PromoUsage`; hủy đơn xóa usage để hoàn lượt. Đăng ký `PromosModule` trong `app.module.ts`.
- Admin: module mới `admin/src/app/features/promos` (service + list + dialog chọn product), route `/promos`, thêm vào sidebar Sales.
- Storefront: `frontend` thêm `PromoService`, ô nhập mã + hiển thị giảm/phải trả ở checkout, gửi `promoCode` khi đặt đơn, hiện dòng giảm ở chi tiết đơn.
- Chưa chạy được ở máy này: PostgreSQL `localhost:5432` chưa mở nên chưa `migrate dev --name promo-code`; Prisma client đang bị tiến trình backend giữ nên `generate` báo EPERM. Khi DB mở: chạy migrate, restart backend để regenerate client + nạp code mới.
- Improve 29/11/2026 (theo yêu cầu): checkout hiện danh sách sản phẩm trong thẻ Summary; dialog promo dùng lịch (MatDatepicker) + ô giờ cho starts/ends; admin Orders hiện `promoCode` + tiền giảm, admin Order items thêm cột Promo (lấy từ đơn cha).
- Setting bật/tắt promo: `promo_enabled` trong module Settings sẵn có (ADMIN quản lý ở Settings, bật/tắt bằng toggle `active`). Tắt → checkout ẩn ô nhập mã; backend chặn cả preview lẫn tạo đơn có mã. Mặc định BẬT; DB cũ thiếu row sẽ tự tạo khi đọc lần đầu; seed thêm sẵn cho DB mới. Cờ public `GET /settings/public` cho storefront đọc.
