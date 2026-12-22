# Đăng ký MangaTool Android trong Firebase

Thông tin lấy trực tiếp từ chứng chỉ ký APK 0.5.0 đã cài trên Samsung.

Package name

```text
com.thangpht_lab.mangatool
```

Tên hiển thị gợi ý `MangaTool Android`.

SHA-1

```text
6A:F1:B2:4D:D1:AA:3F:87:BD:5F:D5:D8:DE:E2:D6:91:16:64:8C:B4
```

SHA-256

```text
4D:AD:99:3F:8A:E7:0E:90:FF:BC:E5:15:84:6E:67:44:F3:50:23:0D:4E:06:79:BC:2D:C8:1E:E5:72:8D:DF:4B
```

Trong Firebase Console, đăng ký Android app với package trên và thêm cả hai fingerprint. Vào Authentication, bật Google, chọn email hỗ trợ rồi lưu. Tải lại google-services.json sau khi bật Google để tệp có OAuth client ID.

Đặt tệp tải về tại `android/app/google-services.json`. Tệp này đã được loại khỏi Git. Các fingerprint này dành cho bản debug hiện tại. Khi phát hành bằng chứng chỉ khác, cần thêm fingerprint của bản phát hành.

Cấu hình web app, Facebook, Firebase Admin và repo JSON riêng tư được mô tả trong [DONG_BO_GITHUB_JSON.md](DONG_BO_GITHUB_JSON.md).
