// Loopback preview only. Public widgets use Zeplao's authenticated bridge.
import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {WebSocketServer} from 'ws'
import {FarmStore} from './farm.mjs'
const port=Number(process.env.PORT||8010)
const store=new FarmStore(process.env.KFARM_DB||'data/demo.sqlite')
const server=createServer(async(req,res)=>{
 let path=new URL(req.url,'http://localhost').pathname
 if(path==='/')path='/index.html'
 if(path==='/zeplao.js')path='/preview.js'
 const type={js:'text/javascript',css:'text/css',html:'text/html',webp:'image/webp',png:'image/png',jpg:'image/jpeg'}[path.split('.').pop()]
 try{
  if(!type||!/^\/(assets\/)?[\w.-]+$/.test(path))throw Error()
  const file=await readFile(new URL(path==='/preview.js'?'./preview.js':'./widget'+path,import.meta.url))
  res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-store'}).end(file)
 }catch{res.writeHead(404).end()}
})
const wss=new WebSocketServer({server,maxPayload:2048,verifyClient:({origin})=>['http://localhost:'+port,'http://127.0.0.1:'+port].includes(origin)})
wss.on('connection',(ws,req)=>{
 const query=new URL(req.url,'http://localhost').searchParams
 const userId=(query.get('user')||'An').slice(0,20)
 ws.uid=userId;ws.room=(query.get('group')||'vuon').slice(0,40)
 function broadcast(event){
  for(const peer of wss.clients){
   if(peer.readyState!==1||peer.room!==ws.room||event.only&&peer.uid!==userId)continue
   peer.send(JSON.stringify({...store.state(ws.room,peer.uid),event:event.personal&&peer.uid!==userId?{}:event}))
  }
 }
 ws.on('message',raw=>{
  try{broadcast(store.act(ws.room,{userId,displayName:userId},JSON.parse(raw)))}catch(e){console.error(e.message);ws.close()}
 })
 ws.on('close',()=>{
  if(![...wss.clients].some(p=>p.uid===userId&&p.room===ws.room)){
   store.room(ws.room).delete(userId);broadcast({})
  }
 })
})
server.listen(port,'127.0.0.1',()=>console.log('KFarm http://127.0.0.1:'+port))
