import {execFileSync} from 'node:child_process'
import {mkdirSync,readFileSync,readdirSync,statSync} from 'node:fs'
const files=readdirSync('widget',{recursive:true}).filter(f=>!f.startsWith('.')&&statSync('widget/'+f).isFile())
const sizes=files.map(f=>statSync('widget/'+f).size)
const total=sizes.reduce((a,b)=>a+b,0)
if(files.length>200||total>5242880||Math.max(...sizes)>2097152)throw Error('Widget vượt giới hạn Zeplao')
mkdirSync('data',{recursive:true})
const file='data/kfarm.zip'
execFileSync('zip',['-q','-X','-FS','../'+file,...files],{cwd:'widget'})
console.log(file,files.length,'files',total,'bytes unpacked')
if(process.argv.includes('--upload')){
 const token=process.env.ZEPLAO_BOT_TOKEN
 if(!token)throw Error('Thiếu ZEPLAO_BOT_TOKEN')
 const headers={Authorization:'Bearer '+token}
 const api=process.env.ZEPLAO_WIDGET_API||'https://kuku.vn/api/bot'
 const me=await fetch(api+'/getMe',{headers})
 if(!me.ok||(await me.json()).username!==(process.env.KFARM_USERNAME||'kfarmbot'))throw Error('Kiểm tra tài khoản bot KFarm')
 const result=await fetch(api+'/setWidget',{method:'POST',headers:{...headers,'Content-Type':'application/zip'},body:readFileSync(file)})
 if(!result.ok)throw Error('setWidget HTTP '+result.status)
 console.log('Widget version',(await result.json()).version)
}
