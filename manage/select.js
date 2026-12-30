const widgets=new WeakMap()
let closeMenu=()=>{}, seq=0
function mount(s){
 const host=document.createElement('span'),trigger=document.createElement('button'),note=document.createElement('small')
 const name=s.getAttribute('aria-label')||s.closest('label')?.firstChild?.textContent?.trim()||s.name
 host.className='pick-wrap'
 trigger.className='pick-trigger';trigger.type='button'
 trigger.setAttribute('aria-haspopup','listbox');trigger.setAttribute('aria-expanded','false')
 note.id='pick-note-'+(++seq)
 host.append(trigger,note);s.after(host);s.hidden=true
 const sync=()=>{
  const blank=!s.value
  trigger.disabled=s.matches(':disabled')||!s.options.length
  trigger.textContent=blank?'请选择':s.selectedOptions[0].text
  trigger.setAttribute('aria-label',name+'，'+trigger.textContent)
  trigger.classList.toggle('blank',blank)
  note.textContent=trigger.disabled?(s.dataset.reason||(!s.options.length?'暂无可选项':'当前不可修改')):''
  note.hidden=!trigger.disabled
  if(trigger.disabled)trigger.setAttribute('aria-describedby',note.id)
  else trigger.removeAttribute('aria-describedby')
 }
 widgets.set(s,sync);sync()
 s.addEventListener('change',sync)
 s.addEventListener('invalid',e=>{e.preventDefault();trigger.focus()})
 const open=()=>{
  if(trigger.disabled)return
  if(trigger.getAttribute('aria-expanded')==='true'){closeMenu();return}
  closeMenu()
  const pop=document.createElement('div'),list=document.createElement('div'),search=document.createElement('input')
  const dialog=s.closest('dialog')
  pop.className='pick-pop'
  list.setAttribute('role','listbox');list.setAttribute('aria-label',name);list.id='pick-list-'+seq+'-'+(++seq)
  trigger.setAttribute('aria-controls',list.id);trigger.setAttribute('aria-expanded','true')
  if(s.options.length>=10){
   search.type='search';search.placeholder='搜索选项';search.setAttribute('aria-label','搜索'+name)
   pop.append(search)
  }
  pop.append(list);(dialog||document.body).append(pop)
  if(pop.showPopover){pop.popover='manual';pop.showPopover()}
  const place=()=>{
   if(!s.isConnected||!trigger.getClientRects().length){closeMenu();return}
   const r=trigger.getBoundingClientRect(),v=window.visualViewport
   const x=v?.offsetLeft||0,y=v?.offsetTop||0,w=v?.width||innerWidth,h=v?.height||innerHeight
   const width=Math.min(Math.max(168,r.width),w-20),below=y+h-r.bottom-14,above=r.top-y-14
   const up=below<Math.min(300,pop.scrollHeight+12)&&above>below
   pop.style.width=width+'px';pop.style.maxHeight=Math.max(80,Math.min(330,up?above:below))+'px'
   pop.style.left=Math.max(x+10,Math.min(r.left,x+w-width-10))+'px'
   pop.style.top=(up?r.top-5-pop.offsetHeight:r.bottom+5)+'px'
  }
  const ctrl=new AbortController(),opts={signal:ctrl.signal}
  closeMenu=()=>{
   ctrl.abort();pop.remove();trigger.removeAttribute('aria-controls');trigger.setAttribute('aria-expanded','false');closeMenu=()=>{}
  }
  const render=()=>{
   list.replaceChildren()
   for(const opt of s.options){
    if(opt.hidden||!opt.text.toLowerCase().includes(search.value.trim().toLowerCase()))continue
    const item=document.createElement('button')
    item.type='button';item.setAttribute('role','option');item.tabIndex=-1
    item.setAttribute('aria-selected',String(opt.selected&&!!opt.value))
    if(s.name==='theme')item.dataset.swatch=opt.value
    item.textContent=opt.text;item.disabled=opt.disabled
    item.onclick=()=>{
     closeMenu();trigger.focus({preventScroll:true});s.value=opt.value;sync()
     s.dispatchEvent(new Event('input',{bubbles:true}));s.dispatchEvent(new Event('change',{bubbles:true}))
    }
    list.append(item)
   }
   if(!list.children.length)list.textContent='没有匹配的选项'
   place()
  }
  search.oninput=render
  const focusItem=item=>{if(item){item.focus({preventScroll:true});item.scrollIntoView({block:'nearest'})}}
  pop.onkeydown=e=>{
   e.stopPropagation()
   const items=[...list.querySelectorAll('button:enabled')],i=items.indexOf(e.target)
   if(e.key==='Escape'||e.key==='Tab'){if(e.key==='Escape')e.preventDefault();closeMenu();trigger.focus({preventScroll:true});return}
   if(e.isComposing)return
   if(e.key==='Enter'&&e.target===search){e.preventDefault();items[0]?.click()}
   if(['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault()
    if(i===0&&e.key==='ArrowUp'&&search.isConnected)search.focus()
    else focusItem(items[i<0?(e.key==='ArrowDown'?0:items.length-1):(i+(e.key==='ArrowDown'?1:-1)+items.length)%items.length])
   }
  }
  document.addEventListener('pointerdown',e=>{if(!pop.contains(e.target)&&!host.contains(e.target))closeMenu()},opts)
  document.addEventListener('scroll',e=>{if(!pop.contains(e.target))place()},{...opts,capture:true})
  window.addEventListener('resize',place,opts)
  window.visualViewport?.addEventListener('resize',place,opts)
  dialog?.addEventListener('close',closeMenu,opts)
  render()
  const chosen=list.querySelector('[aria-selected=true]')
  if(search.isConnected){chosen?.scrollIntoView({block:'nearest'});search.focus({preventScroll:true})}
  else focusItem(chosen||list.querySelector('button:enabled'))
 }
 trigger.onclick=open
 trigger.onkeydown=e=>{if(['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();open()}}
}
export function refreshAllChoices(){
 for(const s of document.querySelectorAll('select:not([multiple])')){
  if(!widgets.has(s))mount(s);else widgets.get(s)()
 }
}
refreshAllChoices()
new MutationObserver(mutations=>{
 if(mutations.some(m=>m.target.matches?.('select,option')||[...m.addedNodes].some(n=>n.matches?.('select')||n.querySelector?.('select'))))refreshAllChoices()
}).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['disabled','selected','data-reason']})
document.addEventListener('reset',()=>queueMicrotask(refreshAllChoices))
