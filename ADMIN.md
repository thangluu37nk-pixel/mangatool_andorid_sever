# MangaTool Console 0.8.0

Web tại https://mangatool-api-free.onrender.com dùng để quản trị ứng dụng Android. `/` là màn đăng nhập, `/admin` là bảng điều khiển. Các trang đọc truyện web cũ chuyển về đăng nhập. API đọc truyện vẫn phục vụ app.

Trang GitHub Pages cũ `https://thangluu37nk-pixel.github.io/mangatool_andorid_sever/` chuyển tới địa chỉ Render. File `index.html` ở nhánh `main` của repo GitHub giữ liên kết chuyển này; backend chạy từ `web/` của nhánh `deploy/render-free`.

## Đăng nhập

Tài khoản demo được tạo riêng theo yêu cầu, tên `demo.admin`. Mật khẩu ngẫu nhiên nằm trong `output/admin-demo-credentials.txt` trên máy chủ dự án, quyền file 0600 và bị loại khỏi Git. Server chỉ nhận hash scrypt trong `ADMIN_DEMO_PASSWORD_HASH`, cùng `ADMIN_DEMO_USERNAME`; không nhúng mật khẩu vào JavaScript hoặc APK.

Tạo lại hoặc đổi mật khẩu trên máy: `node web/scripts/create-demo-admin.mjs --rotate`. Sau đó cập nhật hai biến tương ứng trong Render Environment. Phiên có thể bị thu hồi bằng đăng xuất; để thu hồi toàn bộ phiên cũ của demo cần xóa các phiên mang định danh tài khoản demo trong repo dữ liệu. Bộ đếm giới hạn thử sai demo nằm trong RAM từng tiến trình, sẽ đặt lại khi Render khởi động; không dùng tài khoản demo cho nhiều người.

Google/Facebook chỉ vào quản trị khi có quyền `admin` hoặc `editor` được server xác nhận. Đăng nhập độc giả không tự cấp quyền admin. Có thể chỉ định email Google đã xác minh qua `ADMIN_GOOGLE_EMAILS` để khởi tạo quyền chủ. Email không được tin từ payload phía trình duyệt. Tài khoản Facebook được cấp quyền bằng cách sửa hồ sơ đã đăng nhập trong danh sách tài khoản.

## Các màn quản lý

| Màn | Thao tác |
| --- | --- |
| Tổng quan | Số tác phẩm xuất bản, hàng chờ duyệt, tài khoản đang hoạt động, báo cáo chưa xử lý; mở nhanh nội dung cần duyệt |
| Truyện & chương | Tìm kiếm, lọc, thêm/sửa tác phẩm; thêm/xóa/sắp xếp chương; tiểu thuyết, truyện tranh, truyện chat; nháp/chờ duyệt/xuất bản/từ chối/gỡ |
| Duyệt bài & bình luận | Tìm kiếm, lọc theo trạng thái hoặc loại, xem nội dung, sửa, duyệt hoặc từ chối kèm lý do; gỡ nội dung đã đăng |
| Tài khoản | Tìm tên/email/mã, sửa tên/quyền, khóa/mở khóa, xóa; thêm hồ sơ mời cho email Google |
| Thể loại | Thêm, sửa, xóa, bật/tắt thể loại dùng trong bộ lọc của app |
| Trang ứng dụng | Đổi tên, thứ tự, ẩn/hiện 5 tab có sẵn; giữ tab Cá nhân để còn truy cập đăng nhập/cài đặt |
| Banner | Thêm/sửa/xóa, chọn ảnh và truyện đã xuất bản; Android hiện dùng banner bật đầu tiên làm nội dung nổi bật |
| Thông báo | Thêm/sửa/xóa, ẩn/hiện thông báo trong màn Thông báo của app; chưa phải push notification |
| Báo cáo vi phạm | Tiếp nhận báo cáo từ app, ghi chú xử lý, đánh dấu đã xử lý/bỏ qua |
| Nhật ký | Xem/tìm 150 thao tác gần nhất; chỉ admin |

Admin quản lý toàn bộ. Editor biên tập nội dung, không quản lý tài khoản, trang ứng dụng và nhật ký. UI có bảng phân trang 15 mục và trạng thái đang tải/lỗi. Server kiểm tra quyền trên từng API. Mỗi lần lưu gửi revision GitHub; dữ liệu cũ trả 409, người quản trị tải lại để xem bản mới.

Thêm tài khoản là tạo **hồ sơ chờ liên kết với email Google**, không tạo tài khoản Google, không gửi email và không tự tạo mật khẩu cho người dùng khác. Đăng nhập đúng email đã xác minh mới nhận quyền đã cấp. Xóa tài khoản vô hiệu hóa ngay các phiên trên lần gọi API tiếp theo, ẩn nội dung do tài khoản viết và xóa file dữ liệu cá nhân hiện tại. Giữ định danh đã xóa để chặn tái đăng nhập. GitHub có lịch sử commit nên đây chưa phải quy trình xóa sạch dữ liệu khỏi lịch sử Git; cần quy trình lưu trữ/xóa phù hợp trước khi vận hành công khai.

## Luồng trên Android

- Chưa đăng nhập: tiến độ và bản thảo cá nhân vẫn lưu trên thiết bị. Bài cục bộ không tự công khai.
- Đăng nhập: dữ liệu cá nhân vẫn theo quy tắc tài khoản mới nhập khách một lần, tài khoản cũ dùng server.
- Cộng đồng: bài đã duyệt, bài của tôi, bản cục bộ; gửi bài/sửa gửi lại/rút bài, xem trạng thái và lý do từ chối. Mọi lần sửa bài đã duyệt đều đưa lại về chờ duyệt.
- Bản thảo: nút gửi tác phẩm duyệt đăng. Hiện luồng gửi từ bản thảo là tiểu thuyết một chương; quản trị có thể biên tập và bổ sung chương.
- Bình luận truyện/chương/bài viết gửi duyệt, chỉ bình luận được duyệt mới công khai. Ghi chú cá nhân cũ được giữ riêng.
- Báo cáo bài viết hoặc truyện gửi vào hàng quản trị.
- Danh mục/chương lấy từ `/api/v1/catalog`; cấu hình tab, thể loại, banner và thông báo từ `/api/v1/app/config`. Android tải lại khi trở về ứng dụng; màn Cộng đồng có nút tải lại.
- Ảnh bìa/trang truyện dùng ảnh mẫu hoặc URL HTTPS; tải ảnh công khai có giới hạn kích thước và cache. Tải offline sẽ tải cả ảnh có URL. Chưa có dịch vụ upload ảnh/video riêng.

## Dữ liệu

Nội dung quản trị ở `admin/state.json` trong repo GitHub riêng tư `mangatool-data`, cùng hệ thống lưu phiên và tài khoản hiện tại. Script `node --env-file=web/.env.local web/scripts/init-control.mjs` khởi tạo 6 tác phẩm và nhập danh sách 3 tài khoản đã có; giữ nguyên tài liệu cá nhân. Chạy lại khi đã có state thì không ghi đè. Tên chưa có trong dữ liệu cá nhân được hiển thị “Bạn đọc”; không suy đoán email.

Giới hạn hiện tại: tài liệu quản trị 850 KB, tối đa 1.000 mục mỗi loại, GitHub Contents API và revision cho toàn tài liệu. Đây là cấu hình thử nghiệm quy mô nhỏ. Tin nhắn nhóm, ví/thanh toán/VIP, push, media và xét duyệt Google/Meta công khai chưa được triển khai bởi thay đổi này.

APK: `output/releases/MangaTool-0.8.0-Admin-debug.apk`. Không chứa GitHub token, mật khẩu demo hoặc App Secret. Google/Meta còn ở môi trường thử theo báo cáo. Dùng bản build local đã đăng ký chứng chỉ nếu thử social login; artifact CI có chứng chỉ khác.
