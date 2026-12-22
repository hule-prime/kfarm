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
 const terrain=document.querySelector(".terrain")
 landscape(bg).then(img=>terrain.getContext("2d").drawImage(img,0,0))
 const bank=document.querySelector('.wide-pond>canvas')
 pondReady.then(img=>bank.getContext('2d').drawImage(img,0,0))
}

// Continue the diagonal paths on either side of the new water.
// Keep the farm grid fixed and move the right and bottom scenery outward.
let lastTheme,terrainReady
function landscape(bg){
 if(bg===lastTheme)return terrainReady
 lastTheme=bg
 const source=new Image()
 source.src='assets/bg'+bg+'.webp'
 terrainReady=source.decode().then(()=>{
  const canvas=document.createElement('canvas')
  canvas.width=1342;canvas.height=956
  const ctx=canvas.getContext('2d')
  ctx.drawImage(source,0,0,1036,803)
  const src=new Uint32Array(ctx.getImageData(0,0,1036,803).data.buffer)
  const frame=ctx.createImageData(1342,956),dst=new Uint32Array(frame.data.buffer)
  function mix(a,b,t){
   const channel=n=>Math.round(((a>>n)&255)*(1-t)+((b>>n)&255)*t)
   return 0xff000000|channel(16)<<16|channel(8)<<8|channel(0)
  }
  const clamp=t=>Math.max(0,Math.min(1,t))
  for(let y=0;y<956;y++)for(let x=0;x<1342;x++){
   const v=y-x/2
   const shift=306*clamp((x/2+y-831)/452)
   const sky=clamp((75-v)/155)
   const top=306*clamp((x-425)/500)
   const dx=shift*(1-sky)+top*sky
   const dy=shift/2*(1-sky)+sky*top/2*clamp((y-192)/359)
   if(v>392){
    const u=x/2+y
    // Carry the path through to the original fence on the new outer edge.
    const d=u<735?0:u<930?154:306
    const path=src[(y-d/2)*1036+x-d]
    const sx=135-Math.abs(x%270-135)
    const sy=600+Math.abs((y+Math.round(13*Math.sin(x/47)))%100-50)
    let lawn=src[sy*1036+sx]
    if(x<287&&y<803)lawn=mix(lawn,src[y*1036+x],clamp((287-x)/84)*clamp((803-y)/49))
    if(x>=306)lawn=mix(lawn,src[(y-153)*1036+x-306],clamp((x-467)/112))
    dst[y*1342+x]=mix(path,lawn,clamp((v-457)/44))
    continue
   }
   dst[y*1342+x]=src[Math.round(y-dy)*1036+Math.round(x-dx)]
  }
  ctx.putImageData(frame,0,0)
  return canvas
 })
 return terrainReady
}
