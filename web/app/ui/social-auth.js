"use client";
import { initializeApp, getApps } from 'firebase/app';
import { getAuth, onAuthStateChanged, GoogleAuthProvider, FacebookAuthProvider, signInWithPopup, signOut } from 'firebase/auth';
import { accountIdentity, accountError, connectAccount, disconnectAccount } from './local-store.js';
import { remoteJson } from '../../lib/remote-json.js';
let start, firebaseAuth;
export async function resumeAccount() {
  if (firebaseAuth?.currentUser && !accountIdentity()) return connectAccount(() => firebaseAuth.currentUser.getIdToken());
}
export function initializeSocialAuth() {
  if (!start) start = (async () => {
    const { response, body: config } = await remoteJson('/api/v1/auth/config');
    if (!response.ok) throw Error('authentication_not_configured');
    if (!config) throw Error('server_starting');
    if (!config.firebase?.apiKey || !config.firebase?.appId) return config;
    const app = getApps().find(item => item.name === 'mangatool-web') || initializeApp(config.firebase, 'mangatool-web');
    firebaseAuth = getAuth(app);
    onAuthStateChanged(firebaseAuth, user => { if (user) resumeAccount(); });
    return config;
  })().catch(error => { start = null; throw error; });
  return start;
}
export async function signInProvider(provider) {
  try {
    const config = await initializeSocialAuth();
    if (!firebaseAuth || !config.providers?.[provider]) throw Error('authentication_not_configured');
    await signInWithPopup(firebaseAuth, provider === 'google' ? new GoogleAuthProvider() : new FacebookAuthProvider());
    await resumeAccount();
  } catch (error) { accountError(error.code || error.message); }
}
export async function signOutProvider() {
  if (await disconnectAccount()) await signOut(firebaseAuth);
}
