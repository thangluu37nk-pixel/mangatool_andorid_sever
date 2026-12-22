import { authenticate } from '../../../../../lib/server/firebase-auth.js';
import { configuredRepository } from '../../../../../lib/server/github-data.js';
import { accountHandlers } from '../../../../../lib/server/account-handlers.js';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const { GET, POST, PUT } = accountHandlers({ authenticate, repository: configuredRepository });
