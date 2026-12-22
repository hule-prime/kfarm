let socket,receive
function connect(){
 socket=new WebSocket('ws://'+location.host+'/'+location.search)
 socket.onmessage=e=>receive?.(JSON.parse(e.data))
 socket.onopen=()=>Zeplao.ready()
 socket.onclose=()=>{
  document.getElementById('status').textContent='Đang kết nối lại…'
  setTimeout(connect,900)
 }
}
window.Zeplao={
 onState(fn){receive=fn},
 send(a){if(socket.readyState===1)socket.send(JSON.stringify(a))},
 ready(){this.send({type:'sync'})}
}
connect()
