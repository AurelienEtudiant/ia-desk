import { join, resolve, dirname } from 'node:path';
import { lstatSync, realpathSync, mkdirSync, writeFileSync, renameSync, unlinkSync } from 'node:fs';
import { randomUUID } from 'node:crypto';

export const fileTools = [{
  type:'function',
  name:'ecrire_livrable',
  description:'Enregistre ou remplace un fichier texte UTF-8 dans le dossier de mission. Convient aux rapports, au code source et aux données texte. Crée les sous-dossiers nécessaires.',
  inputSchema:{
    type:'object',additionalProperties:false,required:['path','content'],
    properties:{path:{type:'string',description:'Chemin relatif, par exemple livraison/rapport.md'},content:{type:'string',description:'Contenu complet du fichier'}}
  }
}];

const response = (success,text) => ({success,contentItems:[{type:'inputText',text}]});
const forbidden = /^(con|prn|aux|nul|com[0-9¹²³]|lpt[0-9¹²³])(?:\.|$)/i;

export function fileRequest(folder, {tool,arguments:args}) {
  if (tool !== 'ecrire_livrable') return response(false,'Outil inconnu.');
  try {
    const {path,content} = args || {};
    if (typeof path !== 'string' || typeof content !== 'string' ||
        path.length > 240 || Buffer.byteLength(content,'utf8') > 2000000) {
      throw new Error('Chemin ou contenu invalide.');
    }
    const parts=path.split(/[\\/]/);
    if (parts.length > 24 || parts.some(part=>!part || part.startsWith('.') ||
      /[<>:"|?*\u0000-\u001f]|[ .]$/.test(part) || forbidden.test(part))) {
      throw new Error('Utilise un chemin relatif dans le dossier de mission, sans dossier masqué.');
    }
    let current=resolve(folder);
    if (realpathSync(current)!==current) throw new Error('Dossier de mission inaccessible.');
    for (const part of parts.slice(0,-1)) {
      current=join(current,part);
      try {mkdirSync(current);} catch (error) {if(error.code!=='EEXIST') throw error;}
      if (!lstatSync(current).isDirectory() || realpathSync(current)!==current) {
        throw new Error('Le chemin contient un lien ou un élément qui n’est pas un dossier.');
      }
    }
    const full=join(current,parts.at(-1));
    try {
      if (!lstatSync(full).isFile() || realpathSync(full)!==full) throw new Error('Le fichier cible est inaccessible.');
    } catch (error) {if(error.code!=='ENOENT') throw error;}
    const temp=join(dirname(full),'.pixel-'+randomUUID());
    writeFileSync(temp,content,{encoding:'utf8',flag:'wx'});
    try {renameSync(temp,full);} catch(error) {unlinkSync(temp);throw error;}
    return response(true,'Fichier enregistré : '+path);
  } catch (error) {return response(false,error.message);}
}
