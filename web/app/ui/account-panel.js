"use client";
import { useState } from 'react';
import { useAccountStatus } from './local-store.js';
import { signInProvider, signOutProvider } from './social-auth.js';
export default function AccountPanel() {
  const status = useAccountStatus();
  const [opening, setOpening] = useState(false);
  async function login(provider) { setOpening(true); try { await signInProvider(provider); } finally { setOpening(false); } }
  if (status.connected) return <div className="actions"><span>{status.identity.name || 'Đã đăng nhập'}</span><button className="secondary" onClick={signOutProvider} disabled={status.busy}>Đăng xuất</button></div>;
  return <section className="editor"><h2>Đăng nhập</h2><p>Tài khoản mới sẽ nhận dữ liệu khách trên thiết bị này. Tài khoản đã có sẽ tải dữ liệu từ server.</p>
    <div className="social-login"><button className="google-login" onClick={() => login('google')} disabled={opening || status.busy}><span aria-hidden="true">G</span> Đăng nhập bằng Google</button><button className="facebook-login" onClick={() => login('facebook')} disabled={opening || status.busy}><span aria-hidden="true">f</span> Đăng nhập bằng Facebook</button></div>
  </section>;
}
