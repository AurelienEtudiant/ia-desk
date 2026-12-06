export function questionFor(request) {
  const p=request.params;
  if(['item/tool/requestUserInput','tool/requestUserInput'].includes(request.method)) {
    return {title:'Max a besoin de ta réponse',mode:'answers',fields:p.questions.map(q=>({
      key:q.id,label:q.question,type:'string',required:true,options:q.options?.map(o=>o.label)
    }))};
  }
  if(request.method!=='mcpServer/elicitation/request') return null;
  if(p.mode==='url') {
    const url=new URL(p.url);
    if(url.protocol!=='https:') throw Error('Lien de vérification incompatible.');
    return {title:p.message,mode:'url',url:url.href,fields:[]};
  }
  if(!['form','openai/form','openaiForm'].includes(p.mode)) return null;
  const schema=p.requestedSchema;
  return {title:p.message,mode:'form',fields:Object.entries(schema.properties || {}).map(([key,value])=>({
    key,label:value.title || value.description || key,type:value.type || 'string',
    required:schema.required?.includes(key) || false,options:value.enum
  }))};
}
export function answerFor(question,values={},decline=false) {
  if(question.mode==='answers') {
    return {answers:Object.fromEntries(question.fields.map(field=>[field.key,{answers:[
      decline?'Refusé par l’utilisateur':String(values[field.key] || '')
    ]}]))};
  }
  if(decline) return {action:'decline',content:null,_meta:null};
  if(question.mode==='url') return {action:'accept',content:null,_meta:null};
  const content=Object.create(null);
  for(const field of question.fields) {
    let value=values[field.key];
    if(value===undefined||value==='') {
      if(field.required) throw Error('Une réponse est nécessaire pour '+field.label+'.');
      continue;
    }
    if(field.type==='boolean') {
      if(typeof value!=='boolean') throw Error('Réponse oui/non attendue.');
    } else if(['number','integer'].includes(field.type)) {
      value=Number(value);
      if(!Number.isFinite(value)||(field.type==='integer'&&!Number.isInteger(value))) throw Error('Nombre invalide.');
    } else if(field.type!=='string') throw Error('Format de réponse non pris en charge.');
    if(field.options&&!field.options.includes(value)) throw Error('Choix invalide.');
    content[field.key]=value;
  }
  return {action:'accept',content,_meta:null};
}
