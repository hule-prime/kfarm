import {DatabaseSync} from 'node:sqlite'
import {mkdirSync} from 'node:fs'
import {dirname} from 'node:path'
import './widget/catalog.js'
const {catalog,unlock,gates,levelOf,plotLevelFor,goods,category}=globalThis.kfarmRules
const emptyFarm=()=>({gold:5000,xp:0,rev:0,farms:[24,18,18].map(n=>Array(n).fill(null)),logs:[]})
const emptyUser=()=>({gems:0,owned:[],wear:[null,null,null]})
const cycle=(id,now)=>{
 const duration=20+5*unlock[id]
 return {id,duration,end:now+duration*1000}
}
function change(farm,user,a,now){
 if(a.type==='buy'){
  if(typeof a.id!=='string'||!Object.hasOwn(goods,a.id))return
  const [name,,price]=goods[a.id]
  if(!user.owned.includes(a.id)){
   if(user.gems<price)return
   user.gems-=price
   user.owned.push(a.id)
  }
  user.wear[category(a.id)]=a.id
  return {text:'Đã trang bị '+name,personal:true}
 }
 const k=a.k,l=levelOf(farm.xp)
 if(!Number.isInteger(k)||!farm.farms[k]||l<gates[k]||farm.rev!==a.rev)return
 const cells=[]
 let coins=0,xp=0
 farm.farms[k].forEach((p,i,plots)=>{
  if((a.index!==undefined&&a.index!==i)||plotLevelFor(k,i)>l)return
  if(a.type==='fill'&&!p){
   const item=catalog[k].find(row=>row[0]===a.id)
   if(!item||unlock[a.id]>l||farm.gold<item[2])return
   coins-=item[2];farm.gold-=item[2];plots[i]=cycle(a.id,now)
  }else if(a.type==='care'&&p&&!p.cared&&p.end>now){
   p.cared=true;p.end-=8000
  }else if(a.type==='harvest'&&p&&p.end<=now){
   const [, , ,qty,price]=catalog[k].find(row=>row[0]===p.id)
   coins+=qty*price
   xp+=20+2*(unlock[p.id]-1)
   plots[i]=k===1?cycle(p.id,now):null
  }else return
  cells.push(i)
 })
 if(!cells.length)return
 if(xp){
  farm.gold+=coins;farm.xp+=xp;user.gems+=cells.length
 }
 farm.rev++
 const n=cells.length
 const text=xp?'thu '+n+' ô • +'+coins+' xu chung • +'+n+' 💎':a.type==='care'?'chăm '+n+' ô • −8 giây':(k?'thả giống ':'gieo ')+n+' ô • '+coins+' xu'
 return {k,cells,text,type:a.type}
}

export class FarmStore{
 constructor(file,clock=Date.now){
  this.now=clock
  mkdirSync(dirname(file),{recursive:true})
  this.db=new DatabaseSync(file)
  this.db.exec('PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000; CREATE TABLE IF NOT EXISTS kv(key TEXT PRIMARY KEY, value TEXT NOT NULL)')
  this.read=this.db.prepare('SELECT value FROM kv WHERE key=?')
  this.write=this.db.prepare('INSERT OR REPLACE INTO kv VALUES(?,?)')
  this.online=new Map()
 }
 get(key,fallback){const row=this.read.get(key);return row?JSON.parse(row.value):fallback}
 put(key,val){this.write.run(key,JSON.stringify(val))}
 room(id){
  if(!this.online.has(id))this.online.set(id,new Map())
  const room=this.online.get(id)
  for(const [uid,p] of room)if(this.now()-p.time>65000)room.delete(uid)
  return room
 }
 state(id,uid){
  const room=this.room(id)
  const people=Array.from(room,([key,p])=>({id:key,name:p.name,x:p.x,y:p.y,wear:this.get('user:'+key,emptyUser()).wear}))
  return {farm:this.get('farm:'+id,emptyFarm()),now:this.now(),people,me:{id:uid,...this.get('user:'+uid,emptyUser())}}
 }
 act(id,who,a){
  const uid=who.userId,room=this.room(id),now=this.now()
  const name=String(who.displayName||'Nông dân').slice(0,24)
  if(a?.closed===true){room.delete(uid);return {}}
  const pos=room.get(uid)??{x:27+room.size%5*14,y:20+Math.floor(room.size/5)%4*9}
  const join=!room.has(uid)
  room.set(uid,{...pos,name,time:now})
  if(a?.type==='sync')return {only:!join}
  if(a?.type==='move'&&Number.isFinite(a.x)&&Number.isFinite(a.y)){
   room.set(uid,{name,time:now,x:Math.max(5,Math.min(92,a.x)),y:Math.max(16,Math.min(88,a.y))})
   return {}
  }
  if(!a||typeof a.nonce!=='string'||!a.nonce.length||a.nonce.length>80)return {only:true}
  this.db.exec('BEGIN IMMEDIATE')
  try{
   const farm=this.get('farm:'+id,emptyFarm()),user=this.get('user:'+uid,emptyUser())
   const recent=this.get('seen:'+uid,[])
   const result=!recent.includes(a.nonce)&&change(farm,user,a,now)
   if(result){
    this.put('seen:'+uid,[a.nonce,...recent.slice(0,63)])
    if(!result.personal){
     farm.logs.unshift(name+' · '+result.text)
     farm.logs.length=Math.min(15,farm.logs.length)
     this.put('farm:'+id,farm)
    }
    this.put('user:'+uid,user)
   }
   this.db.exec('COMMIT')
   return result?{...result,by:uid,name}:{only:true,text:'Thao tác chưa thực hiện được. Kiểm tra ô và số dư.'}
  }catch(e){this.db.exec('ROLLBACK');throw e}
 }
}
