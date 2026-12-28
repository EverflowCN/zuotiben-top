const prefix='https://zuotiben.top/links/#';
const providers={'pan.baidu.com':'百度网盘','pan.quark.cn':'夸克网盘','www.alipan.com':'阿里云盘','www.aliyundrive.com':'阿里云盘','cloud.189.cn':'天翼云盘','pan.xunlei.com':'迅雷网盘','pan.uc.cn':'UC网盘','www.123pan.com':'123云盘'};
function validate([name,url,caption=""]){
 const address=new URL(url);
 if(!/^https:\/\/[^\s\\]+$/.test(url)||address.username||address.password||url.startsWith(prefix)||typeof name!=='string'||name.length>32||typeof caption!=='string'||caption.length>18)throw Error();
 return [name.trim(),url,caption.trim()]
}
function read(url){
 if(!url)return [];
 const rows=url.startsWith(prefix)?JSON.parse(decodeURIComponent(url.slice(prefix.length))):[['',url]];
 if(!Array.isArray(rows)||!rows.length||rows.length>12)throw Error();
 return rows.map(validate)
}
export function controls(parent,url){
 let links;try{links=read(url)}catch{parent.append('链接无效');return}
 for(const [label,href,caption] of links){
 const host=new URL(href).hostname;
 const row=document.createElement('div'),a=document.createElement('a'),copy=document.createElement('button');
 row.style.cssText='display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:6px 0;overflow-wrap:anywhere';
 a.href=href;a.target='_blank';a.rel='noopener noreferrer';a.textContent=(label||providers[host]||'资料链接')+' ↗';a.title=host;
 if(location.pathname.startsWith('/links/'))a.textContent+=' · '+host;
 const title=caption||'复制链接';copy.type='button';copy.textContent=title;copy.title='复制'+(label||providers[host]||host)+'链接';copy.style.cssText='padding:6px 10px;background:#edf4ff;color:#245db2;border:0;border-radius:9px;cursor:pointer';
 let timer;
 copy.setAttribute('aria-live','polite');
 copy.onclick=async()=>{clearTimeout(timer);try{await navigator.clipboard.writeText(href);
 row.querySelector('input')?.remove();copy.textContent='✓ 已复制';
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)copy.animate([{scale:'.94'},{scale:'1.04'},{scale:'1'}],{duration:240});
 timer=setTimeout(()=>copy.textContent=title,1600)}catch{
 const field=row.querySelector('input')||document.createElement('input');field.value=href;field.readOnly=true;field.style.width='100%';row.append(field);field.focus();field.select();copy.textContent='手动复制'}};
 row.append(a,copy);parent.append(row)
 }
}
export function editor(container,add){
 function refresh(){
  [...container.children].forEach((el,i)=>{
   const [grip,up,down]=el.lastElementChild.children;
   grip.textContent='⠿  '+(i===0?'首选链接':'链接 '+(i+1));
   up.disabled=!i;down.disabled=!el.nextElementSibling;
  });
  add.disabled=container.childElementCount>=12
 }
 function append(name='',url='',caption=''){
 const row=document.createElement('div'),title=document.createElement('input'),address=document.createElement('input'),remove=document.createElement('button');
 title.placeholder='自定义名称（留空自动识别网盘）';title.maxLength=32;title.value=name;
 address.type='url';address.placeholder='https://';address.value=url;
 const text=document.createElement('input');text.placeholder='复制按钮文字（默认：复制链接）';text.maxLength=18;text.value=caption;for(const field of [title,address,text]){field.setAttribute('aria-label',field.placeholder);field.style.width='100%'}
 remove.type='button';remove.textContent='移除';remove.onclick=()=>{row.remove();refresh()};
 const bar=document.createElement('div');bar.className='link-order';
 const [grip,up,down]=['拖动排序','上移','下移'].map(label=>{
  const b=document.createElement('button');b.type='button';b.textContent=label;b.title=label;bar.append(b);return b
 });
 function move(other,after){
  if(!other||other===row)return;
  const old=row.getBoundingClientRect().top;
  container.insertBefore(row,after?other.nextSibling:other);refresh();
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)row.animate([{translate:'0 '+(old-row.getBoundingClientRect().top)+'px'},{translate:'0 0'}],{duration:190,easing:'ease-out'});
  grip.focus({preventScroll:true})
 }
 up.onclick=()=>move(row.previousElementSibling,false);
 down.onclick=()=>move(row.nextElementSibling,true);
 grip.onkeydown=e=>{
  if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();(e.key==='ArrowUp'?up:down).click()}
 };
 grip.onpointerdown=e=>{
  if(e.button!==0||!e.isPrimary)return;
  grip.setPointerCapture(e.pointerId);row.classList.add('sorting');
  const scroller=container.closest('.drawer-body');
  let target,after;
  function clear(){target?.classList.remove('insert-before','insert-after');target=null}
  grip.onpointermove=ev=>{
   clear();
   if(scroller){
    const r=scroller.getBoundingClientRect();
    scroller.scrollTop+=ev.clientY<r.top+40?-16:ev.clientY>r.bottom-40?16:0
   }
   target=[...container.children].find(el=>{const r=el.getBoundingClientRect();return ev.clientY>=r.top&&ev.clientY<=r.bottom});
   if(!target||target===row)return;
   after=row.compareDocumentPosition(target)&Node.DOCUMENT_POSITION_FOLLOWING;
   target.classList.add(after?'insert-after':'insert-before')
  };
  grip.onpointerup=()=>{const dest=target;finish();move(dest,after)};
  function finish(){clear();row.classList.remove('sorting');grip.onpointermove=grip.onpointerup=grip.onlostpointercapture=null}
  grip.onlostpointercapture=finish
 };
 row.append(title,address,text,remove,bar);container.append(row);refresh()
 }
 add.onclick=()=>append();
 return {load(url){container.replaceChildren();add.disabled=false;try{for(const pair of read(url))append(...pair)}catch{append('',url)}if(!container.childElementCount)append()},
 save(){
 const rows=Array.from(container.children,r=>[r.children[0].value.trim(),r.children[1].value.trim(),r.children[2].value.trim()]).filter(([n,u,c])=>n||u||c);
 if(!rows.length)return '';
 try{rows.forEach(validate)}catch{throw Error('每行请填写有效的 HTTPS 直达链接。')}
 if(new Set(rows.map(r=>r[1])).size!==rows.length)throw Error('请移除重复的链接。');
 const result=rows.length===1&&!rows[0][0]&&!rows[0][2]?rows[0][1]:prefix+encodeURIComponent(JSON.stringify(rows));
 if(result.length>2048)throw Error('链接总长度超出限制，请缩短名称或减少链接。');
 return result
 }}
}
