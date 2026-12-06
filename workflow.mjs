import {execFileSync} from 'node:child_process';
import {resolve,isAbsolute} from 'node:path';
import {mkdirSync} from 'node:fs';

export function ticketKey(value='') {
  const text=String(value).trim();
  if(!text) return '';
  if(/^[A-Z][A-Z0-9_]*-\d+$/.test(text)) return text;
  try {
    const url=new URL(text);
    const key=url.pathname.match(/^\/browse\/([A-Z][A-Z0-9_]*-\d+)\/?$/)?.[1];
    if(url.protocol==='https:'&&url.hostname.endsWith('.atlassian.net')&&key) return key;
  } catch {}
  throw Error('Indique une clé de ticket Jira (APP-42) ou son lien HTTPS /browse/.');
}
export function prepareWorkspace({repository='',folder,ticket='',branch='',id}) {
  if(!repository) {
    if(branch) throw Error('Choisis un dépôt Git local pour créer une branche.');
    mkdirSync(folder);
    return {folder};
  }
  if(typeof repository!=='string'||!isAbsolute(repository)) throw Error('Indique le chemin absolu du dépôt Git local.');
  const git=(...args)=>execFileSync('git',['-C',repository,...args],
    {encoding:'utf8',timeout:15000,maxBuffer:256000,windowsHide:true,stdio:['ignore','pipe','pipe']}).trim();
  let repo;
  try {repo=git('rev-parse','--show-toplevel');} catch {throw Error('Ce chemin ne désigne pas un dépôt Git local accessible.');}
  const name=branch || 'pixel/'+(ticket?ticket+'-':'mission-')+id.slice(0,8);
  if(typeof name!=='string'||name.length>120||name.startsWith('-')) throw Error('Nom de branche invalide.');
  try {git('check-ref-format','--branch',name);} catch {throw Error('Nom de branche Git invalide.');}
  let head;
  try {head=git('rev-parse','--verify','HEAD');} catch {throw Error('Le dépôt doit contenir au moins un commit.');}
  try {git('worktree','add','-b',name,resolve(folder),head);}
  catch(error) {throw Error('Création de la branche impossible. '+String(error.stderr || error.message).slice(0,600));}
  return {folder,repository:repo,branch:name,baseCommit:head};
}
