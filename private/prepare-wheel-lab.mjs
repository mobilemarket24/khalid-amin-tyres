// Only a branch-specific deploy preview receives a per-deploy sealing key.
// Never write a Wheel-Size key to a build file, even when one exists at runtime.
import { randomBytes } from 'node:crypto';
import { writeFileSync } from 'node:fs';

const origin = process.env.DEPLOY_PRIME_URL?.replace(/\/$/, '');
if (process.env.CONTEXT === 'deploy-preview' && process.env.HEAD === 'preview/wheel-lab-uae') {
  if (!/^https:\/\/deploy-preview-\d+--whimsical-stardust-fc2c1d\.netlify\.app$/.test(origin)) {
    throw new Error('Unrecognized trial origin');
  }
  const config = {
    origin,
    seal: randomBytes(32).toString('hex'),
    authUrl: process.env.PUBLIC_SUPABASE_URL,
    anon: process.env.PUBLIC_SUPABASE_ANON_KEY,
  };
  if (!config.anon || new URL(config.authUrl).hostname !== 'hzkcofnklmwbhcbybstu.supabase.co') {
    throw new Error('Admin service not configured');
  }
  writeFileSync('netlify/functions/wheel-lab.mjs',
    "import { createHandler } from '../../private/wheel-server.mjs';\n" +
    "export const handler = createHandler(" + JSON.stringify(config) + ");\n",
    {mode:0o600});
}
