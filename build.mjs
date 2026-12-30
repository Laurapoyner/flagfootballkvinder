import fs from 'node:fs'
import {createHash} from 'node:crypto'
fs.rmSync('dist',{recursive:true,force:true})
for (const name of fs.readdirSync('.').filter(n=>n.startsWith('src__'))){
 const path=name.split('__').slice(1)
 fs.mkdirSync(['dist',...path.slice(0,-1)].join('/'),{recursive:true})
 fs.copyFileSync(name,'dist/'+path.join('/'))
}
const id=process.env.GA4_ID||''
if(id&&!/^G-[A-Z0-9]{6,20}$/.test(id))throw Error('Ugyldigt GA4_ID')
for(const page of ['index.html','404.html']){
 let h=fs.readFileSync('dist/'+page,'utf8').replace('data-ga=""','data-ga="'+id+'"')
 h=h.replace(/(stil.css|side.js)\?v=[\w-]+/g,(_,name)=>name+'?v='+createHash('sha256').update(fs.readFileSync('dist/'+name)).digest('hex').slice(0,10))
 fs.writeFileSync('dist/'+page,h)
}
