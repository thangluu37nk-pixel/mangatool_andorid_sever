import { cpSync, existsSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const output = join(root, '.next', 'standalone');
if (!existsSync(join(output, 'server.js'))) throw Error('Run next build before preparing the standalone server.');
mkdirSync(join(output, '.next'), { recursive: true });
cpSync(join(root, 'public'), join(output, 'public'), { recursive: true });
cpSync(join(root, '.next', 'static'), join(output, '.next', 'static'), { recursive: true });
console.log('Standalone server includes public files and Next.js static assets.');
