import { remoteJson } from '../../lib/remote-json.js';
export const errors = {
  authentication_required: 'Vui lòng đăng nhập để tiếp tục.', invalid_session: 'Thông tin đăng nhập chưa đúng hoặc phiên đã hết hạn.', admin_required: 'Tài khoản này chưa được cấp quyền quản trị.',
  account_disabled: 'Tài khoản đã bị khóa hoặc xóa.', concurrent_changes: 'Dữ liệu đã thay đổi. Tải lại danh sách rồi mở bản mới để sửa.',
  storage_unavailable: 'Chưa đọc được dữ liệu. Vui lòng thử lại.', server_unavailable: 'Chưa kết nối được server. Vui lòng thử lại.', server_starting: 'Server đang khởi động. Vui lòng chờ một lát rồi thử lại.',
  invalid_fields: 'Kiểm tra lại các trường bắt buộc và độ dài nội dung.', invalid_id: 'Mã chỉ dùng chữ thường không dấu, số và dấu gạch ngang (tối đa 80 ký tự).', duplicate_id: 'Mã này đã tồn tại.',
  invalid_email: 'Email chưa hợp lệ.', account_exists: 'Email đã có tài khoản hoặc hồ sơ chờ đăng nhập.', protected_account: 'Không thể xóa, khóa hoặc hạ quyền tài khoản quản trị đang dùng và tài khoản chủ.',
  empty_chapter: 'Cần có ít nhất một chương và nội dung chương trước khi xuất bản.', invalid_image_url: 'Ảnh cần là URL HTTPS hoặc ảnh mẫu rain/stars.', duplicate_chapter: 'Mã các chương cần khác nhau.',
  demo_not_configured: 'Tài khoản demo chưa được cấu hình trên server.', too_many_attempts: 'Đã thử quá nhiều lần. Vui lòng đợi 15 phút.', invalid_target: 'Nội dung được bình luận không còn công khai.',
  document_too_large: 'Nội dung vượt dung lượng cho phép.', immutable_id: 'Không thể đổi mã của nội dung đã tạo.', page_cannot_be_deleted: 'Trang ứng dụng có thể ẩn, không thể xóa.', work_not_published: 'Banner cần trỏ tới truyện đã xuất bản.',
};
export const message = error => errors[error?.message || error] || 'Thao tác chưa hoàn tất. Vui lòng thử lại.';
export async function api(path, method = 'GET', body) {
  const { response, body: result } = await remoteJson(path, { method, credentials: 'same-origin', ...(body ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {}) });
  if (!response.ok) { const error = Error(result?.error || 'server_unavailable'); error.status = response.status; throw error; }
  return result;
}
