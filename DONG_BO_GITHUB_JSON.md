# Google, Facebook và dữ liệu MangaTool 0.7.0

Bản 0.7.0 bỏ Firebase Authentication ở Android, web và backend. Android dùng Google Credential Manager và Facebook SDK. Web dùng Google Identity Services và Facebook JavaScript SDK. Node.js kiểm tra thông tin từ nhà cung cấp rồi tạo phiên MangaTool.

## Luồng dữ liệu

1. Chưa đăng nhập: dữ liệu khách lưu tại thiết bị/trình duyệt.
2. Đăng nhập: server xác thực bằng thư viện Google Auth chính thức hoặc kiểm tra token USER, App ID, hạn dùng và profile ID với Meta Graph API v26.0.
3. Tài khoản đã có: tải dữ liệu server, dữ liệu khách không ghi đè tài khoản.
4. Tài khoản mới: tạo JSON từ dữ liệu khách một lần bằng SHA để xử lý hai máy cùng tạo. Chỉ xóa dữ liệu khách đã nhập sau khi nhận xác nhận lưu.
5. Dữ liệu tài khoản đang mở giữ trong RAM và tự lưu lên server. Android chỉ giữ khóa phiên bằng Keystore; web dùng cookie HttpOnly, Secure trên HTTPS và SameSite=Lax. Không lưu bản dữ liệu tài khoản vào SharedPreferences/localStorage.
6. Đăng xuất chờ lưu các thay đổi và thu hồi phiên trên server; nếu lỗi mạng, app giữ phiên để có thể thử lại.

Dữ liệu chưa được server xác nhận có thể mất nếu tiến trình bị đóng. Không tự gộp Google và Facebook theo email: đây là hai danh tính riêng cho đến khi có tính năng liên kết tài khoản được xác thực đầy đủ. Đăng nhập cùng tài khoản và cùng nhà cung cấp trên máy khác sẽ dùng cùng ID.

## Lưu trữ

| Đường dẫn trong repo riêng tư | Nội dung |
| --- | --- |
| `users/<provider>_<ID-hash>.json` | Hồ sơ, tủ sách, tiến độ đọc, cài đặt, bản thảo và các dữ liệu cá nhân khác |
| `auth/sessions/<token-hash>.json` | Danh tính đã xác thực và thời điểm hết hạn của phiên |

Khóa phiên ngẫu nhiên có hạn dùng 30 ngày; repo chỉ giữ hash của khóa phiên. Phiên không phụ thuộc RAM hay ổ đĩa tạm của Render, vì vậy server khởi động lại vẫn nhận được phiên. Đăng xuất một thiết bị không thu hồi các phiên riêng của thiết bị khác. Khi hết hạn, cần đăng nhập lại.

Repo dữ liệu phải Private. GitHub token chỉ có Contents đọc/ghi và Metadata đọc trên repo dữ liệu, đặt trong Environment của Render. Token không được gửi xuống app/web. Token đang thiết lập có hạn đến 22/03/2027; thay token trên Render trước ngày này để tiếp tục lưu/đọc dữ liệu.

GitHub JSON phù hợp bản thử ít người dùng. Lưu tự động/polling và các yêu cầu xác thực dùng hạn mức GitHub API; cần database và cơ chế xóa dữ liệu phù hợp trước khi phát hành rộng. GitHub giữ lịch sử commit nên xóa file không tự xóa toàn bộ dữ liệu lịch sử.

## Cấu hình server

Điền các biến theo `web/.env.example`. File local `web/.env.local` được Git bỏ qua; không gửi secret vào chat.

| Biến | Nội dung |
| --- | --- |
| `APP_ORIGIN` | `https://mangatool-api-free.onrender.com` |
| `GOOGLE_WEB_CLIENT_ID` | OAuth Client ID loại Web, cùng Google Cloud project với client Android |
| `FACEBOOK_APP_ID` | ID ứng dụng Meta |
| `FACEBOOK_CLIENT_TOKEN` | Client token để khởi tạo Facebook SDK; không phải App Secret |
| `FACEBOOK_APP_SECRET` | Chỉ backend dùng để xác thực với Meta |
| `GITHUB_DATA_OWNER` | `thangluu37nk-pixel` |
| `GITHUB_DATA_REPO` | `mangatool-data` |
| `GITHUB_DATA_BRANCH` | `main` |
| `GITHUB_DATA_TOKEN` | Token giới hạn Contents đọc/ghi trên repo dữ liệu |

Không cần Firebase project, google-services.json hoặc service account Firebase. Google Web Client Secret không được dùng trong luồng nhận ID token hiện tại.

## Google và Meta

Google: tạo Web OAuth Client với JavaScript origin của website, tạo Android OAuth Client với package `com.thangpht_lab.mangatool` và SHA-1 của chứng chỉ ký APK. Bản từ Google Play cần thêm SHA của Play App Signing. Google đang ở Testing thì chỉ tài khoản được thêm trong Audience/Test users sử dụng được.

Meta: thêm nền tảng Android với package, activity `com.thangpht_lab.mangatool.MainActivity` và key hash; thêm Website với URL HTTPS. Bật JavaScript SDK và cho phép domain website. Chỉ yêu cầu `public_profile`. App chưa phát hành thì chỉ các tài khoản có vai trò phù hợp mới dùng được. Hoàn thành yêu cầu xác minh doanh nghiệp/xét duyệt mà Meta hiển thị trước khi mở cho người dùng bên ngoài.

## API

| API | Hành vi |
| --- | --- |
| `GET /api/v1/auth/config` | Cấu hình công khai và trạng thái nhà cung cấp; không trả secret |
| `POST /api/v1/auth/login` | Xác thực Google/Facebook; Android nhận bearer token, web nhận cookie HttpOnly |
| `GET /api/v1/auth/session` | Khôi phục danh tính của phiên hợp lệ |
| `POST /api/v1/auth/logout` | Thu hồi phiên hiện tại |
| `GET /api/v1/me/data` | Đọc dữ liệu của danh tính đã xác thực |
| `POST /api/v1/me/data` | Tạo dữ liệu khách nếu chưa có, nếu đã có trả dữ liệu server |
| `PUT /api/v1/me/data` | Lưu theo SHA; xung đột trả 409 |

Mọi đường dẫn dữ liệu được chọn từ danh tính server, không tin userId do client gửi. Web kiểm tra Origin và không lưu khóa phiên trong JavaScript/localStorage. Các yêu cầu ghi không tự gửi lặp khi mất phản hồi.

## Build và kiểm tra

```sh
npm --prefix web ci
npm --prefix web test
npm --prefix web run build:deploy
npm --prefix web run start:deploy
bash ./android/gradlew -p android :app:testDebugUnitTest :app:assembleDebug
```

Android mặc định dùng Render HTTPS theo `android/gradle.properties`. Bản debug local có thể ghi đè bằng `-PmangatoolApiUrl=` và dùng ADB reverse cổng 3000.

27/27 kiểm thử web/backend và 12/12 Android đã đạt khi chuẩn bị 0.7.0. Các ca nhà cung cấp trong unit test dùng thư viện/HTTP mô phỏng; không thay thế đăng nhập thật. Repo dữ liệu thực đã kiểm tra ghi/đọc/xóa bằng file probe, không dùng dữ liệu người dùng hoặc phiên giả trên production. Trạng thái deploy và kiểm thử thật được cập nhật trong báo cáo MangaToon.

Tài liệu: [Google Android](https://developer.android.com/identity/sign-in/credential-manager-siwg), [Google backend](https://developers.google.com/identity/sign-in/android/backend-auth), [Meta token verification](https://developers.facebook.com/docs/facebook-login/guides/%20access-tokens/debugging), [giới hạn Render Free](https://render.com/docs/free).
