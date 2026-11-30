// Copia el icono de Desafío Client al proyecto Android (después de "npx cap add android")
const fs=require('fs'),path=require('path');
const res=path.join(__dirname,'..','android','app','src','main','res');
if(!fs.existsSync(res)){console.log('Aún no existe la carpeta android. Ejecuta primero: npx cap add android');process.exit(0);}
const src=path.join(__dirname,'..','icons','res');
for(const d of fs.readdirSync(src)){
  fs.mkdirSync(path.join(res,d),{recursive:true});
  for(const f of fs.readdirSync(path.join(src,d)))fs.copyFileSync(path.join(src,d,f),path.join(res,d,f));
}
fs.mkdirSync(path.join(res,'values'),{recursive:true});
fs.writeFileSync(path.join(res,'values','ic_launcher_background.xml'),'<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#FFFFFF</color>\n</resources>\n');
console.log('Icono aplicado.');
