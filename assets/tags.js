const paths={
 完成:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M7 12l3 3 7-7',
 进度:'M12 2a10 10 0 1 1-10 10 M2.5 9l1-2 M6 4l2-1',
 作者:'M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M4 21v-2q0-5 8-5t8 5v2',
 星标:'M12 2l3 6.5 7 1-5 5 1 7-6-3.5-6 3.5 1-7-5-5 7-1Z',
 平板:'M5 2h14v20H5Z M11 19h2',
 书本:'M12 6Q8 3 2 4v15q6-1 10 2 4-3 10-2V4q-6-1-10 2v15',
 铅笔:'M3 21l1-5L17 3q1-1 2 0l2 2q1 1 0 2L8 20Z M15 5l4 4',
 闪电:'M14 2L3 14h8l-1 8 11-13h-8Z',
 标签:'M3 3h9l10 10-9 9L3 12Z M8 8h.1'
}
export function drawTags(el,tags){
 if(!el)return
 el.replaceChildren()
 Object.assign(el.style,{display:'flex',flexWrap:'wrap',gap:'5px',margin:tags.length?'6px 0 8px':'0',minWidth:0})
 for(const t of tags){
  const chip=document.createElement('span')
  chip.className='ztb-tag'
  Object.assign(chip.style,{display:'inline-flex',alignItems:'center',gap:'4px',padding:'3px 7px',font:'600 12px/1.4 system-ui',maxWidth:'100%',boxSizing:'border-box',overflowWrap:'anywhere',borderRadius:t.radius+'px',color:t.color,background:t.bg,border:t.outline?'1px solid currentColor':'none'})
  if(Object.hasOwn(paths,t.icon)){
   const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
   const path=document.createElementNS(svg.namespaceURI,'path')
   svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true')
   svg.style.cssText='width:14px;height:14px;flex:none;fill:none;stroke:currentColor;stroke-width:2;stroke-linejoin:round;stroke-linecap:round'
   path.setAttribute('d',paths[t.icon]);svg.append(path);chip.append(svg)
  }else if(t.icon==='自定')chip.append(t.symbol)
  chip.append(t.text);el.append(chip)
 }
}
const presets=[
 ['已完结','完成','#108549','#def9e8'],['更新中','进度','#0673bf','#e1f3ff'],['平板版','平板','#7042dc','#eee8ff'],['留空版','铅笔','#b75a00','#fff1dc'],['精选','星标','#ae5300','#fff0d9'],['含解析','书本','#108549','#def9e8'],['李林','作者','#345ca5','#e6efff'],['王道','书本','#b7394b','#ffe9ed'],['张宇','作者','#7042dc','#eee8ff']
]
export function tagEditor(panel){
 const preview=panel.querySelector('#tagPreview'),buttons=panel.querySelector('#tagButtons'),list=panel.querySelector('#tagList')
 let tags=[]
 const add=(root,type,label='')=>{const n=document.createElement(type);n.textContent=label;root.append(n);return n}
 function btn(root,label,fn){const n=add(root,'button',label);n.type='button';n.onclick=fn;return n}
 for(const [text,icon,color,bg] of [...presets,['','标签','#2468a9','#e6f2ff']]){
  btn(buttons,text||'＋ 自定义',()=>{tags.push({text,icon,color,bg,radius:8,outline:false,symbol:''});render();if(!text)list.lastChild.querySelector('input').focus()})
 }
 function render(){
  list.replaceChildren()
  for(const b of buttons.children)b.disabled=tags.length>=8
  drawTags(preview,tags)
  tags.forEach((t,i)=>{
   const row=add(list,'div')
   row.style.cssText='display:grid;gap:9px;grid-template-columns:repeat(2,minmax(0,1fr));padding:10px;background:#f6f8fb;border-radius:10px'
   function field(title,k,type,choices){
    const label=add(row,'label',title),n=add(label,choices?'select':'input')
    if(choices)for(const opt of choices)add(n,'option',opt)
    else n.type=type
    if(type==='color')n.style.cssText='height:36px;padding:3px'
    if(type==='text'){n.maxLength=k==='text'?12:6;n.required=true;n.pattern='.*\\S.*'}
    if(type==='number'){n.min=0;n.max=24;n.required=true}
    if(type==='checkbox')n.checked=t[k];else n.value=t[k]
    n.oninput=()=>{t[k]=type==='checkbox'?n.checked:type==='number'?Number(n.value):n.value
     if(k==='icon')render();else drawTags(preview,tags)}
    return n
   }
   field('标签文字','text','text')
   field('图标','icon',null,['无',...Object.keys(paths),'自定'])
   if(t.icon==='自定')field('符号或表情','symbol','text')
   field('文字与图标','color','color');field('背景色','bg','color')
   field('圆角（px）','radius','number');field('同色描边','outline','checkbox')
   const bar=add(row,'div');bar.style.cssText='grid-column:1/-1;display:flex;flex-wrap:wrap;gap:5px'
   for(const d of [-1,1])btn(bar,d<0?'上移':'下移',()=>{tags.splice(i,1);tags.splice(i+d,0,t);render()}).disabled=!tags[i+d]
   btn(bar,'移除',()=>{tags.splice(i,1);render()})
  })
 }
 return {load(values){tags=(values||[]).map(t=>({...t}));render()},save(){return tags.map(t=>({...t,text:t.text.trim()}))}}
}