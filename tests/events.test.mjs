import test from 'node:test';
import assert from 'node:assert/strict';

const model = await import('../events.mjs').catch(() => null);
test('a native spawn recruits its tagged specialist and a wait delivers the report', () => {
  assert.ok(model, 'the Codex event adapter exists');
  const mission = model.createMission('Créer un jeu');
  mission.root = 'chief';
  function item(value) {
    model.consume(mission, {method:'item/completed', params:{threadId:'chief', item:{
      type:'collabAgentToolCall', receiverThreadIds:['qa-1'], ...value
    }}});
  }
  item({id:'1', tool:'spawnAgent', prompt:'[TESTEUR] Vérifie le score', status:'completed',
    agentsStates:{'qa-1':{status:'running'}}});
  assert.equal(mission.agents['qa-1'].role, 'testeur');
  assert.equal(mission.agents['qa-1'].state, 'working');
  item({id:'2', tool:'wait', agentsStates:{'qa-1':{status:'completed', message:'Score vérifié.'}}});
  assert.equal(mission.agents['qa-1'].report, 'Score vérifié.');
  assert.equal(mission.agents['qa-1'].state, 'done');
});

test('a failed root turn cannot be shown as a delivered mission', () => {
  assert.ok(model, 'the Codex event adapter exists');
  const mission = model.createMission('Essai');
  mission.root = 'chief';
  model.consume(mission,{method:'turn/completed',params:{threadId:'chief',
    turn:{status:'failed',error:{message:'Connexion refusée'}}}});
  assert.equal(mission.status, 'failed');
  assert.match(mission.log.at(-1).text, /Connexion refusée/);
});

test('native contact events show exchanges when the protocol omits the message body', () => {
  const mission = model.createMission('Essai');
  mission.root = 'chief';
  for (const kind of ['started','interacted']) {
    const event = {params:{threadId:'chief',item:{
      id:kind,type:'subAgentActivity',kind,agentThreadId:'qa',agentPath:'/root/testeur'
    }}};
    model.consume(mission,{...event,method:'item/started'});
    model.consume(mission,{...event,method:'item/completed'});
  }
  assert.equal(mission.agents.qa.role,'testeur');
  assert.deepEqual(mission.log.map(e=>[e.kind,e.target]),[['hire','qa'],['message','qa']]);
});

test('cumulative usage snapshots replace prior counters and keep child usage separate',()=>{
  const mission=model.createMission('Essai');mission.root='root';
  const item={type:'subAgentActivity',kind:'started',agentPath:'/root/dev_angular',agentThreadId:'child'};
  model.consume(mission,{method:'item/completed',params:{threadId:'root',item}});
  const total={inputTokens:1000,cachedInputTokens:500,outputTokens:80,totalTokens:1080};
  for(let i=0;i<2;i++) model.consume(mission,{method:'thread/tokenUsage/updated',params:{threadId:'root',tokenUsage:{total}}});
  model.consume(mission,{method:'thread/tokenUsage/updated',params:{threadId:'child',tokenUsage:{total:{...total,inputTokens:600}}}});
  assert.equal(mission.usage.root.input,1000);
  assert.equal(mission.usage.root.cached,500);
  assert.equal(mission.usage.child.input,600);
});
