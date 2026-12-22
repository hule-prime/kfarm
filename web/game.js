const $=s=>document.querySelector(s), box=$('dialog'), content=$('article')
const items=Object.fromEntries(catalog.flat().map(row=>[row[0],row]))
const fmt=n=>n.toLocaleString('vi-VN'),icon=id=>'<i data-lucide="'+id+'"></i>'
const names=['Nông trại','Trang trại','Ao cá'],icons=['sprout','rabbit','fish']
const themes={741:'Làng cà rốt',629:'Suối rừng',377:'Đêm trăng',581:'Mùa đông',345:'Ven sông',685:'Thung lũng',853:'Vườn cổ tích',605:'Mùa thu',77:'Đồi xanh',505:'Đồng quê',653:'Rừng tre',793:'Nhà búp bê',817:'Lễ hội',881:'Tết đến'}
const btn=(label,action,cls='')=>`<button class="${cls}" onclick="${action.replaceAll('"','&quot;')}">${label}</button>`
const picture=id=>!art[id]?'<span title="Thiếu hình gốc">'+(id[0]==='a'?'🐾':'🌼')+'</span>':`<img alt="" loading="lazy" src="${id[0]==='a'?animalSrc(id):'assets/'+id+art[id]}" >`
const gates=[1,3,5], order=[7,8,13,14,1,2,9,15,3,6,12,0,4,10,16,5,11,17,18,19,20,21,22,23]
const admin=new URLSearchParams(location.search).get('admin')==='1'
const level=()=>admin?100:Math.floor((1+Math.sqrt(1+s.xp/10))/2)
const threshold=l=>40*l*(l-1)
const plotLevel=i=>plotLevelFor(s.k,i)
const plotLevelFor=(k,i)=>gates[k]+Math.max(0,Math.ceil((order.indexOf(i)-3)/2))
const unlock={}
for(const [k,list] of catalog.entries())list.forEach(([id],i)=>{
 unlock[id]=gates[k]+(i<10?Math.floor(i/2):5+Math.floor((i-10)/25))
})
Object.assign(unlock,{c1:2,c2:1,c3:1})
const cost=id=>Math.max(1,items[id][2])
function fresh(){
 return {gold:99999999,xp:0,bag:{},bg:741,k:0,chosen:['c2','a1001','f2'],orders:0,total:0,logs:[],farms:catalog.map((_,k)=>Array(k===0?24:18).fill(null))}
}
const storage=admin?'kfarm-admin-1':'kfarm-journey-1'
let s=JSON.parse(localStorage.getItem(storage))||initial(),timer
while(s.farms[0].length<24)s.farms[0].push(null)
// Admin demo animals are kept separate from regular saves.
if(admin&&!s.pasturePreview){
 s.pasturePreview=true
 if(!s.farms[1].some(Boolean))['a1001','a1003','a1001','a1021','a1060','a1003','a1530','a1060'].forEach((id,i)=>s.farms[1][i]=cycle(id))
}
function initial(){
 const state=fresh()
 if(admin){
  state.dog=10
  state.farms[2]=Array.from({length:18},(_,i)=>i%3===0?null:cycle(catalog[2][i%16][0]))
 }
 return state
}
function switchMode(){location.search=admin?'?play=journey':'?admin=1'}
const save=()=>localStorage.setItem(storage,JSON.stringify(s))
function visit(k){
 if(k===1&&level()<gates[k])return notice(names[k]+' mở ở cấp '+gates[k])
 clearTimeout(timer);$('#toast').textContent='';document.querySelectorAll('.fx').forEach(el=>el.remove())
 s.k=k;draw()
}
const plots=()=>s.farms[s.k], remaining=p=>Math.max(0,Math.ceil((p.end-Date.now())/1000))
function notice(msg){
 clearTimeout(timer);$('#toast').textContent=msg;timer=setTimeout(()=>$('#toast').textContent='',2300)
 s.logs.unshift(msg);s.logs.length=Math.min(30,s.logs.length);save()
}
function draw(){
 save()
 document.body.style.setProperty('--bg','url(assets/'+(s.k===1?'pasture':'bg'+(s.k===3?77:s.bg))+'.webp)')
 $('#money').textContent=fmt(s.gold)
 const l=level()
 $('#level').textContent=admin?'Admin 100':'Cấp '+l
 $('#xp').textContent=admin?'MAX':(s.xp-threshold(l))+' / '+80*l+' XP'
 $('.user').style.setProperty('--progress',admin?'100%':100*(s.xp-threshold(l))/(80*l)+'%')
 $('nav').innerHTML=names.map((n,i)=>btn(icon(l<gates[i]?'lock':icons[i])+n+(l<gates[i]?' · '+gates[i]:''),'visit('+i+')',s.k===i?'active':'')).join('')
 $('#field').className='k'+s.k+' '+(s.soil||'')
 cancelAnimationFrame(pastureFrame)
 if(s.k===3)return garden()
 if(s.k===2)$('#field').classList.add('k0')
 $('#field').innerHTML=s.k===1?pastureScene():farmScene()
 if(s.k!==1)paintPond(s.bg)
 if(s.k===1)mountHerd()
 $('aside').innerHTML=btn(icon('paw-print')+'Vườn thú','visit(3)')+(s.k?btn(icon('sprout')+'Về vườn','visit(0)'):btn(icon('palette')+'Đổi cảnh',"panel('theme')"))+btn(icon('clipboard-list')+'Đơn hàng',"panel('order')")
 $('footer').innerHTML=[['store','Cửa hàng',"panel('shop')"],['shovel',s.k===1?'Thả đàn':s.k?'Thả giống':'Gieo hết','fill()'],['droplets',s.k?'Cho ăn':'Tưới nước','care()'],['wheat','Thu hết','harvest()'],['warehouse','Nhà kho',"panel('bag')"],['settings','Cài đặt',"panel('config')"]].map(([ic,n,a],i)=>btn(icon(ic)+n,a,i===3?'green':'')).join('')
 if(s.k===2&&l<5)$('footer').innerHTML=btn('Về nông trại','visit(0)')
 lucide.createIcons();tick()
 if(s.k===2&&l<5)notice('Đạt cấp 5 để thả cá')
}
function farmScene(){
 const field=s.farms[0].map((p,i)=>{
  const x=i%6,y=Math.floor(i/6),locked=plotLevelFor(0,i)>level()
  return `<button class="plot ${locked?'locked':''} ${p?.cared?'wet':''}" style="left:${100*(352+76.5*(x-y))/1036}%;top:${100*(320+38.25*(x+y))/803}%;z-index:${x+y+1}" onclick="enterSlot(0,${i})" title="${locked?'Mở cấp '+plotLevelFor(0,i):p?items[p.id][1]:'Ô trống'}"><span class="soil"></span>${p?picture(p.id):''}</button>`
 }).join('')
 const fish=s.farms[2].map((p,i)=>{
  const n=i*7%18,u=41+74*(n%6),v=53+94*Math.floor(n/6)
  const x=514+u+v,y=662+(u-v)/2,locked=level()<plotLevelFor(2,i)
  return `<button class="swimmer ${locked?'unavailable':''}" style="left:${x/10.36}%;top:${y/8.03}%;--delay:-${i*.61}s" onclick="enterSlot(2,${i})" title="${p?items[p.id][1]:locked?'Cấp '+plotLevelFor(2,i):'Thả cá'}">${p?picture(p.id):''}</button>`
 }).join('')
 return '<canvas class="terrain" width="1342" height="956"></canvas>'+field+'<div class="wide-pond"><button class="pond" aria-label="Ao cá • chọn giống" onclick="openShop(2)">' + pondWater() + '</button><canvas width="778" height="412"></canvas></div>'+fish
}
function enterSlot(k,i){
 if(k!==s.k)visit(k)
 slot(i)
}
function openShop(k){
 if(k!==s.k)visit(k)
 if(level()<gates[k])return
 const i=order.find(i=>i<plots().length&&!plots()[i]&&plotLevel(i)<=level())
 if(i===undefined)return notice('Đã dùng hết chỗ ở cấp hiện tại')
 panel('shop',i)
}
function pastureScene(){
 const lv=level()>=10?8:1
 return `<button class="building feeder" onclick="care()" title="Cho ăn"><img src="assets/feed${plots().some(p=>p?.cared)?4:1}.png"></button><button class="building shed" onclick="openShop(1)" title="Chuồng"><img src="assets/shed${lv}.png"></button><button class="building nest" onclick="openShop(1)" title="Ổ"><img src="assets/nest${lv}.png"></button>`+
 plots().map((p,i)=>{
  return `<button class="roamer" title="${p?items[p.id][1]:''}" ${p?'':'hidden'}>${p?picture(p.id):''}</button>`
 }).join('')
}
const targets=()=>document.querySelectorAll(['.plot','.roamer','.swimmer'][s.k]||'.none')
function tick(){
 if(s.k===3)return
 for(const k of s.k===1?[1]:[0,2]){
 document.querySelectorAll(['.plot','.roamer','.swimmer'][k]).forEach((el,i)=>{
  const p=s.farms[k][i],t=p&&remaining(p)
  if(plotLevelFor(k,i)>level())return
  if(p)el.title=items[p.id][1]+(t?' • Còn '+t+' giây':' • Có thể thu hoạch')
  el.classList.toggle('vacant',!p)
  if(!p)return
  if(k===1)return
  el.classList.toggle('wet',!!p.cared)
  const img=el.querySelector('img')
  if(!img)return
  const stage=t?Math.min(2,Math.floor((1-t/p.duration)*3)):3
  if(el.dataset.stage==stage)return
  const id=Number(p.id.slice(1))
  if(!k&&t&&(id<=11||stage<2))img.src='assets/st'+(id<=11&&!(id===9&&!stage)?id:2)+'-'+stage+'.webp'
  else img.src='assets/'+p.id+art[p.id]
  img.style.scale=k?1:[.55,.72,.87,1][stage]
  img.animate([{transform:'scale(.4) translateY(12px)'},{transform:'scale(1.14)'},{transform:'scale(1)'}],{duration:520})
  if(k===s.k&&stage===3&&el.dataset.stage)effect(i,'ripe')
  el.dataset.stage=stage
 })
 }
}
function slot(i){
 if(plotLevel(i)>level())return notice('Đạt cấp '+plotLevel(i)+' để mở ô này')
 let p=plots()[i]
 if(!p)return panel('shop',i)
 if(!remaining(p)&&s.k!==1)return harvest(i)
 panel('detail',i)
}
function cycle(id){
 const duration=20+5*unlock[id]
 return {id,duration,end:Date.now()+1000*duration}
}
function fill(id=s.chosen[s.k],index){
 if(s.k===1&&!hasAnimalArt(id))return notice('Chưa có hình gốc của loài này')
 if(unlock[id]>level())return
 box.close();s.chosen[s.k]=id
 const cells=[]
 plots().forEach((p,i)=>{
  if(!p&&plotLevel(i)<=level()&&(index===undefined||index===i)&&s.gold>=cost(id)){
   s.gold-=cost(id);plots()[i]=cycle(id);cells.push(i)
  }
 })
 draw();cells.forEach(i=>effect(i,'seed'))
 notice(cells.length?items[id][1]+' × '+cells.length+' • −'+fmt(cost(id)*cells.length)+' xu':s.gold<cost(id)?'Không đủ xu':'Đã chọn '+items[id][1]+'. Hãy dọn hoặc thu hoạch một ô.')
}
function care(index){
 const cells=[]
 plots().forEach((p,i)=>{
  if(p&&!p.cared&&remaining(p)&&(index===undefined||index===i)){p.end-=8000;p.cared=true;cells.push(i)}
 })
 box.close();if(s.k===1&&cells.length)$('.feeder img').src='assets/feed4.png';tick();cells.forEach(i=>effect(i,s.k?'seed':'water'))
 notice(cells.length?'Giảm 8 giây cho '+cells.length+' ô':'Mỗi ô chỉ cần chăm sóc một lần mỗi vụ')
}
function reward(xp,msg){
 const before=level()
 s.xp+=xp;draw()
 if(level()>before){
  notice('Lên cấp '+level()+'! '+(level()===3?'Mở trang trại':level()===5?'Mở ao cá':'Mở thêm đất và giống'))
  for(let i=0;i<5;i++)effect(order[i],'ripe')
 }else notice(msg)
}
function harvest(index){
 let n=0,xp=0
 plots().forEach((p,i)=>{
  if(p&&!remaining(p)&&(index===undefined||index===i)){
   const qty=Math.ceil(Math.max(1,items[p.id][3])*(s.k===0?(s.soil==='black'?2:s.soil==='red'?1.5:1):1))+(s.dog?3:0)
   s.bag[p.id]=(s.bag[p.id]||0)+qty;n+=qty
   effect(i,'harvest',p.id);xp+=20+2*(unlock[p.id]-1);plots()[i]=s.k===1?cycle(p.id):null
  }
 })
 s.total+=n;reward(xp,n?fmt(n)+' sản phẩm vào kho • '+fmt(xp)+' XP':'Chưa có gì để thu hoạch')
}
function sell(id){
 let gold=0
 for(let key of Object.keys(s.bag))if(!id||id===key){
  gold+=s.bag[key]*Math.max(1,items[key][4]);delete s.bag[key]
 }
 s.gold+=gold;box.close();draw();notice('Đã bán • '+fmt(gold)+' xu')
}
function panel(kind,index){
 if(kind==='pet'&&level()<4)return notice('Thú cưng mở ở cấp 4')
 let title='',html=''
 if(kind==='shop'){
  title=['Hạt giống','Vật nuôi','Thủy sản'][s.k]+' • '+catalog[s.k].length+' loại'
  html='<input placeholder="Tìm theo tên hoặc mã số…" aria-label="Tìm giống"><div class="grid"></div>'
 }else if(kind==='pet'){
  title='Thú cưng'
  html='<p>Chọn một bạn đồng hành để nhận thêm 3 sản phẩm mỗi ô khi thu hoạch.</p><div class="grid">'+[10,12,13,14,15,16,17,18,20,22,23,90,96,98,99].map(id=>btn('<img src="assets/Dog'+id+'.jpg"> '+(s.dog===id?'Đang nuôi':'Nhận nuôi'),'adopt('+id+')',s.dog===id?'green':'')).join('')+'</div>'
 }else if(kind==='detail'){
  let p=plots()[index]
  title=items[p.id][1]
  html=picture(p.id)+'<p>Còn '+remaining(p)+' giây • Sản lượng '+items[p.id][3]+'</p>'+(!remaining(p)?btn('Thu hoạch','box.close();harvest('+index+')','green'):btn('Chăm sóc','care('+index+')'))+btn('Dọn ô','plots()['+index+']=null;box.close();draw()')
 }else if(kind==='bag'){
  title='Nhà kho'
  html=Object.keys(s.bag).length?btn('Bán tất cả','sell()','green')+'<div class="grid">'+Object.entries(s.bag).map(([id,n])=>btn(picture(id)+items[id][5]+' × '+n+'<span>Bán '+fmt(n*Math.max(1,items[id][4]))+' xu</span>',"sell('"+id+"')")).join('')+'</div>':'Kho trống. Thu hoạch để nhận sản phẩm.'
  html+='<p>Vật nuôi tiếp tục cho sản phẩm sau mỗi lần thu.</p>'
 }else if(kind==='theme'){
  title='Đổi phong cảnh'
  html=['Đất thường','Đất đỏ ×1,5','Đất đen ×2'].map((n,i)=>level()<[1,6,9][i]?'<p>'+n+' • Cấp '+[1,6,9][i]+'</p>':btn(n,"s.soil='"+['','red','black'][i]+"';box.close();draw()", (s.soil||'')===['','red','black'][i]?'green':'')).join('')+'<p>Hệ số sản lượng chỉ áp dụng cho cây trồng.</p><div class="grid">'+Object.entries(themes).sort(([id])=>id==741?-1:1).map(([id,n],i)=>i>=level()?'<span>'+n+' • Cấp '+(i+1)+'</span>':btn(picture('bg'+id)+n,'s.bg='+id+';box.close();draw()',s.bg==id?'green':'')).join('')+'</div>'
 }else if(kind==='vip'){
  title='Hành trình • Cấp '+level()
  html='<p>'+fmt(s.xp)+' XP • '+(admin?'Đã mở cấp tối đa':(threshold(level()+1)-s.xp)+' XP để lên cấp')+'.</p><p>Thu hoạch và giao đơn để mở thêm ô đất, giống mới và phong cảnh.</p><p>Cấp 3 • Trang trại<br>Cấp 4 • Thú cưng<br>Cấp 5 • Ao cá<br>Cấp 6 • Đất đỏ<br>Cấp 9 • Đất đen</p>'
 }else if(kind==='order'){
  title='Đơn hàng • Đã giao '+s.orders
  let choices=['c2','c3','c4','c1','a1001','f2','c10','c7'].filter(id=>unlock[id]<=level()),id=choices[s.orders%choices.length],n=s.bag[id]||0
  html=picture(id)+'<p>'+items[id][5]+' • '+n+'/10 trong kho</p><p>Thưởng 500 xu và 25 XP</p>'+(n>=10?btn('Giao hàng',`deliver('${id}')`,'green'):btn('Chọn giống '+items[id][1],`s.k='caf'.indexOf('${id[0]}');fill('${id}')`))
 }else{
  title='Cài đặt và nhật ký'
  html='<p>Tiếng Việt • Lưu trên trình duyệt này</p><p>Chọn ô trống để gieo riêng. Nhấn vào cây đã chín để thu hoạch. Mỗi vụ chăm sóc một lần. Giống cấp cao lớn lâu hơn.</p>'+btn('Toàn màn hình','box.close();document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()')+btn('Chơi lại','resetGame()')+'<hr>'+s.logs.map(n=>'<p>'+n+'</p>').join('')
 }
 if(kind==='config'||kind==='vip')html=btn(admin?'Tắt Admin • Về bản thường':'Mở Admin • Cấp 100','switchMode()','green')+html
 content.innerHTML='<h2>'+title+'</h2>'+html
 if(kind==='shop'){
  const search=$('input'),norm=t=>t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d')
  search.oninput=()=>{$('.grid').innerHTML=catalog[s.k].slice().sort(([a],[b])=>unlock[a]-unlock[b]).filter(([id,name])=>norm(name+' '+id.slice(1)).includes(norm(search.value.trim()))).map(([id,n])=>s.k===1&&!hasAnimalArt(id)?'<button disabled>'+n+'<span>Thiếu hình gốc</span></button>':unlock[id]>level()?'<button disabled>'+picture(id)+n+'<span>Cấp '+unlock[id]+'</span></button>':btn(picture(id)+n+'<span>'+fmt(cost(id))+' xu / '+(s.k?'con':'ô')+'</span>',`fill('${id}',${index})`,id===s.chosen[s.k]?'green':'')).join('')||'Không tìm thấy'}
  search.oninput()
 }
 box.showModal();box.scrollTop=0
}
function deliver(id){
 s.bag[id]-=10;if(!s.bag[id])delete s.bag[id]
 s.gold+=500;s.orders++;box.close();reward(25,'Giao thành công • 500 xu • 25 XP')
}
function adopt(id){
 s.dog=id;box.close();draw();notice('Đã chọn bạn đồng hành')
}
function mood(){
 const data=s.pets?.[s.dog]
 const min=Math.floor((Date.now()-(data?.time||Date.now()))/60000)
 return (data?.values||[55,50,60]).map((n,i)=>Math.max(0,n-Math.floor(min/[2,3,4][i])))
}
function tend(i){
 if(!s.dog)return panel('pet')
 const values=mood()
 if(values[i]>=100)return notice('Bạn nhỏ đã được chăm sóc đủ rồi')
 values[i]=Math.min(100,values[i]+25)
 s.pets??={}
 s.pets[s.dog]={time:Date.now(),values}
 draw()
 $('#pal').animate([{translate:'0 0'},{translate:'0 -30px'},{translate:'0 0'}],{duration:500})
 notice(['Ăn ngon quá!','Thích quá!','Sạch sẽ rồi!'][i]+' ♥')
}
function garden(){
 const dog=s.dog||10
 $('#field').innerHTML=Array.from({length:18},(_,i)=>'<div class="lawn" style="left:'+(33.5+9.72*(i%6-Math.floor(i/6)))+'%;top:'+(41.75+6.1*(i%6+Math.floor(i/6)))+'%"></div>').join('')+'<div class="petstatus"><strong>Vườn thú cưng</strong>'+(!s.dog?'<p>'+(level()<4?'Đạt cấp 4 để nhận nuôi':'Chọn một bạn đồng hành')+'</p>':mood().map((v,i)=>'<label>'+['No bụng','Vui vẻ','Sạch sẽ'][i]+' <meter max="100" value="'+v+'"></meter> '+v+'%</label>').join(''))+'</div><button id="pal" onclick="tend(1)"><img src="assets/pet'+dog+'.webp" alt="Thú cưng"></button>'
 $('aside').innerHTML=btn(icon('sprout')+'Về vườn','visit(0)')
 $('footer').innerHTML=btn(icon('paw-print')+(s.dog?'Đổi thú':'Nhận nuôi'),"panel('pet')",'green')+btn(icon('utensils')+'Cho ăn','tend(0)')+btn(icon('heart')+'Chơi cùng','tend(1)')+btn(icon('droplets')+'Tắm','tend(2)')+btn(icon('settings')+'Cài đặt',"panel('config')")
 lucide.createIcons()
}
function resetGame(){
 if(confirm('Xóa tiến trình trên trình duyệt này và chơi lại?')){s=initial();box.close();draw()}
}
if(admin&&location.hash==="#pasture")s.k=1
draw()
setInterval(tick,500)
function effect(i,type,id){
 const target=targets()[i];if(!target||target.hidden)return
 const rect=target.getBoundingClientRect()
 const x=rect.left+rect.width/2,y=rect.top+rect.height*.48
 function launch(html,frames,duration,delay=0){
  const el=document.createElement('div')
  el.className='fx '+type;el.innerHTML=html
  Object.assign(el.style,{left:x+'px',top:y+'px'})
  document.body.append(el)
  el.animate(frames,{duration,delay,fill:'both',easing:'ease-out'}).onfinish=()=>el.remove()
 }
 if(type==='harvest'){
  const dest=$('footer button:nth-child(5)').getBoundingClientRect()
  launch(picture(id).replace('loading="lazy"',''),[{transform:'scale(.8)'},{transform:'translateY(-90px) scale(1.3)',offset:.32},{transform:'translate('+(dest.left+dest.width/2-x)+'px,'+(dest.top-y)+'px) scale(.25)'}],1050,i*25)
 }
 for(let n=0;n<12;n++){
  const dx=(Math.random()-.5)*rect.width*.77,h=25+Math.random()*65
  if(type==='water'){
   launch('💧',[{transform:'translate('+(dx+25)+'px,-110px) scale(.8)',opacity:0},{opacity:1,offset:.15},{transform:'translate('+dx+'px,0) scale(.65)',opacity:1,offset:.82},{transform:'translate('+dx+'px,-12px) scale(1.4,.2)',opacity:0}],650,n*58)
  }else{
   launch(type==='seed'?'●':'✦',[{transform:'scale(.3)'},{transform:'translate('+dx+'px,-'+h+'px) rotate(90deg)',offset:.55},{transform:'translate('+dx*1.2+'px,0) rotate(200deg) scale(.1)',opacity:0}],650+Math.random()*500,n*24)
  }
 }
}
for(let i=0;i<14;i++){
 const leaf=document.createElement('i')
 leaf.className='petal'
 leaf.style.cssText='top:'+Math.random()*85+'%;animation-duration:'+(10+Math.random()*14)+'s;animation-delay:-'+Math.random()*16+'s'
 $('main').append(leaf)
}
