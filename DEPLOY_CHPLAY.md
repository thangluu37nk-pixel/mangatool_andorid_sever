# Deploy MangaTool và phát hành Google Play

Trạng thái ngày 22/12/2026: API đã triển khai trên Render Free tại https://mangatool-api-free.onrender.com. Web, ảnh, health check và API đọc truyện đã kiểm tra qua HTTPS. Android 0.7.0 mặc định dùng URL này. Chưa tạo bản phát hành có chữ ký upload key. Bản 0.7.0 dùng Google/Meta trực tiếp và repo dữ liệu riêng tư, không dùng Firebase. Trạng thái kiểm thử thật được ghi ở mục 17 của báo cáo.

## 1. Xuất bản mã nguồn

Backend đã xuất bản lên repo GitHub `thangluu37nk-pixel/mangatool_andorid_sever`, nhánh `deploy/render-free`. Render theo dõi thư mục `web` của nhánh này. Repo làm việc gốc giữ remote GitLab; thư mục quản trị Pages nằm riêng trong `server/mangatool_andorid_sever`. Website Pages không thay thế API Node.js.

Không đưa `.env.local`, service account JSON, keystore hoặc keystore.properties vào Git. Các đường dẫn cấu hình riêng tư đã được ignore trong dự án.

## 2. Tạo Web Service Node.js

Ví dụ dùng Render, chọn New → Web Service rồi kết nối repo chứa mã nguồn. Điền các giá trị sau.

| Trường | Giá trị |
| --- | --- |
| Root Directory | `web` |
| Runtime | Node |
| Environment → NODE_VERSION | `24.12.0` |
| Build Command | `npm ci && npm run build:deploy` |
| Start Command | `npm run start:deploy` |
| Health Check | `/api/v1/health` |

Các biến trong `web/.env.example` được nhập vào Environment của hosting. Dùng repo GitHub Private riêng cho dữ liệu cá nhân. GITHUB_DATA_TOKEN chỉ đặt trên server. Hướng dẫn Google/Meta và quyền repo trong [DONG_BO_GITHUB_JSON.md](DONG_BO_GITHUB_JSON.md).

Nếu hosting dùng Docker, dự án đã có `web/Dockerfile` và `.dockerignore`. Build context là thư mục `web/`. Chỉ truyền secret vào môi trường chạy container. Docker image không chép `.env.local`.

```sh
docker build -t mangatool-api ./web
docker run --rm -p 3000:3000 --env-file web/.env.local mangatool-api
```

URL thực tế của dịch vụ là https://mangatool-api-free.onrender.com. Chọn gói có tài nguyên và thời gian hoạt động phù hợp trước khi phát hành. Render Free tự ngủ khi không có truy cập, nên chỉ phù hợp giai đoạn thử.

## 3. Xác nhận server thật

Mở `<URL thật>/api/v1/health` và kiểm tra phản hồi. Endpoint này chỉ xác nhận tiến trình API, không thay thế kiểm thử đăng nhập hoặc nơi lưu dữ liệu.

Kiểm tra bằng tài khoản Google/Facebook thật, xác nhận tạo JSON trong repo riêng tư. Thử thêm thiết bị thứ hai để xác nhận dữ liệu server được khôi phục. Với tài khoản đã có dữ liệu, bản khách trên máy mới không được ghi đè dữ liệu đó.

## 4. Tạo upload key và cấu hình ký

Dùng Android Studio → Build → Generate Signed App Bundle / APK → Android App Bundle để tạo upload key. Bạn tự chọn mật khẩu và giữ keystore trên máy của bạn.

Sao chép `android/keystore.properties.example` thành `android/keystore.properties`. Điền đường dẫn keystore, alias và mật khẩu trong file local. Không gửi các mật khẩu này trong chat. Chữ ký upload key khác chữ ký debug đang cài trên Samsung.

## 5. Build Android App Bundle trỏ về server thật

```sh
bash ./android/gradlew -p android :app:bundleRelease \
  -PmangatoolApiUrl=https://mangatool-api-free.onrender.com
```

Đầu ra `android/app/build/outputs/bundle/release/app-release.aab`. Build release sẽ dừng nếu chưa cấu hình URL HTTPS hoặc upload key. APK debug chỉ dùng để kiểm thử.

## 6. Kiểm thử qua Google Play

Tạo ứng dụng trong Play Console, cấu hình Play App Signing rồi đưa AAB lên Internal testing. Lấy SHA của chứng chỉ App signing từ Play Console, bổ sung vào cấu hình Google Cloud OAuth và Facebook theo yêu cầu của nhà cung cấp. SHA của bản debug trước đó không thay thế SHA của bản cài từ Google Play.

Cài app bằng đường dẫn Internal testing, tắt server trên Mac, ngắt ADB và dùng 4G để kiểm tra đăng nhập, lưu, mở lại, chuyển máy và lỗi mạng. Chỉ phát hành sau khi luồng này hoạt động với server công khai.

## 7. Gửi xét duyệt

Hoàn thành tên, mô tả, ảnh, chính sách quyền riêng tư, thông tin dữ liệu người dùng và các yêu cầu hiện trong Play Console. Nếu tài khoản phải thực hiện kiểm thử trước khi có quyền Production, hoàn thành yêu cầu đó. Sau xét duyệt, app vẫn phụ thuộc vào hoạt động của server HTTPS, cấu hình đăng nhập và nơi lưu dữ liệu.

Nguồn: [Deploy Next.js trên Render](https://render.com/docs/deploy-nextjs-app), [giới hạn Render Free](https://render.com/docs/free), [tạo app trên Play Console](https://support.google.com/googleplay/android-developer/answer/9859152), [ký Android App Bundle](https://developer.android.com/studio/publish/app-signing).
