// Keep the animated WebP in the browser compositor. Canvas drawImage
// samples only the first frame of an animated image.
function pondWater(){
 return Array.from({length:10},(_,i)=>
  `<span style="left:${100*(14+34*i)/778}%;top:${100*(20+17*i)/412}%"></span>`
 ).join('')
}

const pondReady=(async()=>{
 const rocks=new Image()
 rocks.src='assets/pond-stones.png'
 await rocks.decode()
 const canvas=document.createElement('canvas')
 canvas.width=778;canvas.height=412
 const ctx=canvas.getContext('2d')
 function strip(x,y,u0,u1,v0,v1){
  ctx.save()
  ctx.translate(x,y)
  ctx.beginPath()
  for(const [u,v] of [[u0,v0],[u1,v0],[u1,v1],[u0,v1]])
   ctx.lineTo(15+u+v,170+(u-v)/2)
  ctx.closePath()
  ctx.clip()
  ctx.drawImage(rocks,0,0)
  ctx.restore()
 }
 strip(0,0,-50,119,-40,35)
 strip(0,0,-50,94,34,124)
 strip(0,0,-50,119,123,340)
 strip(306,153,42,190,-40,132)
 strip(306,153,77,190,131,263)
 strip(306,153,42,190,262,340)
 for(let x=76;x<=304;x+=76){
  strip(x,x/2,38,119,-40,27)
  strip(x,x/2,38,119,262,340)
 }
 return canvas
})()
function paintPond(bg){
 const bank=document.querySelector('.wide-pond>canvas')
 pondReady.then(img=>bank.getContext('2d').drawImage(img,0,0))
}
