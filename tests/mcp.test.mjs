import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {createInterface} from 'node:readline';
import {fileURLToPath} from 'node:url';

test('the MCP serves profile discovery and focused guides over stdio',async()=>{
  const root=fileURLToPath(new URL('../',import.meta.url));
  const proc=spawn(process.execPath,[fileURLToPath(new URL('../context-mcp.mjs',import.meta.url)),root,root],
    {stdio:['pipe','pipe','pipe'],windowsHide:true});
  const pending=new Map();let sequence=0;
  const lines=createInterface({input:proc.stdout});
  lines.on('line',line=>{
    const message=JSON.parse(line);
    pending.get(message.id)?.(message);
    pending.delete(message.id);
  });
  const call=(method,params)=>new Promise((resolve,reject)=>{
    const id=++sequence;
    const timer=setTimeout(()=>reject(Error('MCP timeout')),5000);
    pending.set(id,message=>{clearTimeout(timer);resolve(message);});
    proc.stdin.write(JSON.stringify({jsonrpc:'2.0',id,method,params})+'\n');
  });
  try {
    const init=await call('initialize',{protocolVersion:'2024-11-05',capabilities:{},clientInfo:{name:'test',version:'1'}});
    assert.equal(init.result.serverInfo.name,'pixel-context');
    const tools=await call('tools/list',{});
    assert.equal(tools.result.tools.length,4);
    assert.ok(tools.result.tools.every(tool=>tool.annotations.readOnlyHint && !tool.annotations.destructiveHint));
    const profile=await call('tools/call',{name:'profil_specialiste',arguments:{id:'dev_spring_boot'}});
    const result=JSON.parse(profile.result.content[0].text);
    assert.match(result.instructions,/mvnw verify/);
    assert.equal(result.id,'dev_spring_boot');
    assert.equal(profile.result.isError,false);
  } finally {lines.close();proc.stdin.end();proc.kill();}
});
