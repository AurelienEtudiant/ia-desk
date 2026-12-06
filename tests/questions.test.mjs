import test from 'node:test';
import assert from 'node:assert/strict';
import {questionFor,answerFor} from '../questions.mjs';
test('MCP approval forms keep booleans typed and decline clears their content',()=>{
  const question=questionFor({method:'mcpServer/elicitation/request',params:{
    mode:'form',message:'Autoriser cette mise à jour ?',requestedSchema:{
      properties:{approved:{type:'boolean',title:'Autoriser'}},required:['approved']
    }
  }});
  const answer=answerFor(question,{approved:false});
  assert.equal(answer.content.approved,false);
  assert.equal(answer.action,'accept');
  assert.equal(answerFor(question,{},true).action,'decline');
  assert.throws(()=>answerFor(question,{approved:'true'}),/oui\/non/);
});
test('native questions return answers under their original identifiers',()=>{
  const question=questionFor({method:'item/tool/requestUserInput',params:{questions:[
    {id:'site',question:'Quel site Jira ?',options:[{label:'Équipe A'},{label:'Équipe B'}]}
  ]}});
  assert.deepEqual(answerFor(question,{site:'Équipe B'}),{answers:{site:{answers:['Équipe B']}}});
});
