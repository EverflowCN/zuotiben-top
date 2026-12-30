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
   info.textContent=op==='approve'?'已上架 '+data.inserted+' 份，跳过重复 '+(args.ids.length-data.inserted)+' 份。':op==='read'?'':op==='switch'?(data.enabled?'已开启批量导入。':'已关闭批量导入。'):'操作已完成。'
   draw(data)
  }catch(e){
   if(seq!==version)return
   const action=({read:'读取导入状态',switch:args.enabled?'开启批量导入':'关闭批量导入',issue:'生成密钥',pause:'暂停密钥',resume:'启用密钥',renew:'续期',revoke:'撤销密钥',quota:'保存额度',approve:'审核上架',reject:'拒绝资料'})[op]||'操作'
   if(['401','403'].includes(e.message))panel.replaceChildren()
   const reason=({'400':'服务器未接受请求，请刷新后再试。','401':'登录已过期，请重新登录。','403':'需要站长权限，请核对登录账号。','409':'待审记录已变更或资料库已达 2000 份，请刷新核对。','429':'请求过于频繁，请稍后重试。','503':'服务暂不可用，请稍后再试。'})[e.message]
   info.textContent=action+(reason?'失败（'+e.message+'）。'+reason:'结果未确认，请检查网络后刷新核对。')
   if(op==='switch'&&!['401','403'].includes(e.message)){
    try{
     const latest=await call('read',{})
     if(seq!==version)return
     panel.replaceChildren();draw(latest)
     info.textContent=latest.enabled===args.enabled?action+'已生效，已重新核实。':info.textContent+' 当前接收状态为'+(latest.enabled?'开启。':'关闭。')
    }catch{if(seq===version){panel.replaceChildren();info.textContent+=' 无法获取最新状态。'}}
   }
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
   const details=add(row,'details');details.style.marginTop='10px'
   add(details,'summary','接入通知 · 预览与复制')
   const label=add(details,'label','收件人称呼（可选）')
   const who=add(label,'input');who.placeholder='例如 314';who.maxLength=32;who.autocomplete='off';who.style.width='100%'
   const content=add(details,'textarea');content.readOnly=true;content.rows=10;content.style.cssText='width:100%;margin:8px 0;resize:vertical';content.setAttribute('aria-label','接入通知正文')
   const copyNotice=btn(details,'复制接入通知',async()=>{
    try{await navigator.clipboard.writeText(content.value);copyNotice.textContent='已复制（不含密钥）'}
    catch{content.focus();content.select();copyNotice.textContent='已选中，请手动复制'}
   },'primary')
   who.oninput=()=>{content.value=notice(who.value,a,data.enabled,state,style());copyNotice.textContent='复制接入通知'}
   who.oninput()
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
function notice(name,a,enabled,state,style){
 const greeting=(name.trim()||'')+(name.trim()?' ':'')+'管理员您好，'
 const key=a.hint?'您的专属 API Key 已生成，密钥将单独私发。':'请先联系站长领取个人密钥。'
 const status=!enabled?'当前接口暂未开放，请收到站长的开启通知后再提交资料。':a.hint&&state!=='可用'?'密钥状态为“'+state+'”，请待密钥可用后再提交。':'取得有效密钥后即可批量提交资料。'
 return "【做题本资料管理平台｜API 接入通知】\n\n314 管理员您好，您的专属 API Key 已生成，密钥将单独私发。当前接口暂未开放，请收到站长的开启通知后再提交资料。\n\n一、接口信息\n\n网站地址：https://zuotiben.top\n管理后台：https://zuotiben.top/manage/\n请求方式：POST\n数据格式：JSON（UTF-8）\n接口地址：https://xzodetdohinktagxuwhs.supabase.co/functions/v1/ztb-import\n\n二、请求头配置\n\n{\n  \"Content-Type\": \"application/json\",\n  \"X-ZTB-Key\": \"请替换为单独收到的密钥\"\n}\n\n三、请求数据示例\n\n{\n  \"items\": [\n    {\n      \"name\": \"28数学基础过关660题\",\n      \"edition\": \"current\",\n      \"category\": \"数学\",\n      \"type\": \"习题\",\n      \"description\": \"高等数学基础篇\",\n      \"url\": \"https://pan.baidu.com/s/实际分享链接\",\n      \"cover\": \"https://example.com/660.jpg\",\n      \"tags\": [\n        \"平板版\",\n        \"已完结\",\n        {\"text\": \"精选\", \"icon\": \"星标\", \"color\": \"#A35B00\", \"bg\": \"#FFF1DC\", \"radius\": 8, \"outline\": false}\n      ]\n    }\n  ]\n}\n\n四、字段说明\n\nname：资料名称（必填，最多140字）\nedition：资料届别（必填，current 对应28届，previous 对应27届）\nurl：网盘分享链接（必填，HTTPS）\ncategory：学科分类（选填）\ntype：资料类型（选填）\ndescription：资料简介（选填）\ncover：公开可访问的 HTTPS 图片直链（选填）\ntags：标签数组（选填，最多8个，每个最多12字）\n\n标签可直接填“李林”“王道”“张宇”等文字，也可以用对象自定义样式。text 为文字，icon 为图标，color 为文字和图标颜色，bg 为背景色，radius 为圆角（0–24），outline 为是否描边。\n\n图标可选：无、完成、进度、作者、星标、平板、书本、铅笔、闪电、标签、自定。选择“自定”时，请用 symbol 填写符号或表情。\n\n五、使用限制\n\n① 单次提交1–50份，请求体不超过128 KiB。\n② 每个密钥60秒内最多请求5次。\n③ 近24小时额度以账号实际分配为准。\n④ 密钥有效期30天，到期可联系站长续期。\n⑤ 同届同名或分享路径相同的资料会自动跳过，不覆盖已有内容。\n⑥ 连续超限5次将触发15分钟冷却。\n\n六、注意事项\n\n请替换示例中的网盘链接和封面地址，没有封面时可删除 cover 字段。首次先提交1份，收到 HTTP 202 后查看 pending（新增待审数）和 skipped（跳过数），确认无误后再批量提交。资料经站长审核通过后才会展示。\n\n请勿公开、转发密钥或将其上传至代码仓库。如遇异常，请暂停程序并联系站长，避免频繁重试。".replace(/314 管理员您好，.*/,()=>greeting+key+status)
 .replace('28届，previous 对应27届',()=> (style?.new_label||'新版')+'，previous 对应'+(style?.old_label||'旧版'))
 .replace('28数学基础过关660题','数学基础过关660题')
 .replace('额度以账号实际分配为准',a.quota?'额度为'+a.quota+'份':'额度以账号实际分配为准')
}
