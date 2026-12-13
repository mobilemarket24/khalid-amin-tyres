// Only a branch-specific deploy preview receives a per-deploy sealing key.
// Never write a Wheel-Size key to a build file, even when one exists at runtime.
import { randomBytes } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { rims } from '../src/data/labRims.mjs';

const origin = process.env.DEPLOY_PRIME_URL?.replace(/\/$/, '');
if (process.env.CONTEXT === 'deploy-preview' && process.env.HEAD === 'preview/wheel-lab-uae') {
  if (!/^https:\/\/deploy-preview-\d+--whimsical-stardust-fc2c1d\.netlify\.app$/.test(origin)) {
    throw new Error('Unrecognized trial origin');
  }
  // Bundle only these approved product photos for multipart upload. No runtime
  // dependency on the store CDN, user-supplied files or remote image URLs.
  const {default:sharp}=await import('sharp');
  const uploads={};
  for(const rim of rims){
    const source=readFileSync('public'+rim.path);
    const {width,height,format}=await sharp(source).metadata();
    if(!width||!height||Math.min(width,height)<250 || Math.max(width,height)>2000)
      throw new Error('Review wheel image dimensions: '+rim.name);
    const bytes=format==='jpeg'?source:await sharp(source).jpeg({quality:94}).toBuffer();
    if(bytes.length>1000000)throw new Error('Review wheel image size: '+rim.name);
    uploads[rim.file]=bytes.toString('base64');
  }
  const config = {
    uploads,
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
