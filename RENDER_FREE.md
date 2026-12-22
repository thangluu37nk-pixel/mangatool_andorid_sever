# Triển khai MangaTool lên Render Free

## Dịch vụ đã triển khai ngày 22/12/2026

- URL: https://mangatool-api-free.onrender.com.
- Dashboard: https://dashboard.render.com/web/srv-dcku4ta9lscs73ahuns0.
- Repo: `thangluu37nk-pixel/mangatool_andorid_sever`, nhánh `deploy/render-free`, root `web`.
- Gói Free, Singapore, Node.js 24.12.0. Tự deploy khi commit thay đổi mã nguồn web.
- Deploy đầu tiên `023e6b6` thành công. Health, web, ảnh, danh mục 6 truyện, chi tiết và chương đều trả 200 qua HTTPS. API cá nhân không có phiên trả 401.
- Deploy đầu tiên 0.6.0 chưa có cấu hình đăng nhập. Trạng thái 0.7.0 xác thực Google/Meta trực tiếp được ghi ở mục 17 của báo cáo.
- Bản 0.7.0 đã deploy cùng cấu hình Google/Meta và repo dữ liệu riêng tư. Đã đăng nhập thật Google trên Android/web, Facebook trên web; Facebook Android và khôi phục cùng một tài khoản trên hai thiết bị chưa xác minh. Google đang Testing, Meta App chưa phát hành công khai.
- Bản 0.8.0 đã deploy tại commit `064c90b`: web đăng nhập → quản trị, phân quyền server, CRUD và hàng chờ duyệt dùng kho riêng tư. Demo đã đăng nhập thật trên Render; phiên độc giả bị từ chối quyền quản trị. [Hướng dẫn quản trị](ADMIN.md).

Android mặc định dùng URL Render trong `android/gradle.properties`. Bản debug local có thể ghi đè bằng `-PmangatoolApiUrl=`; khi đó cần server Mac và `adb reverse tcp:3000 tcp:3000`.

APK hiện tại `output/releases/MangaTool-0.8.0-Admin-debug.apk` đã build, qua 12/12 unit test; chưa cài trên Samsung vì ADB chưa có thiết bị. Bản 0.7.0 trước đó đã cài và đăng nhập Google trên máy thật, nhập dữ liệu khách vào repo riêng tư thành công. Chưa kiểm thử chuyển máy bằng cùng một tài khoản thật.

## Cấu hình đã chuẩn bị

`render.yaml` tạo đúng một Web Service gói Free tại Singapore, dùng Node.js 24.12.0. Không tạo database, ổ đĩa, cron job hay tài nguyên trả phí.

- Root Directory `web`.
- Build `npm ci && npm run build:deploy`.
- Start `npm run start:deploy`.
- Health check `/api/v1/health`.
- Tự deploy theo commit trên nhánh được kết nối.

File đã được đối chiếu với JSON Schema chính thức của Render. Blueprint không chứa mật khẩu hoặc token.

## Cách tạo dịch vụ

Đưa nhánh chứa toàn bộ mã nguồn, gồm `render.yaml` và `web/`, lên GitHub hoặc GitLab. Trong Render Dashboard chọn New → Blueprint, chọn đúng repo và nhánh đó, rồi xem kế hoạch. Chỉ tiếp tục khi dịch vụ `mangatool-api-free` hiển thị plan Free và không có tài nguyên trả phí.

Nếu tạo bằng New → Web Service, dùng các giá trị ở trên và chọn Instance Type Free. Dùng biến `NODE_VERSION=24.12.0`, `NODE_ENV=production` và `NEXT_TELEMETRY_DISABLED=1`.

Sau khi tạo thành công, Render cấp URL thực tế dạng `https://<ten-dich-vu>.onrender.com`. Không đoán hoặc đưa URL minh họa vào APK. Trước khi build app trỏ tới URL này cần kiểm tra URL đã hoạt động.

## Đăng nhập và lưu dữ liệu

Dịch vụ có thể phục vụ danh mục mẫu khi chưa điền thông tin đăng nhập. Google/Facebook và dữ liệu tài khoản cần cấu hình trong Environment trên Render theo `web/.env.example`:

- Google Web Client ID, cùng Google Cloud project với OAuth client Android có package/SHA của chứng chỉ ký phù hợp.
- Meta App ID, client token và Facebook App Secret. App Secret chỉ được backend sử dụng.
- Repo dữ liệu GitHub riêng tư và token Contents đọc/ghi của repo đó.

Không commit `.env.local`. Các giá trị bí mật chỉ được đưa vào Environment của dịch vụ. Dữ liệu tài khoản lưu bằng JSON trên repo riêng tư, không phụ thuộc ổ đĩa tạm của Render.

Luồng dữ liệu vẫn giữ yêu cầu hiện tại. Khách lưu trên thiết bị, tài khoản mới nhập dữ liệu khách một lần, tài khoản đã có tải dữ liệu server. Bản 0.7.0 dùng Google/Meta trực tiếp, không cần Firebase.

## Khi server ngủ

Render Free ngủ sau 15 phút không có truy cập và có thể mất khoảng một phút để khởi động lại. Android và web đã thêm chờ và thử lại các yêu cầu đọc trong tối đa 90 giây khi gặp lỗi mạng hoặc trang proxy đang khởi động. Lỗi cấu hình và hết phiên đăng nhập được trả về ngay.

Các yêu cầu ghi không tự gửi lặp khi mất phản hồi, vì server có thể đã lưu. Lượt đồng bộ sau đọc lại và đối chiếu dữ liệu trước khi ghi tiếp. Không có tiến trình gọi định kỳ để giữ Render thức khi không dùng app.

## Kiểm tra sau triển khai

1. Health check trả `status: ok` qua HTTPS. Đây chỉ là kiểm tra tiến trình server.
2. Trang web và ảnh danh mục tải được.
3. API cá nhân không có phiên trả 401.
4. Kiểm tra đăng nhập Google/Facebook thật, tạo tài khoản mới và mở tài khoản có sẵn bằng cấu hình đã điền.
5. Build Android với `-PmangatoolApiUrl=<URL Render thật>`, cài trên điện thoại và thử qua 4G khi đã ngắt ADB/Mac.

Render Free có hạn mức và cơ chế ngủ. Hướng dẫn đầy đủ tại [Render Free](https://render.com/docs/free) và [Blueprint](https://render.com/docs/blueprint-spec).
