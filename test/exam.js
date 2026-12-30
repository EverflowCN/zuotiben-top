(()=>{
 const target=Date.parse('2027-12-18T08:30:00+08:00'),key='ztb-test-intro-2028'
 const dialog=document.querySelector('#examIntro'),text=document.querySelector('#typed'),bar=document.querySelector('#examBar time')
 const sentence='今天，也向目标近一步。'
 const cells=Array.from('天时分秒',unit=>{
  const box=document.createElement('div'),value=document.createElement('b')
  box.append(value,unit);document.querySelector('#digits').append(box);return value
 })
 let timer,auto
 function tick(){
  const s=Math.max(0,Math.ceil((target-Date.now())/1000))
  const values=[Math.floor(s/86400),Math.floor(s/3600)%24,Math.floor(s/60)%60,s%60].map((v,i)=>i?String(v).padStart(2,'0'):String(v))
  bar.textContent=s?values[0]+' 天 '+values.slice(1).join(':'):'暂估时间已到'
  cells.forEach((cell,i)=>{
   if(cell.textContent===values[i])return
   cell.textContent=values[i]
   if(dialog.open){cell.classList.remove('tick');void cell.offsetWidth;cell.classList.add('tick')}
  })
 }
 function finish(){clearTimeout(timer);clearTimeout(auto);if(dialog.open)dialog.close()}
 function play(manual){
  finish();dialog.showModal();text.textContent=''
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  function type(){
   text.textContent=reduced?sentence:sentence.slice(0,text.textContent.length+1)
   if(text.textContent!==sentence)timer=setTimeout(type,text.textContent.endsWith('，')?270:105)
   else if(!manual)auto=setTimeout(finish,2300)
  }
  type()
  try{localStorage.setItem(key,'1')}catch{}
 }
 document.querySelector('#enter').onclick=document.querySelector('#jump').onclick=finish
 dialog.oncancel=finish
 document.querySelector('#examBar button').onclick=()=>play(true)
 tick();setInterval(tick,1000);document.addEventListener('visibilitychange',tick)
 let seen=false
 try{seen=localStorage.getItem(key)==='1'}catch{}
 if(!seen&&dialog.showModal)play(false)
})()