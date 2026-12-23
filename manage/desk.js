import {api,paint} from '../assets/theme.js';
const $=s=>document.getElementById(s),msg=$('msg');
const shell=$('workspace'),gate=$('login'),key='ztb-access';
const token=sessionStorage.getItem(key);
const motion=()=>!matchMedia('(prefers-reduced-motion: reduce)').matches;
let leaving=false,working=false,current='',noticeTimer;
function message(text='',error=false){
 clearTimeout(noticeTimer);msg.toggleAttribute('data-error',error);msg.textContent=text;
 if(text&&!error)noticeTimer=setTimeout(()=>msg.textContent='',3500);
}
function conceal(){
 shell.hidden=true;clearCode();if($('drawer').open)$('drawer').close();
}
function leave(){
 leaving=true;conceal();
 if(sessionStorage.getItem(key)===token)sessionStorage.removeItem(key);
 location.replace('/account/?manage=1')
}
function expired(e){
 if(['401','403'].includes(e.message)){leave();return true}
 return false
}
addEventListener('pagehide',()=>{leaving=true;conceal()});
addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
document.documentElement.classList.toggle('dark',localStorage.getItem('ztb-theme')==='dark');
function display(data){
 if(leaving)return;
 $('role').hidden=!data.owner;
 if(shell.hidden){gate.hidden=true;shell.hidden=false;page('books');sync()}
  paint(data.style);
 for(const [k,v] of Object.entries(data.style))$('styleForm').elements.namedItem(k).value=v;
 $('pending').replaceChildren();
 if(!data.invitations?.length)$('pending').textContent='暂无待激活邀请';
 for(const {email,hint,expires} of data.invitations||[]){
 const row=node($('pending'),'div',email+' · '+(hint?'尾号 '+hint:'邮件邀请')+' · '+new Date(expires).toLocaleDateString()+(Date.parse(expires)<Date.now()?' 已过期 ':' 到期 '));
 button(row,'取消邀请',()=>{if(confirm('取消邀请 '+email+'？'))run('cancel',{email})}).type='button';
 }
 $('people').replaceChildren();
 for(const acc of data.accounts){
 const row=document.createElement('div'),btn=document.createElement('button');
 row.textContent=acc.email;btn.type='button';btn.textContent='撤销';
 btn.onclick=()=>{if(confirm('撤销 '+acc.email+' 的管理权限？'))run('revoke',{uid:acc.uid})};row.append(btn);$('people').append(row);
 }
}
async function run(op,args){if(working||leaving)return;
 working=true;clearCode();const origin=current;
 if(op==='read'){$('retry').hidden=true;gate.firstElementChild.textContent='正在核对管理权限…'}
 else{message();$('accounts').inert=true;$('styleForm').inert=true}
 try{
  const data=await api('/rest/v1/rpc/ztb_manage',{op,args},token);
 if(leaving)return;
 display(data);
 if(op==='grant'||op==='issue')$('accounts').reset();
 if(origin!==current)return;
 message(op==='issue'?'已生成，请复制后单独发送给受邀人。':'已保存。');
 if(data.issued){$('fresh').hidden=false;$('recipient').textContent=args.email;$('newcode').value=data.issued;$('copy').textContent='复制邀请说明'}
 }catch(e){
 if(expired(e))return;
 if(op==='read'){gate.firstElementChild.textContent='无法连接账户服务，请检查网络。';$('retry').hidden=false;return}
 if(origin===current)message(op==='issue'?'生成失败，请检查邮箱是否已授权。':op==='grant'?'授权失败，请确认账号已验证。':'操作失败，请稍后重试。',true)
 }finally{working=false;$('accounts').inert=false;$('styleForm').inert=false}
}
for(const [id,op] of [['styleForm','style'],['accounts','grant']]){
 $(id).onsubmit=async e=>{e.preventDefault();const btn=e.submitter;if(btn)btn.disabled=true;await run(op,Object.fromEntries(new FormData($(id))));if(btn)btn.disabled=false}
}
$('exit').onclick=async()=>{
 leaving=true;conceal();sessionStorage.removeItem(key);
 gate.hidden=false;gate.firstElementChild.textContent='正在退出…';
 try{await Promise.race([api('/auth/v1/logout?scope=local',{},token),new Promise(r=>setTimeout(r,3000))])}finally{leave()}
};

let records=[],filter='',num=1,selected=null,busy=false;
const labels={live:'已上架',draft:'草稿',offline:'已下架'},fields=$('editor').elements;
function page(id){
 if(working&&current||current===id)return;
 current=id;clearCode();
 for(const b of document.querySelectorAll('nav button')){const on=b.dataset.page===id;$(b.dataset.page).hidden=!on;b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on))}
 message()
}
document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>page(b.dataset.page));
function node(parent,tag,value,cls=''){const e=document.createElement(tag);e.textContent=value;e.className=cls;parent.append(e);return e}
function button(parent,title,handler,cls=''){const e=node(parent,'button',title,cls);e.onclick=handler;return e}
function match(b,k){return !k||(k==='pin'?b.pinned:b.state===k)}
function render(){
 const q=$('query').value.toLowerCase().trim(),yr=$('cohort').value,cat=$('category').value;
 const pool=records.filter(b=>(!yr||b.year==yr)&&(!cat||cat===b.category)&&[b.name,b.category,b.type,b.jieshao].join(' ').toLowerCase().includes(q));
 if(!$('stats').childElementCount){
 for(const [k,v] of Object.entries({'':'全部',...labels,pin:'置顶'})){
 const btn=button($('stats'),v,()=>{filter=k;num=1;render()},filter===k?'chosen':'');
 btn.dataset.filter=k;node(btn,'b','')
 }}
 const counts={'':pool.length,pin:0,live:0,draft:0,offline:0};
 for(const r of pool){counts[r.state]++;if(r.pinned)counts.pin++}
 for(const btn of $('stats').children){
 const k=btn.dataset.filter;btn.lastElementChild.textContent=counts[k];btn.classList.toggle('chosen',filter===k);btn.setAttribute('aria-pressed',String(filter===k))
 }
 const rows=pool.filter(b=>match(b,filter)),pages=Math.max(1,Math.ceil(rows.length/10));num=Math.min(num,pages);
 const content=document.createDocumentFragment();
 const positions=new Map([...$('rows').children].map(el=>[el.dataset.id,el.getBoundingClientRect().top]));
 if(!rows.length)node(content,'p','没有符合条件的题本');
 for(const b of rows.slice((num-1)*10,num*10)){
 const row=node(content,'div','','row'),info=node(row,'div','','info'),name=node(info,'strong','');
 row.dataset.id=b.id;
 if(b.pinned)node(name,'span','置顶 '+b.priority,'pin');name.append(b.name);
 node(info,'small',[b.year===2026?'27 届':'26 届',b.category||'未分类',b.type,b.url?'有链接':'',b.created_at.slice(0,10)].filter(Boolean).join(' · '));
 node(row,'em',labels[b.state],b.state);
 const bar=node(row,'div','','actions');
 button(bar,'编辑',()=>edit(b));
 button(bar,b.pinned?'取消置顶':'置顶',()=>sync({...b,pinned:!b.pinned}));
 const action=b.state==='live'?'下架':'上架';
 button(bar,action,()=>{if(confirm('确认'+action+'《'+b.name+'》？'))sync({...b,state:b.state==='live'?'offline':'live'})})
 }
 $('rows').replaceChildren(content);
 if(motion())for(const el of $('rows').children){
 const top=positions.get(el.dataset.id),delta=top-el.getBoundingClientRect().top;
 if(Number.isFinite(delta)&&delta)el.animate([{transform:'translateY('+delta+'px)'},{transform:'none'}],{duration:230,easing:'cubic-bezier(.2,.75,.25,1)'})
 else if(top===undefined)el.animate([{opacity:0},{opacity:1}],{duration:160})
 }
 $('total').textContent=rows.length+' 份 · '+num+' / '+pages+' 页';$('prev').disabled=num<=1;$('next').disabled=num>=pages
}
function options(){
 const cat=$('category'),value=cat.value;cat.replaceChildren(new Option('全部分类',''));
 for(const [id,k] of [['cats','category'],['types','type']]){
 $(id).replaceChildren();
 for(const s of new Set(records.map(r=>r[k]).filter(Boolean))){$(id).append(new Option(s,s));if(id==='cats')cat.append(new Option(s,s))}
 }
 cat.value=value
}
async function sync(args){
 if(busy||leaving)return;busy=true;$('submit').disabled=true;$('cancel').disabled=true;$('rows').inert=true;$('refresh').disabled=true;$('add').disabled=true;$('books').setAttribute('aria-busy','true');
 const where=$('drawer').open?$('error'):msg;where.textContent='';
 try{
 records=await api('/rest/v1/rpc/ztb_books',{op:args?'save':'list',args:args||{}},token);
 if(leaving)return;
 if(args&&$('drawer').open){$('drawer').close();if(!selected){filter='';num=1;for(const k of ['category','cohort','query'])$(k).value=''}}
 options();render();if(current==='books'&&args)message('已保存，刷新资料库即可查看。')
 }catch(e){if(expired(e))return;if(where===msg){clearTimeout(noticeTimer);msg.toggleAttribute('data-error',true);if(!records.length)$('rows').replaceChildren()}where.textContent=e.message==='409'?'这条题本已被修改，请关闭并刷新列表后重新编辑。':e.message==='400'?'请检查名称、分类和 HTTPS 地址。':'未能完成操作，请检查网络或重新登录。'}
 finally{busy=false;$('submit').disabled=false;$('cancel').disabled=false;$('rows').inert=false;$('refresh').disabled=false;$('add').disabled=false;$('books').removeAttribute('aria-busy')}
}
function edit(b){
 if(busy)return;selected=b;$('editor').reset();$('error').textContent='';$('editTitle').textContent=b?'编辑题本':'新增题本';
 if(b){for(const k of ['name','year','state','type','category','url','priority','jieshao'])fields.namedItem(k).value=b[k]??'';fields.namedItem('pinned').checked=b.pinned}
 $('drawer').showModal();$('drawer').scrollTop=0;fields.namedItem('name').focus()
}
$('editor').onsubmit=e=>{e.preventDefault();const data=Object.fromEntries(new FormData(e.target));data.pinned=fields.namedItem('pinned').checked;
 if(!data.name.trim()){$('error').textContent='请填写题本名称';return}
 if(data.state==='live'&&selected?.state!=='live'&&!confirm('确认公开发布这份题本？'))return;
 sync({...selected,...data})};
$('drawer').oncancel=e=>{if(busy)e.preventDefault()};
$('add').onclick=()=>edit(null);$('cancel').onclick=()=>$('drawer').close();$('refresh').onclick=()=>sync();
for(const k of ['category','cohort','query'])$(k).oninput=()=>{num=1;render()};
$('next').onclick=()=>{num++;render()};$('prev').onclick=()=>{num--;render()};

function clearCode(){$('fresh').hidden=true;$('newcode').value='';$('recipient').textContent=''}
$('accounts').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('issue').click()}};
$('issue').onclick=async()=>{
 const field=$('accounts').elements.namedItem('email');if(!field.reportValidity())return;
 const email=field.value.trim().toLowerCase();
 if(!confirm('为 '+email+' 生成管理员邀请码？这个邮箱的旧邀请将失效。'))return;
 $('issue').disabled=true;try{await run('issue',{email})}finally{$('issue').disabled=false}
};
$('copy').onclick=async()=>{try{
 await navigator.clipboard.writeText('做题本管理员邀请 · '+$('recipient').textContent+'\n请使用该邮箱的已验证 Evera 账号登录 https://zuotiben.top/manage/ ，展开「使用管理员邀请码」，输入 '+$('newcode').value+' 。14 天内有效，仅限本人首次使用。');$('copy').textContent='已复制'
 }catch{$('newcode').select();$('copy').textContent='请手动复制邀请码'}};

$('retry').onclick=()=>run('read',{});
if(!token||location.hash.includes('access_token=')||location.hash.includes('error='))location.replace('/account/?manage=1'+location.hash);
else run('read',{});
