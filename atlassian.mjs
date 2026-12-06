import {Codex} from './codex.mjs';
export const atlassianConfig={'mcp_servers.atlassian.url':'https://mcp.atlassian.com/v2/mcp'};

export class Atlassian {
  state='disconnected';
  client=null;
  constructor(cwd,notify) {this.cwd=cwd;this.notify=notify;}
  snapshot() {return {state:this.state};}
  async ensure() {
    if(this.ready) return this.ready;
    this.client=new Codex(this.cwd,event=>{
      if(event.method==='mcpServer/oauthLogin/completed'&&event.params?.name==='atlassian') {
        this.state=event.params.success?'connected':'error';
        this.notify(this.snapshot());
      }
    },()=>{
      this.client=null;this.ready=null;
      if(this.state==='connecting') this.state='error';
      this.notify(this.snapshot());
    },undefined,atlassianConfig);
    this.ready=this.client.initialize();
    try {await this.ready;} catch(error) {this.client.close();throw error;}
  }
  async connect() {
    await this.ensure();
    if(this.state==='connecting') throw Error('La connexion Atlassian est déjà en cours.');
    this.state='connecting';this.notify(this.snapshot());
    try {
      const {authorizationUrl}=await this.client.call('mcpServer/oauth/login',{name:'atlassian',timeoutSecs:600});
      const url=new URL(authorizationUrl);
      if(url.protocol!=='https:') throw Error('Le serveur n’a pas fourni de lien de connexion HTTPS.');
      return {authorizationUrl,state:this.state};
    } catch(error) {
      this.state='error';this.notify(this.snapshot());throw error;
    }
  }
  close() {this.client?.close();}
}
