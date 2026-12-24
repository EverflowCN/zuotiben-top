const $=id=>document.getElementById(id),input=document.querySelector('textarea'),dialog=document.querySelector('dialog');
const store='ztb-chat-local-v1',mobile=matchMedia('(max-width:720px)');
let items=[],active=null,trash=false,batch=false,selected=new Set(),running=false,version=null,config=null;
const tell=text=>$('notice').textContent=text;
function read(){
 try{
 const raw=localStorage.getItem(store),data=JSON.parse(raw||'[]');
 if(!Array.isArray(data))throw Error();
 items=data;version=raw;
 }catch{version=false;tell('无法读取本地对话，请检查浏览器存储。')}
}
function save(next){
 try{
 if(version===false)throw Error();
 if(localStorage.getItem(store)!==version){read();render();tell('另一页面更新了历史，请核对后重试。');return false}
 const raw=JSON.stringify(next);localStorage.setItem(store,raw);items=next;version=raw;return true
 }catch{tell('保存失败，请检查存储空间及浏览器权限。');return false}
}
function node(parent,tag,text,cls=''){const el=document.createElement(tag);el.className=cls;el.textContent=text;parent.append(el);return el}
const current=()=>items.find(t=>t.id===active&&!t.deleted);
const matches=()=>items.filter(t=>!!t.deleted===trash&&t.title.toLowerCase().includes($('query').value.trim().toLowerCase()));
function buttons(){
 $('move').textContent=(trash?'恢复':'删除')+' ('+selected.size+')';
 $('move').disabled=$('purge').disabled=!selected.size;
 $('old').hidden=$('aged').hidden=trash;$('purge').hidden=!trash;
}
function history(){
 $('bulk').textContent=batch?'退出多选':'批量管理';$('tools').hidden=!batch;
 $('bin').textContent=trash?'返回对话':'回收箱 ('+items.filter(t=>t.deleted).length+')';
 const list=$('list');list.replaceChildren();buttons();
 for(const t of matches()){
 const row=node(list,'div','');
 if(batch){
 const box=node(row,'input','');box.type='checkbox';box.checked=selected.has(t.id);box.setAttribute('aria-label','选择 '+t.title);
 box.onchange=()=>{box.checked?selected.add(t.id):selected.delete(t.id);buttons()}
 }
 const title=node(row,'button',(t.legacy?'旧 · ':'')+t.title,'item'+(active===t.id?' active':''));
 title.title=t.title;title.onclick=()=>{if(batch){row.querySelector('input').click();return}if(!trash){active=t.id;if(mobile.matches)$('rail').hidden=true;render()}};
 if(!batch)node(row,'button',trash?'恢复':'删除','danger').onclick=()=>change([t.id],trash?'restore':'trash')
 }
 if(!list.childElementCount)node(list,'p',trash?'回收箱为空':'暂无匹配对话')
}
function render(){
 history();const t=current(),area=$('messages');area.replaceChildren();$('title').textContent=t?.title||'新对话';
 if(!t){node(area,'h2','今天想问什么？');node(area,'p','做题本 · AI 学习助手')}
 for(const m of t?.messages||[])node(area,'article',m.content,m.role);
 area.scrollTop=area.scrollHeight
}
function change(ids,op){
 const set=new Set(ids);if(!set.size)return tell('没有符合条件的对话。');
 const label={trash:'移入回收箱',restore:'恢复',purge:'永久删除'}[op];
 if(!confirm('确定将 '+set.size+' 条对话'+label+'？'+(op==='purge'?'此操作无法撤销。':'')))return;
 const next=op==='purge'?items.filter(t=>!set.has(t.id)):items.map(t=>set.has(t.id)?{...t,deleted:op==='trash'?Date.now():null}:t);
 if(save(next)){if(!current())active=null;selected.clear();render();tell('已'+label+' '+set.size+' 条对话。')}
}
$('query').oninput=()=>{selected.clear();history()};
$('bulk').onclick=()=>{batch=!batch;selected.clear();history()};
$('bin').onclick=()=>{trash=!trash;batch=false;selected.clear();$('query').value='';history()};
$('all').onclick=()=>{selected=new Set(matches().map(t=>t.id));history()};
$('invert').onclick=()=>{selected=new Set(matches().filter(t=>!selected.has(t.id)).map(t=>t.id));history()};
$('move').onclick=()=>change([...selected],trash?'restore':'trash');
$('purge').onclick=()=>change([...selected],'purge');
$('old').onclick=()=>change(items.filter(t=>!t.deleted&&t.legacy).map(t=>t.id),'trash');
$('aged').onclick=()=>change(items.filter(t=>!t.deleted&&!t.pinned&&t.updatedAt<Date.now()-2592000000).map(t=>t.id),'trash');
$('new').onclick=()=>{trash=batch=false;selected.clear();active=null;$('query').value='';input.value='';if(mobile.matches)$('rail').hidden=true;render();input.focus()};
$('hide').onclick=()=>$('rail').hidden=true;$('show').onclick=()=>$('rail').hidden=!$('rail').hidden;
$('import').onclick=()=>$('file').click();
$('file').onchange=async e=>{
 const imported=[];
 try{
 for(const file of e.target.files){
 if(file.size>5000000)throw Error();
 const data=await file.text(),raw=/\.json$/i.test(file.name)?JSON.parse(data):[{title:file.name,messages:[{role:'user',content:data}]}];
 for(const t of Array.isArray(raw)?raw:raw.threads||[raw]){
 const messages=t.messages.filter(m=>['user','assistant'].includes(m.role)).map(m=>({role:m.role,content:Array.isArray(m.content)?m.content.map(c=>c.text||'').join('\n'):String(m.content||'')})).filter(m=>m.content);
 if(messages.length)imported.push({id:crypto.randomUUID(),title:String(t.title||file.name).slice(0,100),legacy:true,updatedAt:Number(t.updatedAt)||Date.now(),pinned:!!t.pinned,messages})
 }}
 if(imported.length&&save([...imported,...items])){trash=batch=false;selected.clear();$('query').value='';render();tell('已导入 '+imported.length+' 条旧对话。')}
 else if(!imported.length)tell('没有可导入的对话。')
 }catch{tell('请选择有效的对话 JSON、Markdown 或 TXT 文件，每份不超过 5 MB。')}finally{e.target.value=''}
};
$('out').onclick=()=>{
 const data=items.filter(t=>!t.deleted);if(!data.length)return tell('暂无对话可导出。');
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}));a.download='做题本对话.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
};
$('config').onclick=()=>dialog.showModal();$('cancel').onclick=()=>dialog.close();
$('settings').onsubmit=e=>{
 e.preventDefault();const url=new URL($('endpoint').value);
 if(url.protocol!=='https:'||url.username||url.password||url.search||url.hash)return alert('请填写不含密钥和参数的 HTTPS 接口地址。');
 config={url:url.href,model:$('model').value.trim(),key:$('key').value.trim()};$('key').value='';dialog.close();tell('已设置模型 · '+url.host)
};
$('composer').onsubmit=async e=>{
 e.preventDefault();if(running||!input.value.trim())return;
 if(!config)return dialog.showModal();
 const text=input.value.trim(),t=current()||{id:crypto.randomUUID(),title:text.slice(0,40),messages:[]};
 const next={...t,updatedAt:Date.now(),messages:[...t.messages,{role:'user',content:text}]};
 if(!save([next,...items.filter(x=>x.id!==t.id)]))return;
 active=t.id;input.value='';running=true;$('composer').querySelector('button').disabled=true;render();tell('正在回答…');
 try{
 const res=await fetch(config.url,{method:'POST',redirect:'error',credentials:'omit',headers:{Authorization:'Bearer '+config.key,'Content-Type':'application/json'},body:JSON.stringify({model:config.model,messages:next.messages}),signal:AbortSignal.timeout(90000)});
 if(!res.ok)throw Error();
 const content=(await res.json()).choices[0].message.content;if(typeof content!=='string')throw Error();
 if(items.some(x=>x.id===t.id&&!x.deleted)&&save(items.map(x=>x.id===t.id?{...x,messages:[...x.messages,{role:'assistant',content}]}:x))){render();tell('')}
 }catch{tell('请求失败，请核对模型、密钥和接口是否支持浏览器访问。')}
 finally{running=false;$('composer').querySelector('button').disabled=false}
};
addEventListener('storage',e=>{if(!e.key||e.key===store){read();selected.clear();render()}});
mobile.onchange=()=>$('rail').hidden=mobile.matches;$('rail').hidden=mobile.matches;read();render();
