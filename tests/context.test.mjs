import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs';
import {dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
const context=await import('../context.mjs').catch(()=>null);
test('context searches skip generated and hidden files and return bounded code excerpts',async()=>{
  assert.ok(context,'the local context MCP exists');
  const dir=mkdtempSync(join(dirname(fileURLToPath(import.meta.url)),'.context-'));
  try {
    mkdirSync(join(dir,'node_modules'));mkdirSync(join(dir,'.git'));
    writeFileSync(join(dir,'App.java'),Array.from({length:220},(_,i)=>'ligne '+(i+1)+(i===129?' public class Demo {}':'')).join('\n'));
    writeFileSync(join(dir,'node_modules','bad.js'),'public class Demo');
    writeFileSync(join(dir,'.git','private'),'public class Demo');
    const tools=context.createContext(dir,join(dir,'cache'));
    const hits=await tools.call('rechercher_code',{query:'class Demo'});
    assert.equal(hits.matches.length,1);
    assert.equal(hits.matches[0].path,'App.java');
    assert.equal(hits.matches[0].line,130);
    const excerpt=await tools.call('lire_extrait',{path:'App.java',line:125,limit:8});
    assert.match(excerpt.text,/130:.*class Demo/);
    assert.equal(excerpt.nextLine,133);
    await assert.rejects(tools.call('lire_extrait',{path:'../private.txt'}),/chemin/i);
    await assert.rejects(tools.call('lire_extrait',{path:'.git/private'}),/chemin/i);
    await assert.rejects(tools.call('consulter_documentation',{url:'http://127.0.0.1/admin',question:'API'}),/officielle/i);
  } finally {rmSync(dir,{recursive:true,force:true});}
});
test('documentation excerpts favour the requested topic and fit the output budget',()=>{
  assert.ok(context);
  const text='Navigation du site\n\n'+('Informations générales. '.repeat(400))+
    '\n\nValidation des formulaires\nLes erreurs du formulaire sont affichées près du champ.';
  const result=context.documentationExcerpt(text,'validation formulaire');
  assert.match(result,/erreurs du formulaire/);
  assert.ok(result.length<=6000);
});
