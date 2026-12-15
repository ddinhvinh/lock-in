# Lock In

Ứng dụng Windows giúp chọn tối đa ba việc cho buổi tối. Mọi dữ liệu nằm trên máy. Lock In không cần tài khoản hoặc kết nối mạng khi dùng.

**[Tải bộ cài Windows x64](https://github.com/ddinhvinh/lock-in/releases/latest)** · [Ảnh giao diện và kết quả kiểm thử](docs/KIEM-THU.md)

Trong mục **Assets**, tải tệp `Lock-In-1.0.0-x64-Setup.exe` rồi mở để cài cho tài khoản Windows hiện tại. Bản 1.0.0 chưa ký số. Bạn có thể đối chiếu mã SHA-256 trong [báo cáo kiểm thử](docs/KIEM-THU.md#cài-đặt).

| Chào buổi tối | Soạn ba việc | Đồng hồ tập trung |
| --- | --- | --- |
| ![Lời chào và thời lượng mặc định](docs/screens/welcome.png) | ![Chọn việc từ gợi ý](docs/screens/plan.png) | ![Đồng hồ đếm ngược](docs/screens/focus.png) |

## Dùng hằng ngày

1. Mở **Lock In** trong Start hoặc bấm biểu tượng ổ khóa ở khay hệ thống. Mặc định, ứng dụng nhắc một lần mỗi ngày từ 17 giờ theo giờ địa phương. Chọn **Tối nay nghỉ** để tắt nhắc đến ngày mai.
2. Bấm bánh răng để đổi giờ nhắc, đặt thời lượng, bật hoặc tắt chuông, cửa sổ nổi và tự chạy khi đăng nhập. Nhập mỗi việc lặp lại trên một dòng, rồi bấm **Lưu cài đặt**.
3. Bấm **Soạn việc tối nay**. Chọn một ô rồi bấm gợi ý hoặc tự gõ. Enter chuyển xuống ô kế tiếp. Có thể kéo thả hoặc dùng mũi tên lên xuống. Chỉ tên việc đổi chỗ, thời lượng giữ nguyên theo vị trí. Ô chính là bắt buộc. Mỗi khoảng thời gian được đặt từ 1 đến 600 phút.
4. **Bắt đầu buổi tối** mở đồng hồ nhỏ. Kéo thanh tiêu đề để di chuyển. Có thể tạm dừng, cộng 10 phút hoặc hoàn thành sớm. Bấm X để thu xuống khay. Đồng hồ vẫn chạy. Chọn **Thoát** từ menu chuột phải để thoát hẳn.
5. Khi hết giờ, chọn **Đã xong**, **Dồn sang mai** hoặc **Bỏ việc này**. Hết giờ nghỉ mà chưa chọn thì ứng dụng chờ bạn. Chọn kéo dài để quay lại việc trước thêm 15 phút. Khi không còn việc tiếp theo, ứng dụng mở tổng kết.
6. **Kết thúc buổi tối** dồn phần còn lại sang mai. Tại tổng kết, ghi một dòng cho ngày mai nếu muốn rồi bấm **Đóng**. Sau nửa đêm, việc còn dở tự chuyển vào gợi ý. Mở lại ứng dụng trong cùng ngày cho phép xem tổng kết và sửa ghi chú.

## Dữ liệu

- Bản cài đặt dùng `%APPDATA%\LockIn\data.json`. Bản phát triển dùng `%APPDATA%\LockIn-dev`. Dữ liệu thử nghiệm tự động nằm trong thư mục tạm riêng.
- Lưu theo ngày địa phương. Thời gian thực tính bằng mili giây, trừ các khoảng tạm dừng, giới hạn ở thời điểm hết giờ hoặc nửa đêm. Nếu máy ngủ, thời gian đến hạn vẫn được tính. Việc đổi múi giờ hay chỉnh đồng hồ hệ thống có thể ảnh hưởng đến kết quả.
- Ứng dụng ghi qua tệp tạm rồi thay thế tệp chính. `data.json.bak` giữ bản trước. Nếu tệp chính lỗi, ứng dụng giữ lại bản lỗi với đuôi `.corrupt` và khôi phục từ bản sao. Nếu cả hai đều lỗi, ứng dụng báo và giữ nguyên các tệp.
- Để tự sao lưu, thoát từ khay rồi sao chép thư mục dữ liệu. Dữ liệu được giữ khi gỡ ứng dụng.

## Build trên Windows x64

Cài Git, Node.js LTS, Rust stable MSVC, Visual Studio Build Tools với C++ và Windows SDK, cùng WebView2 Runtime. Nếu máy đã có bộ công cụ cục bộ ở `..\.build`, `scripts/tauri.mjs` sẽ tự nhận khi chạy lệnh npm.

```powershell
git clone https://github.com/ddinhvinh/lock-in.git
cd lock-in
npm ci
npm test
npm run build
npm run tauri dev
```

Thoát bản phát triển từ menu khay trước khi chạy bản chính. Để tạo bộ cài NSIS cho người dùng hiện tại, chạy `npm run tauri build`. Tệp xuất nằm trong `src-tauri\target\release\bundle\nsis`. Không cần cài Rust hay Node trên máy chỉ dùng ứng dụng.

## Kiểm thử

- `npm test` chạy các kiểm thử Vitest cho lịch nhắc, gợi ý, đồng hồ, tạm dừng, chuyển việc, nửa đêm và khôi phục tệp.
- Sau khi build bản release và thoát Lock In, `npm run test:native` chạy ứng dụng Windows thật trong hồ sơ thử riêng, dùng Playwright điều khiển WebView2. Kịch bản đầy đủ mất khoảng 5 phút, gồm ba việc một phút, một lần nghỉ tự động, mở lại từ khay, kiểm tra dữ liệu hỏng, chuyển ngày và khởi động nhiều lần. Không thay đổi giờ hệ thống.
- `scripts/chime.mjs` tạo tệp âm thanh từ hai nốt nhạc. Biểu tượng ứng dụng nằm trong `public/mark.svg`. Hình nền màn chào là `public/evening.svg`.
- Logic nghiệp vụ ở `src/state.ts`, `src/session.ts`, `src/timer.ts` và `src/suggest.ts`. Giao diện trong `src/screens`. `src/store.ts` kiểm tra dữ liệu và tuần tự hóa thao tác ghi. `src-tauri/src` xử lý tệp, đồng hồ đánh thức ở khay, cửa sổ, âm thanh và đăng ký khởi động.
