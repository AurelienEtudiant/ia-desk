export const roles = [
  {id:'chef',name:'Max',role:'Chef',color:'#ffb567',x:272,y:148,side:0},
  {id:'analyste',name:'Ada',role:'Analyste',color:'#83c2ef',x:112,y:102,side:-1},
  {id:'dev',name:'Lin',role:'Dév',color:'#92deb0',x:432,y:102,side:1},
  {id:'concepteur',name:'Rem',role:'Concepteur',color:'#a6a8f3',x:112,y:171,side:-1},
  {id:'designer',name:'Mira',role:'Designer',color:'#efa6dc',x:432,y:171,side:1},
  {id:'ingenieur',name:'Ivo',role:'Ingénieur',color:'#76d8d8',x:112,y:240,side:-1},
  {id:'testeur',name:'Kit',role:'Testeur',color:'#e4d785',x:432,y:240,side:1}
];
const W=544,H=312;
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const renderAgents = new Map();
const signals = [];
let snapshot = null;
let displayId = null;

export function updateOffice(m) {
  if (displayId !== m?.id) {
    renderAgents.clear();
    signals.length=0;
    displayId=m?.id;
  } else {
    const seen = new Set(snapshot?.log.map(e=>e.id));
    for (const e of m?.log.filter(e=>!seen.has(e.id)) || []) {
      if (e.actor && e.target && e.kind !== 'activity') signals.push({...e,start:performance.now()});
    }
  }
  const current = new Set();
  for (const a of Object.values(m?.agents || {})) {
    const old = renderAgents.get(a.id);
    const state = old?.state === a.state ? old : {...a,changed:performance.now(),arrived:old?.arrived || performance.now()};
    Object.assign(state,a);
    renderAgents.set(a.id,state);
    current.add(a.id);
  }
  for (const id of renderAgents.keys()) if (!current.has(id)) renderAgents.delete(id);
  snapshot=m;
}

export function mountOffice(canvas) {
  const c=canvas.getContext('2d');
  const bg=document.createElement('canvas'); bg.width=W; bg.height=H;
  const b=bg.getContext('2d');
  const rect=(g,x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(Math.round(x),Math.round(y),w,h);};
  const label=(g,text,x,y,color,size=8,align='left')=>{
    g.font='bold '+size+'px Consolas, monospace';g.fillStyle=color;g.textAlign=align;g.textBaseline='top';
    g.fillText(text,Math.round(x),Math.round(y));
  };
  let seed=105;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  function windowAt(x,w) {
    rect(b,x-3,8,w+6,49,'#151120');
    const sky=b.createLinearGradient(0,10,0,53);
    sky.addColorStop(0,'#26254d');sky.addColorStop(.53,'#66415f');sky.addColorStop(1,'#ef8d77');
    rect(b,x,11,w,41,sky);
    rect(b,x+w*.7,18,9,9,'#ffd6a5'); rect(b,x+w*.7+2,16,5,13,'#ffd6a5');
    for(let i=0;i<16;i++) rect(b,x+4+rand()*(w-8),14+rand()*25,1,1,'#d5a3b0');
    for(let j=0;j<w;j+=6) {
      const h=6+Math.floor(rand()*16);
      rect(b,x+j,52-h,Math.min(5,w-j),h,j%3?'#25213a':'#352744');
      for(let k=3;k<h;k+=4) if(rand()>.32) rect(b,x+j+2,52-h+k,1,1,rand()>.5?'#ffbf82':'#b37899');
    }
    rect(b,x+Math.floor(w/2),10,2,43,'#45324a');
    rect(b,x-4,53,w+8,3,'#a2696a');rect(b,x-3,56,w+6,3,'#1c1626');
  }
  function plant(x,y) {
    rect(b,x-8,y+2,18,3,'#1c1524');rect(b,x-5,y-4,10,8,'#98594d');
    rect(b,x-4,y-4,3,7,'#c4785a');rect(b,x-6,y-5,12,2,'#dd8b67');
    rect(b,x-1,y-18,2,14,'#376e65');
    [[-7,-16,6,4],[-4,-21,5,5],[2,-17,6,4],[4,-23,5,5],[-8,-11,7,3],[1,-12,6,3]].forEach(([dx,dy,w,h],i)=>rect(b,x+dx,y+dy,w,h,i%2?'#589678':'#3f786b'));
  }
  function desk(s) {
    const {x,y,color,side}=s, w=side?97:111, l=x-Math.floor(w/2);
    if(side){
      rect(b,l-6,y-23,w+12,54,'#241d29');
      rect(b,l-4,y-22,w+8,51,color+'24');
      rect(b,l-4,y+28,w+8,1,color+'48');
    } else {
      rect(b,l-16,y-26,w+32,64,'#251a29');
      rect(b,l-14,y-24,w+28,60,'#613546');
      rect(b,l-10,y-20,w+20,52,'#49293d');
      rect(b,l-13,y-23,w+26,2,'#995a55');
    }
    rect(b,x-11,y-18,22,23,'#1c1827');
    rect(b,x-9,y-19,18,19,side?'#4b455d':'#b66849');
    rect(b,x-7,y-17,14,10,side?'#5d566d':'#e28a53');
    rect(b,x-10,y+4,20,3,'#272133');
    rect(b,l+1,y+19,w-1,9,'#201724');
    rect(b,l+5,y+13,4,12,'#553645');rect(b,l+w-9,y+13,4,12,'#553645');
    rect(b,l,y+4,w,15,'#754849');rect(b,l,y+3,w,11,'#ad6b54');
    rect(b,l,y+3,w,2,'#d59165');rect(b,l,y+12,w,3,'#975943');
    rect(b,l+3,y+16,w-6,2,'#543244');
    rect(b,l+12,y-7,24,15,'#231d2d');rect(b,l+14,y-9,20,15,'#4b4055');
    rect(b,l+16,y-7,16,11,'#151b2a');rect(b,l+17,y-6,14,9,color+'38');
    rect(b,l+22,y+6,4,3,'#302a3b');rect(b,l+19,y+9,10,1,'#5e5062');
    rect(b,x+15,y+6,15,4,'#665572');rect(b,x+16,y+6,13,1,'#8a7589');
    rect(b,x+36,y+4,5,6,'#dbc0ad');rect(b,x+41,y+5,2,3,'#a7848b');
    label(b,s.role.toUpperCase(),x,y+19,color,8,'center');
  }

  rect(b,0,0,W,H,'#332633');
  for(let y=60;y<H;y+=8) {
    rect(b,0,y,W,7,y%16===4?'#3e2e3b':'#392a37');
    rect(b,0,y+7,W,1,'#2b202e');
    for(let x=(y%24)*2-50;x<W;x+=54) {
      rect(b,x,y,1,7,'#2d2331');
      rect(b,x+4+rand()*21,y+3,8+rand()*12,1,'#473440');
    }
  }
  rect(b,0,0,W,64,'#2a2132');
  for(let y=3;y<62;y+=9) {
    rect(b,0,y,W,1,'#34273c');
    for(let x=(y%2)*14;x<W;x+=28) rect(b,x,y,1,9,'#302439');
  }
  rect(b,0,61,W,4,'#5c3e4f');rect(b,0,65,W,3,'#211727');
  windowAt(18,135);windowAt(391,135);
  rect(b,183,10,178,46,'#161321');rect(b,186,12,172,40,'#a594ab');
  rect(b,188,14,168,35,'#ded1d9');rect(b,189,15,166,2,'#f5dce0');
  rect(b,194,21,3,7,'#c67856');label(b,'LE PLAN',202,20,'#5b3b51',10);
  rect(b,188,50,171,3,'#79687e');
  rect(b,164,17,13,17,'#4d3749');rect(b,166,19,9,12,'#ffbd71');
  rect(b,168,22,5,6,'#895346');rect(b,372,14,10,17,'#543b4b');rect(b,374,16,6,13,'#9f7566');
  rect(b,237,211,70,99,'#2b253b');rect(b,240,214,64,94,'#352e49');
  rect(b,242,216,60,89,'#3c3450');
  for(let y=224;y<304;y+=11){rect(b,244,y,1,5,'#68536b');rect(b,299,y,1,5,'#68536b');}
  rect(b,248,297,48,15,'#1e1828');rect(b,250,299,44,13,'#4d3746');
  rect(b,254,300,36,12,'#674957');label(b,'ENTRÉE',272,303,'#e7b393',7,'center');
  rect(b,9,88,21,60,'#251c2e');rect(b,10,89,17,54,'#604355');
  for(let y=93;y<140;y+=12){rect(b,12,y,13,10,'#332538');rect(b,13,y+1,3,7,'#a37564');rect(b,18,y+3,5,5,'#52627c');}
  rect(b,510,208,24,48,'#231c2d');rect(b,512,209,20,44,'#4e4159');
  rect(b,515,212,14,17,'#253348');rect(b,517,214,10,4,'#657d92');
  rect(b,516,234,12,6,'#a37c7d');rect(b,518,242,8,8,'#352a43');
  rect(b,179,261,32,21,'#271e32');rect(b,178,259,31,18,'#5c425b');
  rect(b,181,260,25,9,'#76566f');rect(b,180,271,28,6,'#9e697b');
  rect(b,328,264,30,16,'#231a2b');rect(b,326,260,30,15,'#98644f');
  rect(b,327,261,28,9,'#c48463');rect(b,337,263,9,5,'#f4c8a1');rect(b,332,272,3,6,'#543743');rect(b,351,272,3,6,'#543743');
  plant(25,176);plant(520,112);plant(29,288);plant(516,293);plant(314,156);
  roles.forEach(desk);
  const vignette=b.createRadialGradient(272,142,80,272,142,321);
  vignette.addColorStop(0,'#140c1900');vignette.addColorStop(1,'#100d1c84');rect(b,0,0,W,H,vignette);
  rect(b,0,0,W,2,'#5a3b54');rect(b,0,0,2,H,'#1c1527');rect(b,W-2,0,2,H,'#1c1527');
  rect(b,0,H-2,W,2,'#1c1527');

  const site = a => roles.find(r=>r.id===a?.role) || roles[0];
  const getPosition=(a,now)=>{
    const s=site(a);
    const same=[...renderAgents.values()].filter(other=>other.role===a.role);
    const index=same.indexOf(a);
    const x=s.x+(index > 0 ? (index%2 ? 17 : -17)*Math.ceil(index/2) : 0), y=s.y;
    const t=motion.matches||a.role==='chef'?1:Math.min(1,(now-a.arrived)/1900);
    const waypoint=s.side ? s.x - s.side*68 : x;
    if(t<.34) return {x:272+(waypoint-272)*t/.34,y:288,walking:true};
    if(t<.78) return {x:waypoint,y:288+(y-288)*(t-.34)/.44,walking:true};
    if(t<1) return {x:waypoint+(x-waypoint)*(t-.78)/.22,y,walking:true};
    return {x,y,walking:false};
  };

  function robot(x,y,color,state,now,walk,sitting) {
    const bob=walk&&!motion.matches?Math.floor(now/105)%2:0;
    const base=y+2-bob-(sitting?2:0);
    const draw=(dx,dy,w,h,paint)=>rect(c,x+dx,base+dy,w,h,paint);
    draw(-8,2,16,3,'#201724');
    draw(-7,-10,14,11,'#242033');draw(-5,-11,10,10,color+'be');
    draw(-7,-21,14,11,'#221b2b');draw(-6,-23,12,11,color);
    draw(-8,-19,2,5,color);draw(6,-19,2,5,color);
    draw(-5,-20,10,6,'#332439');draw(-4,-19,8,4,'#191825');
    const eye=state==='failed'?'#ff7c83':'#fff0c2';
    const blink=!motion.matches&&Math.floor(now/150)%35===0;
    draw(-3,-18,2,blink?1:2,eye);draw(2,-18,2,blink?1:2,eye);
    draw(0,-25,1,3,'#665571');draw(-1,-26,3,2,color);
    if(!sitting){draw(-5,-2,4,3+bob,'#77718b');draw(2,-2,4,4-bob,'#77718b');}
    else {draw(-7,-3,4,3,color);draw(4,-3,4,3,color);}
    draw(-2,-8,4,2,'#fff1b3');
  }

  function frame(now) {
    c.drawImage(bg,0,0);
    const chief=[...renderAgents.values()].find(a=>a.role==='chef');
    if(!chief) robot(272,148,'#ffb567','idle',now,false,true);
    if(snapshot?.plan?.length) {
      const first=snapshot.plan.find(p=>p.startsWith('•')) || snapshot.plan.at(-1);
      label(c,first.length>27?first.slice(0,26)+'…':first,194,35,'#69485b',7);
    } else label(c,'ATELIER / 01',194,35,'#826878',8);
    for (const a of renderAgents.values()) {
      const s=site(a),{x,y,walking}=getPosition(a,now);
      const busy=['joining','working','waiting'].includes(a.state);
      const glow=busy && !walking;
      if(glow){
        const l=s.x-(s.side?48:55);
        rect(c,l+17,s.y-6,14,9,s.color+'85');
        for(let j=0;j<3;j++) rect(c,l+18,s.y-5+j*2,4+(j*3+(motion.matches?0:Math.floor(now/280)))%9,1,'#ffffd8');
      }
      robot(x,y,s.color,a.state,now,walking,!walking);
      if (busy && !walking && (a.activity || a.specialtyTitle || a.state === 'waiting')) {
        const t=a.state==='waiting'?'Attend les retours':a.activity || a.specialtyTitle;
        const w=Math.min(114,t.length*4+10), bx=Math.max(4,Math.min(W-w-4,x-w/2));
        rect(c,bx,y-40,w,11,'#1d192b');rect(c,bx,y-40,w,1,s.color);
        rect(c,x-1,y-29,3,2,'#1d192b');label(c,t.slice(0,26),bx+4,y-38,'#f7e4df',7);
      }
      if(a.state==='done'){rect(c,x+9,y-27,10,9,'#274b42');label(c,'+',x+12,y-26,'#adf6c9',8);}
    }
    while(signals.length && now-signals[0].start>1800) signals.shift();
    if(!motion.matches) for (const signal of signals) {
      const from=site(renderAgents.get(signal.actor)), to=site(renderAgents.get(signal.target));
      const t=Math.min(1,(now-signal.start)/1400);
      const x=from.x+(to.x-from.x)*t, y=from.y+(to.y-from.y)*t-Math.sin(t*Math.PI)*25-13;
      rect(c,x-3,y-2,7,5,'#ffe5b6');rect(c,x-2,y-1,5,1,'#aa6a56');
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
