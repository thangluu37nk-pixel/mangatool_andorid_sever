"use client";
import { useEffect, useRef, useState } from 'react';
import { useAccountStatus } from './local-store.js';
import { mountGoogleButton, signInProvider, signOutProvider } from './social-auth.js';
function GoogleButton({ disabled, onBusy, onFallback }) {
  const host = useRef(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let active = true;
    mountGoogleButton(host.current, onBusy).then(value => { if (active) setReady(value); }).catch(() => {});
    return () => { active = false; };
  }, [onBusy]);
  return <div aria-disabled={disabled} style={{ pointerEvents: disabled ? 'none' : 'auto', opacity: disabled ? 0.6 : 1 }}><div ref={host} hidden={!ready} />{!ready && <button className="google-login" onClick={onFallback} disabled={disabled}><span aria-hidden="true">G</span> Đăng nhập bằng Google</button>}</div>;
}
export default function AccountPanel() {
  const status = useAccountStatus();
  const [opening, setOpening] = useState(false);
  async function login(provider) { setOpening(true); try { await signInProvider(provider); } finally { setOpening(false); } }
  if (status.connected) return <div className="actions"><span>{status.identity.name || 'Đã đăng nhập'}</span><button className="secondary" onClick={signOutProvider} disabled={status.busy}>Đăng xuất</button></div>;
  return <section className="editor"><h2>Đăng nhập</h2><p>Tài khoản mới sẽ nhận dữ liệu khách trên thiết bị này. Tài khoản đã có sẽ tải dữ liệu từ server.</p>
    <div className="social-login"><GoogleButton onBusy={setOpening} onFallback={() => login('google')} disabled={opening || status.busy} /><button className="facebook-login" onClick={() => login('facebook')} disabled={opening || status.busy}><span aria-hidden="true">f</span> Đăng nhập bằng Facebook</button></div>
  </section>;
}
