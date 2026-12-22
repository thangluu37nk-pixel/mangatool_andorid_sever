import { getApps, initializeApp, cert, applicationDefault } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { DataError } from './github-data.js';
export function publicAuthConfig() {
  const firebase = { apiKey: process.env.FIREBASE_WEB_API_KEY || '', appId: process.env.FIREBASE_WEB_APP_ID || '', projectId: process.env.FIREBASE_PROJECT_ID || '', authDomain: process.env.FIREBASE_AUTH_DOMAIN || '' };
  const android = { apiKey: process.env.FIREBASE_ANDROID_API_KEY || firebase.apiKey, appId: process.env.FIREBASE_ANDROID_APP_ID || '', projectId: firebase.projectId };
  const configured = Boolean(firebase.apiKey && firebase.appId && firebase.projectId && firebase.authDomain);
  return { firebase, android, googleClientId: process.env.GOOGLE_WEB_CLIENT_ID || '', facebook: { appId: process.env.FACEBOOK_APP_ID || '', clientToken: process.env.FACEBOOK_CLIENT_TOKEN || '' }, providers: { google: configured && Boolean(process.env.GOOGLE_WEB_CLIENT_ID), facebook: configured && Boolean(process.env.FACEBOOK_APP_ID) } };
}
export async function authenticate(request) {
  const header = request.headers.get('authorization') || '';
  if (!header.startsWith('Bearer ')) throw new DataError('authentication_required', 401);
  if (!process.env.FIREBASE_PROJECT_ID) throw new DataError('authentication_not_configured');
  if (process.env.NODE_ENV === 'production' && process.env.FIREBASE_AUTH_EMULATOR_HOST) throw new DataError('emulator_not_allowed');
  let app = getApps().find(item => item.name === 'mangatool-auth');
  if (!app) {
    const serviceAccount = process.env.FIREBASE_ADMIN_SERVICE_ACCOUNT_JSON;
    app = initializeApp({ projectId: process.env.FIREBASE_PROJECT_ID, credential: serviceAccount ? cert(JSON.parse(serviceAccount)) : applicationDefault() }, 'mangatool-auth');
  }
  let token;
  try { token = await getAuth(app).verifyIdToken(header.slice(7)); }
  catch { throw new DataError('invalid_session', 401); }
  if (!['google.com', 'facebook.com'].includes(token.firebase?.sign_in_provider)) throw new DataError('social_login_required', 403);
  return { id: token.uid, name: token.name || '', provider: token.firebase.sign_in_provider };
}
