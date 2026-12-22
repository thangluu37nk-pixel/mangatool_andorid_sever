# Google, Facebook và dữ liệu MangaTool 0.5.0

Luồng hiện tại theo yêu cầu mới nhất của người dùng.

1. Chưa đăng nhập, dữ liệu khách lưu trên thiết bị hoặc trình duyệt.
2. Đăng nhập Google/Facebook, app gửi Firebase ID token tới server Node.js để xác thực.
3. Nếu tài khoản đã có tệp dữ liệu, app tải tệp đó và dùng dữ liệu server. Dữ liệu khách không ghi đè tài khoản.
4. Nếu tài khoản chưa có tệp, app gửi dữ liệu khách để tạo tệp một lần. Server dùng SHA để tránh ghi đè khi hai máy cùng tạo. Bản khách đã nhập chỉ được xóa sau khi server xác nhận đã lưu.
5. Sau đăng nhập, thay đổi tự gửi lên server. Dữ liệu tài khoản đang mở giữ trong RAM, không tạo bản dữ liệu tài khoản riêng trong SharedPreferences/LocalStorage. Thông tin phiên đăng nhập do SDK và Keystore quản lý.
6. Đăng xuất chỉ hoàn tất khi các thay đổi đã gửi thành công. Bản khách riêng còn lại trên thiết bị được mở lại. Thay đổi tài khoản chưa gửi có thể mất nếu tiến trình bị đóng.

Không còn màn “Tài khoản và đồng bộ”, nút đồng bộ thủ công hoặc ô nhập GitHub token dành cho độc giả. Profile có hai nút Google/Facebook và Đăng xuất. Khi chưa cấu hình dịch vụ, app hiển thị lỗi rõ ràng, không giả lập đăng nhập thành công.

## Kiến trúc

| Thành phần | Vai trò |
| --- | --- |
| Android Kotlin | Credential Manager cho Google, Facebook SDK, Firebase Authentication |
| Web React/Next.js | Firebase Authentication với Google/Facebook |
| Server Next.js/Node.js | Firebase Admin kiểm tra ID token, chọn UID từ phiên đã xác thực, đọc/ghi JSON bằng GitHub Contents API |
| Repo riêng tư | Tệp `users/<Firebase UID>.json` cho dữ liệu cá nhân |
| Repo Pages công khai | Catalog `data/catalog.json` và trang quản trị nội dung công khai |

GitHub token của repo dữ liệu chỉ nằm trong cấu hình server. Không đưa token này vào APK, giao diện độc giả hoặc biến `NEXT_PUBLIC_*`. Google/Facebook dùng chung Firebase project để cùng một UID hoạt động trên web và Android. Không tự gộp hai tài khoản chỉ vì trùng tên hoặc email.

## Cấu hình một lần

Tạo Firebase project, đăng ký app Android với package `com.thangpht_lab.mangatool` và đăng ký web app. Trong Authentication, bật Google và Facebook. Thêm SHA-1/SHA-256 của chứng chỉ ký Android và tên miền web vào cấu hình được phép. Facebook cần App ID/Secret trong Firebase Console, cấu hình package/key hash Android và OAuth redirect URI dạng `https://<project>.firebaseapp.com/__/auth/handler` trong Meta.

Sao chép `web/.env.example` thành `web/.env.local` rồi điền thông tin trên máy. Không gửi secret trong chat và không commit `.env.local`.

| Biến | Lấy từ |
| --- | --- |
| `FIREBASE_PROJECT_ID`, `FIREBASE_AUTH_DOMAIN` | Firebase Project settings/web app |
| `FIREBASE_WEB_API_KEY`, `FIREBASE_WEB_APP_ID` | Cấu hình web app |
| `FIREBASE_ANDROID_API_KEY`, `FIREBASE_ANDROID_APP_ID` | Cấu hình Android, các trường `current_key` và `mobilesdk_app_id` trong google-services.json |
| `GOOGLE_WEB_CLIENT_ID` | OAuth client loại Web, cùng Firebase project |
| `FACEBOOK_APP_ID`, `FACEBOOK_CLIENT_TOKEN` | Meta App settings, client token công khai dùng cho Android SDK |
| `FIREBASE_ADMIN_SERVICE_ACCOUNT_JSON` | Service account JSON của Firebase, chỉ lưu phía server. Có thể bỏ nếu môi trường server đã có Application Default Credentials |
| `GITHUB_DATA_OWNER`, `GITHUB_DATA_REPO`, `GITHUB_DATA_BRANCH` | Repo dữ liệu riêng tư, khởi tạo README và nhánh mặc định |
| `GITHUB_DATA_TOKEN` | Fine-grained token chỉ cấp Contents đọc/ghi cho repo dữ liệu |

Google/Facebook không cần dùng Firebase Database. Firebase trong dự án này phục vụ xác thực. Repo dữ liệu cá nhân phải đặt Private. Trang Pages công khai vẫn dùng cho catalog.

## Chạy và cài thử

Web cần Node.js 24.12 trở lên theo yêu cầu SDK hiện tại.

```sh
npm --prefix web ci
npm --prefix web test
npm --prefix web run build:deploy
npm --prefix web run start:deploy
```

Bản Android debug mặc định trỏ tới server local qua ADB.

```sh
./android/gradlew -p android :app:testDebugUnitTest :app:assembleDebug
adb reverse tcp:3000 tcp:3000
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
adb shell am start -n com.thangpht_lab.mangatool/.MainActivity
```

Với server HTTPS đã triển khai, build thêm `-PmangatoolApiUrl=https://ten-mien-server` và không cần ADB reverse. GitHub Pages không chạy Node.js, nên API xác thực và dữ liệu cần một môi trường Node.js riêng.

## JSON và cập nhật

Tệp cá nhân giữ schemaVersion 1, userId là Firebase UID và data là các khóa hồ sơ, Tủ sách, chương đang đọc, thiết lập, bản thảo/bài viết/bình luận theo ID. File không chứa GitHub token hay Firebase ID token.

| API | Hành vi |
| --- | --- |
| `GET /api/v1/auth/config` | Chỉ cấu hình SDK công khai, không trả secret server |
| `GET /api/v1/me/data` | Đọc dữ liệu của UID đã xác thực |
| `POST /api/v1/me/data` | Tạo từ dữ liệu khách nếu chưa tồn tại, nếu đã có trả dữ liệu hiện tại |
| `PUT /api/v1/me/data` | Lưu theo SHA, trả 409 nếu có thay đổi đồng thời |

Hai máy sửa các khóa khác nhau được hợp nhất. Cùng sửa một khóa sẽ hiển thị hai phiên bản để chọn. File tối đa khoảng 900 KB. App không báo đã lưu trước khi server xác nhận. Tọa độ cuộn pixel và tệp nội dung offline của từng máy không đưa vào JSON cá nhân.

## Phạm vi kiểm thử

Unit test kiểm tra tạo tài khoản, tải tài khoản có sẵn, không ghi đè dữ liệu khi tạo đồng thời, tách UID, SHA cũ, yêu cầu xác thực và dữ liệu khách/tài khoản. Các ca này dùng phiên và GitHub API mô phỏng. Đăng nhập Google/Facebook thật cùng ghi GitHub thật còn cần cấu hình dự án và repo trên server. Chi tiết build/cài thiết bị được ghi trong mục 13 của báo cáo.

Tài liệu chính thức: [Google trên Android](https://firebase.google.com/docs/auth/android/google-signin), [Facebook trên Android](https://firebase.google.com/docs/auth/android/facebook-login), [kiểm tra ID token trên server](https://firebase.google.com/docs/auth/admin/verify-id-tokens).
