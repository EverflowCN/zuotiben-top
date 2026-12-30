import {editor,controls} from '../assets/links.js?v=29';
import {clear,renew} from '../assets/session.js';
const links=editor(document.getElementById('links'),document.getElementById('plus'));
async function api(path,body,t){
 try{return await post(path,body,t)}catch(e){
 if(e.message!=='401'||leaving)throw e;
 token=await renew(t);if(!token)throw e;
 return post(path,body,token)
 }}
async function applicants(){
 const box=$('requests');box.textContent='正在加载…';
 try{
 const rows=await api('/rest/v1/rpc/ztb_access',{action:'list'},token);
 box.replaceChildren();if(!rows.length)box.textContent='暂无申请';
 for(const {email,uid} of rows){
 const row=node(box,'div',email);
 const grant=scopes(row);button(row,'批准',()=>grant('grant',{email,expected_uid:uid})).type='button';
 button(row,'忽略',async()=>{try{await api('/rest/v1/rpc/ztb_access',{action:'dismiss',subject:uid},token);row.remove()}catch{message('处理失败，请刷新重试。',true)}}).type='button'
 }
 }catch{box.textContent='申请列表读取失败，请刷新重试。'}
}
import {api as post,paint,defaults} from '../assets/theme.js?v=23';
function scopes(row,acc={}){
 const group=node(row,'span','','scope');
 const boxes=['题本管理','前端设置','反馈审核'].map((text,i)=>{
 const label=node(group,'label',''),box=node(label,'input','');box.type='checkbox';
 box.checked=i===2?!!acc.can_feedback:i?!!acc.can_style:acc.can_books!==false;label.append(text);return box
 });
 return (op,args)=>{
 const [can_books,can_style,can_feedback]=boxes.map(box=>box.checked);
 if(!can_books&&!can_style&&!can_feedback){message('请至少选择一项权限。取消全部权限请使用撤销。',true);return}
 if(confirm('确认授予 '+(acc.email||args.email)+' '+[can_books?'题本管理':'',can_style?'前端设置':'',can_feedback?'反馈审核':''].filter(Boolean).join('、')+' 权限？'))run(op,{...args,can_books,can_style,can_feedback})
 }
}
function preview(){
 const f=Object.fromEntries(new FormData($('styleForm'))),box=$('sample');
 box.textContent=f.site_title+' · '+f.new_label+' '+f.badge+' / '+f.old_label+' '+f.old_note+' · 搜索 '+f.new_year+' 年资料…';
 box.style.fontFamily={system:'system-ui',sans:'Microsoft YaHei,sans-serif',serif:'SimSun,serif',kai:'KaiTi,serif'}[f.font_name];
 box.style.fontSize=f.font_size+'px'
}

const $=s=>document.getElementById(s),msg=$('msg');
const shell=$('workspace'),gate=$('login'),key='ztb-access';
let token=sessionStorage.getItem(key);
const motion=()=>!matchMedia('(prefers-reduced-motion: reduce)').matches;
let leaving=false,working=false,current='',noticeTimer,savedStyle=null;
function message(text='',error=false){
 clearTimeout(noticeTimer);msg.toggleAttribute('data-error',error);msg.textContent=text;
 if(text&&!error)noticeTimer=setTimeout(()=>msg.textContent='',3500);
}
const noteDrafts=new Map();
function conceal(){
 noteDrafts.clear();
 shell.hidden=true;clearCode();resetDirect();if($('drawer').open)$('drawer').close();
}
function leave(){
 leaving=true;conceal();
 if(sessionStorage.getItem(key)===token)clear();
 location.replace('/account/?manage=1')
}
function expired(e){
 if(e.message==='403'){conceal();location.replace('/account/?manage=1&denied=1');return true}
 if(e.message==='401'){leave();return true}
 return false
}
addEventListener('pagehide',()=>{leaving=true;conceal()});
addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
document.documentElement.classList.toggle('dark',localStorage.getItem('ztb-theme')==='dark');
function display(data){
 if(leaving)return;
 $('role').hidden=!data.owner;if(data.owner)applicants();
 const review=data.owner||data.can_feedback===true;
 document.querySelector('[data-page="notes"]').hidden=!review;
 if(!review)$('noteList').replaceChildren();
 const books=data.owner||data.can_books===true,style=data.owner||data.can_style===true;
 document.querySelector('[data-page="books"]').hidden=!books;
 document.querySelector('[data-page="styleForm"]').hidden=!style;
 if(!books){records=[];$('rows').replaceChildren();if($('drawer').open)$('drawer').close()}
 if(shell.hidden||(!books&&current==='books')||(!style&&current==='styleForm')||(!data.owner&&current==='accounts')||(!review&&current==='notes')){
 gate.hidden=true;shell.hidden=false;current='';page(books?'books':style?'styleForm':'notes');if(books)sync()
 }
 data.style={...defaults,...data.style};
 for(const opt of document.querySelectorAll('#cohort option,[name=year] option')){
 if(['2025','2026'].includes(opt.value))opt.textContent=opt.value==='2026'?data.style.new_label:data.style.old_label
 }
 savedStyle={...data.style};paint(savedStyle);
 for(const [k,v] of Object.entries(data.style))$('styleForm').elements.namedItem(k).value=v;
 refreshAllChoices();preview();
 $('pending').replaceChildren();
 if(!data.invitations?.length)$('pending').textContent='暂无待激活邀请';
 for(const {email,hint,expires} of data.invitations||[]){
 const row=node($('pending'),'div',email+' · '+(hint?'尾号 '+hint:'邮件邀请')+' · '+new Date(expires).toLocaleDateString()+(Date.parse(expires)<Date.now()?' 已过期 ':' 到期 '));
 button(row,'取消邀请',()=>{if(confirm('取消邀请 '+email+'？'))run('cancel',{email})}).type='button';
 }
 $('people').replaceChildren();
 if(!data.accounts?.length)node($('people'),'p','暂无已授权管理员');
 for(const acc of data.accounts||[]){
 const row=document.createElement('div'),btn=document.createElement('button');
 const label=acc.email.replace(/@admin\.zuotiben\.invalid$/,'');row.textContent=label===acc.email?label:label+' · 用户名登录';btn.type='button';btn.textContent='撤销';
 btn.onclick=()=>{if(confirm('撤销 '+label+' 的管理权限？'))run('revoke',{uid:acc.uid})};const save=scopes(row,acc);button(row,'保存权限',()=>save('scopes',{uid:acc.uid})).type='button';row.append(btn);$('people').append(row);
 const boxes=[...row.querySelectorAll('input[type=checkbox]')],saved=boxes.map(b=>b.checked);
 const apply=btn.previousElementSibling;
 const reset=button(row,'还原勾选',()=>{boxes.forEach((b,i)=>b.checked=saved[i]);dirty()});
 reset.type='button';
 function dirty(){
  const changed=boxes.some((b,i)=>b.checked!==saved[i]);
  row.classList.toggle('modified',changed);apply.disabled=!changed;reset.hidden=!changed;
  apply.textContent=changed?'保存权限':'已保存'
 }
 boxes.forEach(b=>b.onchange=dirty);dirty();
 row.dataset.account=label.toLowerCase();
  }
 filterAdmins()
}
function filterAdmins(){
 const query=$('adminSearch').value.trim().toLowerCase(),rows=$('people').querySelectorAll('[data-account]');
 let count=0;
 for(const row of rows){row.hidden=!row.dataset.account.includes(query);if(!row.hidden)count++}
 $('adminCount').textContent='显示 '+count+' / '+rows.length+' 位管理员'
}
$('adminSearch').oninput=filterAdmins;
async function run(op,args){if(working||leaving)return;
 working=true;clearCode();const origin=current;let provisioned=false;
 if(op==='read'&&shell.hidden){$('retry').hidden=true;gate.firstElementChild.textContent='正在核对管理权限…'}
 else{message();$('accounts').inert=true;$('styleForm').inert=true}
 try{
  const provision=op==='create'||op==='invite';
 if(provision){
  await api('/functions/v1/ztb-admin-accounts',{op,args},token);
  provisioned=true;
  if(leaving)return;
  if(op==='create'){
   resetDirect();$('createdName').value=args.name;$('createdPassword').value=args.password;
   $('created').hidden=false;$('direct').hidden=true;
  }else $('accounts').elements.namedItem('email').value='';
 }
 const data=await api('/rest/v1/rpc/ztb_manage',provision?{op:'read',args:{}}:{op,args},token);
 if(leaving)return;
 display(data);
 if(op==='grant'||op==='issue')$('accounts').elements.namedItem('email').value='';
 if(origin!==current)return;
 message(op==='read'?'管理员列表已刷新。':op==='create'?'已创建并授予管理权限。':op==='invite'?'邀请邮件已提交，请提醒对方验证邮箱。':op==='issue'?'已生成，请复制后单独发送给受邀人。':'已保存。');
 if(data.issued){$('fresh').hidden=false;$('recipient').textContent=args.email;$('newcode').value=data.issued;$('copy').textContent='复制邀请说明'}
 }catch(e){
 if(expired(e))return;
 if(op==='read'){if(shell.hidden){gate.firstElementChild.textContent='无法连接账户服务，请检查网络。';$('retry').hidden=false}else message('刷新失败，当前列表可能已过期。',true);return}
 if(provisioned){message(op==='create'?'账号已创建，但列表刷新失败。请先保存登录信息，再刷新列表。':'邀请已提交，但列表刷新失败。请刷新列表核对，不要重复发送。',true);return}
 if(op==='create'||op==='invite'){
 const errors={'409':op==='create'?'用户名已被使用，请换一个。':'邮箱已注册或已有邀请，请检查下方列表。','429':'发送过于频繁，请稍后再试。','422':op==='create'?'建号失败，请检查用户名和密码强度。':'邀请邮件发送失败，请核对邮箱。','502':'账号可能已建好，但授权未确认，请刷新后核对。'};
 message(errors[e.message]||'未能确认结果，请先刷新管理员列表再重试。',true);return
 }
 if(origin===current)message(op==='style'?'保存失败，请检查年份和文字长度。':op==='issue'?'生成失败，请检查邮箱是否已授权。':op==='grant'?'授权失败，请确认账号已验证。':'操作失败，请稍后重试。',true)
 }finally{working=false;$('accounts').inert=false;$('styleForm').inert=false}
}
const manualGrant=scopes($('mail').querySelector('label').parentElement);$('mail').querySelector('label').after($('mail').querySelector('.scope'));
for(const [id,op] of [['styleForm','style'],['accounts','grant']]){
 $(id).onsubmit=async e=>{e.preventDefault();if(op==='grant')return manualGrant('grant',{email:$(id).elements.email.value.trim()});
 if($(id).elements.new_year.value===$(id).elements.old_year.value){message('两组资料年份不能相同。',true);return}const btn=e.submitter;if(btn)btn.disabled=true;await run(op,Object.fromEntries(new FormData($(id))));if(btn)btn.disabled=false}
}
$('exit').onclick=async()=>{
 leaving=true;conceal();clear();
 gate.hidden=false;gate.firstElementChild.textContent='正在退出…';
 try{await Promise.race([api('/auth/v1/logout?scope=local',{},token),new Promise(r=>setTimeout(r,3000))])}finally{leave()}
};

let records=[],filter='',num=1,selected=null,busy=false;
const checked=new Set();let visibleMatches=[];
const labels={live:'已上架',draft:'草稿',offline:'已下架'},fields=$('editor').elements;
function page(id){
 if(document.querySelector('[data-page="'+id+'"]')?.hidden||(working&&current)||current===id)return;
 if(current==='styleForm'&&savedStyle){paint(savedStyle);for(const [k,v] of Object.entries(savedStyle))$('styleForm').elements.namedItem(k).value=v;refreshAllChoices();preview()}
 current=id;clearCode();resetDirect();if(id==='accounts')method(false);if(id==='notes')loadNotes();
 for(const b of document.querySelectorAll('nav button')){const on=b.dataset.page===id;$(b.dataset.page).hidden=!on;b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on))}
 if(motion())$(id).animate([{opacity:.45,translate:'0 6px'},{opacity:1,translate:'0 0'}],{duration:180,easing:'ease-out'});
 message()
}
document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>page(b.dataset.page));
function node(parent,tag,value,cls=''){const e=document.createElement(tag);e.textContent=value;e.className=cls;parent.append(e);return e}
function button(parent,title,handler,cls=''){const e=node(parent,'button',title,cls);e.onclick=handler;return e}
function match(b,k){return b.deleted_at?k==='trash':!k||(k==='pin'?b.pinned:b.state===k)}
function render(){
 const q=$('query').value.toLowerCase().trim(),yr=$('cohort').value,cat=$('category').value;
 const missing=$('missingLinks');
 missing.setAttribute('aria-pressed',String(missing.dataset.on==='1'));
 const pool=records.filter(b=>missing.dataset.on!=='1'||!b.url).filter(b=>(!yr||b.year==yr)&&(!cat||cat===b.category)&&[b.name,b.category,b.type,b.jieshao].join(' ').toLowerCase().includes(q));
 if(!$('stats').childElementCount){
 for(const [k,v] of Object.entries({'':'全部',...labels,pin:'置顶',trash:'回收箱'})){
 const btn=button($('stats'),v,()=>{filter=k;num=1;render()},filter===k?'chosen':'');
 btn.dataset.filter=k;node(btn,'b','')
 }}
 const counts={trash:0,'':0,pin:0,live:0,draft:0,offline:0};
 for(const r of pool){if(r.deleted_at){counts.trash++;continue}counts[""]++;counts[r.state]++;if(r.pinned)counts.pin++}
 for(const btn of $('stats').children){
 const k=btn.dataset.filter;btn.lastElementChild.textContent=counts[k];btn.classList.toggle('chosen',filter===k);btn.setAttribute('aria-pressed',String(filter===k))
 }
 const rows=pool.filter(b=>match(b,filter));
 $('trashInfo').hidden=filter!=='trash';
 if(filter==='trash')rows.sort((a,b)=>Date.parse(b.deleted_at)-Date.parse(a.deleted_at));
 if(rows.length!==visibleMatches.length||rows.some((b,i)=>b.id!==visibleMatches[i].id||b.rev!==visibleMatches[i].rev))previousSelection=null;
 visibleMatches=rows;
 for(const id of checked)if(!rows.some(b=>b.id===id))checked.delete(id);
 const pages=Math.max(1,Math.ceil(rows.length/10));num=Math.min(num,pages);updateBulk();
 const content=document.createDocumentFragment();
 const positions=new Map([...$('rows').children].map(el=>[el.dataset.id,el.getBoundingClientRect().top]));
 if(!rows.length)node(content,'p','没有符合条件的题本');
 for(const b of rows.slice((num-1)*10,num*10)){
 const row=node(content,'div','','row'),info=node(row,'div','','info'),name=node(info,'strong','');
 row.dataset.id=b.id;
 const pick=document.createElement('input');pick.type='checkbox';pick.checked=checked.has(b.id);pick.setAttribute('aria-label','选择 '+b.name);pick.onchange=()=>{rememberSelection();if(pick.checked)checked.add(b.id);else checked.delete(b.id);updateBulk()};row.prepend(pick);
 if(b.pinned)node(name,'span','置顶 '+b.priority,'pin');name.append(b.name);
 node(info,'small',[b.year===2026?savedStyle.new_label:savedStyle.old_label,b.category||'未分类',b.type,b.url?'有链接':'缺少链接',b.created_at.slice(0,10)].filter(Boolean).join(' · '));
 const detail=node(info,'details','','book-detail');
 node(detail,'summary','查看简介与网盘');
 detail.ontoggle=()=>{
  if(!detail.open||detail.childElementCount>1)return;
  node(detail,'p',b.jieshao||'暂无简介');
  if(b.url)controls(detail,b.url);else node(detail,'small','尚未添加网盘链接');
 };
 node(row,'em',b.deleted_at?'已删除':labels[b.state],b.state);
 const bar=node(row,'div','','actions');
 if(b.deleted_at){node(info,'small','删除于 '+new Date(b.deleted_at).toLocaleDateString());button(bar,'恢复',()=>moveBooks([b],true));continue}
 button(bar,'编辑',()=>edit(b));
 button(bar,b.pinned?'取消置顶':'置顶',()=>sync({...b,pinned:!b.pinned}));
 button(bar,'删除',()=>moveBooks([b],false),'bulk-danger');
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
 cat.value=[...cat.options].some(o=>o.value===value)?value:'';refreshAllChoices()
}
async function sync(args){
 if(busy||leaving)return;busy=true;updateBulk();$('submit').disabled=true;$('cancel').disabled=true;$('rows').inert=true;$('refresh').disabled=true;$('add').disabled=true;$('books').setAttribute('aria-busy','true');
 const where=$('drawer').open?$('error'):msg;where.textContent='';
 try{
 records=await api('/rest/v1/rpc/ztb_books',{op:args?'save':'list',args:args||{}},token);
 if(leaving)return;
 if(args&&$('drawer').open){$('drawer').close();if(!selected){filter='';num=1;for(const k of ['category','cohort','query'])$(k).value=''}}
 options();render();if(current==='books'&&args)message('已保存，刷新资料库即可查看。')
 }catch(e){if(expired(e))return;if(where===msg){clearTimeout(noticeTimer);msg.toggleAttribute('data-error',true);if(!records.length)$('rows').replaceChildren()}where.textContent=e.message==='409'?'这条题本已被修改，请关闭并刷新列表后重新编辑。':e.message==='400'?'请检查名称、分类和 HTTPS 地址。':'未能完成操作，请检查网络或重新登录。'}
 finally{busy=false;$('submit').disabled=false;$('cancel').disabled=false;$('rows').inert=false;$('refresh').disabled=false;$('add').disabled=false;$('books').removeAttribute('aria-busy');updateBulk()}
}
const thumbFile=$('thumbFile'), thumbUrl=$('thumbUrl'), thumbHint=$('thumbHint')
let thumb=null, thumbVersion=0, processing=false, timerThumb
const dropImage=$('dropImage'),menuImage=$('imageActions'),zoom=$('imageZoom')
function imageMenu(open){
 menuImage.hidden=!open
 $('moreImage').setAttribute('aria-expanded',String(open))
}
dropImage.onclick=()=>thumbFile.click()
for(const type of ['dragover','dragleave','drop'])dropImage.addEventListener(type,e=>{
 e.preventDefault()
 dropImage.classList.toggle('over',type==='dragover')
 if(type==='drop'){
  const files=e.dataTransfer.files
  if(files.length===1)processImage(files[0])
  else thumbHint.textContent='每次请选择一张图片。'
 }
})
$('moreImage').onclick=()=>imageMenu(menuImage.hidden)
document.addEventListener('click',e=>{if(!e.target.closest('#moreImage'))imageMenu(false)})
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!menuImage.hidden){e.preventDefault();imageMenu(false);$('moreImage').focus()}
})
$('removeImage').onclick=()=>loadThumb(null)
$('openImage').onclick=$('viewImage').onclick=()=>{
 if(!thumb)return
 zoom.querySelector('img').src=thumb
 zoom.showModal()
}
$('closeZoom').onclick=()=>zoom.close()
zoom.onclose=()=>zoom.querySelector('img').removeAttribute('src')
$('renameImage').onclick=()=>{
 const name=prompt('设置本次下载的缩略图名称',$('imageName').textContent)?.trim()
 if(name)$('imageName').textContent=name.slice(0,100).replace(/\.jpe?g$/i,'')+'.jpg'
}
$('saveImage').onclick=()=>{
 const a=document.createElement('a')
 a.href=thumb
 if(thumb.startsWith('https://')){a.target='_blank';a.rel='noopener noreferrer'}
 else a.download=$('imageName').textContent
 a.click()
}
function paintThumb(value,hint,file){
 imageMenu(false)
 $('thumbBusy').hidden=true
 $('imageRow').hidden=!value
 if(value){
  const remote=value.startsWith('https://')
  $('imageName').textContent=remote?new URL(value).pathname.split('/').pop()||'直链图片':file?file.name.replace(/\.[^.]+$/,'')+'.jpg':'题本缩略图.jpg'
  $('imageSize').textContent=remote?'外部图片 · '+new URL(value).hostname:(atob(value.split(',')[1]).length/1024).toFixed(1)+' KB · 96 × 96'
  $('renameImage').hidden=remote
  $('renameImage').textContent='下载重命名'
  $('saveImage').textContent=remote?'打开原图':'下载'
 }
 clearTimeout(timerThumb)
 processing=false
 thumb=value||null
 const view=$('thumbView').cloneNode(false)
 $('thumbView').replaceWith(view)
 view.hidden=true
 view.removeAttribute('src')
 thumbHint.textContent=hint||'留空使用默认文件图标。'
 if(!value)return
 view.onload=()=>{if(!view.isConnected)return;view.hidden=false;thumbHint.textContent='预览成功，保存题本后生效。'}
 view.onerror=()=>{if(!view.isConnected)return;view.hidden=true;thumbHint.textContent='图片无法显示，请检查直链。首页将使用默认图标。'}
 view.src=value
}
function loadThumb(value){
 thumbVersion++
 thumbFile.value=''
 thumbUrl.value=value?.startsWith('https://')?value:''
 paintThumb(value)
}
$('thumbClear').onclick=()=>loadThumb(null)
function validThumb(url){return /^https:\/\/[a-zA-Z0-9.-]+\/\S+$/.test(url)&&url.length<=2048}
thumbUrl.oninput=()=>{
 thumbVersion++
 thumbFile.value=''
 const url=thumbUrl.value.trim()
 paintThumb(null,url?'请输入完整的 HTTPS 图片直链。':'')
 if(validThumb(url)&&thumbUrl.validity.valid)timerThumb=setTimeout(()=>paintThumb(url,'正在预览…'),450)
}
thumbFile.onchange=()=>processImage(thumbFile.files[0])
async function processImage(file){
 if(!file)return
 const version=++thumbVersion
 clearTimeout(timerThumb)
 $('thumbBusy').hidden=false
 processing=true
 thumbHint.textContent='正在生成缩略图…'
 const url=URL.createObjectURL(file)
 try{
  if(file.size>8*1024*1024||!['image/jpeg','image/png','image/webp'].includes(file.type))throw Error()
  const img=new Image()
  img.src=url
  await img.decode()
  if(version!==thumbVersion)return
  const size=Math.min(img.naturalWidth,img.naturalHeight)
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=96
  const ctx=canvas.getContext('2d')
  ctx.fillStyle='#fff';ctx.fillRect(0,0,96,96)
  ctx.drawImage(img,(img.naturalWidth-size)/2,(img.naturalHeight-size)/2,size,size,0,0,96,96)
  for(const q of [.85,.7,.5,.32]){
   const data=canvas.toDataURL('image/jpeg',q)
   if(data.length<=8192&&data.startsWith('data:image/jpeg;base64,')){
    thumbUrl.value=''
    paintThumb(data,null,file)
    return
   }
  }
  throw Error()
 }catch{
  if(version===thumbVersion)thumbHint.textContent='未更换图片，请选择 8 MB 以内的 JPG、PNG 或 WebP。'
 }finally{
  URL.revokeObjectURL(url)
  if(version===thumbVersion){processing=false;$('thumbBusy').hidden=true;thumbFile.value=''}
 }
}
import {markStyle} from '../assets/mark.js?v=1'
const markDefaults={text:'',face:'kai',color:'#346da8',size:68,gap:2,direction:'column',weight:'normal',effect:'plain'}
const markField=k=>$('mark'+k[0].toUpperCase()+k.slice(1))
import {tagEditor} from '../assets/tags.js?v=1'
const cardTags=tagEditor($('tagPanel'))
function loadMark(m){
 for(const [k,v] of Object.entries(markDefaults))markField(k).value=m?.[k]??v
 previewMark()
}
function previewMark(){
 const m={}
 for(const k in markDefaults)m[k]=markField(k).value
 m.size=Number(m.size);m.gap=Number(m.gap)
 m.text=m.text.trim()
 const chars=Array.from(m.text),demo=$('markDemo')
 const invalid=chars.length>3||/\s/.test(m.text)
 $('markText').setCustomValidity(invalid?'最多三个字，不含空格':'')
 demo.replaceChildren();demo.removeAttribute('style')
 $('markInfo').textContent=invalid?'最多三个字，不含空格':chars.length?'多字或窄屏自动缩小':'留空不显示'
 if(!chars.length||invalid)return null
 Object.assign(demo.style,markStyle(m))
 for(const c of chars)node(demo,'span',c)
 return m
}
$('markPanel').oninput=previewMark
$('markReset').onclick=()=>loadMark(null)
function edit(b){
 if(busy)return;selected=b;$('editor').reset();$('error').textContent='';$('editTitle').textContent=b?'编辑题本':'新增题本';
 if(b){for(const k of ['name','year','state','type','category','url','priority','jieshao'])fields.namedItem(k).value=b[k]??'';fields.namedItem('pinned').checked=b.pinned}
 cardTags.load(b?.card_tags);loadMark(b?.card_mark);loadThumb(b?.thumbnail);links.load(b?.url);refreshAllChoices();$('drawer').showModal();$('drawerBody').scrollTop=0;fields.namedItem('name').focus({preventScroll:true})
}
$('editor').onsubmit=e=>{e.preventDefault();const data=Object.fromEntries(new FormData(e.target));try{data.url=links.save()}catch(err){$("error").textContent=err.message;return}data.pinned=fields.namedItem('pinned').checked;
 if(!data.name.trim()){$('error').textContent='请填写题本名称';return}
 if(data.state==='live'&&selected?.state!=='live'&&!confirm('确认公开发布这份题本？'))return;
 if(processing){$('error').textContent='请等待图片处理完成';return}
 const url=thumbUrl.value.trim()
 if(url&&!validThumb(url)){$('error').textContent='请输入 HTTPS 图片直链';return}
 data.card_tags=cardTags.save();data.card_mark=previewMark();data.thumbnail=url||thumb
 sync({...selected,...data})};
$('drawer').oncancel=e=>{if(busy)e.preventDefault()};
$('add').onclick=()=>edit(null);$('cancel').onclick=()=>$('drawer').close();$('refresh').onclick=()=>sync();
for(const k of ['category','cohort','query'])$(k).oninput=()=>{num=1;render()};
$('next').onclick=()=>{num++;render()};$('prev').onclick=()=>{num--;render()};

const bulkBar=node($('books'),'div','','bulk-bar');$('books').insertBefore(bulkBar,$('rows'));
const bulkCount=node(bulkBar,'span','');bulkCount.setAttribute('aria-live','polite');
$('missingLinks').onclick=()=>{
 const el=$('missingLinks');el.dataset.on=el.dataset.on==='1'?'0':'1';num=1;render()
};
$('resetBooks').onclick=()=>{
 for(const key of ['cohort','category','query'])$(key).value='';
 $('missingLinks').dataset.on='0';filter='';num=1;previousSelection=null;checked.clear();refreshAllChoices();render()
};
for(const btn of document.querySelectorAll('#bookJump button')){
 btn.onclick=()=>{
  const body=$('drawerBody'),el=body.querySelector(btn.dataset.jump);
  body.scrollTo({top:body.scrollTop+el.getBoundingClientRect().top-body.getBoundingClientRect().top-16,behavior:motion()?'smooth':'instant'})
 }
}
const pageRows=()=>visibleMatches.slice((num-1)*10,num*10);
let previousSelection=null;
function rememberSelection(){previousSelection=new Set(checked)}
const undoSelection=button(bulkBar,'撤销勾选',()=>{
 if(!previousSelection||busy)return;
 checked.clear();
 for(const id of previousSelection)checked.add(id);
 previousSelection=null;render()
});
undoSelection.hidden=true;
const pageBtn=button(bulkBar,'选本页',()=>{
 rememberSelection();const page=pageRows(),remove=page.every(b=>checked.has(b.id));
 for(const b of page)if(remove)checked.delete(b.id);else checked.add(b.id);
 render()
});
const allBtn=button(bulkBar,'正选 / 全选',()=>{rememberSelection();visibleMatches.forEach(b=>checked.add(b.id));render()});
const invertBtn=button(bulkBar,'反选',()=>{rememberSelection();visibleMatches.forEach(b=>checked.has(b.id)?checked.delete(b.id):checked.add(b.id));render()});
const clearBtn=button(bulkBar,'取消选择',()=>{rememberSelection();checked.clear();render()});
const offlineBtn=button(bulkBar,'一键下架',()=>bulkState('offline'),'bulk-danger');
const liveBtn=button(bulkBar,'批量上架',()=>bulkState('live'));
const trashBtn=button(bulkBar,'批量删除',()=>moveBooks(visibleMatches.filter(b=>checked.has(b.id)),filter==='trash'),'bulk-danger');
async function moveBooks(rows,restore){
 if(busy||!rows.length)return;
 const action=restore?'恢复':'移入回收箱';
 if(!confirm((restore?'从回收箱恢复':'移入回收箱')+' '+rows.length+' 份题本？'+(restore?'恢复后不会自动上架。':'已上架题本将立即下架，可在回收箱恢复。')))return;
 busy=true;updateBulk();$('books').inert=true;
 try{
 records=await api('/rest/v1/rpc/ztb_books',{op:restore?'restore':'trash',args:{items:rows.map(({id,rev})=>({id,rev}))}},token);
 checked.clear();options();render();message('已'+action+' '+rows.length+' 份题本。')
 }catch(e){if(!expired(e))message(e.message==='409'?'题本有更新，请刷新后重试。':'操作未确认，请刷新核对。',true)}
 finally{busy=false;$('books').inert=false;updateBulk()}
}
for(const action of [clearBtn,offlineBtn,liveBtn,trashBtn])action.classList.add("selection-action");
function updateBulk(){
 undoSelection.hidden=!previousSelection;undoSelection.disabled=busy;
 const page=pageRows();
 pageBtn.disabled=busy||!page.length;
 pageBtn.textContent=page.length&&page.every(b=>checked.has(b.id))?'取消本页':'选本页';
 bulkBar.classList.toggle('has-selection',checked.size>0);const trash=filter==='trash';offlineBtn.hidden=liveBtn.hidden=trash;trashBtn.textContent=trash?'批量恢复':'批量删除';trashBtn.disabled=busy||!checked.size;bulkCount.textContent='已选 '+checked.size+' / '+visibleMatches.length+' · 本页 '+page.filter(b=>checked.has(b.id)).length+' 份';allBtn.disabled=busy||!visibleMatches.length;invertBtn.disabled=allBtn.disabled;clearBtn.disabled=busy||!checked.size;offlineBtn.disabled=busy||!visibleMatches.some(b=>checked.has(b.id)&&b.state!=='offline');liveBtn.disabled=busy||!visibleMatches.some(b=>checked.has(b.id)&&b.state!=='live')}
async function bulkState(state){
 if(busy||leaving)return;const ids=visibleMatches.filter(b=>checked.has(b.id)&&b.state!==state).map(b=>b.id);if(!ids.length||!confirm('确认'+(state==='offline'?'下架':'公开上架')+' '+ids.length+' 份题本？操作范围包含筛选结果的所有分页。'))return;
 busy=true;updateBulk();$('rows').inert=true;$('refresh').disabled=true;$('add').disabled=true;let done=0,failed=false;
 try{
 const targets=new Set(ids),items=visibleMatches.filter(b=>targets.has(b.id)).map(({id,rev})=>({id,rev}))
 records=await api('/rest/v1/rpc/ztb_books',{op:'bulk_state',args:{state,items}},token)
 ids.forEach(id=>checked.delete(id));done=ids.length
 }catch(e){failed=true;if(expired(e))return;try{records=await api('/rest/v1/rpc/ztb_books',{op:'list',args:{}},token)}catch{}}
 finally{busy=false;$('rows').inert=false;$('refresh').disabled=false;$('add').disabled=false;if(!leaving){options();render();message(failed?'已确认 '+done+' / '+ids.length+' 份，操作中断，请刷新核对后重试。':'已处理 '+done+' 份题本。',failed)}}
}
$('styleForm').addEventListener('input',preview);$('styleForm').addEventListener('change',preview);
$('styleForm').addEventListener('change',()=>paint(Object.fromEntries(new FormData($('styleForm')))));
$('resetStyle').onclick=()=>{if(!savedStyle||working)return;for(const [k,v] of Object.entries(savedStyle))$('styleForm').elements.namedItem(k).value=v;refreshAllChoices();preview();paint(savedStyle)};
const choiceGroups=new Map();
function refreshChoices(select){const group=choiceGroups.get(select);if(!group)return;group.replaceChildren();for(const opt of select.options){const b=button(group,opt.textContent,()=>{select.value=opt.value;refreshChoices(select);select.dispatchEvent(new Event('input',{bubbles:true}));select.dispatchEvent(new Event('change',{bubbles:true}))});b.type='button';if(select.name==='theme'){b.dataset.swatch=opt.value}b.disabled=opt.disabled;b.setAttribute('aria-pressed',String(select.value===opt.value))}}
function refreshAllChoices(){for(const select of choiceGroups.keys())refreshChoices(select)}
for(const select of document.querySelectorAll('select')){const group=document.createElement('div');group.className='choice-group';group.setAttribute('role','group');group.setAttribute('aria-label',select.getAttribute('aria-label')||select.closest('label')?.firstChild?.textContent?.trim()||select.name);select.after(group);select.hidden=true;choiceGroups.set(select,group);refreshChoices(select)}

function clearCode(){$('fresh').hidden=true;$('newcode').value='';$('recipient').textContent=''}
$('accounts').onkeydown=e=>{if(e.key==='Enter'&&e.target.id==='adminSearch'){e.preventDefault();return}if(e.key==='Enter'&&e.target.tagName==='INPUT'){e.preventDefault();if(!$('direct').hidden)$('createAdmin').click();else if(!$('mail').hidden)$('accounts').requestSubmit()}};
$('issue').onclick=async()=>{
 const field=$('accounts').elements.namedItem('email');if(!field.reportValidity())return;
 const email=field.value.trim().toLowerCase();
 if(!confirm('为 '+email+' 生成管理员邀请码？这个邮箱的旧邀请将失效。'))return;
 $('issue').disabled=true;try{await run('issue',{email})}finally{$('issue').disabled=false}
};
$('copy').onclick=async()=>{try{
 await navigator.clipboard.writeText('做题本管理员邀请 · '+$('recipient').textContent+'\n请使用该邮箱的已验证做题本账号登录 https://zuotiben.top/manage/ ，展开「使用管理员邀请码」，输入 '+$('newcode').value+' 。14 天内有效，仅限本人首次使用。');$('copy').textContent='已复制'
 }catch{$('newcode').select();$('copy').textContent='请手动复制邀请码'}};

$('retry').onclick=()=>run('read',{});
const refreshAccounts=button($('accounts'),'刷新管理员列表',()=>run('read',{}));
refreshAccounts.type='button';
$('accounts').insertBefore(refreshAccounts,$('pending').previousElementSibling);
let noteState='pending',offset=0,sequence=0;
if(!token||location.hash.includes('access_token=')||location.hash.includes('error='))location.replace('/account/?manage=1'+location.hash);
else run('read',{});

function randomText(n){
 const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
 const bytes=crypto.getRandomValues(new Uint8Array(n));
 return Array.from(bytes,b=>alphabet[b%alphabet.length]).join('')
}
function resetDirect(){
 for(const k of ['secret','handle','createdName','createdPassword'])$(k).value='';
 $('created').hidden=true;$('secret').type=$('createdPassword').type='password';
 $('reveal').textContent=$('showCreated').textContent='显示密码';$('copyLogin').textContent='复制登录信息'
}
function generate(){
 resetDirect();$('direct').hidden=false;
 $('handle').value='ztb_'+randomText(10).toLowerCase();
 $('secret').value=randomText(16)+'!8aQ'
}
function method(direct){
 clearCode();resetDirect();$('byName').setAttribute('aria-pressed',direct);$('byMail').setAttribute('aria-pressed',!direct);
 $('mail').hidden=direct;$('direct').hidden=!direct;$('accounts').elements.namedItem('email').disabled=direct;
 if(direct)generate()
}
$('byName').onclick=()=>{if($('direct').hidden&&$('created').hidden)method(true)};
$('byMail').onclick=()=>method(false);
$('randomize').onclick=$('another').onclick=generate;
for(const [button,input] of [['reveal','secret'],['showCreated','createdPassword']]){
 $(button).onclick=()=>{const show=$(input).type==='password';$(input).type=show?'text':'password';$(button).textContent=show?'隐藏密码':'显示密码'}
}
$('inviteMail').onclick=()=>{
 const field=$('accounts').elements.namedItem('email');if(!field.reportValidity())return;
 const email=field.value.trim().toLowerCase();
 if(confirm('向 '+email+' 发送管理员邀请邮件？'))run('invite',{email})
};
$('createAdmin').onclick=()=>{
 const name=$('handle').value.trim().toLowerCase(),password=$('secret').value;
 if(!/^[a-z0-9][a-z0-9_-]{3,29}$/.test(name))return message('用户名为 4–30 位，以字母或数字开头，可含下划线和短横线。',true);
 if(password.length<12||new TextEncoder().encode(password).length>72||!password.trim())return message('密码至少 12 位，最多 72 字节。',true);
 if(confirm('创建 '+name+' 并立即授予做题本管理权限？'))run('create',{name,password})
};
$('copyLogin').onclick=async()=>{
 try{await navigator.clipboard.writeText(['做题本管理 https://zuotiben.top/manage/','用户名 '+$('createdName').value,'初始密码 '+$('createdPassword').value,'请妥善保管登录信息。'].join('\n'));$('copyLogin').textContent='已复制'}
 catch{message('复制失败，请显示密码后手动复制。',true)}
};

let noteKind='';
function filterNotes(){
 const query=$('noteSearch').value.trim().toLowerCase(),cards=$('noteList').querySelectorAll('article');
 let shown=0;
 for(const card of cards){
  card.hidden=!!(noteKind&&noteKind!==card.dataset.kind)||!card.searchText.includes(query);
  if(!card.hidden)shown++
 }
 $('noteCount').textContent='本页 '+shown+' / '+cards.length+' 条'
}
$('noteSearch').oninput=filterNotes;
for(const btn of $('noteKinds').children)btn.onclick=()=>{
 noteKind=btn.dataset.kind;
 for(const item of $('noteKinds').children)item.setAttribute('aria-pressed',String(item===btn));
 filterNotes()
};
async function loadNotes(){
 $('noteCount').textContent='';
 const ticket=++sequence,list=$('noteList');
 list.textContent='正在读取…';$('older').disabled=$('newer').disabled=true;
 try{
 const rows=await api('/rest/v1/rpc/ztb_notes',{op:'list',args:{state:noteState,offset}},token);
 if(ticket!==sequence||leaving)return;
 if(!rows.length&&offset){offset-=20;return loadNotes()}
 list.replaceChildren();
 $('notePage').textContent='第 '+(offset/20+1)+' 页';
 $('older').disabled=!offset;$('newer').disabled=rows.length<=20;
 if(!rows.length)list.textContent='暂无反馈';
 for(const r of rows.slice(0,20)){
 const card=node(list,'article','');
 card.dataset.kind=r.kind;
 card.searchText=[r.subject,r.category,r.material,r.chapter,r.body].join(' ').toLowerCase();
 node(card,'small',({error:'题本勘误',want:'想要的题本',idea:'其他意见'})[r.kind]+' · '+new Date(r.created).toLocaleString());
 node(card,'h3',r.subject);node(card,'small',[r.category,r.material,r.chapter].filter(Boolean).join(' · '));node(card,'p',r.body);
 const book=node(card,'input','');book.placeholder='公开书名或主题（请核对，勿含隐私）';book.value=r.public_title||'';book.maxLength=80;
 const text=node(card,'textarea','');text.placeholder='公开摘要（必填，原文不会自动公开）';text.value=r.display_text;text.maxLength=480;
 const reply=node(card,'textarea','');reply.placeholder='管理员回复（选填）';reply.value=r.reply;reply.maxLength=300;
 const draftKey=JSON.stringify([r.id,r.rev,noteState]);
 const fields=[book,text,reply],original=fields.map(el=>el.value);
 const draft=noteDrafts.get(draftKey);
 if(draft)fields.forEach((el,i)=>el.value=draft[i]);
 const meter=node(card,'div','','note-meter');
 const counter=node(meter,'small','');
 const discard=button(meter,'还原原稿',()=>{
  fields.forEach((el,i)=>el.value=original[i]);updatePreview()
 });
 const preview=node(card,'details','','note-preview');
 node(preview,'summary','预览将公开的内容');
 const heading=node(preview,'strong',''),summary=node(preview,'p',''),response=node(preview,'p','');
 function updatePreview(){
  const changed=fields.some((el,i)=>el.value!==original[i]);
  if(changed)noteDrafts.set(draftKey,fields.map(el=>el.value));else noteDrafts.delete(draftKey);
  discard.hidden=!changed;
  counter.textContent='摘要 '+text.value.length+'/480 · 回复 '+reply.value.length+'/300'+(changed?' · 未提交，刷新网页会丢失':'');
 
  heading.textContent=book.value.trim()||'尚未填写公开标题';
  summary.textContent=text.value.trim()||'尚未填写公开摘要';
  response.textContent=reply.value.trim()?'管理员回复 · '+reply.value.trim():''
 }
 for(const field of [book,text,reply]){field.setAttribute('aria-label',field.placeholder);field.oninput=updatePreview}
 updatePreview();
 const bar=node(card,'div','','actions');
 for(const [op,label] of [['public',noteState==='public'?'更新公开内容':'审核并公开'],['closed','不公开处理'],['pending','退回待审'],['delete','删除']]){
 if(noteState===op&&op!=='public')continue;
 button(bar,label,async()=>{
 if(op==='public'&&!book.value.trim()){book.focus();return}
 if(op==='public'&&!text.value.trim()){text.focus();return}
 if((op==='public'||op==='delete')&&!confirm(op==='public'?'确认公开以下内容？\n'+book.value+'\n'+text.value+'\n'+reply.value:'永久删除这条反馈？'))return;
 card.inert=true;
 try{
 await api('/rest/v1/rpc/ztb_notes',{op,args:{id:r.id,rev:r.rev,public_title:book.value.trim(),display_text:text.value.trim(),reply:reply.value.trim()}},token);
 noteDrafts.delete(draftKey);if(ticket===sequence)await loadNotes();message('已处理。')
 }catch(e){if(!expired(e))message(e.message==='409'?'内容已更新，请刷新。':'操作失败，请检查内容及权限。',true)}
 finally{card.inert=false}
 })
 }
 }
 filterNotes();
 }catch(e){if(ticket===sequence&&!expired(e))list.textContent='读取失败，请刷新重试。'}
}
$('reloadNotes').onclick=loadNotes;
$('older').onclick=()=>{offset-=20;loadNotes()};
$('newer').onclick=()=>{offset+=20;loadNotes()};
for(const tab of $('noteTabs').children)tab.onclick=()=>{
 for(const t of $('noteTabs').children)t.classList.toggle('chosen',t===tab);
 noteState=tab.dataset.state;offset=0;loadNotes()
};

document.addEventListener('keydown',event=>{
 if(event.defaultPrevented||event.isComposing||event.altKey||event.ctrlKey||event.metaKey||shell.hidden||$('drawer').open)return;
 if(event.target.closest?.('input,textarea,select,[contenteditable]'))return;
 const search={books:'query',accounts:'adminSearch',notes:'noteSearch'}[current];
 if(event.key==='/'&&search){event.preventDefault();$(search).focus();$(search).select()}
});
