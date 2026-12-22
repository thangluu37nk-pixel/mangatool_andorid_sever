"use client";
import { useEffect } from 'react';
import { initializeSocialAuth, resumeAccount } from './social-auth.js';
import { localDocument, resolveAccountConflict, syncAccount, useAccountStatus } from './local-store.js';
const messages = {
  server_starting: 'Server đang khởi động lại. Giữ trang mở và thử lại sau khoảng một phút.',
  authentication_not_configured: 'Đăng nhập Google/Facebook chưa được cấu hình cho app này.',
  storage_not_configured: 'Server chưa cấu hình repo dữ liệu riêng tư.',
  private_repository_required: 'Repo dữ liệu trên server phải riêng tư.',
  invalid_session: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
  cancelled: 'Bạn đã hủy đăng nhập.',
  provider_sdk_unavailable: 'Chưa tải được nút đăng nhập. Kiểm tra mạng và tải lại trang.',
  identity_provider_unavailable: 'Chưa kết nối được với Google/Facebook. Vui lòng thử lại.',
  origin_not_allowed: 'Địa chỉ web chưa khớp cấu hình đăng nhập của server.',

  private_owned_repository_required: 'Repo dữ liệu phải riêng tư và thuộc tài khoản đang đăng nhập.',
  invalid_repository: 'Tên repo chưa hợp lệ.',
  invalid_token: 'Phiên đăng nhập hết hạn hoặc token chưa hợp lệ.',
  repository_404: 'Chưa truy cập được repo dữ liệu. Kiểm tra tên và quyền Contents của token.',
  invalid_document: 'Tệp dữ liệu không đúng cấu trúc hoặc thuộc tài khoản khác.',
  document_too_large: 'Dữ liệu vượt 900 KB, chưa lưu được lên server.',
  concurrent_changes: 'Tài khoản đang được sửa trên thiết bị khác. App sẽ thử lại.',
  pending_logout: 'Cần lưu thay đổi lên server trước khi đăng xuất. Giữ trang mở và kiểm tra mạng.',
};
export default function AccountRuntime() {
  const status = useAccountStatus();
  useEffect(() => {
    initializeSocialAuth().catch(() => {});
    const refresh = () => { if (document.visibilityState === 'visible') { initializeSocialAuth().then(config => { if (config.storageReady) resumeAccount(); }).catch(() => {}); syncAccount(); } };
    const timer = setInterval(refresh, 15000);
    window.addEventListener('online', refresh); document.addEventListener('visibilitychange', refresh);
    return () => { clearInterval(timer); window.removeEventListener('online', refresh); document.removeEventListener('visibilitychange', refresh); };
  }, []);
  useEffect(() => {
    const guard = event => { if (status.pending) { event.preventDefault(); event.returnValue = ''; } };
    window.addEventListener('beforeunload', guard);
    return () => window.removeEventListener('beforeunload', guard);
  }, [status.pending]);
  return <aside className="server-status" aria-label="Trạng thái lưu dữ liệu">
    <p role="status">{!status.connected ? 'Chưa đăng nhập · Dữ liệu đang lưu trên thiết bị này.' : status.pending ? 'Chưa lưu xong trên server…' : 'Đã lưu trên server'}</p>
    {status.error && <p role="alert">{messages[status.error] || 'Chưa lưu được lên server. Giữ trang mở và kiểm tra mạng.'} {status.connected && <button onClick={syncAccount} disabled={status.busy}>Thử lại</button>}</p>}
    {status.conflicts.map(key => <article className="post" key={key}><h3>Cùng sửa {key}</h3><p>Đang nhập {JSON.stringify(localDocument()[key])?.slice(0, 600) || '(đã xóa)'}</p><p>Trên server {JSON.stringify(status.remote[key])?.slice(0, 600) || '(đã xóa)'}</p><div className="actions"><button onClick={() => resolveAccountConflict(key, false)}>Dùng thay đổi đang nhập</button><button className="secondary" onClick={() => resolveAccountConflict(key, true)}>Dùng bản trên server</button></div></article>)}
  </aside>;
}
