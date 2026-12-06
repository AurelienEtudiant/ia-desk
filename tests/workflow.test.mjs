import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join,dirname} from 'node:path';
const workflow=await import('../workflow.mjs').catch(()=>null);
test('a ticket creates an isolated branch while the original checkout keeps its branch and changes',()=>{
  assert.ok(workflow,'the ticket workflow exists');
  const dir=mkdtempSync(join(dirname(fileURLToPath(import.meta.url)),'.git-workflow-'));
  const git=(...args)=>execFileSync('git',['-C',dir,...args],{encoding:'utf8',windowsHide:true});
  try {
    git('init','--initial-branch=main');
    writeFileSync(join(dir,'README.txt'),'initial');
    git('add','README.txt');
    git('-c','user.name=Pixel test','-c','user.email=pixel@example.invalid','commit','-m','Initial');
    writeFileSync(join(dir,'README.txt'),'modification locale');
    const folder=join(dir,'isolated');
    const result=workflow.prepareWorkspace({repository:dir,folder,ticket:'APP-42',id:'abcd-1234'});
    assert.match(result.branch,/APP-42/);
    assert.equal(git('branch','--show-current').trim(),'main');
    assert.equal(execFileSync('git',['-C',folder,'branch','--show-current'],{encoding:'utf8'}).trim(),result.branch);
    assert.match(git('diff'),/modification locale/);
    git('worktree','remove',folder);
  } finally {rmSync(dir,{recursive:true,force:true});}
});
test('ticket parsing accepts a key or Jira browse URL and rejects ambiguous input',()=>{
  assert.ok(workflow);
  assert.equal(workflow.ticketKey('APP-42'),'APP-42');
  assert.equal(workflow.ticketKey('https://team.atlassian.net/browse/APP-42'),'APP-42');
  assert.throws(()=>workflow.ticketKey('pas un ticket'),/ticket/i);
});
