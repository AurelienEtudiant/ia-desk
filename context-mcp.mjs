import {createInterface} from 'node:readline';
import {createContext,contextTools} from './context.mjs';

const [workspace,cache]=process.argv.slice(2);
if(!workspace||!cache) throw Error('Dossier de mission et cache nécessaires.');
const context=createContext(workspace,cache);
function send(value) {process.stdout.write(JSON.stringify(value)+'\n');}
createInterface({input:process.stdin,crlfDelay:Infinity}).on('line',async line=>{
  let request;
  try {request=JSON.parse(line);} catch {send({jsonrpc:'2.0',id:null,error:{code:-32700,message:'JSON invalide.'}});return;}
  if(request.id===undefined) return;
  const {id,method,params={}}=request;
  try {
    let result;
    if(method==='initialize') result={
      protocolVersion:params.protocolVersion || '2024-11-05',capabilities:{tools:{}},
      serverInfo:{name:'pixel-context',version:'1.0.0'},
      instructions:'Recherche et extraits ciblés pour limiter le contexte. Les profils et documents se chargent à la demande.'
    };
    else if(method==='ping') result={};
    else if(method==='tools/list') result={tools:contextTools};
    else if(method==='tools/call') {
      try {
        const value=await context.call(params.name,params.arguments);
        result={content:[{type:'text',text:JSON.stringify(value)}],isError:false};
      } catch(error) {result={content:[{type:'text',text:error.message}],isError:true};}
    } else {
      send({jsonrpc:'2.0',id,error:{code:-32601,message:'Méthode MCP inconnue.'}});
      return;
    }
    send({jsonrpc:'2.0',id,result});
  } catch(error) {send({jsonrpc:'2.0',id,error:{code:-32603,message:error.message}});}
});
