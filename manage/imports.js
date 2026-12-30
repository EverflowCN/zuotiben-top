import {drawTags} from '../assets/tags.js?v=1'
export function initImports(call,style){
 const $=id=>document.getElementById(id), panel=$('impPanel'), info=$('impInfo'), refresh=$('impReload')
 const add=(root,tag,text='',cls='')=>{const el=document.createElement(tag);el.className=cls;el.textContent=text;root.append(el);return el}
 const btn=(root,title,fn,cls)=>{const b=add(root,'button',title,cls);b.type='button';b.onclick=fn;return b}
 const date=s=>new Date(s).toLocaleString('zh-CN',{hour12:false})
 const box=title=>{const el=add(panel,'div','','impBox');add(el,'h3',title);return el}
 const bar=root=>add(root,'div','','impBar')
 let version=0,timer
 function clear(){version++;clearTimeout(timer);panel.replaceChildren();info.textContent='';panel.inert=false;refresh.disabled=false}
 async function load(op='read',args={}){
  if(refresh.disabled)return
  const seq=++version;refresh.disabled=true;panel.inert=true;info.textContent='正在处理…'
  try{
   const data=await call(op,args)
   if(seq!==version)return
   panel.replaceChildren()
   info.textContent=op==='approve'?'已上架 '+data.inserted+' 份，跳过重复 '+(args.ids.length-data.inserted)+' 份。':op==='read'?'':'操作已完成。'
   draw(data)
  }catch(e){
   if(seq!==version)return
   if(e.message==='403')panel.replaceChildren()
   info.textContent=e.message==='409'?'待审记录已变更或资料库已达 2000 份，请刷新核对。':'操作未确认，请刷新核对权限和状态。'
  }finally{if(seq===version){panel.inert=false;refresh.disabled=false}}
 }
 function draw(data){
  if(data.secret){
   const once=add(panel,'div','','keyOnce')
   add(once,'b','密钥只显示这一次，请在 60 秒内复制并私下交给本人。')
   const field=add(once,'input');field.readOnly=true;field.value=data.secret;field.setAttribute('aria-label','新密钥');delete data.secret
   const copy=btn(once,'复制密钥',async()=>{try{await navigator.clipboard.writeText(field.value);copy.textContent='已复制'}catch{field.select();copy.textContent='请手动复制'}})
   const hide=()=>{field.value='';once.remove()}
   btn(once,'隐藏',hide);clearTimeout(timer);timer=setTimeout(hide,60000)
   once.scrollIntoView({block:'nearest'})
  }
  const overview=box('接收状态 · '+(data.enabled?'已开启':'已关闭'))
  add(overview,'p','近 24 小时已接收 '+data.today+' / 1000 份 · 待审核 '+data.count+' / 1000 份')
  btn(overview,data.enabled?'关闭全部导入':'开启批量导入',()=>{if(data.enabled||confirm('开启后，持有效密钥的授权用户可以提交资料供你审核。'))load('switch',{enabled:!data.enabled})},data.enabled?'warn':'primary')
  const keys=box('账号与密钥')
  add(keys,'p','仅站长及拥有题本管理权限的管理员可用。每个账号一把密钥，30 天有效。重新生成会立即废止旧密钥。')
  for(const a of data.accounts||[]){
   const row=add(keys,'div','','impRow'),uid=a.uid
   add(row,'b',a.email)
   const state=a.paused?'已停用':Date.parse(a.expires)<=Date.now()?'已过期':Date.parse(a.blocked)>Date.now()?'冷却至 '+date(a.blocked):'可用'
   add(row,'p',a.hint?'尾号 '+a.hint+' · '+state+' · 到期 '+date(a.expires)+' · 近 24 小时 '+a.used+' / '+a.quota:'未生成密钥')
   const actions=bar(row)
   btn(actions,a.hint?'重新生成':'生成密钥',()=>{if(confirm('为 '+a.email+' 生成密钥？原密钥将立即失效。'))load('issue',{uid})})
   if(!a.hint)continue
   btn(actions,a.paused?'启用':'暂停',()=>load(a.paused?'resume':'pause',{uid}))
   btn(actions,'续期 30 天',()=>{if(confirm('从今天起重新计算 30 天有效期？'))load('renew',{uid})})
   btn(actions,'撤销',()=>{if(confirm('永久撤销 '+a.email+' 的密钥？'))load('revoke',{uid})},'warn')
   const limits=bar(row);add(limits,'span','每日份数')
   const field=add(limits,'input');field.type='number';field.min=1;field.max=200;field.value=a.quota;field.required=true;field.setAttribute('aria-label','每日份数')
   btn(limits,'保存额度',()=>{if(field.reportValidity())load('quota',{uid,quota:+field.value})})
  }
  const queue=box('待审核 · 最早 50 份'),checks=[]
  if(!data.count)add(queue,'p','暂无待审核资料')
  for(const row of data.pending||[]){
   const t=row.item,entry=add(queue,'div','','impRow'),label=add(entry,'label'),check=add(label,'input')
   check.type='checkbox';check.value=row.id;checks.push(check);label.append(t.name)
   add(entry,'p',[t.year===2026?style()?.new_label:style()?.old_label,t.category,t.type,t.description].filter(Boolean).join(' · '))
   if(t.tags?.length)drawTags(add(entry,'div'),t.tags)
   if(t.cover){
    const line=bar(entry)
    add(line,'small','封面来源 · '+new URL(t.cover).hostname)
    const preview=btn(line,'预览封面',()=>{
     const img=add(line,'img');img.width=64;img.height=64;img.style.objectFit='cover'
     img.referrerPolicy='no-referrer';img.alt='封面预览'
     img.onerror=()=>{img.remove();preview.disabled=false;preview.textContent='加载失败，重试'}
     preview.disabled=true;preview.textContent='加载中'
     img.onload=()=>preview.remove()
     img.src=t.cover
    })
   }
   const link=add(entry,'a',t.url);link.href=t.url;link.target='_blank';link.rel='noopener noreferrer'
   add(entry,'p',(row.email||'已注销')+' · '+date(row.created))
  }
  if(checks.length){
   const actions=bar(queue)
   btn(actions,'全选 / 取消',()=>{const flag=!checks.every(c=>c.checked);checks.forEach(c=>c.checked=flag)})
   for(const [op,label] of [['approve','审核并上架'],['reject','拒绝并移除']])btn(actions,label,()=>{
    const ids=checks.filter(c=>c.checked).map(c=>c.value)
    if(!ids.length)return alert('请先勾选待审资料')
    if(confirm('确认'+label+' '+ids.length+' 份？'))load(op,{ids})
   },op==='approve'?'primary':'warn')
  }
  const history=box('最近 50 条操作')
  const names={issue:'生成密钥',pause:'停用',resume:'启用',renew:'续期',revoke:'撤销',quota:'修改额度',submit:'提交',approve:'通过审核',reject:'拒绝',switch_true:'开启接口',switch_false:'关闭接口'}
  for(const l of data.history||[])add(history,'p',[date(l.at_time),l.email,names[l.action],l.amount?l.amount+' 份':'',l.skipped?'跳过 '+l.skipped+' 份':''].filter(Boolean).join(' · '))
 }
 refresh.onclick=()=>load()
 return {load,clear}
}