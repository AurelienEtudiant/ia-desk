import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
const files = await import('../files.mjs').catch(()=>null);
const fixture = join(dirname(fileURLToPath(import.meta.url)),'.fixture-');

test('the file tool writes a requested UTF-8 deliverable inside its mission',()=>{
  assert.ok(files,'the scoped file tool exists');
  const dir=mkdtempSync(fixture);
  try {
    const result=files.fileRequest(dir,{tool:'ecrire_livrable',arguments:{path:'livraison/été.txt',content:'42'}});
    assert.equal(result.success,true,result.contentItems[0].text);
    assert.equal(readFileSync(join(dir,'livraison','été.txt'),'utf8'),'42');
  } finally {rmSync(dir,{recursive:true,force:true});}
});
test('the file tool rejects escape paths and Windows device names',()=>{
  assert.ok(files,'the scoped file tool exists');
  const dir=mkdtempSync(fixture);
  try {
    for(const path of ['../dehors.txt','C:/ailleurs.txt','rapport.txt:autre','NUL.txt','.codex/config.toml']) {
      assert.equal(files.fileRequest(dir,{tool:'ecrire_livrable',arguments:{path,content:'42'}}).success,false,path);
    }
  } finally {rmSync(dir,{recursive:true,force:true});}
});
