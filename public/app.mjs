import {roles,mountOffice,updateOffice} from './office.mjs';

const $ = id => document.getElementById(id);
const make = (tag,text,cls) => {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (cls) node.className = cls;
  return node;
};
const busy = state => ['starting','running','stopping','working','waiting','joining'].includes(state);
const states = {
  starting:'Préparation',running:'En cours',stopping:'Arrêt en cours',working:'Au travail',
  waiting:'En attente',joining:'Arrive',done:'Terminé',stopped:'Interrompu',failed:'Bloqué',idle:'Disponible'
};
const glyph = {hire:'▸',message:'↗',report:'↳',finish:'✓',error:'!',activity:'⌘',brief:'▦'};
const clock = new Intl.DateTimeFormat('fr-FR',{hour:'2-digit',minute:'2-digit',second:'2-digit'});
const shortDate = new Intl.DateTimeFormat('fr-FR',{dateStyle:'short',timeStyle:'short'});
let desk = {history:[],active:null,engine:'unchecked'};
let selected = null;
let pending = false;
let connected = false;
let detailRole = null;
let initialized = false;
let selectionRequest = 0;
let catalogue=[];
let questionsKey='';
const priorities=new Set();
const entryNodes = new Map();
const roleNodes = new Map();
const example = 'Exemple : crée un mini-jeu où une navette collecte des cristaux. Prévois une partie de 30 secondes et un bouton Rejouer.';

mountOffice($('office'));
for(const s of roles) {
  const key = make('button');
  key.type = 'button';
  key.append(make('b',s.role),make('span','Disponible','status'));
  key.addEventListener('click',()=>showRole(s));
  $('team').append(key);
  roleNodes.set(s.id,key);
  const hot = make('button');
  hot.type = 'button';
  hot.setAttribute('aria-label',s.name+' — '+s.role);
  hot.style.left = (s.x/544*100)+'%';
  hot.style.top = (s.y/312*100)+'%';
  hot.addEventListener('click',()=>showRole(s));
  $('hotspots').append(hot);
}

function roleName(id,m = selected) {
  if (!id || id === m?.root) return id ? 'Max' : 'Bureau';
  return m?.agents[id]?.specialtyTitle || roles.find(r=>r.id===m?.agents[id]?.role)?.role || 'Spécialiste';
}
function showPanel(name) {
  for(const tab of document.querySelectorAll('[data-panel]')) {
    const selected = tab.dataset.panel===name;
    tab.setAttribute('aria-selected',String(selected));
    $(tab.dataset.panel).hidden = !selected;
  }
}
for(const tab of document.querySelectorAll('[data-panel]')) tab.addEventListener('click',()=>showPanel(tab.dataset.panel));

function currentAgents(role) {
  return Object.values(selected?.agents || {}).filter(a=>a.role===role);
}
function empty(panel,title,text,icon='▤') {
  const holder = make('div',null,'empty');
  holder.append(make('div',icon,'pixel'),make('strong',title),make('p',text));
  panel.replaceChildren(holder);
  return holder;
}
function renderJournal() {
  const panel = $('journal');
  const events = selected?.log || [];
  if(!events.length) {
    const holder = empty(panel,selected ? 'Ouverture de la mission' : 'Le bureau est prêt',
      selected ? 'Le journal se remplit à mesure que l’équipe travaille.' : 'Confie une mission à Max ou lance la démo pour voir l’équipe se mettre en place.','▦');
    if(!selected) {
      const btn = make('button','Utiliser un exemple','quiet');
      btn.type='button';
      btn.addEventListener('click',()=>{$('brief').value=example.slice(10);$('brief').focus();});
      holder.append(document.createElement('br'),btn);
    }
    entryNodes.clear();
    return;
  }
  if(!entryNodes.size) panel.replaceChildren();
  const follow = panel.scrollHeight-panel.scrollTop-panel.clientHeight<90;
  const kept = new Set(events.map(e=>e.id));
  for(const [id,node] of entryNodes) if(!kept.has(id)){node.remove();entryNodes.delete(id);}
  for(const e of events) {
    const target = e.target ? ' → '+roleName(e.target) : '';
    const meta = clock.format(e.time)+'  ·  '+roleName(e.actor)+target;
    const prior = entryNodes.get(e.id);
    if(prior){prior.querySelector('.meta').textContent=meta;continue;}
    const node = make(e.text?'details':'article',null,'entry '+e.kind);
    const content = e.text?make('summary'):node;
    content.append(make('span',meta,'meta'),make('span',(glyph[e.kind]||'·')+'  '+e.title,'kind'));
    if(e.text) {
      node.append(content,make('p',e.text));
      if(e.kind==='error') node.open=true;
    }
    panel.append(node);
    entryNodes.set(e.id,node);
  }
  if(follow) panel.scrollTop=panel.scrollHeight;
}
function renderResult() {
  const panel = $('result');
  const m = selected;
  if(!m?.result && !m?.files.length) {
    const failed = ['failed','stopped'].includes(m?.status);
    empty(panel,failed ? 'Aucune livraison complète' : 'La livraison apparaîtra ici',
      failed ? 'Consulte le journal de mission pour retrouver les détails.' : 'La synthèse de Max et les fichiers produits sont regroupés dans cet onglet.');
    return;
  }
  panel.replaceChildren();
  if(m.result) panel.append(make('div','SYNTHÈSE DU CHEF','section-title'),make('p',m.result,'copy'));
  if(m.files.length) {
    panel.append(make('div','FICHIERS PRODUITS','section-title'));
    for(const f of m.files) {
      const link=make('a','↓  '+f,'file');
      link.href='/api/missions/'+m.id+'/file?path='+encodeURIComponent(f);
      link.download='';
      panel.append(link);
    }
    panel.append(make('div','DOSSIER DE MISSION','section-title'),make('p',m.folder,'copy'));
  }
  if(m.branch) panel.append(make('div','BRANCHE DE TRAVAIL','section-title'),make('p',m.branch,'copy'));
}

function controls() {
  const running = Boolean(desk.active) || busy(selected?.status);
  $('send').disabled=pending||running||!connected;
  $('demo').disabled=pending||running||!connected;
  $('stop').hidden=!running||!selected||(!busy(selected.status));
  $('stop').disabled=pending||selected?.status==='stopping'||!connected;
  $('connection').classList.toggle('offline',!connected || desk.engine==='login');
  $('connection').lastChild.textContent=!connected?'Connexion au bureau…':desk.engine==='ready'?'Codex connecté':desk.engine==='login'?'Connexion Codex requise':'Bureau local';
}
function timer() {
  const m=selected;
  if(!m){$('elapsed').textContent='';return;}
  const secs=Math.max(0,Math.floor(((m.endedAt||Date.now())-m.createdAt)/1000));
  $('elapsed').textContent=String(Math.floor(secs/60)).padStart(2,'0')+':'+String(secs%60).padStart(2,'0');
}
setInterval(timer,1000);
function render(m) {
  const changed=m?.id!==selected?.id;
  if(changed){$('journal').replaceChildren();entryNodes.clear();showPanel('journal');}
  selected=m;
  updateOffice(m);
  for(const s of roles) {
    const agents=currentAgents(s.id);
    const state=agents.find(a=>busy(a.state))?.state || agents.at(-1)?.state || 'idle';
    const key=roleNodes.get(s.id);
    key.querySelector('.status').textContent=(states[state]||state)+(agents.length>1?' ×'+agents.length:'');
    key.classList.toggle('active',busy(state));
    key.classList.toggle('done',state==='done');
  }
  $('count').textContent=String(Object.values(m?.agents||{}).filter(a=>a.role!=='chef'&&busy(a.state)).length).padStart(2,'0');
  $('phase').dataset.state=m?.status||'idle';
  $('phase').textContent='●  '+(m?.demo?'DÉMO / ':'')+(m?states[m.status]?.toUpperCase():'EN ATTENTE');
  $('mission-name').textContent=m?.brief || 'Aucune mission en cours';
  $('monitor-status').textContent=m?.demo?'Scénario de démonstration':m?states[m.status]:'Prêt à recevoir un brief';
  $('file-count').textContent=m?.files.length ? '('+m.files.length+')' : '';
  const usage=m?.usage?.[m.root];
  $('usage').textContent=usage?'Tokens '+new Intl.NumberFormat('fr-FR',{notation:'compact'}).format(usage.total):'Tokens';
  $('context-note').textContent=m?.contextStats?.calls ? m.contextStats.calls+' lectures ciblées · '+m.contextStats.cacheHits+' docs en cache' : 'Guides et documentation à la demande';
  $('form-note').textContent=desk.active?'Mission en cours dans son dossier dédié.':'Dossier de travail dédié à chaque mission.';
  renderJournal();
  renderResult();
  renderQuestions();
  timer();
  controls();
  if(detailRole&&$('detail').open) renderRole(detailRole);
}
function openDetail(kicker,title) {
  $('detail-kicker').textContent=kicker;
  $('detail-title').textContent=title;
  if(!$('detail').open) $('detail').showModal();
}
$('detail').addEventListener('close',()=>{detailRole=null;});
function renderRole(s) {
  const panel=$('detail-body');
  const agents=currentAgents(s.id);
  if(!agents.length) {
    empty(panel,'Poste disponible',s.id==='chef'?'Max attend ton brief.':'Max recrutera ce rôle quand la mission en aura besoin.','▦');
    return;
  }
  panel.replaceChildren();
  for (const a of agents) {
    if(a.specialtyTitle) panel.append(make('strong',a.specialtyTitle));
    if(a.id!==selected.root) panel.append(make('p','Sous-agent Codex · '+a.id,'source-note'));
    panel.append(make('div',(states[a.state]||a.state).toUpperCase(),'section-title'));
    if(a.assignment) panel.append(make('div','CONSIGNE','section-title'),make('p',a.assignment,'copy'));
    const replies = (selected?.log || []).filter(e=>e.actor===a.id && ['report','brief'].includes(e.kind) && e.text);
    if(replies.length) {
      panel.append(make('div','CONTRIBUTIONS','section-title'));
      for(const r of replies) panel.append(make('p',r.text,'copy'));
    } else panel.append(make('p',a.report || a.activity || 'Le rapport apparaîtra ici.','copy'));
  }
}
function showRole(s) {
  detailRole=s;
  openDetail(s.role.toUpperCase(),s.name);
  renderRole(s);
}
function renderQuestions() {
  const questions=selected?.questions || [];
  const key=questions.map(q=>q.id).join(',');
  if(questionsKey===key) return;
  questionsKey=key;
  const panel=$('questions');
  panel.hidden=!questions.length;panel.replaceChildren();
  for(const question of questions) {
    const form=make('form',null,'question-form');
    form.append(make('strong',question.title));
    if(question.url) {
      const link=make('a','Ouvrir la vérification ↗','source-link');
      link.href=question.url;link.target='_blank';link.rel='noopener noreferrer';form.append(link);
    }
    const inputs=new Map();
    for(const field of question.fields) {
      const label=make('label',field.label);
      let input;
      if(field.options?.length) {
        input=make('select');
        input.append(make('option','Choisir une réponse'));
        input.firstChild.value='';
        for(const value of field.options) {
          const option=make('option',String(value));option.value=String(value);input.append(option);
        }
      } else {
        input=make('input');
        input.type=field.type==='boolean'?'checkbox':['number','integer'].includes(field.type)?'number':'text';
      }
      input.required=field.required&&field.type!=='boolean';inputs.set(field.key,input);
      label.append(input);form.append(label);
    }
    const actions=make('div',null,'specialist-row');
    const send=make('button','Transmettre','primary');send.type='submit';
    const decline=make('button','Refuser','quiet');decline.type='button';
    const error=make('p',null,'error');error.setAttribute('role','alert');
    actions.append(send,decline);form.append(actions,error);
    async function answer(refuse) {
      send.disabled=true;decline.disabled=true;
      const values=Object.fromEntries(question.fields.map(field=>[field.key,
        field.type==='boolean'?inputs.get(field.key).checked:inputs.get(field.key).value]));
      try {await post('answer',{id:question.id,values,decline:refuse});}
      catch(e){error.textContent=e.message;send.disabled=false;decline.disabled=false;}
    }
    form.addEventListener('submit',e=>{e.preventDefault();answer(false);});
    decline.addEventListener('click',()=>answer(true));panel.append(form);
  }
}
function specialistNote() {
  $('specialist-note').textContent=priorities.size?priorities.size+' profils prioritaires · contexte ciblé':'Recrutement automatique · contexte ciblé';
}
async function showSpecialists() {
  detailRole=null;
  openDetail('ÉQUIPE TECHNIQUE','Spécialistes');
  const panel=$('detail-body');
  empty(panel,'Chargement du catalogue','Les guides sont chargés selon les besoins de chaque mission.');
  try {
    if(!catalogue.length) {
      const response=await fetch('/api/specialists');
      if(!response.ok) throw Error('Catalogue indisponible.');
      catalogue=await response.json();
    }
    panel.replaceChildren();
    panel.append(make('p',catalogue.length+' profils disponibles. Coche les priorités pour ta prochaine mission. Max choisit les spécialistes utiles et peut les recruter par vagues.','copy'));
    const presets=make('div',null,'catalogue-presets');
    for(const [title,ids] of [
      ['Automatique',[]],
      ['Spring Boot + Angular',['dev_spring_boot','dev_angular','testeur_java','testeur_angular','ingenieur_postgresql','concepteur_api']]
    ]) {
      const button=make('button',title,'quiet');button.type='button';
      button.addEventListener('click',()=>{
        priorities.clear();ids.forEach(id=>priorities.add(id));
        specialistNote();drawProfiles();
      });
      presets.append(button);
    }
    const search=make('input',null,'catalogue-search');
    search.type='search';search.placeholder='Rechercher un langage, un framework ou un rôle…';
    search.setAttribute('aria-label','Rechercher un spécialiste');
    const list=make('div',null,'catalogue-list');
    panel.append(presets,search,list);
    function drawProfiles() {
      const query=search.value.toLocaleLowerCase('fr');
      const profiles=catalogue.filter(p=>(p.title+' '+p.category+' '+p.summary).toLocaleLowerCase('fr').includes(query));
      list.replaceChildren();
      for(const profile of profiles) {
        const card=make('article',null,'catalogue-card');
        const label=make('label',null,'catalogue-label');
        const checkbox=make('input');checkbox.type='checkbox';checkbox.checked=priorities.has(profile.id);
        checkbox.addEventListener('change',()=>{
          if(checkbox.checked) priorities.add(profile.id);else priorities.delete(profile.id);
          specialistNote();
        });
        const head=make('span');
        head.append(make('strong',profile.title),make('small',profile.category+' · '+profile.summary));
        label.append(checkbox,head);
        const guide=make('details');
        guide.append(make('summary','Consignes et sources'),make('p',profile.guide,'copy'));
        if(profile.sources?.length) for(const source of profile.sources) {
          const link=make('a',source.title,'source-link');
          link.href=source.url;link.target='_blank';link.rel='noopener noreferrer';
          guide.append(make('p',source.kind+' · consulté le '+source.reviewed,'source-note'),link);
        } else guide.append(make('p','Profil rédigé pour Pixel Bureau.','source-note'));
        card.append(label,guide);list.append(card);
      }
      if(!profiles.length) empty(list,'Aucun résultat','Essaie un autre langage ou une autre spécialité.');
    }
    search.addEventListener('input',drawProfiles);
    drawProfiles();
  } catch(error){empty(panel,'Catalogue indisponible',error.message);}
}
$('specialists').addEventListener('click',showSpecialists);
$('choose-specialists').addEventListener('click',showSpecialists);
$('usage').addEventListener('click',()=>{
  detailRole=null;
  openDetail('CONSOMMATION','Usage des tokens');
  const panel=$('detail-body');panel.replaceChildren();
  const entries=Object.entries(selected?.usage || {});
  if(!entries.length) return empty(panel,'Compteurs en attente','Les chiffres apparaîtront lorsque Codex transmettra ses compteurs pour une mission réelle.');
  panel.append(make('p','Compteurs cumulatifs transmis par Codex, affichés séparément pour chaque agent. Le cache fait partie des tokens d’entrée.','copy'));
  const number=new Intl.NumberFormat('fr-FR');
  for(const [id,value] of entries) {
    const card=make('article',null,'catalogue-card');
    card.append(make('strong',roleName(id)),make('p','Entrée '+number.format(value.input)+' · dont cache '+number.format(value.cached)+'\nSortie '+number.format(value.output)+' · total '+number.format(value.total),'copy'));
    panel.append(card);
  }
  panel.append(make('p','La consommation varie avec la mission. Ces compteurs ne mesurent pas une économie par rapport à une exécution de référence.','source-note'));
});
async function selectMission(id) {
  const request=++selectionRequest;
  try {
    const res=await fetch('/api/missions/'+id);
    if(!res.ok) throw Error('Impossible d’ouvrir cette mission.');
    const m=await res.json();
    if(request!==selectionRequest) return;
    if(selected?.id===m.id && selected.log.length>m.log.length) return;
    render(m);
  } catch(error){showError(error.message);}
}
$('history').addEventListener('click',()=>{
  detailRole=null;
  openDetail('ARCHIVES','Missions');
  const panel=$('detail-body');
  panel.replaceChildren();
  if(!desk.history.length) return empty(panel,'Aucun historique','Les missions apparaîtront ici après leur lancement.');
  for(const m of desk.history) {
    const b=make('button',null,'quiet history-entry');
    b.type='button';
    b.append(make('strong',m.brief),make('div',shortDate.format(m.createdAt)+' · '+(m.demo?'Démo · ':'')+states[m.status],'copy'));
    b.addEventListener('click',()=>{$('detail').close();selectMission(m.id);});
    panel.append(b);
  }
});
function showError(message) {
  $('error').textContent=message;
  $('error').hidden=!message;
}
async function post(path,data) {
  const res=await fetch('/api/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
  const value=await res.json();
  if(!res.ok) throw Error(value.error || 'Action impossible.');
  return value;
}
async function start(demo) {
  if(pending||desk.active||busy(selected?.status))return;
  const brief=$('brief').value.trim();
  if(!demo&&!brief){showError('Écris une mission pour Max.');return;}
  pending=true; showError('');controls();
  try {
    const m=await post('start',{demo,brief,specialists:[...priorities],
      ticket:$('ticket').value.trim(),repository:$('repository').value.trim(),branch:$('branch').value.trim(),
      atlassian:$('atlassian-enabled').checked});
    if(m.id!==selected?.id) render(m);
    if(!demo) {
      $('brief').value='';
      for(const field of ['ticket','repository','branch']) $(field).value='';
      $('atlassian-enabled').checked=false;
    }
  } catch(error){showError(error.message);}
  finally{pending=false;controls();}
}
$('brief-form').addEventListener('submit',e=>{e.preventDefault();start(false);});
$('brief').addEventListener('keydown',e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){$('brief-form').requestSubmit();e.preventDefault();}});
$('demo').addEventListener('click',()=>start(true));
$('connect-atlassian').addEventListener('click',async()=>{
  const button=$('connect-atlassian');
  button.disabled=true;showError('');
  try {
    const value=await post('atlassian/connect',{});
    $('atlassian-login').href=value.authorizationUrl;
    $('atlassian-login').hidden=false;
    $('atlassian-state').textContent='Ouvre le lien pour autoriser ton compte.';
  } catch(error){showError(error.message);}
  finally{button.disabled=false;}
});
$('stop').addEventListener('click',async()=>{
  if(!selected || pending)return;
  pending=true;controls();
  try{await post('stop',{id:selected.id});}catch(error){showError(error.message);}
  finally{pending=false;controls();}
});

const feed = new EventSource('/api/events');
feed.onopen=()=>{connected=true;controls();};
feed.onerror=()=>{connected=false;controls();};
feed.addEventListener('desk',e=>{
  const previous=desk.active;
  desk=JSON.parse(e.data);
  controls();
  if(!initialized&&!desk.active&&desk.history.length) selectMission(desk.history[0].id);
  initialized=true;
  if(desk.active && desk.active!==previous && selected?.id!==desk.active) selectMission(desk.active);
});
feed.addEventListener('mission',e=>{
  const m=JSON.parse(e.data);
  if(!selected || selected.id===m.id || pending || (!desk.active && m.status==='starting')) render(m);
});
feed.addEventListener('atlassian',e=>{
  const value=JSON.parse(e.data);
  $('atlassian-state').textContent=value.state==='connected'?'Compte connecté':value.state==='connecting'?'Connexion en cours…':'Connexion au besoin';
  if(value.state==='connected') $('atlassian-login').hidden=true;
});
render(null);
