import { test } from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,rmSync,mkdirSync,writeFileSync,copyFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {guard,privatePath} from '../scripts/safe-files.mjs';
test('keep local recovery materials and team environment files out of source control',()=>{
 for(const path of ['x/KAT-Backup-2000-01-01.zip','KAT-Recovery-Key-example.txt','d/KAT-recovery-key-test.txt','.env.preview','x/kat-backup-old/a']) assert.equal(privatePath(path),true);
 for(const path of ['.env.example','src/data/recovery.ts','public/oils.webp','docs/release.sql'])assert.equal(privatePath(path),false);
});
test('catch a forced add and untracked private files in public output using empty test files',t=>{
 const cwd=mkdtempSync(join(tmpdir(),'kat-check-'));
 t.after(()=>rmSync(cwd,{recursive:true,force:true}));
 const git=(...a)=>execFileSync('git',a,{cwd,encoding:'utf8',env:Object.fromEntries(Object.entries(process.env).filter(([k])=>!k.startsWith('GIT_')))});
 git('init','-q');
 copyFileSync(new URL('../.gitignore',import.meta.url),join(cwd,'.gitignore'));
 mkdirSync(join(cwd,'sample'));
 const name='sample/KAT-Recovery-Key-example.txt';
 writeFileSync(join(cwd,name),'');
 for(const f of [name,'KAT-Backup-example.zip'])assert.ok(git('check-ignore',f).trim());
 guard('build',cwd);git('add','-f',name);
 assert.throws(()=>guard('index',cwd),/Private/);
 for(const d of ['public','dist']){
   mkdirSync(join(cwd,d));writeFileSync(join(cwd,d,'kat-backup-example.zip'),'');
   assert.throws(()=>guard(d==='public'?'build':'output',cwd),/Private/);
 }
});
