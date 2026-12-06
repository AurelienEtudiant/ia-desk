import { randomUUID } from 'node:crypto';
import {identify} from './specialists.mjs';

export function createMission(brief, demo = false) {
  return {
    id: randomUUID(), brief, demo, status:'starting', createdAt: Date.now(), result:'',
    root:null, turn:null, agents: Object.create(null), log:[], files:[]
  };
}

export function log(mission, kind, actor, title, text = '', target = null) {
  mission.log.push({id:randomUUID(), time:Date.now(), kind, actor, target, title, text:String(text).slice(0,24000)});
  if (mission.log.length > 650) mission.log.shift();
}

const roles = /\[(DEV|TESTEUR|ANALYSTE|CONCEPTEUR|DESIGNER|INGENIEUR)\]/i;
const names = ['dev','testeur','analyste','concepteur','designer','ingenieur'];
const agentStatus = {
  pendingInit:'joining', running:'working', completed:'done',
  errored:'failed', interrupted:'stopped', shutdown:'done', notFound:'failed'
};

function agent(m, id, role = 'specialiste') {
  return m.agents[id] ??= {id, role, state:'joining', assignment:'', report:'', activity:''};
}
function setSpecialty(child,value) {
  const profile=identify(value);
  if(profile) {
    child.role=profile.role;
    child.specialty=profile.id;
    child.specialtyTitle=profile.title;
  }
}

function collaboration(m, item, actor, done) {
  const tool = item.tool;
  if (tool === 'wait' && actor === m.root) agent(m,actor).state = done ? 'working' : 'waiting';
  if (!done && tool !== 'wait') return false;
  if (!done) return true;
  const prompt = item.prompt || '';
  for (const id of item.receiverThreadIds || []) {
    if (id === m.root) continue;
    const child = agent(m,id);
    const state = item.agentsStates?.[id];
    const tag = prompt.match(roles)?.[1].toLowerCase();
    if (tool === 'spawnAgent') {
      if (tag) child.role = tag;
      setSpecialty(child,prompt.match(/\[PROFIL:([a-z0-9_]+)\]/i)?.[1]);
      child.assignment = prompt;
      child.activity = 'Prend son poste';
      if (!child.recruited) {
        log(m,'hire',actor,'Recrutement',prompt,id);
        child.recruited = true;
      }
    }
    if (['sendInput','sendMessage','resumeAgent','followupTask'].includes(tool)) {
      if (tool !== 'sendMessage') child.state = 'working';
      log(m,'message',actor,tool === 'sendMessage' ? 'Message transmis' : 'Nouvelle consigne',prompt,id);
    }
    if (state && agentStatus[state.status]) {
      child.state = agentStatus[state.status];
      if (state.message && child.report !== state.message) {
        child.report = state.message;
        log(m,'report',id,child.state === 'failed' ? 'Erreur du spécialiste' : 'Retour au chef',state.message,actor);
      }
    }
  }
  return true;
}

export function consume(m, {method, params:p = {}}) {
  if (!m.root || !['starting','running','stopping'].includes(m.status)) return false;
  if (method === 'thread/started' && m.agents[p.thread?.id]) {
    m.agents[p.thread.id].nickname = p.thread.agentNickname;
    setSpecialty(m.agents[p.thread.id],p.thread.agentRole);
    return true;
  }
  if (p.threadId !== m.root && !m.agents[p.threadId]) return false;
  const root = p.threadId === m.root;
  const current = agent(m,p.threadId,root ? 'chef' : 'specialiste');
  if(method==='thread/tokenUsage/updated') {
    const total=p.tokenUsage?.total;
    if(!total) return false;
    m.usage ??= {};
    m.usage[p.threadId]={
      input:total.inputTokens || 0,cached:total.cachedInputTokens || 0,
      output:total.outputTokens || 0,total:total.totalTokens || 0
    };
    return true;
  }
  if (method === 'turn/started') {
    if (root) { m.turn = p.turn.id; if (m.status !== 'stopping') m.status = 'running'; }
    current.state = 'working';
    return true;
  }
  if (method === 'turn/completed') {
    const status = p.turn.status;
    current.state = status === 'completed' ? 'done' : status === 'interrupted' ? 'stopped' : 'failed';
    if (root) {
      m.status = current.state;
      m.endedAt = Date.now();
      for (const a of Object.values(m.agents)) {
        if (['joining','working','waiting'].includes(a.state)) a.state = 'stopped';
      }
      log(m,status === 'completed' ? 'finish' : 'error',p.threadId,
        status === 'completed' ? 'Mission terminée' : status === 'interrupted' ? 'Mission interrompue' : 'Échec de la mission',
        p.turn.error?.message || '');
    }
    return true;
  }
  if (method === 'turn/plan/updated') {
    const plan = (p.plan || []).map(step => (step.status === 'completed' ? '✓ ' : '• ') + step.step);
    if (root) m.plan = plan;
    return true;
  }
  if (!['item/started','item/completed'].includes(method) || !p.item) return false;
  const item = p.item;
  const done = method === 'item/completed';
  if (item.type === 'collabAgentToolCall') return collaboration(m,item,p.threadId,done);
  if (item.type === 'subAgentActivity') {
    const name = item.agentPath?.split('/').at(-1)?.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu,'');
    const role = names.find(role => name === role || name?.startsWith(role + '_'));
    const child = agent(m,item.agentThreadId,role);
    setSpecialty(child,name);
    if (item.kind === 'started' && !child.recruited) {
      child.recruited = true;
      child.state = 'working';
      child.activity = 'Prend son poste';
      log(m,'hire',p.threadId,'Recrutement','',child.id);
    }
    if (done && item.kind === 'interacted') log(m,'message',p.threadId,'Échange avec le spécialiste','',child.id);
    return true;
  }
  if (!root && item.type === 'userMessage' && done) {
    const text = item.content?.filter(part=>part.type === 'text').map(part=>part.text).join('\n') || '';
    if (text && current.assignment !== text) {
      const tag = text.match(roles)?.[1].toLowerCase();
      if (tag && current.role === 'specialiste') current.role = tag;
      setSpecialty(current,text.match(/\[PROFIL:([a-z0-9_]+)\]/i)?.[1]);
      log(m,'message',m.root,current.assignment ? 'Nouvelle consigne' : 'Consigne du spécialiste',text,current.id);
      current.assignment = text;
    }
    return true;
  }
  if (item.type === 'agentMessage' && done && item.text) {
    if (root && item.phase !== 'commentary') m.result = item.text;
    if (!root && item.phase !== 'commentary') current.report = item.text;
    log(m,root ? 'brief' : 'report',p.threadId,root ? 'Note du chef' : 'Contribution',item.text,
      !root && item.phase !== 'commentary' ? m.root : null);
    return true;
  }
  const activity = {
    commandExecution:'Exécute une commande', fileChange:'Modifie des fichiers',
    webSearch:'Consulte des sources', mcpToolCall:'Utilise un outil', plan:'Prépare le plan'
  }[item.type];
  if (!activity) return false;
  const contextTitle=item.type==='mcpToolCall'&&item.server==='pixel_context' ? {
    profil_specialiste:'Charge son guide',rechercher_code:'Recherche du code',
    lire_extrait:'Lit un extrait',consulter_documentation:'Consulte la documentation'
  }[item.tool] : null;
  current.activity = done ? 'Analyse les résultats' : contextTitle || activity;
  if(done&&contextTitle) {
    m.contextStats ??= {calls:0,documentation:0,cacheHits:0,errors:0};
    if(item.status==='failed'||item.error||item.result?.isError) {
      m.contextStats.errors=(m.contextStats.errors||0)+1;
      log(m,'error',p.threadId,'Lecture ciblée indisponible',item.error?.message || 'Le MCP n’a pas pu lire la ressource demandée.');
      return true;
    }
    m.contextStats.calls++;
    if(item.tool==='consulter_documentation') {
      try {
        const doc=JSON.parse(item.result?.content?.find(c=>c.type==='text')?.text);
        if(doc.url) {
          m.contextStats.documentation++;
          if(doc.cached) m.contextStats.cacheHits++;
        }
      } catch {}
    }
  }
  if (!done) log(m,'activity',p.threadId,contextTitle || activity,item.type === 'fileChange' ? (item.changes || []).map(f=>f.path).join('\n') : '');
  return true;
}
