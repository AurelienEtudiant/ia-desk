import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

const bundled = process.env.APPDATA && join(process.env.APPDATA,'npm','node_modules','@openai','codex','bin','codex.js');

export class Codex {
  next = 1;
  pending = new Map();

  constructor(cwd, onEvent, onExit, handleRequest = () => undefined, config = {}) {
    const args = ['app-server','--enable','multi_agent','--disable','multi_agent_v2'];
    if (process.platform === 'win32') args.push('--enable','prefer_mxc');
    for(const [key,value] of Object.entries(config)) args.push('-c',key+'='+JSON.stringify(value));
    const executable = process.env.PIXEL_CODEX_BIN;
    const viaNode = !executable && process.platform === 'win32' && bundled && existsSync(bundled);
    this.proc = spawn(executable || (viaNode ? process.execPath : process.platform === 'win32' ? 'codex.exe' : 'codex'),
      viaNode ? [bundled,...args] : args, {cwd, windowsHide:true, stdio:['pipe','pipe','pipe']});
    this.proc.stdin.on('error', () => {});
    this.proc.stderr.resume();
    createInterface({input:this.proc.stdout}).on('line',line => {
      let data;
      try { data = JSON.parse(line); } catch { return; }
      if (data.method) {
        if (data.id !== undefined) {
          Promise.resolve().then(()=>handleRequest(data)).then(result=>{
            this.send(result ? {id:data.id,result} :
              {id:data.id,error:{code:-32601,message:'Action interactive indisponible dans Pixel Bureau.'}});
          }).catch(error=>this.send({id:data.id,error:{code:-32603,message:error.message}}));
        }
        onEvent(data);
        return;
      }
      const call = this.pending.get(data.id);
      if (!call) return;
      this.pending.delete(data.id);
      clearTimeout(call.timer);
      if (data.error) call.reject(new Error(data.error.message));
      else call.resolve(data.result);
    });
    let exited = false;
    const stop = message => {
      if (exited) return;
      exited = true;
      for (const call of this.pending.values()) {
        clearTimeout(call.timer);
        call.reject(new Error(message));
      }
      this.pending.clear();
      onExit(message);
    };
    this.proc.on('error',error => stop(error.code === 'ENOENT' ? 'Codex CLI est introuvable.' : error.message));
    this.proc.on('close',code => stop('Le moteur Codex s’est arrêté (' + code + ').'));
  }

  send(message) {
    this.proc.stdin.write(JSON.stringify(message) + '\n');
  }

  call(method, params) {
    return new Promise((resolve,reject) => {
      const id = this.next++;
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error('Codex ne répond pas à ' + method + '.'));
      }, 35000);
      this.pending.set(id,{resolve,reject,timer});
      this.send({id,method,params});
    });
  }

  async initialize() {
    await this.call('initialize',{clientInfo:{name:'pixel_bureau',title:'Pixel Bureau',version:'1.0.0'},capabilities:{experimentalApi:true}});
    this.send({method:'initialized'});
  }

  close() {
    this.proc.stdin.end();
    const timer = setTimeout(()=>this.proc.kill(),1500);
    timer.unref();
  }
}
