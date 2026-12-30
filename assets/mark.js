const faces={kai:'KaiTi, STKaiti, "Kaiti SC", cursive, serif',song:'"Songti SC", SimSun, serif',hei:'system-ui,sans-serif'}
export function markStyle(m){
 const n=Array.from(m.text).length, vertical=m.direction!=='row'
 const gap=Math.min(10,Math.max(0,+m.gap||0))
 const size=Math.min(+m.size||68,68,Math.floor(((vertical?82:68)-(n-1)*gap)/n))
 return {display:'flex',boxSizing:'border-box',alignItems:'center',justifyContent:'center',flexDirection:vertical?'column':'row',fontFamily:faces[m.face]||faces.kai,fontSize:size+'px',fontWeight:m.weight==='bold'?'700':'400',color:m.color,gap:gap+'px',lineHeight:1,overflow:'hidden',width:'76px',height:'88px',borderRadius:'9px',border:m.effect==='seal'?'2px solid currentColor':'none',opacity:m.effect==='light'?0.28:1}
}

export function fitMark(el){
 if(!el)return
 const resize=()=>{el.style.transform='scale('+Math.min(1,el.parentElement.clientWidth/76)+')';el.style.transformOrigin='left center'}
 resize()
 const observer=new ResizeObserver(()=>{if(el.parentElement)resize()})
 observer.observe(el.parentElement)
 return ()=>observer.disconnect()
}
