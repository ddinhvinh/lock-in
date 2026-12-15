# Kiểm thử Lock In 1.0.0 trên Windows x64

Ngày 15/12/2026. Các buổi thử dùng hồ sơ riêng trên ổ D. Ba tệp đặc tả và nhật ký dùng thật được giữ nguyên.

| Hạng mục | Kết quả |
| --- | --- |
| Build | Vite, TypeScript strict, Tauri dev, release và NSIS x64 thành công. |
| Kiểm thử đơn vị | 15/15 qua Vitest. Có kiểm tra cả tệp dữ liệu hỏng và phiên bản dữ liệu mới hơn. |
| Khởi động | Đã chạy ứng dụng với tham số `--auto`. Lần đầu trong giờ nhắc hiện cửa sổ, lần tiếp theo im lặng ở khay. |
| Chọn việc | Đã lưu ba việc lặp lại, điền ba gợi ý, kéo thả đổi thứ tự, lưu bản nháp, thu xuống khay rồi mở lại. |
| Đồng hồ | Bản Windows chạy ba việc 1/1/1 phút. Việc đầu hết giờ khi ở khay, dồn sang mai. Bỏ qua nghỉ lần đầu, nghỉ tự chuyển sau một phút ở lần tiếp theo. |
| Tổng kết | Mỗi việc ghi 60.000 ms. Tổng 3 phút tập trung, 2/3 việc hoàn thành và một việc dở. Ghi chú còn sau khi mở lại. |
| Phục hồi | Làm hỏng bản dữ liệu thử. Ứng dụng báo đã khôi phục, giữ tệp lỗi riêng và đọc lại ghi chú từ bản sao lưu. |
| Trạng thái khác | Đã thử tạm dừng, tiếp tục, cộng 10 phút, kéo dài 15 phút, nghỉ cả tối, kết thúc sớm và vị trí cửa sổ nằm ngoài màn hình. |
| Chuyển ngày | Dùng hồ sơ thử có phiên đang dở từ ngày hôm trước, xác nhận phiên cũ được đóng và gợi ý cũ còn sau ngày nghỉ. |
| Tài nguyên | Khi ở khay, tiến trình ứng dụng dùng khoảng 29 MiB bộ nhớ thường trú trong lần đo ngắn. WebView2 đã đóng. |

## Cài đặt

- Bộ cài `Lock-In-1.0.0-x64-Setup.exe` dung lượng 1.975.833 byte. SHA-256 là `0573D5EF6967BA2AC55E7DEEC0F6D7601C4E51B2E932AA0D381CD20CE12C5E0C`.
- Bộ cài trả về mã 0. Windows ghi nhận phiên bản 1.0.0. Lối tắt Start trỏ tới `%LOCALAPPDATA%\Lock In\lock-in.exe`. Đối chiếu với bản release cho thấy chỉ khác ba byte đánh dấu kiểu gói NSIS do Tauri đặt khi đóng gói.
- Đã chạy bản cài bằng `--auto`. Cửa sổ Lock In hiển thị và phản hồi. Khóa Run của tài khoản Windows trỏ đến đúng bản cài với tham số `--auto`. Lần mở đầu tạo dữ liệu và bản sao lưu tại `%APPDATA%\LockIn`, không có công việc thử nghiệm.
- Khi sửa lỗi, đã xử lý hai nút bị tràn trong màn nghỉ, bổ sung kiểm tra kích thước, loại thư mục Cargo khỏi phần theo dõi của Vite và đóng WebView2 trước khi thoát. Lần chạy lại thành công.

## Giới hạn xác minh

Chưa đăng xuất hoặc khởi động lại máy. Tình huống ngủ 10 phút được thử bằng thời hạn trong quá khứ, không cho máy ngủ thật. Chưa đo sau 30 phút liên tục ở khay và chưa dùng thực tế ba tối liên tiếp. Không ghi số liệu giả lập vào nhật ký dùng thật. Bộ cài tự build chưa ký số.

## Ảnh từ WebView2 khi chạy thử

| Chào buổi tối | Soạn việc | Cài đặt |
| --- | --- | --- |
| ![Màn chào](screens/welcome.png) | ![Soạn ba việc](screens/plan.png) | ![Cài đặt](screens/settings.png) |

| Đồng hồ nhỏ | Chuyển việc | Tổng kết |
| --- | --- | --- |
| ![Đang làm](screens/focus.png) | ![Giờ nghỉ](screens/break.png) | ![Tổng kết](screens/summary.png) |
