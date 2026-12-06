import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
const specialists = await import('../specialists.mjs').catch(()=>null);

test('a Spring Boot Angular brief recruits matching specialists and independent testers',()=>{
  assert.ok(specialists,'the specialist catalogue exists');
  const ids=specialists.recommend('API Spring Boot avec interface Angular et PostgreSQL');
  for (const id of ['dev_spring_boot','dev_angular','ingenieur_postgresql','testeur_java','testeur_angular']) {
    assert.ok(ids.includes(id),id);
  }
  assert.ok(!ids.includes('dev_react'));
  assert.deepEqual(specialists.recommend('Bonjour Max'),[]);
});

test('manual priorities are validated and deduplicated without discarding automatic matches',()=>{
  assert.ok(specialists);
  assert.deepEqual(specialists.choose('Angular',['dev_spring_boot','dev_spring_boot']),
    ['dev_spring_boot','dev_angular','testeur_angular']);
  assert.throws(()=>specialists.choose('Angular',['unknown']),/inconnu/);
  assert.throws(()=>specialists.choose('Angular','dev_angular'),/liste/);
});

test('profiles become loadable Codex roles with stack-specific guidance and no model override',()=>{
  assert.ok(specialists);
  const fixture=join(dirname(fileURLToPath(import.meta.url)),'.specialists-');
  const dir=mkdtempSync(fixture);
  try {
    const config=specialists.configureRoles(dir);
    assert.ok(specialists.catalogue.length>=30);
    assert.equal(new Set(specialists.catalogue.map(p=>p.id)).size,specialists.catalogue.length);
    for (const id of ['dev_spring_boot','dev_angular']) {
      const contents=readFileSync(config['agents.'+id+'.config_file'],'utf8');
      assert.match(contents,/developer_instructions = "/);
      assert.ok(contents.includes(id));
      assert.ok(!/^model\s*=/m.test(contents));
      assert.match(contents,/version/i);
      assert.ok(config['agents.'+id+'.description'].length>10);
    }
    assert.match(specialists.instructionsFor('dev_spring_boot'),/mvnw/);
    assert.match(specialists.instructionsFor('dev_angular'),/package.json/);
  } finally {rmSync(dir,{recursive:true,force:true});}
});

test('specialist identities retain their desk role for native events and historical agents',async()=>{
  assert.ok(specialists);
  const {createMission,consume}=await import('../events.mjs');
  const mission=createMission('API');mission.root='root';
  consume(mission,{method:'item/completed',params:{threadId:'root',item:{
    type:'subAgentActivity',kind:'started',agentPath:'/root/dev_spring_boot_2',agentThreadId:'spring'
  }}});
  assert.equal(mission.agents.spring.role,'dev');
  assert.equal(mission.agents.spring.specialty,'dev_spring_boot');
  assert.equal(specialists.identify('dev_angular_3').id,'dev_angular');
  assert.equal(specialists.identify('dev_angular_unknown'),null);
});
