// Desafío Client - servidor sin dependencias (Node 18+)
const http=require('http'),fs=require('fs'),path=require('path'),crypto=require('crypto');
const PORT=process.env.PORT||3000,PASS=process.env.ADMIN_PASSWORD||'',MAX=300*1024*1024;
if(!PASS){console.error('Define ADMIN_PASSWORD. Ejemplo: ADMIN_PASSWORD=miclave node server/server.js');process.exit(1);}
const DATA=process.env.DATA_DIR||path.join(__dirname,'data'),FILES=path.join(DATA,'files'),DBF=path.join(DATA,'db.json'),WEB=path.join(__dirname,'..','web');
fs.mkdirSync(FILES,{recursive:true});
let db={config:{name:'',host:'',port:'19132',note:''},allow:[],packs:[],reqs:[]};
try{db=Object.assign(db,JSON.parse(fs.readFileSync(DBF,'utf8')));}catch(e){}
const save=()=>fs.writeFileSync(DBF,JSON.stringify(db,null,2));
const key=n=>String(n).toLowerCase().replace(/[^a-z0-9_.-]/g,'_');
const cors={'access-control-allow-origin':'*','access-control-allow-headers':'content-type,x-admin-key','access-control-allow-methods':'GET,POST,PUT,DELETE,OPTIONS'};
const send=(res,c,o)=>{res.writeHead(c,Object.assign({'content-type':'application/json'},cors));res.end(JSON.stringify(o));};
const isAdmin=req=>{const a=Buffer.from(String(req.headers['x-admin-key']||'')),b=Buffer.from(PASS);return a.length===b.length&&crypto.timingSafeEqual(a,b);};
const readJson=(req,max=1e5)=>new Promise((ok,no)=>{let n=0;const c=[];req.on('data',d=>{n+=d.length;if(n>max){no({error:'Demasiado grande'});req.destroy();}else c.push(d);});req.on('end',()=>{try{ok(JSON.parse(Buffer.concat(c).toString()||'{}'));}catch(e){no({error:'JSON inválido'});}});});
const cleanName=s=>String(s||'').trim().slice(0,32);
const pubPacks=()=>db.packs.map(p=>({id:p.id,name:p.name,url:p.url}));
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.svg':'image/svg+xml'};
let hits={};setInterval(()=>{hits={};},60000);

function upload(req,res,rawName){
  const name=path.basename(String(rawName||'')).replace(/[^\w.\- ()]/g,'_');
  if(!/\.(mcaddon|mcpack)$/i.test(name))return send(res,400,{error:'Solo se aceptan archivos .mcaddon y .mcpack'});
  if(Number(req.headers['content-length']||0)>MAX)return send(res,413,{error:'Archivo demasiado grande (máx. 300 MB)'});
  const id=crypto.randomBytes(8).toString('hex'),dir=path.join(FILES,id);fs.mkdirSync(dir);
  const ws=fs.createWriteStream(path.join(dir,name));let n=0,over=false;
  const fail=()=>{fs.rmSync(dir,{recursive:true,force:true});};
  req.on('data',d=>{n+=d.length;if(n>MAX&&!over){over=true;req.unpipe(ws);ws.destroy();}});
  req.pipe(ws);
  ws.on('error',()=>{fail();if(!res.headersSent)send(res,500,{error:'No se pudo guardar'});});
  ws.on('finish',()=>{if(over)return;db.packs.push({id,name,url:'/files/'+id+'/'+encodeURIComponent(name),file:true,at:Date.now()});save();send(res,200,{ok:true});});
  req.on('end',()=>{if(over){fail();send(res,413,{error:'Archivo demasiado grande'});}});
}

http.createServer(async(req,res)=>{
  const u=new URL(req.url,'http://x'),p=u.pathname;
  try{
    if(req.method==='OPTIONS'){res.writeHead(204,cors);return res.end();}
    if(p==='/api/public'&&req.method==='GET')return send(res,200,{config:db.config,packs:pubPacks()});
    if(p==='/api/status'&&req.method==='GET'){const k=key(u.searchParams.get('name')||'');return send(res,200,{state:db.allow.some(a=>key(a)===k)?'approved':db.reqs.some(r=>key(r)===k)?'pending':'none'});}
    if(p==='/api/request'&&req.method==='POST'){
      const ip=req.socket.remoteAddress;hits[ip]=(hits[ip]||0)+1;if(hits[ip]>10)return send(res,429,{error:'Demasiados intentos, espera un minuto'});
      const n=cleanName((await readJson(req)).name);if(!n)return send(res,400,{error:'Escribe tu gamertag'});
      if(db.reqs.length>=200)return send(res,429,{error:'Hay demasiadas solicitudes pendientes'});
      if(!db.allow.some(a=>key(a)===key(n))&&!db.reqs.some(r=>key(r)===key(n))){db.reqs.push(n);save();}
      return send(res,200,{ok:true});
    }
    if(p.startsWith('/files/')&&req.method==='GET'){
      const [,,id,nm]=p.split('/');if(!/^[a-f0-9]{16}$/.test(id||''))return send(res,404,{error:'No existe'});
      const name=path.basename(decodeURIComponent(nm||'')),fp=path.join(FILES,id,name);
      if(!fs.existsSync(fp))return send(res,404,{error:'No existe'});
      res.writeHead(200,Object.assign({'content-type':'application/octet-stream','content-length':fs.statSync(fp).size,'content-disposition':'attachment; filename*=UTF-8\'\''+encodeURIComponent(name)},cors));
      return fs.createReadStream(fp).pipe(res);
    }
    if(p.startsWith('/api/')){
      if(!isAdmin(req))return send(res,401,{error:'auth'});
      if(p==='/api/admin'&&req.method==='GET')return send(res,200,{config:db.config,allow:db.allow,reqs:db.reqs,packs:pubPacks()});
      if(p==='/api/config'&&req.method==='PUT'){const b=await readJson(req);db.config={name:String(b.name||'').slice(0,40),host:String(b.host||'').slice(0,100),port:String(b.port||'').slice(0,5),note:String(b.note||'').slice(0,200)};save();return send(res,200,{ok:true});}
      if(p==='/api/allow'&&req.method==='POST'){const n=cleanName((await readJson(req)).name);if(!n)return send(res,400,{error:'Falta el gamertag'});
        db.reqs=db.reqs.filter(r=>key(r)!==key(n));if(!db.allow.some(a=>key(a)===key(n)))db.allow.push(n);save();return send(res,200,{ok:true});}
      if(p==='/api/allow'&&req.method==='DELETE'){const k=key(u.searchParams.get('name')||'');db.allow=db.allow.filter(a=>key(a)!==k);save();return send(res,200,{ok:true});}
      if(p==='/api/request'&&req.method==='DELETE'){const k=key(u.searchParams.get('name')||'');db.reqs=db.reqs.filter(r=>key(r)!==k);save();return send(res,200,{ok:true});}
      if(p==='/api/packs'&&req.method==='POST'){const b=await readJson(req),n=String(b.name||'').trim().slice(0,60),l=String(b.url||'').trim();
        if(!n||!/^https:\/\//i.test(l))return send(res,400,{error:'Pon un nombre y un enlace https'});
        db.packs.push({id:crypto.randomBytes(8).toString('hex'),name:n,url:l,at:Date.now()});save();return send(res,200,{ok:true});}
      if(p==='/api/packs'&&req.method==='DELETE'){const id=u.searchParams.get('id'),pk=db.packs.find(x=>x.id===id);
        if(pk){if(pk.file)fs.rmSync(path.join(FILES,pk.id),{recursive:true,force:true});db.packs=db.packs.filter(x=>x.id!==id);save();}return send(res,200,{ok:true});}
      if(p==='/api/upload'&&req.method==='POST')return upload(req,res,u.searchParams.get('name'));
      return send(res,404,{error:'No existe'});
    }
    let f=path.normalize(path.join(WEB,p==='/'?'index.html':p));
    if(!f.startsWith(WEB)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){res.writeHead(404);return res.end('No existe');}
    res.writeHead(200,{'content-type':MIME[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(res);
  }catch(e){if(!res.headersSent)send(res,400,e&&e.error?e:{error:'Error'});}
}).listen(PORT,()=>console.log('Desafío Client en http://localhost:'+PORT));
