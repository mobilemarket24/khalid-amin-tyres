// File names and types only. Never open recovery data or echo sensitive paths.
import {execFileSync} from 'node:child_process';
import {readdirSync, existsSync, lstatSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
export const privatePath = path => path.split(/[\\/]/).some(name =>
  /^kat[-_ ](?:backup|recovery[-_ ]key)/i.test(name) ||
  /^\.env(?:\..*)?$/i.test(name) && name !== '.env.example' ||
  /\.(?:pem|key|p12|pfx|dump|sql\.gz)$/i.test(name));
function check(paths) {
  if(paths.some(privatePath)) throw Error('Private backup, environment file or key detected. Keep it outside the site and unstage it before continuing.');
}
function walk(dir) {
  if(!existsSync(dir))return;
  if(lstatSync(dir).isSymbolicLink())throw Error('Unexpected link in a public folder.');
  for (const item of readdirSync(dir,{withFileTypes:true})){
    check([item.name]);
    if(item.isSymbolicLink())throw Error('Links are not allowed inside public assets.');
    if(item.isDirectory())walk(join(dir,item.name));
  }
}
export function guard(mode, cwd=process.cwd()) {
  if(mode==='output'){walk(join(cwd,'dist'));return;}
  if(mode!=='index'&&mode!=='build')throw Error('Unknown check');
  if(mode==='index'||existsSync(join(cwd,'.git'))){
    const tracked=execFileSync('git',['ls-files','-z','--cached'],{cwd,encoding:'utf8',maxBuffer:8*1024*1024});
    check(tracked.split('\0'));
  }
  walk(join(cwd,'public'));
}
if(process.argv[1] && pathToFileURL(resolve(process.argv[1])).href===import.meta.url) {
  try{guard(process.argv[2]);}
  catch(err){ console.error('KAT file guard stopped this operation.',err.message); process.exitCode=1; }
}
