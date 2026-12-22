import {test} from 'node:test'
import assert from 'node:assert/strict'
import {FarmStore} from './farm.mjs'
import {handler} from './bot.mjs'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'

function fixture(file=':memory:'){
 let now=10000,n=0
 const store=new FarmStore(file,()=>now)
 return {store,advance:ms=>now+=ms,
  act:(userId,type,params={})=>store.act('g',{userId},{type,k:0,id:'c2',rev:store.state('g',userId).farm.rev,nonce:String(++n),...params}),
  get:(id='a',room='g')=>store.state(room,id)}
}
test('concurrent harvest and replay credit exactly one collector',()=>{
 const {act,get,advance}=fixture()
 act('a','fill');act('b','care');act('a','harvest')
 assert.equal(get().farm.gold,4500)
 advance(17000)
 const action={rev:2,nonce:'same'}
 act('b','harvest',action);act('a','harvest',action);act('b','harvest',action)
 assert.equal(get().farm.gold,5588)
 assert.equal(get().farm.xp,80)
 assert.equal(get().me.gems,0)
 assert.equal(get('b').me.gems,4)
 assert.equal(get('b','other').farm.gold,5000)
 act('b','buy',{id:'shirt'});act('b','buy',{id:'shirt'});act('b','buy',{id:'home'})
 assert.equal(get('b','other').me.gems,1)
 assert.deepEqual(get('b','other').me.owned,['shirt'])
 assert.equal(get().farm.gold,5588)
})
test('reject locked land, invalid items, early harvest and client balances',()=>{
 const {act,get}=fixture()
 for(const param of [{index:0},{id:'constructor'},{k:2,id:'f2'},{id:'c1'},{index:-1}])act('a','fill',param)
 act('a','buy',{id:'villa',gems:999});assert.equal(get().farm.rev,0)
 act('a','fill',{index:7,gold:500000,price:0});act('a','harvest',{now:9e9})
 assert.equal(get().farm.gold,4875);assert.equal(get().me.gems,0)
})
test('offline growth, storage and presence expiration',t=>{
 const dir=mkdtempSync(join(tmpdir(),'kfarm-'))
 t.after(()=>rmSync(dir,{recursive:true,force:true}))
 const file=join(dir,'game.db'),a=fixture(file)
 a.act('a','fill');a.store.db.close()
 const b=fixture(file);b.advance(26000);b.act('b','harvest')
 assert.equal(b.get('b').me.gems,4)
 b.advance(66000);assert.equal(b.get().people.length,0)
 b.store.db.close()
})
test('Zeplao shares a session, uses verified sender, targets private pushes and rejects wrong room',async()=>{
 const {store,get}=fixture(),calls=[]
 const run=handler(store,async(method,p)=>{calls.push({method,...p});return {id:'sid'}},'kfarmbot')
 for(const userId of ['a','b'])await run({kind:'message',message:{from:{userId},command:'farm',conversationId:'g'}})
 assert.equal(calls.filter(c=>c.method==='createSession').length,1)
 const send=(conversationId,action)=>run({kind:'widget_action',widgetAction:{conversationId,from:{userId:'a'},sessionId:'sid',action}})
 const action={type:'fill',k:0,rev:0,id:'c2',nonce:'1',userId:'b'}
 await send('wrong',action);assert.equal(get().farm.rev,0)
 await send('g',action);assert.equal(get().farm.rev,1)
 for(const c of calls.filter(c=>c.method==='pushState')){
  assert.ok(c.to);assert.equal(c.to,c.state.me.id)
  assert.ok(c.state.people.every(p=>!('gems' in p)))
 }
 await send('g',{closed:true});assert.equal(get().people.length,1)
})
