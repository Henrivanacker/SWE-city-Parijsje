// SWE CITY: PARIJSJE – autoritatieve server (Node + ws). Geld, aankopen en jobs worden HIER gecontroleerd.
const http=require('http'),fs=require('fs'),path=require('path'),crypto=require('crypto'),{WebSocketServer}=require('ws');
const PORT=process.env.PORT||3000,DB=process.env.DB_FILE||path.join(__dirname,'data.json');
let db={};try{db=JSON.parse(fs.readFileSync(DB))}catch{}
let dirty=false;setInterval(()=>{if(dirty){dirty=false;fs.writeFile(DB,JSON.stringify(db),()=>{})}},3000);
const CARS={mini:['Stadswagen',4000,24],sedan:['BMW-sedan',12000,36],suv:['SUV',20000,32],van:['Bestelwagen',9000,26],sport:['Porsche-sportwagen',60000,52],ferrari:['Ferrari',250000,72]};
const CLOTHES={hoodie:['Hoodie',60],nike:['Nike-trainingspak',120],adidas:['Adidas-trainingspak',120],jeans:['Jeans',45],cargo:['Cargo pants',55],jacket:['Lederen jas',150],sneak:['Witte sneakers',90],cap:['Pet',25]};
const SPOTS=[[-30,90],[90,30],[150,-90],[-150,30],[30,-150],[-90,150],[120,120]];
const hash=(n,p)=>crypto.createHash('sha256').update(n+':'+p).digest('hex');
const MIME={'.html':'text/html;charset=utf-8','.js':'text/javascript','.css':'text/css','.json':'application/json'};
const srv=http.createServer((q,r)=>{let f=path.join(__dirname,'public',q.url.split('?')[0]==='/'?'index.html':q.url.split('?')[0]);
 if(!f.startsWith(path.join(__dirname,'public')))return r.writeHead(403).end();
 fs.readFile(f,(e,d)=>{if(e)return r.writeHead(404).end('404');r.writeHead(200,{'Content-Type':MIME[path.extname(f)]||'application/octet-stream'});r.end(d)})});
const wss=new WebSocketServer({server:srv,maxPayload:4096});
const rooms=new Map(),online=new Set();let nid=1;
const send=(ws,o)=>ws.readyState===1&&ws.send(JSON.stringify(o));
const num=v=>Number.isFinite(+v)?+v:0,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const mine=p=>({cash:p.a.cash,bank:p.a.bank,cars:p.a.cars,clothes:p.a.clothes,wear:p.a.wear});
const setW=(p,w)=>{p.w=Math.max(0,Math.min(5,w));p.wt=Date.now();send(p.ws,{t:'wanted',w:p.w})};
const push=p=>{dirty=true;send(p.ws,{t:'me',me:mine(p)})};
function bcast(code,o){const r=rooms.get(code);if(r)for(const p of r)send(p.ws,o)}
wss.on('connection',ws=>{let p=null;
 ws.on('message',raw=>{let m;try{m=JSON.parse(raw)}catch{return}
  if(m.t==='join'&&!p){const name=String(m.name||'').trim().slice(0,14),pin=String(m.pin||'').slice(0,16),key=name.toLowerCase();
   if(!name||pin.length<3)return send(ws,{t:'err',e:'Kies een naam en een pincode (min. 3 tekens).'});
   const h=hash(key,pin);let a=db[key];if(!a)a=db[key]={h,cash:0,bank:0,cars:[],clothes:[],wear:{}};
   if(a.h!==h)return send(ws,{t:'err',e:'Verkeerde pincode voor deze naam.'});
   if(online.has(key))return send(ws,{t:'err',e:'Dit account is al online.'});
   let code=String(m.room||'').toUpperCase().slice(0,5);
   if(m.create||!code)code=Math.random().toString(36).slice(2,6).toUpperCase();
   else if(!rooms.has(code))return send(ws,{t:'err',e:'Deze kamer bestaat niet.'});
   if(!rooms.has(code))rooms.set(code,new Set());
   if(rooms.get(code).size>=16)return send(ws,{t:'err',e:'Kamer is vol (max 16).'});
   p={ws,id:nid++,a,key,name,ch:CH_OK(m.ch),room:code,x:0,z:0,ry:0,car:null,job:null,w:0,wt:0,hs:0};online.add(key);rooms.get(code).add(p);
   send(ws,{t:'welcome',id:p.id,code,me:mine(p),CARS,CLOTHES,SPOTS});bcast(code,{t:'chat',n:'★',m:name+' is binnengekomen'});dirty=true;return}
  if(!p)return;
  if(m.t==='pos'){p.x=clamp(num(m.x),-700,700);p.z=clamp(num(m.z),-700,700);p.ry=num(m.ry);p.car=CARS[m.car]&&p.a.cars.includes(m.car)?m.car:null;p.ch=CH_OK(m.ch)}
  else if(m.t==='chat'){const s=String(m.m||'').slice(0,120).trim();if(s)bcast(p.room,{t:'chat',n:p.name,m:s})}
  else if(m.t==='buyCar'){const c=CARS[m.id];if(!c||p.a.cars.includes(m.id))return send(ws,{t:'toast',m:'Niet mogelijk.'});
   if(p.a.cash<c[1])return send(ws,{t:'toast',m:'Te weinig contant geld (haal geld van de bank).'});p.a.cash-=c[1];p.a.cars.push(m.id);push(p);send(ws,{t:'toast',m:c[0]+' gekocht!'})}
  else if(m.t==='buyCloth'){const c=CLOTHES[m.id];if(!c||p.a.clothes.includes(m.id))return;
   if(p.a.cash<c[1])return send(ws,{t:'toast',m:'Te weinig contant geld.'});p.a.cash-=c[1];p.a.clothes.push(m.id);p.a.wear[m.id]=true;push(p)}
  else if(m.t==='wear'){if(p.a.clothes.includes(m.id)){p.a.wear[m.id]=!p.a.wear[m.id];push(p)}}
  else if(m.t==='deposit'){const v=Math.floor(p.a.cash);p.a.bank+=v;p.a.cash-=v;push(p)}
  else if(m.t==='withdraw'){p.a.cash+=p.a.bank;p.a.bank=0;push(p)}
  else if(m.t==='job'){if(p.job)return;p.job={i:Math.floor(Math.random()*SPOTS.length),t:Date.now()};send(ws,{t:'job',i:p.job.i})}
  else if(m.t==='heist'){const bx=580,bz=400,now=Date.now();
   if(Math.hypot(p.x-(bx+11),p.z-(bz-8))>8)return send(ws,{t:'toast',m:'Ga naar de kluis in de bank.'});
   if(p.hs&&now-p.hs>60000)p.hs=0;
   if(!p.hs){if(now<(p.a.heistCd||0))return send(ws,{t:'toast',m:'Kluis is leeg. Cooldown: nog '+Math.ceil((p.a.heistCd-now)/60000)+' min.'});
    p.hs=now;p.a.heistCd=now+600000;dirty=true;setW(p,3);bcast(p.room,{t:'chat',n:'★ ALARM',m:'Bankoverval bezig!'});send(ws,{t:'toast',m:'ALARM! Blijf 6 s bij de kluis en druk dan weer op E.'})}
   else if(now-p.hs>=6000){const g=2000+Math.floor(Math.random()*2001);p.a.cash+=g;p.hs=0;setW(p,4);push(p);send(ws,{t:'toast',m:'Buit: €'+g+'! Ontsnap aan de politie (verdwijn uit hun zicht).'})}
   else send(ws,{t:'toast',m:'Nog even wachten…'})}
  else if(m.t==='busted'){if(p.w>0){const f=Math.floor(p.a.cash*.3);p.a.cash-=f;setW(p,0);push(p);send(ws,{t:'toast',m:'Gearresteerd! Boete €'+f})}}
  else if(m.t==='deliver'){if(!p.job)return;const s=SPOTS[p.job.i];
   if(Math.hypot(p.x-s[0],p.z-s[1])>12||Date.now()-p.job.t<8000)return send(ws,{t:'toast',m:'Nog niet op de juiste plek.'});
   p.job=null;p.a.cash+=80;push(p);send(ws,{t:'job',i:-1});send(ws,{t:'toast',m:'Levering klaar: +€80'})}
 });
 ws.on('close',()=>{if(!p)return;online.delete(p.key);const r=rooms.get(p.room);r.delete(p);if(!r.size)rooms.delete(p.room);else bcast(p.room,{t:'chat',n:'★',m:p.name+' is vertrokken'});dirty=true});
});
const CH_OK=c=>['louis','henri','leon','nathan','lennert','parsa','thomas','viktor','mattizzz','henri_m','arthur'].includes(c)?c:'louis';
setInterval(()=>{for(const[c,r]of rooms){const pl=[...r].map(p=>({id:p.id,n:p.name,ch:p.ch,x:p.x,z:p.z,ry:p.ry,car:p.car,w:p.a.wear}));
 for(const p of r)send(p.ws,{t:'state',pl,on:pl.length})}},100);
setInterval(()=>{for(const r of rooms.values())for(const p of r)if(p.w>0&&Date.now()-p.wt>40000)setW(p,p.w-1)},1000);
srv.listen(PORT,()=>console.log('SWE CITY: PARIJSJE draait op http://localhost:'+PORT));
