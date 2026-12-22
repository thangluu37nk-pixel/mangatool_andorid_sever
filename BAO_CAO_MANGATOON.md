# Báo cáo phân tích MangaToon Android 3.39.05

## 1. Kết luận sản phẩm

MangaToon kết hợp ba định dạng đọc chính: truyện tranh ảnh, tiểu thuyết chữ và truyện chat. Trải nghiệm cốt lõi là **tìm truyện → xem tác phẩm → đọc chương → tiếp tục đúng chỗ**. Tủ sách, tải xuống và theo dõi giúp người đọc quay lại. Bình luận, cộng đồng, nhắn tin và công cụ sáng tác là các hệ thống mở rộng quanh vòng lặp này. Ứng dụng cũng có các luồng audio, video và nhiều cách cấp quyền đọc chương.

Đối với app mới, có thể triển khai trước một danh mục nội dung có quyền sử dụng, một trình đọc tranh cuộn dọc, tiến độ đọc và tủ sách. Thiết kế dữ liệu cho nhiều định dạng từ đầu rồi đưa truyện chữ, truyện chat và tính năng nền tảng vào các đợt sau.

Lần kiểm tra trên máy thật xác nhận bản đồ tĩnh bao quát các phân hệ chính nhưng thiếu cách người dùng đi tới chúng. Bản chạy tiếng Việt có năm tab đáy **Đề xuất · Phân Loại · Theo Dõi · TOON · Tôi**. Tìm kiếm mở từ thanh đầu trang, còn **Tủ sách** nằm trong tab **Tôi** và có lối vào từ **Lịch sử đọc**. Mục 7 ghi kết quả kiểm tra và những nhánh còn mở.

## 2. Mẫu và cách đọc bằng chứng

| Thuộc tính | Giá trị |
| --- | --- |
| Mẫu | `MangaToon-Comic-Manga_3.39.05_apkcube.apks` |
| SHA-256 của APKS | `57f0fec38ef415fede67ec35748e4979cb7dc9d25df9d24fb9dc82ed9965522a` |
| Package / phiên bản | `mobi.mangatoon.comics.aphone` / `3.39.05` / build `25755` |
| Android SDK | Tối thiểu 23, target và compile 36 |
| Thành phần | `base.apk` với 6 DEX cấp gốc, một split `arm64-v8a` và năm split mật độ màn hình |
| Điểm vào | `MTSplashActivity`, với màn chính `MTHomeActivity` |
| Phương pháp | REA 7.2.0 với JADX headless 0.8.0, đối chiếu bằng Android SDK `aapt2`, DEX, binding giao diện, chuỗi bản địa hóa, JSON đóng gói và mã dịch ngược được chọn |

REA ghi nhận **259 khai báo Activity** trong manifest. Một Activity có thể là màn điều hướng, vỏ cho nhiều fragment hoặc thành phần phụ trợ của SDK. Báo cáo nhóm theo **màn hình và công việc của người dùng**. JSON tiếng Việt phản ánh dữ liệu đi kèm bản phát hành. Màn hình xuất hiện thực tế còn tùy tài khoản, nội dung, quốc gia và cấu hình máy chủ.

**Phạm vi kiểm chứng.** Phân tích tĩnh thực hiện trên gói tệp do bạn cung cấp. Kiểm thử trên máy thật gồm phiên khách ở mục 7–10 và khảo sát sau khi người dùng đăng nhập ở mục 11. Hành vi bên máy chủ, biểu phí, tính năng sau đăng nhập và biến thể theo quốc gia chưa được xác minh đầy đủ. Mục 5 là thiết kế đề xuất cho app của bạn.

## 3. Bản đồ chức năng và màn hình

| Khu vực | Màn hình / chức năng nhận diện được | Bằng chứng chính |
| --- | --- | --- |
| Khởi động và điều hướng | Splash, màn chính, mở đích nội bộ từ liên kết | Manifest, `MTSplashActivity`, `MTHomeActivity` |
| Trang chủ và khám phá | Đề xuất, banner, lối tắt, kênh nội dung, thể loại, tag, bộ sưu tập, cập nhật mới, bảng xếp hạng | `ChannelActivity`, `GenreDetailActivity`, `ContentTagsActivity`, `ContentZoneActivity`, `HomeLatestUpdateMoreActivity`, `RankingActivity`, cache Trang chủ |
| Tìm kiếm | Ô truy vấn và gợi ý, kết quả tác phẩm/tác giả/tag, xem thêm, trạng thái rỗng có gợi ý xếp hạng, tìm riêng trong cộng đồng | `SearchActivity`, `SearchMoreActivity`, `SearchAutoCompleteItemBinding`, `ItemSearchAuthorBinding`, `LayoutSearchNoDataWithRankingBinding`, `CommunitySearchActivity` |
| Chi tiết tác phẩm | Bìa, tóm tắt, thông tin tác giả, tag, thông báo, nhân vật, chương gần đây, danh sách chương, đọc nhanh, theo dõi, bình luận và đánh giá | `ContentDetailActivity`, `CharacterListActivity`, `ActivityContentDetailBinding`, `DetailItemAboutAuthorBinding`, `ItemDetailLatestEpisodesBinding`, `LayoutEpisodesPageBinding`, `ScoreAndCommentActivity` |
| Đọc truyện tranh | Đọc ảnh, cuộn dọc hoặc lật ngang theo truyện, điều hướng chương, cài đặt, trạng thái lỗi tải ảnh | `CartoonReadActivity`, `LayoutCartoonReadSettingBinding`, `CartoonReaderItemPicHorizonBinding`, `CartoonReaderItemNextEpisodeBinding`, `LayoutErrorInCartoonReaderItemPicBinding` |
| Đọc tiểu thuyết | Hiển thị chữ và ảnh xen giữa, giao diện/chế độ đọc, chọn chương, chia sẻ hoặc phản hồi đoạn | `FictionReadActivity`, `FictionReaderItemImageBinding`, `FragmentFictionReadSettingBinding`, `FragmentFictionReadSelectEpisodeBinding`, `SegmentShareActivity`, `UserCorrectActivity`, bốn cấu hình giao diện đọc |
| Đọc truyện chat | Hiển thị hội thoại, hướng dẫn chạm, thao tác trong reader, xem ảnh riêng | `DialogNovelReaderActivity`, `LayoutDialognovelReaderClickGuideBinding`, `DialognovelReaderOperationItemBinding`, `DialogNovelImagePreviewActivity` |
| Phát nội dung | Màn phát sách nói, video và giao diện đọc trong WebView. Có thành phần đọc nổi | `AudibleBookPlayActivity`, `VideoPlayActivity`, `MediaNotificationActivity`, `ReaderWebViewActivity`, `FloatReaderActivity` |
| Tủ sách và offline | Truyện theo dõi, lịch sử, nội dung tải về, chọn chương tải, danh sách đã tải, quản lý bộ sưu tập cá nhân | `BookcaseActivity`, `FragmentHistoryBinding`, `CartoonListerFavoriteItemBinding`, `FragmentDownloadBinding`, `ContentDownloadActivity`, `EpisodeDownloadedActivity`, `BookListManagerActivity` |
| Bình luận và cộng đồng | Bình luận theo tác phẩm/chương/đoạn, điểm và đánh giá, bài viết, chủ đề, tìm/theo dõi chủ đề, người gợi ý | `CommentsOfEpisodeActivity`, `CommentsOfSegmentActivity`, `ScoreCommentListActivity`, `CommunityPublishActivityV2`, `PostDetailActivity`, `TopicHomeActivity`, `FollowTopicActivity` |
| Tin nhắn | Danh sách hội thoại, chat cá nhân/nhóm, thông báo hệ thống, bạn bè, cài đặt nhóm, quản lý thành viên | `IMConversationListActivity`, `IMConversationDetailActivity`, `SystemMessageActivity`, `FriendsListActivity`, `MessageGroupSettingActivity`, cache feeds |
| Tài khoản | Đăng nhập/đăng ký email, xác minh, quên hoặc đổi mật khẩu, hồ sơ, theo dõi người dùng, lựa chọn nội dung, thông báo và quyền riêng tư | `NewLoginActivity`, `OneTapActivity`, `EmailSignInActivity`, `EmailSignUpActivity`, `FindPassWordActivity`, `UserCenterActivity`, `ContentPreferencesActivity`, `SettingPrivacyActivity` |
| Kiếm tiền và thưởng | Mở khóa chương, ví xu/kim cương, phiếu đọc, thiết lập tự mua, nạp, VIP/Premium, điểm danh, trung tâm phúc lợi, đổi điểm | `FragmentUnlockBinding`, `UnlockBothBorrowItemBinding`, `AutoBuySettingActivity`, `GeneralPayActivity`, `VipCenterActivity`, `MyCoinsActivity`, `ReadingCouponRecordActivity`, `BenefitsCenterActivity`, `CheckInActivity` |
| Trung tâm tác giả | Giới thiệu, tác phẩm của tôi, tạo/sửa tác phẩm, biên tập chương chữ/truyện chat, nhân vật, bản thảo, dàn ý, kho ảnh, thu âm, số liệu và thu nhập | `ContributionIntroActivity`, `ContributionMyWorkActivity`, `ContributionWorkDetailActivity`, `ContributionEpisodeEditActivity`, `DialogNovelEditActivity`, `CharacterManageActivity`, `ContributionOutlineListActivity`, `IncomeRecordActivityV2` |

Trong bản đóng gói tiếng Việt, cache kênh có **7** mục, với **Đề xuất** được đánh dấu mặc định, bên cạnh Rhycap, Truyện Tranh, Cortis, Đam mỹ, Blue Lock và Lichaeng. Cache Trang chủ có **4** banner, **4** lối tắt (Truyện Tranh, Truyện Chat, Tiểu Thuyết, Điểm của tôi), và hai khối mang nhãn **Lịch sử đọc** và **Có thể bạn sẽ thích**. Cache thể loại chứa **9** nhóm. Cấu hình feed định nghĩa **Trò chuyện** và **Thông báo**. Menu tài khoản gồm Tủ sách, Gửi bản thảo, VIP, Nạp xu, Phiếu đọc truyện, Bình luận của tôi và các mục khác. Những nhóm này có thể thay đổi theo cấu hình của lần mở app.

## 4. Logic phía ứng dụng

### 4.1. Khám phá → chi tiết tác phẩm

- `MTHomeActivity` đăng ký thêm đích nội bộ `genre` và `library`. Lớp nền xử lý liên kết chuyển hướng và lưu thẻ hiện tại khi Android lưu trạng thái. Các tab kênh trong cache Đề xuất là một lớp điều hướng bên trong trang chính.
- Các JSON cache chia riêng danh sách kênh, banner, lối tắt, khối đề xuất, thể loại, feed và hồ sơ. Các mục định nghĩa đích điều hướng; đích quan sát được gồm chi tiết tác phẩm, kênh, danh sách lọc, bảng xếp hạng, Tủ sách và trang chiến dịch. Cấu trúc hỗ trợ đổi nội dung hoặc lối tắt theo ngôn ngữ/cấu hình.
- Khối đề xuất có kiểu hiển thị và danh sách mục. Mục truyện mẫu có mã tác phẩm, loại, tiêu đề, ảnh bìa, mô tả và đích mở. Bố cục có thể dựa vào kiểu khối. Dữ liệu gợi ý lúc chạy và cách cá nhân hóa chưa xác định.
- Trang chi tiết có thành phần thông tin, danh sách chương và thanh đọc nhanh. Chuỗi “Tiếp tục xem Chap.%d” cùng lịch sử đọc cho thấy ứng dụng hỗ trợ tiếp tục theo tiến độ. Gợi ý tự động hoàn thành khi tìm và ô tìm kiếm rỗng có giao diện riêng.
- Mã dịch ngược của `ContentDetailActivity.onCreate` đọc mã tác phẩm từ đích điều hướng rồi khởi tạo trạng thái chi tiết và danh sách chương riêng. `onResume` có nhánh nạp lại lịch sử khi điều kiện cho phép. Điều này giải thích cách nút đọc tiếp ở trang chi tiết có thể cập nhật sau khi quay về từ reader.

### 4.2. Đọc chương và tiếp tục

| Định dạng | Đơn vị nội dung | Logic quan sát từ APK |
| --- | --- | --- |
| Truyện tranh | Ảnh theo thứ tự trong chương | Có giao diện dọc/ngang, lựa chọn trái/phải và thông báo có truyện chỉ cho phép cuộn dọc. Có hàng ảnh lỗi, chuyển chương và vùng bình luận trong reader. |
| Tiểu thuyết | Chữ, tiêu đề, ảnh xen trong nội dung | Reader có theme cục bộ, bố cục chữ/ảnh, chọn chương, màn chọn chế độ/cài đặt và tương tác trên đoạn. |
| Truyện chat | Hội thoại và ảnh | Reader chuyên biệt có hướng dẫn chạm và xem ảnh. Công cụ tác giả có quản lý nhân vật. Hiệu ứng hiển thị từng đoạn và quy tắc tiếp tục cần kiểm tra khi chạy. |
| Audio / video | Nguồn media | Có màn phát riêng và thành phần thông báo media. Danh mục hỗ trợ và chế độ phát nền chưa được xác minh lúc chạy. |

Ứng dụng có chuỗi trạng thái chương bị xóa, chuyển qua chương tiếp theo hoặc trước đó, và khi toàn bộ chương biến mất. Điều này cho thấy reader có giao diện dự phòng cho deep link hoặc lịch sử trỏ tới chương cũ. Tủ sách và trang chủ đều có phần liên quan lịch sử. Chuỗi “Bấm để đồng bộ lịch sử” cho thấy có giao diện đồng bộ, với giao thức và cách xử lý xung đột chưa được xác minh.

Ba Activity đọc kế thừa cùng một lớp nền trong module `basereader`. `CartoonReadActivity` có nhánh cập nhật hướng màn hình và giữ màn hình sáng. `FictionReadActivity` giữ cờ hướng dẫn chế độ vuốt. `DialogNovelReaderActivity` thêm hoặc bỏ lớp giao diện mở khóa khi trạng thái chương thay đổi.

### 4.3. Quyền đọc, giao dịch và thưởng

- Reader có giao diện mở khóa, chi tiết quy tắc và lựa chọn mượn/mua. Chuỗi tiếng Việt đề cập mở bằng xu, phiếu/điểm, quảng cáo, hết lượt quảng cáo, thiếu xu và tự động mở khóa chương sau. Tùy tác phẩm hoặc chương, lựa chọn khả dụng có thể khác.
- Bản địa hóa mô tả phiếu đọc có thể cấp quyền tạm thời **72 giờ** và xu có thể mở khóa vĩnh viễn. Đây là mô tả một cơ chế trong APK. Thời hạn áp dụng cho từng cấp quyền cần xác nhận từ hệ thống vận hành.
- Có trung tâm xu/Premium/VIP, Google Play Billing trong manifest, và màn theo dõi phiếu. Xu, điểm, phiếu và kim cương có nhãn và lịch sử riêng. Nhiệm vụ, điểm danh, ưu đãi và quảng cáo thưởng là các luồng bổ trợ.

### 4.4. Tải xuống

APK có màn chọn chương và màn chương đã tải. Chuỗi trạng thái gồm đã chọn, đã thêm hàng đợi, chờ mạng/Wi‑Fi, đang tải, tạm dừng, thất bại, hoàn tất và đang xóa. Bản địa hóa cũng có thông báo từ chối vì bản quyền hoặc chương trả phí. Các chuỗi này chứng minh app có xử lý các tình huống tương ứng. Điều kiện tải cuối cùng có thể thay đổi theo tác phẩm, trạng thái quyền và cấu hình.

`ContentDownloadActivity` tính số chương và dung lượng lựa chọn, bỏ qua mục đã tải hoặc không hợp lệ khi chọn tất cả, rồi chuyển mục đã chọn sang tác vụ nền. `EpisodeDownloadedActivity` có thao tác tạm dừng, tiếp tục và xóa tác vụ, cùng đường mở chương trong chế độ đọc bản tải.

### 4.5. Tài khoản, tương tác và tác giả

- Có cửa vào tài khoản email, xác minh và khôi phục, cùng chuỗi liên quan tài khoản khách và đăng nhập xã hội. Một chuỗi cảnh báo việc chuyển vào tài khoản đã đăng ký có thể không mang tài sản số của khách sang; quy tắc hợp nhất dữ liệu chưa được xác minh.
- Bình luận gắn với các đối tượng khác nhau: tác phẩm, chương, đoạn hoặc bài cộng đồng. Chat cá nhân/nhóm và thông báo là hai phân hệ kề nhau trong cấu hình feed. Không thể xác định mức dùng của từng nhánh từ manifest.
- Luồng tác giả nhận diện được là mở trung tâm → tạo hoặc chọn tác phẩm → tạo/biên tập chương → giữ bản thảo hoặc gửi. Tài nguyên có chuỗi lưu tự động, mở lại bản nháp và ngưỡng chữ/ô thoại biến đổi cho từng kiểu. Truyện chat có quản lý nhân vật và ảnh. Có các khu riêng cho dàn ý, đóng góp, thông tin tác giả và báo cáo thu nhập. Quy trình duyệt phía máy chủ chưa được xác minh.

## 5. Phương án triển khai app tương tự

### 5.1. Điều hướng và phạm vi

MangaTool 0.2.0 dùng năm khu **Khám phá**, **Thể loại**, **Theo dõi**, **Cộng đồng** và **Cá nhân**. Thanh tìm kiếm và mục Tủ sách là các điểm vào phụ. Từ thẻ truyện, dùng chung trang chi tiết và chọn reader theo định dạng. Tạo hệ thống hình ảnh, màu sắc, typography, icon và bố cục riêng. Chạy bằng máy chủ, nội dung, tài khoản và tài nguyên của dự án.

```mermaid
flowchart TD
    Home["Khám phá"] --> Detail["Chi tiết tác phẩm"]
    Search["Tìm kiếm và lọc"] --> Detail
    Shelf["Tủ sách"] --> Detail
    Shelf --> |Tiếp tục| Access
    Detail --> |Chọn chương hoặc tiếp tục| Access{"Quyền đọc chương"}
    Access --> |Có quyền| Reader["Trình đọc theo định dạng"]
    Access --> |Cần cấp quyền| Unlock["Màn cấp quyền"]
    Unlock --> |Đã xác nhận| Reader
    Reader --> |Lưu vị trí| Shelf
    Reader --> |Đọc chương sau| Access
    Me["Tôi"] --> Shelf
```

| Giai đoạn | Hạng mục | Tiêu chí hoàn thành |
| --- | --- | --- |
| MVP | Danh mục truyện tranh, tìm kiếm theo tên/tác giả/tag, trang chi tiết, reader dọc, theo dõi và lịch sử cục bộ | Người dùng mở từ tìm kiếm, đọc, thoát và mở lại đúng chương/vị trí sau khi tắt app. Mạng lỗi có trạng thái thử lại theo ảnh. |
| Mở rộng đọc | Tài khoản và đồng bộ, tải offline, reader chữ/truyện chat, bình luận cơ bản | Tủ sách đồng bộ giữa thiết bị. Chương tải hoàn tất mở được khi mất mạng. Ba định dạng có model vị trí riêng. |
| Vận hành nội dung | CMS nhập truyện/chương và quản lý xuất bản, kiểm duyệt bình luận, thông báo chương mới | Biên tập viên xuất bản, hủy xuất bản và sửa phiên bản chương. Trạng thái chương được báo chính xác cho người đã lưu. |
| Thương mại và cộng đồng | Mở khóa và giao dịch, tác giả tự đăng, cộng đồng/nhắn tin nếu phù hợp với sản phẩm | Thao tác cấp quyền lặp lại dùng cùng kết quả. Có luồng báo cáo, ẩn/chặn và theo dõi tình trạng duyệt. |

### 5.2. Mô hình dữ liệu gợi ý

| Model | Trường cốt lõi |
| --- | --- |
| `Work` | `id`, `format`, `title`, `synopsis`, `cover`, `authorIds`, `tags`, `locale`, `publicationStatus` |
| `Chapter` | `id`, `workId`, `sortIndex`, `title`, `publishedAt`, `version`, `accessPolicy`, `downloadPolicy` |
| `ChapterContent` | Manifest theo phiên bản. Tranh là danh sách ảnh và kích thước, chữ là khối văn bản/ảnh, truyện chat là dòng hội thoại có nhân vật và thứ tự. |
| `ReadingProgress` | `workId`, `chapterId`, `chapterVersion`, `locator`, `updatedAt`. Vị trí dùng ID ảnh/khối/tin, với độ lệch tương đối khi cần. |
| `LibraryEntry` | `userId`, `workId`, `followedAt`, `lastReadAt`. Theo dõi và lịch sử có vòng đời độc lập. |
| `OfflineItem` | `chapterId`, `version`, `state`, `bytesDone`, `localRef`, `lastError` |
| `Entitlement` | `userId`, `chapterId`, `source`, `status`, `expiresAt` nếu có |
| `Comment` | `id`, `targetType`, `targetId`, `parentId`, `authorId`, `body`, `moderationState` |

### 5.3. Luồng xử lý và tình huống cần test

1. **Trang chủ.** Tải cấu hình theo locale. Hiển thị bộ nhớ đệm của lần thành công gần nhất nếu có rồi làm mới. Dùng kiểu module có sẵn và bỏ qua kiểu app chưa nhận diện. Kiểm thử khi đổi ngôn ngữ, không có cache và cấu hình không có mục.
2. **Chi tiết → reader.** Chọn chương đã lưu nếu nó còn khả dụng, nếu không hiển thị danh sách hoặc điểm bắt đầu phù hợp. Tạo reader theo định dạng, kiểm tra quyền trước khi tải nội dung và giữ vị trí khi điều hướng quay lại. Kiểm thử chương bị gỡ, chương đổi thứ tự, hồ sơ chưa có lịch sử, quay lại từ checkout.
3. **Hiệu năng ảnh.** Dự trữ chiều cao theo tỷ lệ ảnh để tránh nhảy trang. Nạp trước một cửa sổ nhỏ theo hướng cuộn, giới hạn bộ nhớ và phản hồi lỗi theo từng ảnh. Kiểm thử ảnh rất dài, mạng thay đổi đột ngột và mở chương có nhiều ảnh.
4. **Lưu tiến độ.** Ghi cục bộ khi vị trí thay đổi và khi rời reader. Đồng bộ sau khi có mạng. Dùng phiên bản nội dung để ánh xạ lại vị trí. Khi hai thiết bị cùng đọc, dùng quy tắc xung đột nhất quán và giữ hành vi đọc lại có chủ đích.
5. **Offline.** Hàng đợi chuyển qua `Queued → WaitingForNetwork → Downloading → Completed`, với nhánh `Paused` và `Failed`. Ghi tệp tạm rồi hoàn tất nguyên tử sau khi kiểm tra đủ dữ liệu. Xử lý hủy, thiếu dung lượng, tải lại sau khi đóng app và xóa chương tải dở.
6. **Quyền đọc.** Máy chủ là nguồn quyết định quyền. Nếu có giao dịch, dùng định danh thao tác để nút bấm lặp hoặc phản hồi chậm không cấp quyền và ghi nhận thanh toán hai lần. Sau khi xác nhận, trả quyền mới và mở lại đúng chương. Kiểm thử hết hạn, hủy giao dịch và nhấn lặp.
7. **Tác giả và kiểm duyệt.** Nếu mở cho người dùng tự đăng, lưu dự thảo cục bộ rồi đồng bộ, có trạng thái rõ cho bản nháp, chờ duyệt, cần sửa, đã xuất bản và đã gỡ. Giữ lịch sử chỉnh sửa và xử lý xung đột phiên bản.

## 6. Dấu vết để kiểm chứng

| Dấu vết trong gói | Giá trị kiểm chứng |
| --- | --- |
| `base.apk::AndroidManifest.xml` | Package, version, SDK, điểm vào, Activity và khai báo tích hợp Android |
| `base.apk::classes5.dex` | Tìm kiếm, nội dung chi tiết, Tủ sách, tải, tác giả, cộng đồng và binding liên quan |
| `base.apk::classes6.dex` | Reader truyện tranh/chữ/chat, thiết lập giao diện đọc, mở khóa, tin nhắn, media và binding liên quan |
| `assets/caches/api-channel-pages-vi.json`, `api-channel-genreCategories-vi.json` | Danh mục/kênh tiếng Việt, mục mặc định và nhóm lọc đi kèm bản phát hành |
| `assets/caches/api-homepage-{banners,icons,suggestions}-vi.json` | Cấu hình banner, lối tắt, khối đề xuất và đích điều hướng mẫu |
| `assets/caches/api-feeds-commonConfig-vi.json`, `api-v2-mangatoon-api-mine-menu-vi.json` | Hai loại tab feed và các mục tài khoản tiếng Việt |
| `assets/theme/fiction-reader-theme-0.json` đến `fiction-reader-theme-3.json` | Bốn cấu hình giao diện trình đọc chữ được đóng gói |
| `resources.arsc` (cấu hình `vi`) | Trạng thái tải, quyền đọc, lỗi, hướng đọc, quản lý chương và bản thảo |
| `split_config.arm64_v8a.apk::lib/arm64-v8a/` | ABI thực tế của split đã cung cấp |

Lệnh REA thành công là `rea inspect-android-package /đường/dẫn/base.apk --detail complete --json`. REA ghi mã bằng chứng `ev_ab2d5b92a44303422fb223bc7a7aab9e147145c556feab8ff036cc8d25572653`, cho `base.apk` có SHA-256 `c83961d111c6cc602754613d2d6857e9697c77203804562b67656875aae257e8`. Dùng JADX 1.5.7 đọc các lớp chọn lọc. Tên một số lớp và tài nguyên đã bị rút gọn, và một số phương thức không được công cụ khôi phục trọn vẹn. [REA](https://github.com/morluto/rea) · [JADX](https://github.com/skylot/jadx)

## 7. Đối chiếu trên máy thật

Kiểm tra ngày 21/12/2026 qua ADB trên Samsung `SM-A066B`, Android 16, giao diện tiếng Việt, ở phiên chưa đăng nhập. Máy cài MangaToon `3.39.05` build `25755` từ Google Play. SHA-256 của `base.apk` đã cài khớp với gói phân tích ở mục 6. Máy dùng hai split `arm64-v8a` và `xhdpi`. Các mục dưới đây dựa trên thao tác màn hình, dữ liệu giao diện và Activity ở tiền cảnh.

### 7.1. Điều hướng thực tế

| Điểm vào | Quan sát trên thiết bị |
| --- | --- |
| Mở app | Lần mở đã kiểm tra hiện quảng cáo toàn màn hình có nút **Bỏ qua**, rồi xuất hiện một hộp giới thiệu chiến dịch trên Trang chủ. Tần suất hiển thị chưa xác định. |
| **Đề xuất** | Thanh tìm kiếm và lối tắt xếp hạng ở trên. Có hàng kênh nội bộ như Đề xuất, Rhycap, Truyện Tranh, Cortis, bốn lối tắt và các khối danh sách theo chủ đề. Khối **Lịch sử đọc** xuất hiện sau khi mở chương mẫu. |
| **Phân Loại** | Mở màn có tiêu đề **Kênh**. Ba tab **Truyện Chat**, **Truyện tranh**, **Tiểu thuyết**. Có các hàng thể loại/tag, tùy chọn **Chỉ xem những truyện chưa đọc**, mục **Sắp xếp** và danh sách kết quả. |
| **Theo Dõi** | Có feed, đề xuất tác giả và các tab con như **Truyện chat** và **Tiểu thuyết**. Mục Theo Dõi ở thanh đáy khác với mục Theo dõi tác phẩm trong Tủ sách. |
| **TOON** | Khu cộng đồng có **Forum**, **Chủ đề**, **Trò chơi**, **Truyện Ngắn**. Forum có lối tắt Trung tâm sự kiện, Quảng trường sách, Chủ đề hot và Lịch sử. |
| **Tôi** | Có nút đăng nhập, điểm danh, xu/điểm/phiếu, phần xem nhanh Tủ sách và nhóm Gửi bản thảo. Tủ sách xem nhanh hiện **Lịch sử / Theo dõi / Tải xuống**. |
| **Tủ sách** | Màn riêng `BookcaseActivity` có **Lịch sử / Đã lưu / Tải xuống** và nút **Sửa**. Lịch sử có tùy chọn ẩn tác phẩm đã đọc hết, tên chương đọc gần nhất, số chương mới nhất và khu gợi ý liên quan. |

### 7.2. Các luồng đã kiểm tra

| Luồng | Kết quả |
| --- | --- |
| Tìm kiếm | Trước khi nhập có lịch sử, tìm kiếm nổi bật và thẻ hot. Tìm `Naruto` trả kết quả có các tab Toàn bộ, Truyện tranh, Tiểu thuyết và Truyện Chat. Từ khóa xuất hiện lại trong lịch sử sau khi quay về màn tìm. |
| Chi tiết tiểu thuyết | Thấy tác giả, độ hot, đánh giá, trạng thái, tag, mô tả có mở rộng, danh sách chương và thanh đáy **Đọc ngay** / **Lưu**. |
| Đọc tiểu thuyết và quay lại | Mở chương miễn phí vào `FictionReadActivity`. Reader có hướng dẫn vùng chạm, Chương, Thích, Bình luận, Cài đặt, Chế độ ban đêm và Chương sau. Khi quay lại chi tiết, nút đổi từ **Đọc ngay · Ch.1** sang **Đọc tiếp · Ch.1**, và mục này xuất hiện trong Lịch sử. Quan sát xác nhận lưu tiến độ ở cấp chương trong phiên khách. |
| Cài đặt trình đọc chữ | Có độ sáng, cỡ chữ, giãn dòng, lật dọc/ngang, màu nền, font và công tắc hiển thị bình luận theo đoạn. |
| Đọc truyện tranh | Từ Phân Loại mở chi tiết và chương miễn phí vào `CartoonReadActivity`. Ảnh chương đã tải lên màn hình. Chạm vùng giữa hiện Chương, Thích, Bình luận, Cài đặt, Chương sau và ô bình luận. Cài đặt có hướng màn hình, chất lượng ảnh HD/SD và Tự Chạy trong mẫu đã xem. |
| Đọc truyện chat | Từ Phân Loại mở chương miễn phí vào `DialogNovelReaderActivity`. Có hướng dẫn nhấn để đọc. Sau một lần chạm, một khối hội thoại mới xuất hiện bên dưới phần đang hiển thị. |
| Điểm vào tải xuống | Nút tải xuống trên chi tiết truyện tranh mẫu chuyển khách tới `NewLoginActivity`. Màn đó thấy lựa chọn Google, Facebook và ưu đãi phiếu cho người dùng mới. Việc đăng nhập và tải chương không được thực hiện. |

### 7.3. Kết luận về độ đầy đủ

Báo cáo đủ để tham chiếu các luồng khách và dựng vòng lặp đọc đầu tiên. Lần chạy này bổ sung thanh điều hướng, bộ lọc trong Phân Loại, khác biệt giữa feed Theo Dõi và Tủ sách, thao tác đọc cụ thể trên cả ba định dạng và yêu cầu đăng nhập khi vào tải xuống từ tác phẩm mẫu.

Những luồng còn cần xác minh từ tài khoản và thiết bị kiểm thử phù hợp gồm tải hoàn tất và mất mạng, lưu đúng vị trí trong chương qua lần khởi động mới, đồng bộ liên thiết bị, đăng bài và nhắn tin, nộp bản thảo, một giao dịch cấp quyền thật, cùng màn audio/video. Các chức năng này đã có dấu vết trong APK nhưng chưa có kết quả kiểm thử đầu cuối trong phiên này.

## 8. Đối chiếu triển khai MangaTool 0.2.0

Bảng này ghi trạng thái tại bản 0.2.0. Thay đổi về đồng bộ tài khoản và bản thảo web ở bản 0.3.0 nằm trong mục 12.

Bản 0.2.0 dựng lại các luồng tham khảo bằng nhận diện MangaTool riêng. Android dùng Kotlin/Compose, web dùng React/Next.js và API Node.js. Dữ liệu gồm sáu tác phẩm mẫu nguyên gốc với cả ba định dạng. Đây là phạm vi thực tế để nghiệm thu trước khi kết nối các dịch vụ vận hành.

| Nhóm chức năng của báo cáo | MangaTool Android | Web / máy chủ | Phần còn cần triển khai để đạt toàn bộ phạm vi |
| --- | --- | --- | --- |
| Trang chủ | Banner tác phẩm, kênh định dạng, lối tắt, đọc tiếp, danh sách nổi bật | Danh mục, banner, bộ lọc định dạng | Đề xuất cá nhân hóa và cấu hình chiến dịch từ CMS |
| Thể loại | Định dạng, tag, tình trạng, chỉ chưa đọc, ba cách sắp xếp | Bộ lọc tương ứng | Quản trị và dịch thuật danh mục |
| Tìm kiếm | Tên, tác giả, tag, bỏ dấu, lịch sử tìm, trạng thái rỗng | Tìm trên danh mục, lưu truy vấn trên trình duyệt | Phân trang và chỉ mục tìm kiếm trên dữ liệu lớn |
| Xếp hạng | Màn riêng, lọc định dạng, sắp theo lượt đọc mẫu | Sắp xếp trong màn thể loại | Tính lượt đọc và xếp hạng từ dữ liệu thực |
| Chi tiết | Bìa, tác giả, mô tả, tag, đánh giá cục bộ, lưu truyện, danh sách chương, chia sẻ | Trang chi tiết, lưu truyện, theo dõi tác giả | Đánh giá công khai, hồ sơ nhân vật và kiểm duyệt |
| Reader tranh | Ảnh chương, cuộn/lật ngang, trước/sau, mục lục, lưu vị trí | Hiển thị ảnh và điều hướng chương | Chất lượng ảnh HD/SD trên CDN và tài nguyên nhiều trang thực |
| Reader chữ | Cỡ chữ, giãn dòng, màu giấy, ban đêm, cuộn/lật ngang, giữ sáng | Cỡ chữ, ban đêm, lưu vị trí, trước/sau | Bình luận gắn với đoạn và chia sẻ đoạn |
| Reader chat | Hiển thị thêm mỗi lần nhấn, lưu số tin đã đọc, mục lục | Chạm để đọc thêm | Âm thanh/ảnh nhân vật trong hội thoại |
| Tủ sách | Lịch sử, đã lưu, ngoại tuyến | Lịch sử và đã lưu trên trình duyệt | Đồng bộ theo tài khoản và quản lý bộ sưu tập |
| Tải offline | Tải chương có tiến độ, thử lại sau lỗi, xóa bản tải, cache danh mục và nội dung | API nội dung mẫu. Ảnh minh họa Android đi kèm APK | Tải nền dài hạn, hàng đợi qua lần khởi động, chính sách bản quyền từ server |
| Theo dõi tác giả | Lưu theo dõi và lọc tác phẩm theo tác giả | Theo dõi trên trình duyệt | Feed cập nhật từ server, push notification |
| Cộng đồng/bình luận | Tạo bài theo chủ đề, xem, thích, bình luận, xóa bình luận của phiên cục bộ | Tạo bài theo chủ đề, thích, xóa bài trong trình duyệt | Đăng công khai, xác thực, kiểm duyệt, báo cáo/chặn, trả lời nhiều cấp |
| Hồ sơ/cài đặt | Tên hiển thị, số liệu kệ sách, giữ sáng, thông tin dữ liệu | Tên hiển thị trong trình duyệt | Email/Google/Facebook, xác minh, khôi phục tài khoản, quyền riêng tư theo tài khoản |
| Tác giả | Tạo/sửa/xóa bản thảo, tự lưu nội dung, đếm từ | Chưa có CMS tác giả | Xuất bản, quy trình duyệt, quản lý nhân vật, outline, thống kê/thu nhập |
| Tin nhắn | Chưa triển khai | Chưa triển khai | Backend hội thoại thời gian thực, nhóm, thông báo và quản trị thành viên |
| Thanh toán/VIP/thưởng | Chưa triển khai | Chưa triển khai | Google Play Billing, xác nhận giao dịch trên server, sổ ví, cấp quyền chương, quảng cáo thưởng và đối soát |
| Audio/video | Chưa triển khai | Chưa triển khai | Media có quyền sử dụng, trình phát, quyền truy cập và phát nền |

Hồ sơ, lượt thích, bình luận, bài cộng đồng, bản thảo và lịch sử trong phiên bản này lưu theo thiết bị hoặc trình duyệt. Các dữ liệu này chưa đồng bộ với nhau. Những dòng còn lại là công việc sản phẩm thực tế cần hoàn thành, và chưa được tính là đã có đầy đủ chức năng của MangaToon.

Ảnh sử dụng do công cụ ImageGen tích hợp tạo riêng, lưu tại `web/public/art/rain.png`, `web/public/art/stars.png` và sao chép vào `android/app/src/main/res/drawable-nodpi/`. Hai prompt tạo ảnh được lưu dưới đây để tái lập định hướng hình ảnh.

- `rain` dùng prompt “Create one beautiful vertical 2:3 book cover illustration for an original Vietnamese fantasy graphic novel called The Rain Station. No text or lettering. Original adult female train conductor with short dark hair holding a glowing brass pocket watch, three quarter portrait, midnight blue railway station, a luminous vintage train and rain behind her, dreamy refined modern manhwa editorial illustration with delicate linework, rich ink navy, warm amber light, muted lilac sky, premium bookshop aesthetic. Full bleed art, no typography, no logos.”
- `stars` dùng prompt “A vertical full-page original graphic novel artwork with THREE distinct horizontal sequential panels, no text, no word bubbles, no letters, not a cover. Panel 1 overhead view of an old brass telescope on a mossy island observatory with a young adult explorer in teal coat. Panel 2 medium portrait of same young adult woman with shoulder length silver black hair looking at a floating illuminated blue star map in her hands. Panel 3 wide cinematic shot a huge amber crescent moon rising over an ocean of clouds, tiny observatory on cliffs. Refined richly colored hand-painted manhwa art, ink navy and teal with warm gold highlights, detailed scenery and clean ink lines. Portrait 2:3 aspect ratio. Original story The Star Atlas.”

## 9. Kiểm tra bổ sung theo ảnh đăng nhập và GitHub Pages

Màn đăng nhập trong ảnh người dùng cung cấp có bốn lựa chọn **Google, Facebook, LINE và email**, kèm hỗ trợ lỗi đăng nhập, Chính sách bảo mật và Thỏa thuận dịch vụ. Phần thưởng hiển thị là 5 phiếu đọc dành cho người dùng mới. Cần kiểm thử riêng tài khoản mới, tài khoản cũ, liên kết email, hủy đăng nhập và lỗi nhà cung cấp trước khi nghiệm thu xác thực.

Trong lần khảo sát bổ sung, tab **Tôi** được cuộn đến cuối. Các mục đã thấy gồm điểm danh, Xu của tôi, Điểm của tôi, Phiếu, Tủ sách, Trở Thành Tác Giả, Sáng Tác Truyện Chat, Sáng Tác Tiểu Thuyết, Truyện ngắn, Tăng Hot Fandom, Chuyến Phiêu Lưu Rực Rỡ, DIY Avatar, Sticker của tôi, Search Manga, VIP, Toon Mall, Nạp xu, Phiếu đọc truyện của tôi, Thiệp chúc mừng, Khung avatar của tôi, Trò chơi, Danh hiệu fan, Bình luận của tôi, Level của tôi, Phản hồi ý kiến và Giới thiệu chúng tôi. Các mục chiến dịch có thể thay đổi theo máy chủ.

Màn **Cài đặt** đã mở thực tế có Dọn dẹp các tệp tạm thời, Quản lý thông báo, Chế độ ban đêm, Tùy chọn nội dung, Thiết lập tự động mua và Đa ngôn ngữ. Màn **Nạp xu** đã tải các gói xu và điểm tặng. Chưa thực hiện giao dịch. Các nhãn giá quan sát được có cách định dạng khác nhau nên cần xác nhận với Google Play khi triển khai thanh toán.

| Phần cần bổ sung vào checklist nghiệm thu | Tình trạng khảo sát | Phần triển khai cần có |
| --- | --- | --- |
| LINE, email và hỗ trợ đăng nhập | Ảnh người dùng và lớp passport trong APK | Cấu hình nhà cung cấp, phiên đăng nhập, liên kết/khôi phục |
| Điểm danh, nhiệm vụ, thưởng người dùng mới | Điểm vào trong Tôi và tài nguyên APK | Quy tắc thưởng, giới hạn ngày, sổ ghi nhận và chống nhận trùng trên backend |
| Xu, điểm, phiếu, VIP, Toon Mall | Menu thực tế, màn Nạp xu và lớp payment | Sản phẩm Play Billing, quyền đọc, lịch sử giao dịch và ví |
| DIY avatar, sticker, thiệp, khung, danh hiệu fan | Menu thực tế, một số đích dạng chiến dịch/H5 | Danh mục vật phẩm, chọn/trang bị, quyền sở hữu và tải tài nguyên |
| Cấp độ người dùng và bình luận của tôi | Menu thực tế và lớp userlevel/comment | Quy tắc cấp độ, lịch sử hoạt động và quản lý bình luận theo tài khoản |
| Trò chơi, tăng hot fandom và sự kiện | Menu thực tế và cache | Nội dung chiến dịch, định tuyến H5, điều kiện tham gia và lưu tiến độ |
| Tùy chọn nội dung, ngôn ngữ, thông báo, tự mua và cache | Màn Cài đặt thực tế | Lưu thiết lập theo tài khoản/thiết bị và áp dụng vào luồng đọc |
| Tin nhắn, nhóm, thu nhập, xuất bản và quản trị tác giả | Lớp/manifest có trong APK, một phần cần đăng nhập | Kiểm thử bằng tài khoản có quyền tương ứng trước khi kết luận hành vi đầy đủ |

Phạm vi kiểm thử bỏ qua quảng cáo mở app. Việc một mục xuất hiện trong menu hoặc APK chưa chứng minh toàn bộ nghiệp vụ phía sau đã được kiểm thử. Các nhánh phụ thuộc đăng nhập, quyền tác giả, thanh toán và cấu hình máy chủ vẫn cần xác minh để hoàn tất yêu cầu kiểm tra toàn bộ chức năng.

### GitHub Pages và CRUD

Mã quản trị nằm trong `server/mangatool_andorid_sever/`. Next.js/React được build bằng Node.js sang web tĩnh. Trang quản trị đọc tệp `data/catalog.json` và ghi commit qua GitHub Contents API khi bấm Lưu lên GitHub. Có CRUD tác phẩm và chương, tìm kiếm, kiểm tra cấu trúc, xuất JSON và xử lý xung đột SHA. Token chỉ giữ trong bộ nhớ tab. Dữ liệu trong repo công khai dùng cho nội dung truyện công khai. Dữ liệu tài khoản và giao dịch riêng tư cần một backend có xác thực.

Android đã thêm đường đọc catalog công khai từ repo `thangluu37nk-pixel/mangatool_andorid_sever`, giữ cache và tính điều hướng chương theo thứ tự dữ liệu hiện tại. Mã đọc API local vẫn phục vụ bản phát triển khi catalog trên GitHub chưa được xuất bản. Kết quả kiểm thử gồm build static thành công, ba kiểm thử thư viện GitHub API và kiểm thử CRUD trên trình duyệt với API giả lập. Chưa kiểm thử ghi thật lên GitHub vì phiên làm việc chưa có xác thực GitHub cho repo này.

## 10. Nghiệm thu trong phạm vi phiên khách

Người dùng chọn tiếp tục khảo sát phiên khách và ghi rõ phần chưa xác minh. Bằng chứng cho mục này lấy từ các lần quan sát trước khi đăng nhập trên cùng bản 3.39.05. Khi bắt đầu lượt kiểm tra bổ sung, thiết bị đã hiển thị hồ sơ đăng nhập, nên lượt thao tác đó được dừng. Trạng thái sau đăng nhập cần một đợt kiểm thử riêng khi có yêu cầu tương ứng.

### 10.1. Mức độ bằng chứng

- **Đã mở/quan sát** nghĩa là màn hình hoặc thao tác đã xuất hiện trong phiên khách. Mức này chỉ xác nhận hành vi nêu trong dòng tương ứng.
- **Dẫn tới đăng nhập** nghĩa là có kết quả điều hướng tới màn đăng nhập trong tình huống mẫu đã kiểm tra.
- **Có điểm vào** nghĩa là đã thấy mục menu hoặc nút. Nghiệp vụ sau khi mở vẫn cần kiểm thử.
- **Dấu vết APK** nghĩa là lớp, manifest hoặc tài nguyên của bản phát hành chứa chức năng. Điều kiện mở và kết quả lúc chạy còn chưa xác minh.

| Nhóm / chức năng | Bằng chứng trong phạm vi khách | Phần còn chưa xác minh |
| --- | --- | --- |
| Năm tab chính | Đã mở Đề xuất, Phân Loại, Theo Dõi, TOON và Tôi | Biến thể tab theo vùng, tài khoản và thử nghiệm máy chủ |
| Kênh và lối tắt Trang chủ | Đã thấy hàng kênh, thẻ truyện và lối tắt ba định dạng | Cá nhân hóa, lịch làm mới, chiến dịch theo thời gian |
| Phân loại | Đã mở Kênh với Truyện Chat, Truyện tranh và Tiểu thuyết, các tag, chỉ chưa đọc và Sắp xếp | Tổ hợp bộ lọc trên dữ liệu lớn, phân trang và đồng bộ trạng thái đọc |
| Tìm kiếm | Đã nhập truy vấn và thấy kết quả, lịch sử tìm, thẻ hot, các tab kết quả | Xếp hạng kết quả, tìm theo hồ sơ riêng và hạn mức |
| Chi tiết truyện | Đã xem bìa, tác giả, độ hot, đánh giá, trạng thái, tag, giới thiệu, danh sách chương và nút Lưu | Lưu theo tài khoản, gửi đánh giá, dữ liệu nhân vật trên mọi loại truyện |
| Trình đọc tranh | Đã mở chương ảnh, menu thao tác và cài đặt hướng màn hình/HD–SD/Tự Chạy | Hiệu lực từng lựa chọn trên mọi truyện, đọc tới chương khóa và khôi phục sau lỗi ảnh |
| Trình đọc chữ | Đã mở nội dung, hướng dẫn chạm, cài đặt cỡ chữ, giãn dòng, màu, font, hướng đọc và bình luận theo đoạn | Vị trí chính xác sau khi khởi động lại, thay phiên bản chương và đồng bộ |
| Trình đọc chat | Đã mở chương và thấy thêm khối hội thoại sau khi nhấn | Voice, ảnh nhân vật, hiệu ứng, phát tự động và khôi phục vị trí qua lần mở app mới |
| Đọc tiếp và lịch sử | Trong phiên khách, nút đổi Đọc ngay thành Đọc tiếp sau khi đọc; truyện xuất hiện trong lịch sử | Hợp nhất lịch sử khi đăng nhập, xung đột nhiều thiết bị |
| Tủ sách | Đã mở các tab Lịch sử, Đã lưu, Tải xuống, nút Sửa, tùy chọn ẩn truyện đã đọc hết | Chỉnh sửa/xóa nhiều mục, bộ sưu tập cá nhân, nội dung đồng bộ |
| Tải chương | Điểm tải của truyện tranh mẫu dẫn tới đăng nhập | Chọn chương, hàng đợi, tiếp tục nền, tạm dừng, lỗi mạng, dung lượng và hoàn tất tải trong MangaToon |
| Feed Theo Dõi | Đã xem feed có tác giả đề xuất và tab truyện chat/tiểu thuyết | Theo dõi thực tế, cập nhật theo tài khoản và push |
| Cộng đồng TOON | Đã thấy Forum, Chủ đề, Trò chơi, Truyện Ngắn và các lối tắt | Đăng/sửa/xóa bài, theo dõi chủ đề, kiểm duyệt, báo cáo và chặn |
| Bình luận | Đã thấy nút bình luận trong reader và điểm vào Bình luận của tôi | Gửi, sửa, xóa, trả lời nhiều cấp, đính kèm và báo cáo |
| Tài khoản Google/Facebook/LINE/email | Màn đăng nhập có hai nút có nhãn Google/Facebook, hai biểu tượng LINE/email và các liên kết hỗ trợ/pháp lý | Xác thực, hủy, khôi phục, xác minh email, liên kết tài khoản và di chuyển dữ liệu khách |
| Ưu đãi người dùng mới | Đã thấy nội dung giới thiệu 5 phiếu đọc trên màn đăng nhập | Điều kiện đủ, thời điểm cấp, hết hạn và xử lý nhận trùng |
| Điểm danh và nhiệm vụ | Có điểm vào Điểm danh, Điểm của tôi và lớp CheckIn/BenefitsCenter trong APK | Nhận thưởng, chuỗi ngày, giới hạn, đổi điểm và sổ ghi nhận |
| Xu, điểm và phiếu | Có ba điểm vào trên Tôi, với giá trị chưa đăng nhập hiển thị dấu gạch | Số dư thực, lịch sử, hết hạn, tiêu thụ, hoàn lại và hợp nhất khách |
| Nạp xu | Đã mở màn Nạp xu, thấy danh sách gói, điểm tặng và hỗ trợ | Checkout Google Play, xác nhận receipt, giao dịch chậm/lặp, hoàn tiền |
| VIP / Premium | Có mục VIP và các lớp VipCenter/Premium trong APK | Quyền lợi, thuê bao, gia hạn, hủy và khôi phục giao dịch |
| Mở khóa chương | APK có giao diện mua/mượn, phiếu/điểm, tự mua và lỗi thiếu xu | Quyền tạm thời/vĩnh viễn của từng loại nội dung, ưu tiên phương thức và tính phí thực tế |
| Quảng cáo thưởng trong luồng đọc | Có tài nguyên về xem video mở chương/nhận phiếu và hết lượt | Hiển thị thực tế, điều kiện nhận thưởng, lỗi và chống nhận lặp |
| Toon Mall | Có điểm vào trong Tôi | Danh mục, đổi vật phẩm, sở hữu và hoàn tác giao dịch |
| DIY avatar và khung avatar | Có các điểm vào DIY Avatar, Khung avatar của tôi; APK có lớp avatar | Chọn ảnh, cắt ảnh, mua/trang bị, lưu và hiển thị liên thiết bị |
| Sticker và thiệp chúc mừng | Có các điểm vào trong Tôi | Chọn, tạo/gửi, mua, quyền sở hữu và sử dụng trong chat |
| Danh hiệu fan và cấp độ | Có Danh hiệu fan, Level của tôi và lớp tương ứng trong APK | Quy tắc tích lũy, bảng xếp hạng, trang bị và lịch sử thưởng |
| Sự kiện, tăng hot fandom và trò chơi | Có các mục chiến dịch và Trò chơi trên Tôi/TOON | Điều kiện tham gia, nội dung H5, kết quả, giải thưởng và tiến độ |
| Tác giả / gửi bản thảo | Có bốn lối vào tác giả, truyện chat, tiểu thuyết và truyện ngắn | Đăng ký tác giả, tạo/biên tập/xuất bản, trạng thái duyệt và quyền nội dung |
| Dàn ý, nhân vật, kho ảnh, thu âm, phòng viết | Có các lớp contribution và tài nguyên APK | Màn hình thực tế, auto-save, nhập liệu, upload, cộng tác và trạng thái lỗi |
| Số liệu tác giả và thu nhập | Có lớp hiệu suất/thống kê/IncomeRecord trong APK | Quyền truy cập, công thức số liệu, rút tiền, lịch sử và đối soát |
| Chat cá nhân và nhóm | Có 28 Activity thuộc phân hệ IM trong APK | Tạo hội thoại, gửi/nhận, nhóm, quản trị viên, khôi phục và thông báo |
| Audio/video và đọc nổi | Có Activity media/FloatReader trong APK | Danh mục khả dụng, quyền phát, điều khiển nền, gián đoạn và trạng thái offline |
| Cài đặt | Đã mở dọn cache, quản lý thông báo, ban đêm, tùy chọn nội dung, tự mua, đa ngôn ngữ | Tác dụng của từng thay đổi và lưu/đồng bộ cấu hình |
| Riêng tư và an toàn tài khoản | Có SettingPrivacy, AccountSafe, Verification và các lớp passport | Chặn/bỏ chặn, danh sách quyền, đổi email/mật khẩu, xác minh và xóa tài khoản nếu máy chủ cung cấp |
| Phản hồi và giới thiệu | Có các điểm vào cuối menu Tôi | Gửi phản hồi, tệp đính kèm, phản hồi hỗ trợ và biểu mẫu web |
| Chia sẻ và mời bạn | APK có luồng chia sẻ/mời và giao diện chia sẻ ở chi tiết | Deep link cài mới/cài sẵn, mã mời, điều kiện và ghi nhận thưởng |

Quảng cáo mở app nằm ngoài danh sách nghiệm thu theo yêu cầu người dùng. Quảng cáo thưởng dùng để mở chương hoặc nhận vật phẩm vẫn là một nhánh chức năng cần xác minh.

### 10.2. Dấu vết đối chiếu

Các tệp giao diện đã thu thập theo phiên khách gồm `actual-me`, `actual-follow`, `actual-toon`, `genre`, `search`, `search-results`, `shelf`, `comic-detail`, `comic-menu`, `comic-settings`, `fiction-settings`, `fiction-after-settings`, `chat-reader`, `chat-tap` và `download-entry`. Mỗi tệp ghi Activity ở tiền cảnh và nhãn giao diện. `mine-scroll-1`, `mine-scroll-2`, `final-settings`, `four-signin` và `login-four` bổ sung menu Tôi, cài đặt, đăng nhập và nạp xu. Tên tệp là nhãn thu thập, Activity và nội dung trong tệp là căn cứ xác định màn hình.

Mục 8 tiếp tục là bảng trạng thái **triển khai MangaTool**, còn mục này ghi trạng thái **khảo sát MangaToon**. Các hàng chưa xác minh cần giữ trong kế hoạch nghiệm thu, kể cả khi màn hình tương ứng đã được dựng trong MangaTool. Phạm vi phiên khách hiện cho phép xác nhận luồng khám phá và đọc chương miễn phí cơ bản. Phần xác thực, tài khoản và giao dịch đầy đủ vẫn chưa được nghiệm thu.

## 11. Khảo sát bổ sung sau khi người dùng đăng nhập

Người dùng xác nhận đã đăng nhập và cho phép tiếp tục khảo sát trên cùng bản MangaToon 3.39.05. Các kết quả dưới đây bổ sung cho phạm vi khách ở mục 10. Mức kiểm tra chủ yếu là mở màn hình, quan sát nội dung và chuyển các tab có sẵn. Các giao dịch, gửi tin nhắn, đăng công khai và thay đổi thông tin tài khoản cần kiểm thử riêng. Báo cáo tập trung vào chức năng và trạng thái giao diện, với dữ liệu định danh cá nhân được lược bỏ.

### 11.1. Ví, thưởng và quyền đọc

| Điểm vào | Màn hình và hành vi đã quan sát | Nghiệp vụ cần triển khai / phần còn mở |
| --- | --- | --- |
| Xu của tôi | `MyCoinsActivity`, mô tả xu dùng mở khóa vĩnh viễn và đổi đạo cụ, lối nạp xu, lọc thời gian và lịch sử. Tài khoản mẫu đang có lịch sử trống. | Sổ giao dịch xu, bộ lọc ngày, trạng thái rỗng. Nạp, tiêu, hoàn lại và giao dịch lặp chưa được kiểm tra. |
| Điểm của tôi | `BenefitsCenterActivity`, Trung tâm Phúc lợi với **Phúc lợi / Nhiệm vụ / Shop Điểm**. Hiển thị điều kiện theo thời gian đọc, thời gian online và số lượt xem quảng cáo. | Tiến độ nhiệm vụ, giới hạn ngày, thời gian đếm, trạng thái nhận/thực hiện, đổi điểm và cấp thưởng. Quy tắc tính thưởng phía máy chủ chưa được xác minh. |
| Phiếu trên hàng số dư | Trang H5 **Các phiếu của tôi** có **Phiếu đọc truyện** và **Vote**. Phiếu đọc mô tả quyền tạm thời 72 giờ. Vote dùng bình chọn tác phẩm hoặc tác giả. | Hai loại tài sản với số dư, mục đích và lịch sử riêng. Cần kiểm thử tiêu thụ và hoàn lại. |
| Phiếu đọc truyện của tôi | `ReadingCouponRecordActivity` có **Còn hiệu lực / Đã hết hạn / Đã sử dụng**. Các lô phiếu hiển thị tổng, đã dùng, phạm vi truyện và ngày giờ hết hạn. | Phân biệt hạn sử dụng phiếu với thời hạn quyền đọc sau khi mở chương. Kiểm thử chọn lô, hết hạn, dùng hết và giới hạn nội dung. |
| Nạp xu | `GeneralPayActivity` tải được nhiều gói xu và điểm tặng, cùng lối hỗ trợ khi nạp lỗi. | Checkout, xác nhận mua, giao dịch đang chờ, khôi phục và hoàn tiền còn chưa kiểm tra. Chuỗi định dạng giá cần kiểm tra khi tích hợp Play Billing. |
| VIP | `VipCenterActivity`, tài khoản chưa đăng ký, có gói tháng/năm. Quyền lợi được hiển thị gồm phiếu Vote, bỏ quảng cáo, khung avatar, biểu tượng VIP và mở khóa truyện ngắn. | Thuê bao, thời hạn, quyền lợi, tự gia hạn, hủy và khôi phục giao dịch. Việc cấp quyền thực tế cần tài khoản có giao dịch tương ứng. |
| Toon Mall | Trang H5 **ShopToon** có điểm, **Đơn của tôi**, **Đi tích điểm**, **Lịch sử điểm**. Danh mục có phiếu trải nghiệm VIP, phiếu đọc, sticker và khung avatar. Một số vật phẩm có thời hạn hoặc yêu cầu cấp độ. | Danh mục vật phẩm, giá điểm, yêu cầu cấp độ, thời hạn sở hữu, đơn đổi điểm và trang bị. Chưa thực hiện đổi vật phẩm. |

### 11.2. Nội dung mở rộng và vật phẩm

| Điểm vào | Kết quả trên tài khoản hiện tại | Phần còn chưa xác minh |
| --- | --- | --- |
| Truyện ngắn | Mở một phân hệ H5 có danh sách truyện, banner và các tab **Hot nhất / Chủ đề / Tag / Tôi**. | Luồng đọc, xuất bản, quyền VIP, tương tác và hồ sơ bên trong phân hệ này. |
| Search Manga | Mở trang H5 **Tìm trên Internet**, có ô tìm và các khối đề xuất/hot, cập nhật gần đây, mới nhất. | Cơ chế lấy nguồn, đích mở, lỗi nguồn và phạm vi nội dung. Đây là một điểm tìm kiếm riêng trong sản phẩm. |
| Thiệp chúc mừng | Có danh mục chủ đề, mẫu thiệp, trường nội dung mẫu và nút Tạo, cùng mục DIY. | Chỉnh sửa đầy đủ, tạo ảnh, lưu, chia sẻ và gửi thiệp. |
| DIY Avatar | Mở trình sửa avatar dạng H5 với nhiều nhóm nút biểu tượng, lựa chọn màu và nút Lưu. | Tác dụng của từng nhóm, xuất ảnh, lưu lên hồ sơ và đồng bộ. |
| Khung avatar của tôi | `UserAvatarBoxActivity`, lọc **Tất cả / Còn hạn / Đã hết hạn** và nhóm nguồn như đổi thưởng/hoạt động. Danh mục có vật phẩm chưa nhận được. | Trang bị, nhận/mua, hết hạn và cách hiển thị trên các màn. |
| Sticker của tôi | Kho sticker H5 có danh sách gói, số sticker, nút Thêm và nội dung giới thiệu chuyển gói sang WhatsApp. | Thêm/xóa gói, cấp quyền sở hữu, xuất sang WhatsApp và sử dụng trong chat. |
| Danh hiệu fan | Trang H5 mô tả danh hiệu theo mức độ hoạt động tại từng tác phẩm và ngưỡng hiển thị từ cấp Fan Bạc. Tài khoản mẫu có trạng thái trống. | Tích điểm fan, cấp danh hiệu, trang bị và bảng xếp hạng. |
| Level của tôi | `UserLevelActivity`, có điểm kinh nghiệm, mốc cấp tiếp theo, xem quyền lợi từng cấp và gói quà nâng cấp. Quyền lợi có nhãn cấp, nhiệm vụ và sản phẩm Shop Điểm riêng. | Công thức kinh nghiệm, cấp thưởng, thay đổi quyền lợi và đồng bộ. |
| Trò chơi | Trong lần mở đã kiểm tra, xuất hiện giao diện Google Play cho MangaToon trong một lớp trang tính. | Màn chơi và logic game chưa được xác minh trên bản hiện tại. |
| Tăng Hot Fandom | Trang chiến dịch H5 đã được kiểm tra bằng ảnh chụp do cây giao diện chưa trả nhãn. Có mời người dùng mới, chọn trước khung avatar, xem thêm khung, số người đã mời, số khung đã đổi, Thể lệ và bảng xếp hạng. | Điều kiện ghi nhận người được mời, cấp/đổi khung, giới hạn và chống nhận trùng. |
| Chuyến Phiêu Lưu Rực Rỡ | Ảnh chụp xác nhận một game thời trang H5, có màn chào người chơi mới, gói quà, năng lượng, nhiều số dư tài nguyên, bộ sưu tập thời trang, mua, ước nguyện, hành trình và lối bảng xếp hạng. | Nhận quà, chơi từng màn, phối đồ, tính điểm, tiêu tài nguyên, lưu tiến độ và đồng bộ. Mới quan sát màn đầu của phân hệ. |
| Phản hồi ý kiến | Trang H5 hỗ trợ với nhóm nạp tiền, vấn đề thường gặp, đọc, Forum, quảng cáo. Có hướng dẫn thuê bao, email, khôi phục và xóa tài khoản. | Gửi phản hồi, đính kèm, nhận trả lời và thao tác tài khoản qua các hướng dẫn. |
| Giới thiệu chúng tôi | `AboutActivity`, hiển thị phiên bản build, đánh giá ứng dụng, email hỗ trợ và liên kết chính sách/thỏa thuận. | Điều hướng ra ngoài và xử lý khi ứng dụng đích chưa cài. |

### 11.3. Hồ sơ, hộp thư và cài đặt

- **Tin nhắn của tôi** mở `IMConversationListActivity`. Có hai tab **Trò chuyện / Thông báo** và các nhóm **Bình luận / Lượt thích / Được gắn tag / Theo dõi +**. Hai tab chính đang hiển thị dữ liệu trống trên tài khoản mẫu. Luồng gửi/nhận, hội thoại nhóm, quản trị thành viên và khôi phục tin nhắn vẫn cần dữ liệu kiểm thử phù hợp.
- **Bình luận của tôi** mở `MyCommentActivity`, có **Tôi đăng bài / Tôi tham gia** và trạng thái rỗng. Các thao tác sửa, xóa, trả lời và báo cáo chưa được kiểm tra.
- **Hồ sơ cá nhân** mở `UserCenterActivity`, có số đang theo dõi/người theo dõi, Sửa thông tin, Huân chương và hai tab **Bảng Tin / Tác Phẩm**. Tài khoản hiện chưa có nội dung để xác minh các trạng thái có dữ liệu.
- **Cài đặt sau đăng nhập** xuất hiện thêm **Tài khoản và Bảo mật**, **Danh sách đen** và **Thoát đăng nhập**, bên cạnh các mục đã ghi nhận ở phiên khách.
- **Tài khoản và Bảo mật** đã mở `AccountSafeActivity`. Màn hiển thị phương thức đăng nhập, Thay đổi mật khẩu, Liên kết email và Xóa tài khoản. Hiệu lực của thay đổi và quy trình xóa tài khoản chưa được kiểm thử.
- **Danh sách đen** đã mở `UserFollowActivity`, cùng màn với các tab Người theo dõi, Đang theo dõi và Chủ đề. Tab danh sách đen đang trống, nên chưa xác minh chặn/bỏ chặn với một tài khoản khác.
- **Quản lý thông báo** mở `SettingPushActivity`, mô tả thay đổi quyền thông báo ở phần cài đặt Android và hiển thị trạng thái hiện tại. Chưa kiểm tra nhận push thực tế.
- **Tùy chọn nội dung** mở `ContentPreferencesActivity`, có Độ phân giải của ảnh và Ẩn nội dung người lớn. Chưa kiểm tra ảnh hưởng của thay đổi lên toàn bộ danh mục.
- **Thiết lập tự động mua** mở `AutoBuySettingActivity`, tài khoản mẫu hiện có trạng thái trống. Quy tắc thêm truyện và chi tiêu tự động vẫn cần kiểm thử bằng nội dung có quyền mua tương ứng.
- **Tải chương sau đăng nhập** đã được thử vào lại từ một tác phẩm. Lượt thử bị giao diện quảng cáo thưởng và trang đích chen ngang. Một lượt bấm tọa độ đã rơi vào giao diện quảng cáo thay vì nút tải dự kiến. Kết quả này chưa xác nhận được màn chọn chương, hàng đợi hay tải hoàn tất. Luồng tải sau đăng nhập tiếp tục để trạng thái chưa kết luận.

### 11.4. Trung tâm tác giả và giới hạn phiên bản

**Trở Thành Tác Giả** mở `ContributionIntroActivity`, có nội dung cuộc thi, tác giả nổi tiếng, trợ giúp và nút **Bắt Đầu Tạo**. Nhấn nút này mở lựa chọn **Viết truyện / Truyện chat** và lối **Truyện Chat là gì**. Các màn biên tập và gửi duyệt chưa được nghiệm thu trong lượt này.

Hai lối **Sáng Tác Truyện Chat** và **Sáng Tác Tiểu Thuyết** trên tab Tôi đã được thử riêng. Cả hai hiện hộp thoại **Vui lòng nâng cấp**, báo phiên bản quá thấp, với **Hủy / Xác nhận**. Điều kiện máy chủ này chặn việc đi tiếp trên bản 3.39.05 đang phân tích. Danh mục 43 Activity contribution trong APK vẫn là bằng chứng về phần triển khai được đóng gói, còn khả năng mở và chạy từng màn cần một phiên bản/tài khoản được máy chủ cho phép.

### 11.5. Phạm vi kết luận

Lần khảo sát tài khoản bổ sung được màn ví, phiếu, phúc lợi, VIP, cửa hàng đổi điểm, vật phẩm, cấp độ, hồ sơ, hộp thư và các cài đặt sau đăng nhập. Một số điểm trước đây chỉ có menu hoặc dấu vết APK nay đã có bằng chứng màn hình chạy thực tế.

Các nhóm còn mở gồm giao dịch tiền thật và cấp quyền chương, sử dụng phiếu/Vote, nhận/đổi/trang bị vật phẩm, gửi tin nhắn và quản trị nhóm, đăng nội dung, quy trình tác giả/thu nhập, audio/video, đồng bộ nhiều thiết bị và điều kiện chiến dịch. Các trạng thái trống của tài khoản, giới hạn quyền lợi và hộp thoại yêu cầu nâng cấp cần được giữ trong kế hoạch nghiệm thu để tránh xem phần chưa kiểm tra là đã hoàn tất.

Bằng chứng giao diện nằm trong tập thu thập `signed-audit` và `signed-extra`, với Activity và nhãn màn hình cho từng điểm vào. Hai mục H5 Tăng Hot Fandom và Chuyến Phiêu Lưu Rực Rỡ được đối chiếu thêm bằng ảnh chụp vì cây giao diện trả về rỗng; đích của Chuyến Phiêu Lưu Rực Rỡ đã được kiểm tra lại sau khi đưa thẻ menu ra khỏi vùng nút nổi. Tên tài khoản và số dư cụ thể được lược khỏi mô tả chức năng trong báo cáo.

## 12. MangaTool 0.3.0 và dữ liệu JSON theo tài khoản

Đã triển khai theo phương án người dùng chọn, dùng GitHub Pages cho quản trị tĩnh và GitHub REST API cho CRUD tệp JSON. Repo công khai `mangatool_andorid_sever` lưu catalog. Dữ liệu cá nhân của Android và web lưu trong repo riêng tư do tài khoản GitHub đang kết nối sở hữu, mặc định `mangatool-data/users/<GitHub ID>.json`. Hướng dẫn cấu hình, schema và giới hạn nằm trong [DONG_BO_GITHUB_JSON.md](DONG_BO_GITHUB_JSON.md).

### 12.1. Những phần đã bổ sung

| Chức năng | Android | Web |
| --- | --- | --- |
| Kết nối tài khoản GitHub với repo riêng tư | Có, phiên được bảo vệ bằng Android Keystore | Có, token trong bộ nhớ tab |
| Phân vùng khách và tài khoản | SharedPreferences riêng theo GitHub ID + repo | LocalStorage riêng theo GitHub ID + repo, chọn tài khoản theo tab |
| Hồ sơ, Tủ sách, theo dõi tác giả, lịch sử tìm kiếm | Có đồng bộ JSON | Có cùng giao thức |
| Tiến độ và thiết lập đọc | Chương/thời điểm, tỷ lệ cuộn, trang ngang, tin chat và thiết lập | Chương/thời điểm, tỷ lệ cuộn, tin chat, cỡ chữ/màu giấy |
| Bản thảo | Tạo/sửa/xóa/tự lưu, đồng bộ theo từng ID | Đã thêm trình soạn, danh sách, sửa/xóa/tự lưu và đồng bộ |
| Bài viết, bình luận, lượt thích cá nhân | Lưu riêng trong tài khoản và đồng bộ | Giao thức giữ được các dữ liệu này, UI web hỗ trợ bài viết/lượt thích |
| Mất mạng và khôi phục | Giữ bản máy, thử khi mở app, sau sửa và khi đang dùng | Giữ bản trình duyệt, thử khi sửa hoặc mở lại trang Cá nhân |
| Hai máy cùng sửa | Hợp nhất từ bản đồng bộ trước, yêu cầu chọn khi cùng sửa một khóa | Cùng cơ chế |
| Xung đột ghi GitHub | Dùng SHA, đọc lại và thử tối đa ba lần | Cùng cơ chế |
| Danh mục khi chưa có mạng/server | Cache và catalog mẫu đóng gói APK | Web độc giả vẫn cần Next.js/Node.js |

Tỷ lệ cuộn giữa web và Android chỉ gần đúng do cách dàn trang khác nhau. Tệp tải offline và tọa độ pixel không được gửi sang máy khác. Trường không thuộc giao diện của một nền tảng được giữ lại để tránh xóa dữ liệu do nền tảng kia tạo.

### 12.2. Kết quả kiểm thử

Kiểm thử tích hợp dùng API mô phỏng tương thích các endpoint GitHub `/user`, repo và Contents, có kiểm tra quyền riêng tư/chủ sở hữu, SHA và dữ liệu UTF-8. Tài khoản và token thử đều là dữ liệu giả. Các kết quả dưới đây không xác nhận đã ghi lên GitHub thật.

| Trường hợp | Kết quả |
| --- | --- |
| Web unit test | 12/12 đạt, gồm catalog, hợp nhất hai máy, xóa/false/null, khác thứ tự thuộc tính, SHA 409, mất phản hồi PUT, từ chối repo công khai/khác chủ, tệp từ xa bị xóa và chuyển đổi schema |
| Android unit test | 5/5 đạt, gồm hợp nhất hai bản thảo, cùng sửa một khóa, xóa/false/null, thứ tự thuộc tính và sửa trong khi đang gửi |
| Build | Next.js production build và Android assembleDebug thành công |
| Hai phiên trình duyệt độc lập | Tên hồ sơ và bản thảo tiếng Việt tạo ở A xuất hiện ở B, sửa ở B rồi đồng bộ về A thành công |
| Tài khoản trình duyệt khác | Không thấy tên và bản thảo của tài khoản trước |
| Token web | Kiểm tra không có token trong LocalStorage/SessionStorage |
| Samsung SM-A066B, Android 16 | App thử `.synctest` nhận tên và bản thảo từ web, đọc đúng tiếng Việt |
| Sửa bản thảo trên Samsung | Ghi lên API thử và được web đọc lại |
| Samsung mất kết nối API | Bản sửa giữ trong bộ nhớ ứng dụng sau force-stop/khởi động lại, nối lại API rồi web nhận đúng bản sửa |
| Phiên Android | Khởi động lại khôi phục tài khoản từ Keystore, kiểm tra tệp phiên không chứa token thử ở dạng rõ |

Ảnh phiên web sau khi đồng bộ nằm ở `output/verification/account-sync-web.png`. Dữ liệu kiểm thử Android tách khỏi app chính bằng package `.synctest`.

### 12.3. Phần còn chưa hoàn tất hoặc chưa xác minh

Chưa ghi thử vào repo GitHub thật và chưa cập nhật website Pages công khai vì phiên làm việc chưa có quyền GitHub cho repo đích. Cần tạo repo dữ liệu riêng tư và nhập token trực tiếp trong ứng dụng. Bản build mặc định gọi API GitHub chính thức, không gọi API mô phỏng.

Kết nối hiện tại dùng tài khoản GitHub và token cá nhân. Google/Facebook/LINE/email cho độc giả phổ thông, công bố nội dung nhiều người dùng, kiểm duyệt, nhắn tin/nhóm, push, thanh toán/VIP, ví/phần thưởng, xuất bản tác giả, audio/video và các chiến dịch/vật phẩm chưa được hoàn thiện. Phương án JSON này không biến các phần đó thành chức năng đã triển khai. Kết quả khảo sát đối thủ ở mục 10–11 tiếp tục là căn cứ để phát triển và nghiệm thu riêng từng nhánh.

## 13. MangaTool 0.5.0, Google/Facebook và dữ liệu khách

Luồng được cập nhật theo yêu cầu mới nhất. Chưa đăng nhập thì lưu dữ liệu khách trên thiết bị. Khi đăng nhập Google/Facebook, nếu tài khoản chưa có dữ liệu thì tạo JSON từ dữ liệu khách, nếu đã tồn tại thì tải dữ liệu server. Server dùng Firebase UID đã xác thực, không nhận UID từ phía khách để chọn tài khoản. Việc tạo lần đầu dùng SHA để tránh hai máy ghi đè nhau.

Android dùng Credential Manager, Google ID, Facebook Login SDK và Firebase Authentication. Web dùng Firebase Authentication. API Node.js xác thực Firebase ID token rồi đọc/ghi repo JSON riêng tư bằng GitHub Contents API. Độc giả không cần tài khoản GitHub hoặc nhập GitHub token. Đã bỏ màn “Tài khoản và đồng bộ” và thao tác đồng bộ thủ công.

Bản khách được lưu bền trên máy. Dữ liệu tài khoản sau đăng nhập giữ trong RAM và tự gửi lên server, không ghi thành bản dữ liệu tài khoản trong SharedPreferences hoặc LocalStorage. Phiên đăng nhập vẫn được SDK và Keystore quản lý. Xung đột cùng một khóa yêu cầu chọn phiên bản, lỗi mạng hiển thị chưa lưu. Chỉ xóa bản khách đã nhập sau khi server xác nhận tạo tài khoản thành công.

Web/server đã đạt 17 unit test và production build. Các ca gồm dữ liệu khách còn sau đăng xuất, tài khoản mới nhập khách, tài khoản có sẵn dùng server, thay đổi tài khoản không ghi xuống LocalStorage, tạo đồng thời, phân quyền UID, SHA cũ và yêu cầu xác thực. Các ca tài khoản dùng danh tính và GitHub API mô phỏng.

Đăng nhập Google/Facebook thật và ghi JSON lên GitHub thật chưa được xác minh vì dự án chưa có cấu hình Firebase/Meta và token repo dữ liệu. Các nút đăng nhập có luồng SDK thật và thông báo thiếu cấu hình. Hướng dẫn điền cấu hình nằm trong [DONG_BO_GITHUB_JSON.md](DONG_BO_GITHUB_JSON.md). Bản Android 0.5.0 đã build thành công ngày 22/12/2026, đạt 8/8 unit test. Firebase BoM 34.13.0 và Google ID 1.1.1 tương thích với Kotlin hiện tại. APK được lưu tại `output/releases/MangaTool-0.5.0-debug.apk`. Đã cài thành công package `com.thangpht_lab.mangatool`, versionCode 5 lên Samsung SM-A066B và khởi động lạnh thành công. Đã quan sát màn đăng nhập có cả Google và Facebook cùng thông báo thiếu cấu hình, không có crash AndroidRuntime trong tiến trình kiểm tra. Ảnh máy thật tại `output/verification/mangatool-0.5.0-device-login.png`.

## 14. Chuẩn bị deploy và Google Play

Đã thêm `DEPLOY_CHPLAY.md`, Dockerfile cho Node 24.12, bản Next.js standalone kèm tài nguyên web, script `build:deploy`/`start:deploy` và mẫu cấu hình upload key. Bản release yêu cầu URL API HTTPS và keystore riêng, không dùng cấu hình localhost mặc định của debug.

Đã xác minh production build của Next.js, chạy standalone với health endpoint 200, ảnh công khai 200 và API cá nhân không có phiên trả 401. Build/debug và 8 unit test Android giữ kết quả đạt. Đã kiểm tra guard của release từ chối trường hợp thiếu URL API và thiếu upload key. Máy chưa có Docker CLI nên chưa build Docker image tại đây.

Chưa triển khai hosting thật hoặc tạo AAB ký upload key vì chưa có quyền truy cập hosting, URL API công khai và khóa ký của chủ dự án. Repo mã nguồn gốc vẫn dùng remote GitLab, repo GitHub Pages là checkout riêng. Google/Facebook và ghi GitHub thật vẫn cần cấu hình theo mục 13. Chỉ nên gửi xét duyệt sau khi bản cài từ Internal testing hoạt động bằng 4G, không cần Mac hoặc ADB.

## 15. Chuẩn bị Render Free

Người dùng chọn Render Free. Đã thêm `render.yaml` với một Web Service Node.js plan Free, root `web`, health check và build/start standalone. Không có database, disk, cron hoặc tài nguyên trả phí trong Blueprint. File đạt kiểm tra JSON Schema 2020-12 chính thức của Render.

Đã thêm xử lý server khởi động sau khi ngủ. Yêu cầu đọc ở web và Android có thể chờ và thử lại trong 90 giây khi proxy chưa trả JSON hoặc kết nối tạm lỗi. Lỗi xác thực/cấu hình không bị thử lại như lỗi khởi động. Yêu cầu ghi không tự gửi lặp khi mất phản hồi.

Kết quả kiểm thử: 21/21 web/server, 12/12 Android và assembleDebug thành công. Kiểm thử mới gồm proxy HTML 503 rồi trở lại JSON, lỗi cấu hình 503, phiên hết hạn 401 và thao tác ghi không gửi lại. Android tăng lên 0.6.0 cho phần xử lý này. Đây là kiểm thử local, chưa xác nhận triển khai Render thật.

Hướng dẫn tại [RENDER_FREE.md](RENDER_FREE.md). Việc tạo dịch vụ và xuất bản mã nguồn còn phụ thuộc kết nối tài khoản Render/GitHub. Không có URL Render công khai nào được xác nhận trong lượt chuẩn bị này. Google/Facebook thật và repo dữ liệu riêng tư còn cần cấu hình theo mục 13.

## 16. Server Render Free đã hoạt động — 22/12/2026

Backend Next.js/Node.js đã xuất bản lên GitHub `thangluu37nk-pixel/mangatool_andorid_sever`, nhánh `deploy/render-free`. Render Web Service `mangatool-api-free` dùng gói Free tại Singapore, Node.js 24.12.0, root `web`, tự deploy theo commit thay đổi thư mục web. Deploy đầu tiên `023e6b6` được Render xác nhận Live.

URL thật: https://mangatool-api-free.onrender.com. Đã kiểm tra từ máy phát triển qua HTTPS: health 200, trang web 200, ảnh 200, danh mục 6 tác phẩm 200, chi tiết 200 và nội dung chương 200. API dữ liệu cá nhân không có phiên trả 401 đúng dự kiến. Android 0.6.0 đã đổi cấu hình mặc định sang URL này.

APK Android 0.6.0 đã build thành công, 12/12 unit test đạt, cài nâng cấp trên Samsung SM-A066B và mở app thành công. Không có ADB reverse khi kiểm tra. Giao diện Khám phá, Cá nhân và hộp đăng nhập Google/Facebook hiển thị được; lịch sử khách trước nâng cấp vẫn còn. Nút Google trả thông báo thiếu cấu hình từ server. Đây chưa phải kiểm thử đăng nhập Google thành công.

Server hiện chưa có cấu hình Firebase/Meta và token repo dữ liệu riêng tư, vì vậy chưa xác minh Google/Facebook thật, nhập dữ liệu khách, lưu JSON cá nhân và chuyển thiết bị trên môi trường Render. Việc API công khai hoạt động không chứng minh các luồng này đã hoạt động. Bản AAB ký upload key và kiểm thử qua Google Play vẫn chưa thực hiện.

## 17. Google/Meta trực tiếp — bản 0.7.0

Đã gỡ Firebase Authentication khỏi Android/web và Firebase Admin khỏi backend. Android giữ Credential Manager/Google ID và Facebook SDK; web dùng Google Identity Services và Facebook JavaScript SDK. Node.js dùng thư viện Google Auth chính thức và Meta Graph API v26.0. Module có tên Firebase cũ chỉ còn export tương thích sang xác thực trực tiếp, không tải Firebase SDK.

Server cấp phiên MangaTool ngẫu nhiên hạn 30 ngày, chỉ giữ hash khóa phiên cùng danh tính/hạn dùng trong repo riêng tư. Android giữ khóa phiên bằng Keystore; web dùng cookie HttpOnly, Secure, SameSite=Lax. Phiên tồn tại qua lần khởi động lại của Render và được thu hồi riêng từng thiết bị. Không tự gộp Google/Facebook theo email. Luồng dữ liệu khách/tài khoản mới/tài khoản có sẵn giữ theo yêu cầu.

Kiểm thử chuẩn bị: 27/27 web/backend và 12/12 Android đạt; Next.js production build và APK 0.7.0 build thành công. Các unit test dùng provider/GitHub mô phỏng, không được coi là đăng nhập thật. Repo Private `mangatool-data` đã tạo và kiểm tra ghi/đọc/xóa bằng file probe thực tế, không dùng dữ liệu cá nhân hoặc tạo phiên giả trên production. Token repo chỉ có Contents đọc/ghi và Metadata đọc, hạn đến 22/03/2027, chỉ lưu local/Render.

Google Cloud đã có branding MangaTool, client Web cho domain Render, client Android Debug cho package/chứng chỉ hiện tại và tài khoản chủ dự án trong Test users. Google đang Testing. Meta App MangaTool đã tạo; phát hành cho người dùng bên ngoài còn cần xác minh doanh nghiệp/xét duyệt mà Meta hiển thị.

### 17.1. Đã xác minh trên môi trường thật ngày 22/12/2026

Mã 0.7.0 đã được đưa lên nhánh GitHub `deploy/render-free` và triển khai tại https://mangatool-api-free.onrender.com. Cấu hình công khai trả `authMode: direct`, `storageReady: true`, cả hai provider Google/Facebook đều bật. API dữ liệu và API phiên không có xác thực trả 401. Bí mật Google/Meta/GitHub không được đưa vào APK hoặc repo mã nguồn công khai.

| Luồng | Kết quả thực tế |
| --- | --- |
| Cài APK 0.7.0 lên Samsung SM-A066B | Thành công, package `com.thangpht_lab.mangatool`, versionCode 7 |
| Google trên Android | Đăng nhập thành công, giao diện báo đã lưu trên server |
| Nhập dữ liệu khách vào tài khoản Google mới trên Android | Đã đọc lại JSON trong repo riêng tư, có tiến độ `progress/tram-mua` và tổng cộng 3 khóa dữ liệu |
| Google trên web | Đăng nhập thành công qua Google Identity Services, API phiên xác nhận provider `google.com` |
| Đăng xuất Google trên web | API phiên trả 401 sau đăng xuất |
| Facebook trên web | Đăng nhập thành công qua SDK Meta, API phiên xác nhận provider `facebook.com`, API dữ liệu trả 200 |
| Khôi phục phiên Facebook sau khi tải lại trang web | Cùng định danh tài khoản trước/sau tải lại, API phiên và dữ liệu đều trả 200; biên bản không chứa thông tin cá nhân tại `output/verification/direct-auth-2026-12-22/web-facebook-refresh.json` |

Hai lần thử Google trên Android và web dùng hai tài khoản khác nhau. Tài khoản web mới có dữ liệu rỗng, tách biệt với tài khoản Android. Kết quả này xác minh phân tách tài khoản, chưa xác minh khôi phục cùng một tài khoản trên hai thiết bị. Không ghi tên, email hoặc token của tài khoản thử vào báo cáo.

APK để cài thử: `output/releases/MangaTool-0.7.0-DirectAuth-debug.apk`. Google/Facebook đã có cấu hình trên Render và repo dữ liệu riêng tư đã hoạt động; trạng thái thiếu cấu hình ở mục 16 là kết quả lịch sử của bản 0.6.0.

### 17.2. Chưa xác minh hoặc chưa phát hành

Chưa kiểm thử Facebook trên Android, khôi phục cùng một tài khoản trên hai thiết bị và khôi phục phiên sau khi khởi động lạnh APK 0.7.0. Kết nối ADB với Samsung đã ngắt sau lần đăng nhập Google; không suy ra các luồng còn lại từ kiểm thử web hoặc unit test. Chưa kiểm thử bản cài qua Google Play hoặc mạng 4G.

Google còn ở Testing và Meta App chưa phát hành cho người dùng bên ngoài. Facebook web thành công với tài khoản có quyền thử nghiệm không chứng minh mọi tài khoản Facebook đều đăng nhập được. Chưa nộp xét duyệt Meta, chưa tạo AAB ký upload key và chưa đăng app lên Google Play. Mục Google Play trong cấu hình Android Meta chỉ ghi thông tin nền tảng; nếu dashboard yêu cầu URL cửa hàng hợp lệ thì cần hoàn tất yêu cầu đó trước khi xác nhận Facebook Android.

Workflow Android trên GitHub từng dừng với mã 127 ở `sdkmanager` vì chưa chuẩn bị công cụ SDK. Đã thêm bước `android-actions/setup-android@v4` trước khi cài platform Android 36. [Lượt CI 50966808133](https://github.com/thangluu37nk-pixel/mangatool_andorid_sever/actions/runs/50966808133), commit `3980bcf`, đã đạt cả hai job web và Android; Android hoàn thành unit test, assembleDebug và tải artifact lên GitHub. APK CI dùng chứng chỉ debug của runner, cần đăng ký chứng chỉ đó riêng nếu muốn thử đăng nhập Google/Facebook bằng artifact CI. APK cài trên Samsung nêu trên được build bằng chứng chỉ debug local đã cấu hình với provider.

## 18. Web quản trị và hàng chờ duyệt — bản 0.8.0

Theo yêu cầu mới, web chuyển thành màn đăng nhập → bảng quản trị. Đã bỏ giao diện web độc giả tại trang chủ; URL đọc cũ chuyển về đăng nhập. API đọc nội dung tiếp tục phục vụ Android. Tài khoản quản trị demo được tạo với mật khẩu ngẫu nhiên trong file local riêng bị loại khỏi Git, hash scrypt lưu trong môi trường server.

Đã bổ sung quản lý truyện/chương ba định dạng, tài khoản và quyền admin/editor/reader, duyệt bài/bình luận, thể loại, tab ứng dụng, banner, thông báo trong app, báo cáo vi phạm và nhật ký. Có tìm kiếm, lọc, phân trang, biểu mẫu thêm/sửa/xóa hoặc gỡ công khai; thay đổi cần revision hiện tại. Không tự cấp admin cho người đăng nhập Google/Facebook.

Android chuyển sang danh mục quản lý bởi API, có gửi bài và tác phẩm từ bản thảo, sửa gửi lại/rút bài, xem trạng thái/lý do từ chối, bình luận chờ duyệt và báo cáo nội dung. Cấu hình quản trị đổi tên/thứ tự/ẩn hiện tab có sẵn. Khách giữ dữ liệu cục bộ; nội dung gửi công khai cần đăng nhập và chỉ hiển thị sau duyệt.

Kho quản trị riêng tư đã khởi tạo bằng 6 tác phẩm và nhập 3 hồ sơ đã có, giữ dữ liệu cá nhân. Giới hạn toàn tài liệu 850 KB và 1.000 mục mỗi loại. Thêm tài khoản là hồ sơ chờ liên kết email Google đã xác minh; không tạo tài khoản Google hoặc gửi email. Xóa tài khoản chặn phiên và xóa tài liệu cá nhân hiện tại, còn lịch sử Git; chưa phải xóa sạch khỏi mọi lịch sử lưu trữ.

Kiểm thử local đạt 35/35 web/server, production build Next.js và 12/12 Android; APK `output/releases/MangaTool-0.8.0-Admin-debug.apk` tạo thành công. [GitHub Actions 50973922331](https://github.com/thangluu37nk-pixel/mangatool_andorid_sever/actions/runs/50973922331) của commit `064c90b` đạt cả web và Android, đã tạo artifact APK.

Render xác nhận Live tại deploy `dep-dckvu0e7bikc73ak3e40`, dùng mã quản trị `064c90b`. Đã đăng nhập demo qua màn đăng nhập công khai và vào `/admin`, API xác nhận role admin. Phiên Facebook độc giả có sẵn trả 403 khi gọi API quản trị. Health/catalog/config trả 200; catalog vẫn có 6 tác phẩm. Đường dẫn đọc cũ chuyển về màn đăng nhập.

Đã thao tác thêm/sửa/xóa thể loại bằng giao diện với kho GitHub thật, xác nhận mục thử đã được xóa. Đã gửi bài thử bằng API gửi duyệt với phiên demo, xác nhận chưa công khai, duyệt qua biểu mẫu web, xác nhận API công khai có bài, rồi gỡ qua giao diện và xác nhận API không còn bài. Đây là kiểm tra API cùng luồng app, không phải kiểm tra thao tác gửi bài từ APK thật. Trên Render cũng đã xác minh tạo/sửa/xóa mục thử qua API quản trị và giữ mục tắt ẩn khỏi cấu hình công khai. Ảnh desktop/mobile lưu trong `output/verification/admin-2026-12-22/`.

Chưa cài hoặc xác minh Android 0.8.0 trên máy thật do `adb devices` chưa có thiết bị. Facebook Android, khôi phục tài khoản trên hai thiết bị, Google/Meta công khai và Google Play vẫn chưa được nghiệm thu trong lượt này. Chi tiết thao tác, API và phần còn thiếu tại [ADMIN.md](ADMIN.md). Tin nhắn nhóm, thanh toán/VIP, push và media không được tính là hoàn tất trong thay đổi này.

## Phụ lục. Danh mục Activity của ứng dụng

Manifest chứa 189 Activity trong các namespace của MangaToon và 70 Activity của thư viện tích hợp. Bảng dưới liệt kê 189 định danh lớp ứng dụng. Các màn dựa trên fragment, hộp thoại hoặc WebView có thể dùng chung một Activity.

| Nhóm | Số lượng | Activity |
| --- | ---: | --- |
| Khởi động và màn chính | 2 | `MTSplashActivity`, `MTHomeActivity` |
| Tìm kiếm | 3 | `SearchActivity`, `SearchMoreActivity`, `PostWorkSearchActivity` |
| Bài cộng đồng | 5 | `CommunityPublishActivityV2`, `MyPostActivity`, `PostCommentDetailActivity`, `PostDetailActivity`, `CommunitySearchActivity` |
| Khám phá, chủ đề và bình luận | 19 | `AcademyPostListActivity`, `CommunityTopicActivity`, `TopicHomeActivity`, `TopicSearchActivity`, `HotTopicActivity`, `FollowTopicActivity`, `SuggestedUserActivity`, `YouMayLikeActivity`, `ActiveUserListActivity`, `PostStoryListActivity`, `DialogAndFictionListActivity`, `CommentLabelHomeActivity`, `AuthorRecommendActivity`, `CommentsOfEpisodeActivity`, `ScoreCommentListActivity`, `ScoreAndCommentActivity`, `CommentsDetailActivity`, `MyCommentActivity`, `DynamicCommentDetailActivity` |
| Trung tâm tác giả | 43 | `CorrectActivity`, `AuthorFirstWorkActivity`, `ContributionContentDiffActivity`, `ContributionIntroActivity`, `AuthorNameEditActivity`, `AuthorInfoEditActivity`, `ContributionPushMoreInfosActivity`, `ContentMonthPerformanceActivity`, `ContentFavoriteRecordActivity`, `ContributionSensitiveTipActivity`, `ContributionAuthorAutoReplySettingActivity`, `ContributionAuthorInfoComplementActivity`, `IncomeRecordActivityV2`, `NewContributionNovelWorkEditActivity`, `ContributionWorkDetailActivity`, `ContributionMyWorkActivity`, `ContributionActivity`, `ContributionCommentDetailActivity`, `ContributionEpisodeEditActivity`, `AchievementMedalListActivity`, `ContributionEditOutlineActivity`, `ContributionOutlineListActivity`, `ContributionWritingRoomListActivity`, `ContributionWritingRoomDetailActivity`, `ContributionWritingRoomRankListActivity`, `FootprintActivity`, `InspirationDetailActivity`, `InspirationMemoActivity`, `ContributionRoleInfoActivity`, `AuthorCheckInActivity`, `MaterialLibraryActivity`, `MaterialLibraryPreviewActivity`, `ContributionEditFansNameActivity`, `DialogNovelEditActivity`, `DerivativeTemplateSelectActivity`, `CharacterManageActivity`, `NovelLocalAudioActivity`, `CharacterAvatarTypeActivity`, `RoleManagementSelectRoleActivity`, `MaterialGalleryActivity`, `MaterialImagesActivity`, `ImageHistoryListActivity`, `ImageCropActivity` |
| Tin nhắn và nhóm | 28 | `MessageRecoverActivity`, `SizeCheckerActivity`, `ModifyGroupNameActivity`, `MessageGroupSettingActivity`, `MessageGroupNoticeEditActivity`, `MessageGroupParticipantsActivity`, `MessageGroupSetBackGroundActivity`, `MessageGroupBackgroundPreviewActivity`, `MessageGroupInviteActivity`, `MessageGroupParticipantDeleteActivity`, `MessageGroupManagerDeleteActivity`, `MessageGroupManagerAddActivity`, `MessageGroupManagerEditActivity`, `IMConversationListActivity`, `GroupNoticeActivity`, `ChatChooseActivity`, `GroupChooseWithDialogActivity`, `IMConversationDetailActivity`, `TreasureBoxSendActivity`, `TreasureBoxOpenActivity`, `TreasureBoxDetailActivity`, `TreasureBoxListActivity`, `FloatingInfoActivity`, `ContractListActivity`, `FriendsListActivity`, `ChatSettingActivity`, `SystemMessageActivity`, `HelloFriendActivity` |
| Quảng cáo | 4 | `ToonLocalAdActivity`, `ToonLocalAdmobStyleActivity`, `EmbeddedAdLocalActivity`, `AdDiagnoseActivity` |
| Tải chương | 2 | `EpisodeDownloadedActivity`, `ContentDownloadActivity` |
| Kênh và cài đặt | 8 | `GenreDetailActivity`, `AboutActivity`, `ChannelActivity`, `SettingActivity`, `ContentPreferencesActivity`, `SettingPushActivity`, `SettingPrivacyActivity`, `SettingPrivacyListActivity` |
| Chia sẻ và mời bạn | 2 | `TrendShareConfirmActivity`, `InviteActivity` |
| Reader, tủ sách, hồ sơ và điểm | 22 | `FloatReaderActivity`, `CartoonReadActivity`, `CartoonBoomActivity`, `DialogNovelReaderActivity`, `DialogNovelImagePreviewActivity`, `FictionReadActivity`, `UserCorrectActivity`, `SegmentShareActivity`, `ContentSeriesActivity`, `FansRankActivity`, `BonusDiamondsHistoryActivity`, `BenefitsCenterActivity`, `PointsExchangeActivity`, `CheckInActivity`, `UserSettingActivity`, `BookListEditActivity`, `BookListManagerActivity`, `UserBookListActivity`, `UserFollowActivity`, `UserContributionActivity`, `UserCenterActivity`, `MemoryDiagnoseActivity` |
| Chi tiết và nhân vật | 2 | `ContentDetailActivity`, `CharacterListActivity` |
| Tủ sách, trang chủ và danh sách | 7 | `BookcaseActivity`, `DailyActivity`, `IndependentDiscoverActivity`, `AutoBuySettingActivity`, `HomeLatestUpdateMoreActivity`, `ContentZoneActivity`, `ContentListActivity` |
| Tag | 1 | `ContentTagsActivity` |
| Bình luận theo đoạn | 2 | `CommentsOfSegmentActivity`, `SegmentCommentDetailActivity` |
| Danh hiệu fan | 1 | `FansAppellationActivity` |
| Thanh toán và thành viên | 7 | `GeneralPayActivity`, `VideoVipPurchaseActivity`, `PremiumActivity`, `VipCenterActivity`, `PayWebActivity`, `MyCoinsActivity`, `MyDiamondsActivity` |
| Khung avatar | 1 | `UserAvatarBoxActivity` |
| Phiếu, xếp hạng và quà | 8 | `PrivacySettingActivity`, `CouponUsedDetailActivity`, `ReadingCouponRecordActivity`, `RankingActivity`, `RewardActivity`, `RewardRecordActivity`, `RewardRankingRecordActivity`, `RewardRankingActivity` |
| WebView | 3 | `CrashH5Activity`, `WebViewActivity`, `ReaderWebViewActivity` |
| Chẩn đoán mạng | 1 | `MTNetworkDetectorActivity` |
| Tài khoản | 12 | `OneTapActivity`, `NewLoginActivity`, `EmailSignInActivity`, `EmailSignUpActivity`, `FindPassWordActivity`, `AccountSafeActivity`, `EmailVerifyActivity`, `EmailChangeActivity`, `PasswordChangeWithEmailActivity`, `PasswordSettingActivity`, `EmailBindingDescriptionActivity`, `VerificationActivity` |
| Cấp độ và thưởng | 2 | `RewardObtainHistoryActivity`, `UserLevelActivity` |
| Phát media | 3 | `AudibleBookPlayActivity`, `VideoPlayActivity`, `MediaNotificationActivity` |
| Xem trước ảnh | 1 | `MGTPicturePreviewActivity` |
