"use client";
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api, message } from './admin-api.js';
let googleReady, facebookReady;
function script(id, source) {
  return new Promise((resolve, reject) => {
    if (document.getElementById(id)?.dataset.ready) return resolve();
    let element = document.getElementById(id);
    if (!element) { element = document.createElement('script'); element.id = id; element.src = source; element.async = true; document.head.appendChild(element); }
    element.addEventListener('load', () => { element.dataset.ready = '1'; resolve(); }, { once: true });
    element.addEventListener('error', () => { element.remove(); reject(Error('server_unavailable')); }, { once: true });
  });
}
export default function AdminLogin() {
  const router = useRouter(), googleButton = useRef(null);
  const [busy, setBusy] = useState(false), [error, setError] = useState(''), [session, setSession] = useState(false), [config, setConfig] = useState(null);
  const [username, setUsername] = useState(''), [password, setPassword] = useState('');
  async function enter() { try { await api('/api/v1/admin/session'); router.replace('/admin'); } catch (failure) { setSession(true); throw failure; } }
  async function social(provider, credential) { setBusy(true); setError(''); try { await api('/api/v1/auth/login', 'POST', { provider, credential, channel: 'web' }); await enter(); } catch (failure) { setError(message(failure)); } finally { setBusy(false); } }
  useEffect(() => {
    let stopped = false;
    api('/api/v1/admin/session').then(() => router.replace('/admin')).catch(failure => { if (!stopped && failure.status === 403) { setSession(true); setError(message(failure)); } });
    api('/api/v1/auth/config').then(async value => {
      if (stopped) return; setConfig(value);
      if (value.providers.google) {
        googleReady ||= script('admin-google-sdk', 'https://accounts.google.com/gsi/client').catch(e => { googleReady = null; throw e; });
        await googleReady;
        if (stopped || !googleButton.current) return;
        window.google.accounts.id.initialize({ client_id: value.googleClientId, auto_select: false, callback: result => social('google', result.credential) });
        window.google.accounts.id.renderButton(googleButton.current, { type: 'standard', theme: 'outline', size: 'large', width: 320, text: 'signin_with', locale: 'vi' });
      }
    }).catch(() => {});
    return () => { stopped = true; };
  }, []);
  useEffect(() => {
    if (!config?.providers.facebook) return;
    facebookReady ||= script('admin-facebook-sdk', 'https://connect.facebook.net/vi_VN/sdk.js').then(() => { window.FB.init({ appId: config.facebook.appId, cookie: false, xfbml: false, version: config.facebook.version, autoLogAppEvents: false }); }).catch(e => { facebookReady = null; throw e; });
    facebookReady.catch(() => {});
  }, [config]);
  async function facebook() { setError(''); try { await facebookReady; if (!window.FB) throw Error('server_unavailable'); window.FB.login(result => { if (result.authResponse?.accessToken) social('facebook', result.authResponse.accessToken); }, { scope: 'public_profile' }); } catch (failure) { setError(message(failure)); } }
  async function login(event) { event.preventDefault(); setBusy(true); setError(''); try { await api('/api/v1/auth/admin-login', 'POST', { username, password }); setPassword(''); await enter(); } catch (failure) { setError(message(failure)); } finally { setBusy(false); } }
  return <main className="login-shell"><section className="login-story"><a href="/" className="brand">manga<span>tool</span><b>●</b></a><span className="console-label">CONSOLE / QUẢN TRỊ ỨNG DỤNG</span><div><p className="overline">MỘT KHÔNG GIAN. MỌI NỘI DUNG.</p><h1>Những câu chuyện hay<br />bắt đầu từ đây<span>.</span></h1><p>Quản lý tác phẩm, kết nối người viết và xây dựng một cộng đồng đọc lành mạnh.</p></div><div className="login-mini"><span>01 / Nội dung</span><span>02 / Cộng đồng</span><span>03 / Vận hành</span></div><div className="orb orb-one" /><div className="orb orb-two" /></section>
    <section className="login-panel"><div className="login-card"><div className="login-symbol">M<span>↗</span></div><p className="overline">CHÀO MỪNG TRỞ LẠI</p><h2>Đăng nhập quản trị</h2><p className="muted">Sử dụng tài khoản được cấp quyền để vào bảng điều khiển.</p>
      {error && <div className="notice error" role="alert">{error}</div>}
      {session && <button className="link-button" onClick={async () => { try { await api('/api/v1/auth/logout', 'POST'); setSession(false); setError(''); } catch (failure) { setError(message(failure)); } }}>Đăng xuất để đổi tài khoản</button>}
      <form onSubmit={login}><label>Tên đăng nhập<input name="username" autoComplete="username" required maxLength={120} value={username} onChange={e => setUsername(e.target.value)} placeholder="Nhập tên tài khoản" /></label><label>Mật khẩu<input name="password" type="password" autoComplete="current-password" required maxLength={256} value={password} onChange={e => setPassword(e.target.value)} placeholder="Nhập mật khẩu" /></label><button className="primary login-submit" disabled={busy}>{busy ? 'Đang đăng nhập…' : 'Vào bảng điều khiển'}<span>→</span></button></form>
      <div className="divider"><span>hoặc tài khoản đã được cấp quyền</span></div><div ref={googleButton} className="google-button" aria-label="Đăng nhập bằng Google" />
      {config?.providers.facebook && <button className="facebook-button" disabled={busy} onClick={facebook}><strong>f</strong>Tiếp tục với Facebook</button>}
      <p className="login-footnote">Khu vực dành cho quản trị viên và biên tập viên MangaTool.</p></div><p className="login-copyright">MangaTool Console · Quản lý nội dung</p></section></main>;
}
