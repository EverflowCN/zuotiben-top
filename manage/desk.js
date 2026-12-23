import {api,paint} from '../assets/theme.js';
const $=s=>document.getElementById(s),msg=$('msg');
let token='';
function display(data){
 $('login').hidden=true;$('exit').hidden=false;$('role').hidden=!data.owner;const nav=document.querySelector('nav');if(nav.hidden){nav.hidden=false;page('books');sync()}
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
async function run(op,args){if(op!=='read')clearCode();
 msg.textContent='正在处理…';
 try{
 if(op==='read'){const invite=args.invite?.trim();token=args.access_token||(otp?(await api('/auth/v1/verify',{email:args.email.trim(),token:args.code.trim(),type:'email'})).access_token:(await api('/auth/v1/token?grant_type=password',{email:args.email.trim(),password:args.password})).access_token);$('login').reset();args=invite?{code:invite}:{}}
 const data=await api('/rest/v1/rpc/ztb_manage',{op,args},token);
 display(data);$('accounts').reset();msg.textContent=op==='read'?'':op==='issue'?'已生成，请复制后单独发送给受邀人。':'已保存。';
 if(data.issued){$('fresh').hidden=false;$('recipient').textContent=args.email;$('newcode').value=data.issued;$('copy').textContent='复制邀请说明'}
 }catch(e){
 if(op==='read'){token='';$('login').reset()}
 msg.textContent=op==='read'?'登录失败，请检查邮箱、密码、验证码或管理员邀请码。':op==='issue'?'生成失败，请检查邮箱是否已授权。':op==='grant'?'授权失败，请确认邮箱已验证且账号有效。':'操作失败，请刷新并重新登录。';
 }
}
for(const [id,op] of [['login','read'],['styleForm','style'],['accounts','grant']]){
 $(id).onsubmit=async e=>{e.preventDefault();const btn=e.submitter;if(btn)btn.disabled=true;await run(op,Object.fromEntries(new FormData($(id))));if(btn)btn.disabled=false}
}
$('exit').onclick=async()=>{try{await api('/auth/v1/logout?scope=local',{},token)}finally{token='';location.reload()}};

let records=[],filter='',num=1,selected=null,busy=false;
const labels={live:'已上架',draft:'草稿',offline:'已下架'},fields=$('editor').elements;
function page(id){clearCode();
 for(const b of document.querySelectorAll('nav button')){const on=b.dataset.page===id;$(b.dataset.page).hidden=!on;b.classList.toggle('active',on)}
 msg.textContent=''
}
document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>page(b.dataset.page));
function node(parent,tag,value,cls=''){const e=document.createElement(tag);e.textContent=value;e.className=cls;parent.append(e);return e}
function button(parent,title,handler,cls=''){const e=node(parent,'button',title,cls);e.onclick=handler;return e}
function match(b,k){return !k||(k==='pin'?b.pinned:b.state===k)}
function render(){
 const q=$('query').value.toLowerCase().trim(),yr=$('cohort').value,cat=$('category').value;
 const pool=records.filter(b=>(!yr||b.year==yr)&&(!cat||cat===b.category)&&[b.name,b.category,b.type,b.jieshao].join(' ').toLowerCase().includes(q));
 $('stats').replaceChildren();
 for(const [k,v] of Object.entries({'':'全部',...labels,pin:'置顶'})){
 const btn=button($('stats'),v,()=>{filter=k;num=1;render()},filter===k?'chosen':'');
 node(btn,'b',pool.filter(r=>match(r,k)).length)
 }
 const rows=pool.filter(b=>match(b,filter)),pages=Math.max(1,Math.ceil(rows.length/10));num=Math.min(num,pages);
 $('rows').replaceChildren();if(!rows.length)node($('rows'),'p','没有符合条件的题本');
 for(const b of rows.slice((num-1)*10,num*10)){
 const row=node($('rows'),'div','','row'),info=node(row,'div','','info'),name=node(info,'strong','');
 if(b.pinned)node(name,'span','置顶 '+b.priority,'pin');name.append(b.name);
 node(info,'small',[b.year===2026?'27 届':'26 届',b.category||'未分类',b.type,b.url?'有链接':'',b.created_at.slice(0,10)].filter(Boolean).join(' · '));
 node(row,'em',labels[b.state],b.state);
 const bar=node(row,'div','','actions');
 button(bar,'编辑',()=>edit(b));
 button(bar,b.pinned?'取消置顶':'置顶',()=>sync({...b,pinned:!b.pinned}));
 const action=b.state==='live'?'下架':'上架';
 button(bar,action,()=>{if(confirm('确认'+action+'《'+b.name+'》？'))sync({...b,state:b.state==='live'?'offline':'live'})})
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
 if(busy)return;busy=true;$('submit').disabled=true;
 const where=$('drawer').open?$('error'):msg;where.textContent='';
 try{
 records=await api('/rest/v1/rpc/ztb_books',{op:args?'save':'list',args:args||{}},token);
 if(args&&$('drawer').open){$('drawer').close();filter='';num=1;for(const k of ['category','cohort','query'])$(k).value=''}
 options();render();msg.textContent=args?'已保存，刷新资料库即可查看。':''
 }catch(e){where.textContent=e.message==='409'?'这条题本已被修改，请关闭并刷新列表后重新编辑。':e.message==='400'?'请检查名称、分类和 HTTPS 地址。':'未能完成操作，请检查网络或重新登录。'}
 finally{busy=false;$('submit').disabled=false}
}
function edit(b){
 if(busy)return;selected=b;$('editor').reset();$('error').textContent='';$('editTitle').textContent=b?'编辑题本':'新增题本';
 if(b){for(const k of ['name','year','state','type','category','url','priority','jieshao'])fields.namedItem(k).value=b[k]??'';fields.namedItem('pinned').checked=b.pinned}
 $('drawer').showModal();$('drawer').scrollTop=0;fields.namedItem('name').focus()
}
$('editor').onsubmit=e=>{e.preventDefault();const data=Object.fromEntries(new FormData(e.target));data.pinned=fields.namedItem('pinned').checked;
 if(!data.name.trim())return;
 if(data.state==='live'&&selected?.state!=='live'&&!confirm('确认公开发布这份题本？'))return;
 sync({...selected,...data})};
$('add').onclick=()=>edit(null);$('cancel').onclick=()=>$('drawer').close();$('refresh').onclick=()=>sync();
for(const k of ['category','cohort','query'])$(k).oninput=()=>{num=1;render()};
$('next').onclick=()=>{num++;render()};$('prev').onclick=()=>{num--;render()};

let otp=false;
$('switch').onclick=()=>{
 otp=!otp;$('code').hidden=$('send').hidden=!otp;$('pw').hidden=otp;
 $('login').elements.namedItem('password').required=!otp;$('login').elements.namedItem('code').required=otp;
 $('switch').textContent=otp?'改用密码登录':'改用邮箱验证码';msg.textContent=''
};
$('send').onclick=async()=>{
 const email=$('login').elements.namedItem('email');if(!email.reportValidity())return;
 $('send').disabled=true;
 try{await api('/auth/v1/otp',{email:email.value.trim(),create_user:false});msg.textContent='请查收邮箱验证码。'}
 catch{msg.textContent='请先确认邀请邮件，稍后再试。'}
 finally{setTimeout(()=>$('send').disabled=false,60000)}
};
const hash=new URLSearchParams(location.hash.slice(1));
if(hash.has('access_token')||hash.has('error')){
 history.replaceState(null,'',location.pathname);
 if(hash.get('access_token'))run('read',{access_token:hash.get('access_token')});
 else msg.textContent='链接已失效，请尝试邮箱验证码登录。';
}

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
