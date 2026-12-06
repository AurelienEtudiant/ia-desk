import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';

export const catalogue=JSON.parse(readFileSync(new URL('./specialists.json',import.meta.url),'utf8'));
const byId=new Map(catalogue.map(profile=>[profile.id,profile]));
const normalize = text => text.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu,'').replace(/[-_]/g,' ');
const escape = text => text.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');

export function identify(name='') {
  const exact=byId.get(name);
  if(exact) return exact;
  const base=name.replace(/_\d+$/,'');
  return byId.get(base) || null;
}
export function recommend(brief) {
  const text=normalize(brief);
  return catalogue.filter(p=>p.matches.some(term=>
    new RegExp('(?:^|[^a-z0-9])'+escape(normalize(term))+'(?:$|[^a-z0-9])').test(text)
  )).map(p=>p.id);
}
export function choose(brief,requested=[]) {
  if(!Array.isArray(requested) || requested.length>catalogue.length) throw Error('Les profils doivent être une liste valide.');
  if(requested.some(id=>!byId.has(id))) throw Error('Profil spécialiste inconnu.');
  return [...new Set([...requested,...recommend(brief)])];
}

const common=`Travaille comme spécialiste de Pixel Bureau sur le périmètre confié par Max. Respecte les exigences explicites. Identifie les versions et conventions du projet avant de choisir une API. Modifie seulement tes fichiers attribués. Signale un chevauchement au chef avant d'écrire. Vérifie le comportement normal, les erreurs et les cas limites pertinents. Donne les commandes réellement exécutées et leurs résultats. En cas de blocage, indique la cause et les vérifications restantes.
Économise le contexte. Recherche des symboles puis lis des extraits ciblés via le MCP pixel_context. Charge seulement la documentation du point bloquant. Demande uniquement les informations manquantes au chef. Dépose code et détails dans les fichiers de mission. Rapporte en 180 mots au plus les fichiers changés, le résultat, les preuves et les problèmes restants. Cette limite concerne le message de retour, jamais le contenu des livrables demandés.`;

export function instructionsFor(id) {
  const profile=byId.get(id);
  if(!profile) throw Error('Profil spécialiste inconnu.');
  return [common,'Profil '+profile.id+' — '+profile.title,profile.guide].join('\n\n');
}
export function configureRoles(folder, ids=catalogue.map(p=>p.id)) {
  mkdirSync(folder,{recursive:true});
  const config={};
  for(const id of ids) {
    const profile=byId.get(id);
    if(!profile) throw Error('Profil spécialiste inconnu.');
    const path=resolve(join(folder,id+'.toml'));
    writeFileSync(path,'developer_instructions = '+JSON.stringify(instructionsFor(id))+'\n','utf8');
    config['agents.'+id+'.description']=profile.title+' — '+profile.summary;
    config['agents.'+id+'.config_file']=path;
  }
  return config;
}
export function publicCatalogue() {
  return catalogue.map(({matches,guide,...profile})=>({...profile,guide}));
}
