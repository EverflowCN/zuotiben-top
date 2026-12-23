const host=document.createElement('aside');
document.body.append(host);
const root=host.attachShadow({mode:'open'});
const icon=path=>'<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+path+'"/></svg>';
root.innerHTML=`<style>
:host{font:14px/1.5 system-ui,sans-serif;color:#172235;--gap:max(16px,env(safe-area-inset-bottom));--ink:var(--accent,#3979b9)}
*{box-sizing:border-box} [hidden]{display:none!important}
button,input,a{font:inherit;color:inherit}button,a{cursor:pointer;border:0;background:none;display:inline-flex;align-items:center;justify-content:center;text-decoration:none;border-radius:12px;min-height:38px;padding:0 10px;gap:6px}
button:hover,a:hover{background:#eef2f7}button:focus-visible,a:focus-visible{outline:2px solid #4177cf}
#open,dialog{position:fixed;right:16px;bottom:var(--gap);border:1px solid #e1e6ed;box-shadow:0 12px 44px #10204420,0 2px 6px #10204410;z-index:1000}
#open{border-radius:30px;padding:0 17px;height:48px;border:0;color:white;background:var(--ink);font-weight:600}
dialog{inset:auto 16px var(--gap) auto;padding:0;margin:0;color:inherit;width:min(432px,calc(100vw - 32px));height:min(635px,80vh);height:min(635px,80dvh);max-width:none;max-height:none;border-radius:22px;overflow:hidden}
dialog[open],#search{display:flex;flex-direction:column}dialog{background:var(--paper,#fff)}nav{flex:0 0 auto}iframe{display:block;flex:1 1 0;height:0;min-width:0}
dialog.full{inset:0;width:100%;height:100vh;height:100dvh;border:0;border-radius:0;padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom)}
nav{display:flex;align-items:center;gap:3px;padding:10px;border-bottom:1px solid #edf0f4}
nav button[aria-pressed=true]{background:var(--ink);color:white}#pop{margin-left:auto}nav button,nav a{padding:0 9px;white-space:nowrap}
#search,iframe{flex:1;min-height:0;border:none;width:100%;max-width:100%}
#search{max-width:880px;margin:auto;padding:18px 16px 0}
input{width:100%;border:1px solid #dce3ec;border-radius:14px;padding:12px;font-size:16px;background:#f8fafc;outline-color:#628bca}
#status,small{color:#62738b;font-size:12px}#status{padding:12px 0}
#list{overflow:auto;overscroll-behavior:contain;padding-bottom:20px;flex:1}
article{padding:14px 2px;border-top:1px solid #edf0f4;overflow-wrap:anywhere}
strong{display:block;font-size:15px;margin:4px 0 10px}
article button,#list>button{background:#edf4ff;color:#245db2;margin:3px 6px 3px 0;font-size:13px}
article button+button{background:#fff6e7;color:#945e0c}
@media(max-width:760px){dialog{inset:auto 6px 6px;width:calc(100% - 12px);height:87dvh;padding-bottom:env(safe-area-inset-bottom)}dialog.full{inset:0 auto auto 0;width:100%;height:var(--viewport-height,100dvh);transform:translateY(var(--viewport-top,0px));padding:0;border:0;border-radius:0}nav{padding:4px 8px;gap:2px}nav button,nav a{padding:0 7px;min-height:40px}#open{height:44px;right:12px}dialog.chat #size{display:none}dialog.chat nav{padding-top:4px}}
</style>
<button id="open" aria-haspopup="dialog">${icon('M12 3Q12 12 3 12Q12 12 12 21Q12 12 21 12Q12 12 12 3M19 2v5M16.5 4.5h5')}搜题本 · AI</button>
<dialog aria-label="做题本助手"><nav>
<button id="local" aria-pressed="true">搜题本</button><button id="ai" aria-pressed="false">AI 聊天</button>
<a id="pop" href="https://evera.top/chat-next/" target="_blank" rel="noopener noreferrer" aria-label="新窗口打开 AI 聊天" title="新窗口打开 AI 聊天">${icon('M14 4h6v6M20 4L9 15M10 5H4v15h15v-6')}</a>
<button id="size" aria-label="全屏"></button><button id="close" aria-label="关闭">${icon('M6 6l12 12M6 18L18 6')}</button></nav>
<section id="search"><input type="search" placeholder="输入书名、老师或科目，如 张宇 36讲" aria-label="搜索两届做题本" autocomplete="off"><div id="status" role="status"></div><div id="list"></div></section>
<iframe hidden title="Evera AI 聊天" referrerpolicy="no-referrer"></iframe></dialog>`;
const $=s=>root.querySelector(s), panel=$('dialog'),frame=$('iframe'),input=$('input'),list=$('#list'),status=$('#status');
let rows=[],loaded=false,chat=false,prior='',manualFull=false;
const mobile=matchMedia('(max-width:760px)');
function viewport(){const v=window.visualViewport;panel.style.setProperty('--viewport-height',(v?.height||window.innerHeight)+'px');panel.style.setProperty('--viewport-top',(v?.offsetTop||0)+'px')}
window.visualViewport?.addEventListener('resize',viewport);window.visualViewport?.addEventListener('scroll',viewport);window.addEventListener('resize',viewport);mobile.addEventListener('change',()=>{if(panel.open)size(manualFull||(chat&&mobile.matches))});viewport();
function size(full){
 panel.classList.toggle('full',full);
 const btn=$('#size');btn.title=full?'退出全屏':'全屏';btn.setAttribute('aria-label',btn.title);
 btn.innerHTML=icon(full?'M9 3v6H3M15 3v6h6M9 21v-6H3M15 21v-6h6':'M3 9V3h6M21 9V3h-6M3 15v6h6M21 15v6h-6');
 document.documentElement.style.overflow=full?'hidden':prior;
}
function mode(ai){
 chat=ai;panel.classList.toggle('chat',ai);$('#search').hidden=ai;frame.hidden=!ai;
 if(panel.open)size(manualFull||(ai&&mobile.matches));
 $('#ai').setAttribute('aria-pressed',ai);$('#local').setAttribute('aria-pressed',!ai);
 if(ai&&!frame.hasAttribute('src'))frame.src=$('#pop').href;
 if(!ai)input.focus();
}
$('#ai').onclick=()=>mode(true);$('#local').onclick=()=>mode(false);
$('#size').onclick=()=>{manualFull=!panel.classList.contains('full');size(manualFull)};
$('#close').onclick=()=>panel.close();
panel.onclose=()=>{manualFull=false;size(false);$('#open').hidden=false;$('#open').focus()};
panel.onkeydown=e=>{if(e.key==='Escape')panel.close()};
$('#open').onclick=()=>{prior=document.documentElement.style.overflow;$('#open').hidden=true;panel.show();manualFull=false;mode(chat);if(!loaded)load()};
const norm=s=>s.normalize('NFKC').toLowerCase().replace(/[\s\p{P}丨]/gu,'');
function find(query,rows){
 const tokens=query.normalize('NFKC').toLowerCase().replace(/帮我|请问|查找|搜索|我想要|有没有|找一下|找找|找|的|做题本|资料/g,' ').split(/[\s,，]+/).map(norm).filter(Boolean);
 return rows.map(r=>{let score=0;
 for(let t of tokens){
 if(r.title.includes(t)){score+=10;continue}
 if(r.key.includes(t)){score+=4;continue}
 let rest=t;
 while(rest.length){let n=rest.length;while(n>1&&!r.key.includes(rest.slice(0,n)))n--;if(n<2)return null;rest=rest.slice(n);score++}
 }
 return {r,score}
 }).filter(Boolean).sort((a,b)=>b.score-a.score).map(a=>a.r);
}
function el(parent,tag,text){const node=document.createElement(tag);node.textContent=text;parent.append(node);return node}
function render(){
 list.replaceChildren();list.scrollTop=0;
 if(!loaded)return;
 const found=find(input.value,rows);
 status.textContent='本地搜索 · 27 届和 26 届 · '+found.length+' 份匹配';
 if(!input.value.trim())for(const word of ['张宇 36讲','660','王道','数学真题']){
 el(list,'button',word).onclick=()=>{input.value=word;render()}
 }
 if(!found.length)el(list,'p','没有找到相关题本，试试老师姓名或书名中的数字。');
 for(const r of found){
 const card=el(list,'article','');el(card,'small',[r.pinned?'置顶':'',r.year,r.category,r.type].filter(Boolean).join(' · '));el(card,'strong',r.name);
 if(r.jieshao)el(card,'small',r.jieshao);
 if(r.url){let name='资料链接';try{const h=new URL(r.url).hostname.toLowerCase();if(h==='pan.baidu.com')name='百度网盘';else if(h==='pan.quark.cn')name='夸克网盘';else if(h==='www.alipan.com'||h==='www.aliyundrive.com')name='阿里云盘';else if(h==='cloud.189.cn')name='天翼云盘';else if(h==='pan.xunlei.com')name='迅雷网盘';else if(h==='pan.uc.cn')name='UC网盘'}catch{}const link=el(card,'a','打开'+name+' ↗');link.href=r.url;link.target='_blank';link.rel='noopener noreferrer';const copy=el(card,'button','复制'+name);copy.type='button';copy.onclick=async()=>{try{await navigator.clipboard.writeText(r.url);copy.textContent='已复制';setTimeout(()=>copy.textContent='复制'+name,1500)}catch{const field=el(card,'input','');field.value=r.url;field.readOnly=true;field.select();copy.textContent='请长按复制链接'}}}

 }
}
async function load(){
 status.textContent='正在读取本地资料…';list.replaceChildren();
 try{const data=await (await import('./catalog.js?v=4')).catalog();rows=data.map(r=>{const year=r.year===2026?'27 届':'26 届';return {...r,year,title:norm(r.name),key:norm([year,r.year+'年',r.name,r.category,r.type,r.jieshao].join(' '))}});loaded=true;render()}catch{status.textContent='资料加载失败，请检查网络。';el(list,'button','重新加载').onclick=load}
}
input.oninput=render;
