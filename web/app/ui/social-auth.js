"use client";
import { accountIdentity, accountError, connectAccount, disconnectAccount } from './local-store.js';
import { remoteJson } from '../../lib/remote-json.js';
let start, resuming, googleInitialized = false, googleBusy;
const scripts = new Map();
function loadScript(id, src) {
  if (!scripts.has(id)) scripts.set(id, new Promise((resolve, reject) => {
    const element = document.createElement('script'); element.id = id; element.src = src; element.async = true;
    const timeout = setTimeout(() => { element.remove(); scripts.delete(id); reject(Error('provider_sdk_unavailable')); }, 20000);
    element.onload = () => { clearTimeout(timeout); resolve(); };
    element.onerror = () => { clearTimeout(timeout); element.remove(); scripts.delete(id); reject(Error('provider_sdk_unavailable')); };
    document.head.appendChild(element);
  }));
  return scripts.get(id);
}
async function exchange(provider, credential) {
  const { response, body } = await remoteJson('/api/v1/auth/login', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ provider, credential, channel: 'web' }) });
  if (!response.ok) throw Error(body?.error || 'login_failed');
  return connectAccount(async () => null);
}
export async function resumeAccount() {
  if (accountIdentity()) return true;
  if (!resuming) resuming = (async () => {
    const { response, body } = await remoteJson('/api/v1/auth/session', { credentials: 'same-origin' });
    if (response.status === 401) return false;
    if (!response.ok) throw Error(body?.error || 'server_unavailable');
    return connectAccount(async () => null);
  })().catch(error => { accountError(error.message); return false; }).finally(() => { resuming = null; });
  return resuming;
}
async function facebookSdk(config) {
  if (!window.FB) await loadScript('mangatool-facebook-sdk', 'https://connect.facebook.net/vi_VN/sdk.js');
  if (!window.FB) throw Error('provider_sdk_unavailable');
  window.FB.init({ appId: config.facebook.appId, cookie: false, xfbml: false, version: config.facebook.version, autoLogAppEvents: false });
}
export function initializeSocialAuth() {
  if (!start) start = (async () => {
    const { response, body: config } = await remoteJson('/api/v1/auth/config');
    if (!response.ok || !config) throw Error(config?.error || 'authentication_not_configured');
    if (config.providers.facebook) facebookSdk(config).catch(() => {});
    if (config.storageReady) await resumeAccount();
    return config;
  })().catch(error => { start = null; throw error; });
  return start;
}
export async function mountGoogleButton(element, onBusy) {
  const config = await initializeSocialAuth();
  if (!config.providers.google) return false;
  await loadScript('mangatool-google-sdk', 'https://accounts.google.com/gsi/client');
  if (!window.google?.accounts?.id) throw Error('provider_sdk_unavailable');
  googleBusy = onBusy;
  if (!googleInitialized) {
    window.google.accounts.id.initialize({ client_id: config.googleClientId, auto_select: false, callback: async result => {
      googleBusy?.(true);
      try {
        if (!config.storageReady) throw Error('storage_not_configured');
        await exchange('google', result.credential);
      } catch (error) { accountError(error.message); }
      finally { googleBusy?.(false); }
    } });
    googleInitialized = true;
  }
  window.google.accounts.id.renderButton(element, { type: 'standard', theme: 'outline', size: 'large', text: 'signin_with', locale: 'vi', width: 320 });
  return true;
}
export async function signInProvider(provider) {
  try {
    const config = await initializeSocialAuth();
    if (!config.providers[provider]) throw Error('authentication_not_configured');
    if (!config.storageReady) throw Error('storage_not_configured');
    if (provider !== 'facebook') throw Error('provider_sdk_unavailable');
    await facebookSdk(config);
    const credential = await new Promise((resolve, reject) => window.FB.login(result => {
      if (result.authResponse?.accessToken) resolve(result.authResponse.accessToken);
      else reject(Error('cancelled'));
    }, { scope: 'public_profile', return_scopes: false }));
    await exchange('facebook', credential);
  } catch (error) { accountError(error.message); }
}
export async function signOutProvider() {
  const done = await disconnectAccount(async () => {
    const { response, body } = await remoteJson('/api/v1/auth/logout', { method: 'POST', credentials: 'same-origin' });
    if (!response.ok) throw Error(body?.error || 'server_unavailable');
  });
  if (done) window.google?.accounts?.id.disableAutoSelect();
}
