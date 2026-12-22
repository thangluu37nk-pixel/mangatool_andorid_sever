# MangaTool

Ứng dụng Android Kotlin/Compose và web React/Next.js. Bản 0.7.0 có năm khu điều hướng, sáu tác phẩm mẫu cho truyện tranh, tiểu thuyết và truyện chat. Android có tìm kiếm/lọc, xếp hạng, reader với cài đặt, tải offline, theo dõi tác giả, lịch sử, bình luận, bài viết và tự lưu bản thảo. Web có danh mục/lọc, reader ba định dạng, Tủ sách, bài viết và trình soạn bản thảo.

Server Render Free đã triển khai ngày 22/12/2026 tại [MangaTool](https://mangatool-api-free.onrender.com). Health check, web, ảnh và API đọc truyện đã kiểm tra qua HTTPS. Bản 0.7.0 chuyển sang Google/Meta trực tiếp và repo riêng tư, không dùng Firebase. Trạng thái đăng nhập thật được ghi trong báo cáo.

[Báo cáo phân tích, kiểm thử và bảng đối chiếu chức năng](BAO_CAO_MANGATOON.md)

Đã thêm đăng nhập Google/Facebook bằng SDK trong Kotlin và web. Chưa đăng nhập thì lưu dữ liệu khách trên máy. Đăng nhập tài khoản mới sẽ đưa dữ liệu khách lên server, tài khoản đã có sẽ dùng dữ liệu server. Thay đổi tài khoản tự lưu qua Node.js vào JSON trên GitHub riêng tư. [Cấu hình và hướng dẫn chạy](DONG_BO_GITHUB_JSON.md).

Google/Facebook dùng Google Cloud OAuth và Meta App; Node.js xác thực trực tiếp và lưu phiên/dữ liệu vào repo riêng tư. Không có màn đồng bộ riêng hoặc yêu cầu độc giả nhập GitHub token. Trạng thái mới nhất nằm ở mục 17 của báo cáo. Tin nhắn nhóm, thanh toán/VIP, xuất bản công khai và audio/video còn cần triển khai.

## Web và API

Cần Node.js 24.12 trở lên. Chạy từ thư mục repo.

```bash
npm --prefix web ci
npm --prefix web test
npm --prefix web run build:deploy
npm --prefix web run start:deploy
```

| Đường dẫn | Nội dung |
| --- | --- |
| `/` | Danh mục và tìm kiếm trên web |
| `/api/v1/health` | Trạng thái server |
| `/api/v1/works?q=tram+mua` | Danh mục hoặc kết quả tìm kiếm |
| `/api/v1/works/tram-mua` | Chi tiết và danh sách chương |
| `/api/v1/works/tram-mua/chapters/ve-cuoi` | Nội dung chương và điều hướng |

## Build và test Android

Cần JDK 17, Android SDK 36 và biến `ANDROID_HOME` trỏ tới Android SDK. Cấu hình mặc định trong `android/gradle.properties` dùng server Render công khai. Gradle Wrapper và cấu hình Kotlin/Compose theo bộ công cụ đã dùng trong dự án PDF Android.

```bash
bash ./android/gradlew -p android :app:testDebugUnitTest :app:assembleDebug
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
adb shell am start -n com.thangpht_lab.mangatool/.MainActivity
```

Để đổi server, build với `-PmangatoolApiUrl=https://ten-mien-cua-ban`. Để test debug với server trên Mac, truyền `-PmangatoolApiUrl=` và chạy `adb reverse tcp:3000 tcp:3000`.

Danh mục Android ưu tiên `data/catalog.json` công khai của repo Pages, sau đó thử API Node.js. Khi mất cả hai nguồn, app dùng cache hoặc danh mục mẫu đóng gói trong APK. Dữ liệu tài khoản gọi API Node.js, server kiểm tra phiên MangaTool rồi đọc/ghi repo GitHub riêng tư.

## Đưa web và API lên mạng

[Triển khai Render Free bằng Blueprint](RENDER_FREE.md). Cấu hình tạo một Web Service Free, không có tài nguyên trả phí.

[Hướng dẫn deploy server HTTPS và phát hành AAB lên Google Play](DEPLOY_CHPLAY.md). Đã có Dockerfile và cấu hình ký bản release bằng upload key riêng. Build release yêu cầu URL API HTTPS và file keystore.properties trên máy.

Trang quản trị CRUD cho GitHub Pages nằm trong [server/mangatool_andorid_sever](server/mangatool_andorid_sever/README.md). Trang tĩnh này đọc/ghi catalog bằng GitHub Contents API. Dữ liệu cá nhân nằm trong repo riêng tư khác. [GitHub Pages phục vụ web tĩnh](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages).

Web độc giả và API trong `web/` dùng môi trường Next.js/Node.js. GitHub chạy [workflow build/test](.github/workflows/build.yml). [Triển khai Next.js](https://nextjs.org/docs/app/getting-started/deploying).

Render kết nối repo `thangluu37nk-pixel/mangatool_andorid_sever`, nhánh `deploy/render-free`, thư mục `web`, tự deploy khi mã nguồn web thay đổi. Lệnh build là `npm ci && npm run build:deploy`, lệnh start là `npm run start:deploy`.
