import {api} from '../assets/theme.js?v=23'
import {catalog} from '../assets/catalog.js?v=23'
const $=s=>document.querySelector(s),tabs=[...document.querySelectorAll('nav button')],box=$('section'),title=$('#subject'),body=$('#body'),out=$('output'),modal=$('dialog'),search=$('#search'),chapter=$('#chapter')
const options=[
 ['error','勘误列表','提交勘误','描述题目中的错误和建议修改内容…'],
 ['want','题本心愿单','登记心愿','请写明需要的年份、版本和排版…'],
 ['idea','其他意见','提交意见','请描述遇到的问题或希望增加的功能…']
]
const subjects=['数学','专业课','其他'],types=['讲义','习题','真题','专项','其他']
let current=0,category='数学',subject=category,material='讲义',rows=[],books=[],device=crypto.randomUUID()
const drafts=[]
try{device=localStorage.getItem('ztb-note-id')||device;localStorage.setItem('ztb-note-id',device)}catch{}
const rpc=(op,args={})=>api('/rest/v1/rpc/ztb_notes',{op,args})
function el(parent,tag,text='',cls=''){const x=document.createElement(tag);x.className=cls;x.textContent=text;parent.append(x);return x}
function choices(selector,values,fn){
 for(const v of values){const b=el($(selector),'button',v);b.type='button';b.onclick=()=>fn(v)}
}
function select(selector,value){for(const b of document.querySelectorAll(selector+' button'))b.setAttribute('aria-pressed',b.textContent===value)}
choices('#categories',subjects,v=>{category=v;search.value='';render()})
choices('#subjects',subjects,v=>{subject=v;select('#subjects',v);suggest()})
choices('#types',types,v=>{material=v;select('#types',v);suggest()})
function suggest(){
 const datalist=$('#books');datalist.replaceChildren()
 const names=books.filter(x=>x.name).map(x=>x.name).concat(rows.filter(r=>r.category===subject&&r.material===material).map(r=>r.public_title).filter(Boolean))
 for(const name of new Set(names))el(datalist,'option').value=name
}
function show(i){
 current=i;search.value='';tabs.forEach((b,n)=>b.setAttribute('aria-pressed',i===n))
 $('h1').textContent=options[i][1];$('#open').textContent='＋ '+options[i][2]
 search.placeholder=i===2?'搜索意见…':'全局搜索书名…';$('#categories').style.display=i===2?'none':'flex';render()
}
tabs.forEach((button,i)=>button.onclick=()=>show(i))
function render(){
 const q=search.value.trim().toLowerCase()
 select('#categories',q?'':category);box.replaceChildren()
 const filtered=rows.filter(r=>r.kind===options[current][0]&&(q?[r.public_title,r.display_text,r.reply].join(' ').toLowerCase().includes(q):current===2||r.category===category))
 if(!filtered.length){el(box,'div',q?'没有找到相关公开反馈。':'暂无公开记录，点击右上角「'+options[current][2]+'」提交。','empty');return}
 for(const type of current===2?['其他']:types){
 const map=new Map()
 for(const r of filtered.filter(r=>current===2||r.material===type)){
 const key=r.public_title||r.display_text.slice(0,36)
 if(!map.has(key))map.set(key,[]);map.get(key).push(r)
 }
 if(!map.size)continue
 const group=el(box,'details','','group');group.open=true
 const name=el(group,'summary',current===2?'意见反馈':type);el(name,'small',map.size)
 for(const [book,items] of map){
 const card=el(group,'details','','book');card.open=!!q
 const heading=el(card,'summary')
 heading.innerHTML='<svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M5 4q0-2 2-2h12v20H7q-2 0-2-2ZM5 20q0-2 2-2h12M9 7h6M9 11h4"/></svg>'
 el(heading,'span',book);el(heading,'small',items.length+' 条')
 for(const item of items){
 const a=el(card,'article');el(a,'small',item.category+' · '+item.day);el(a,'div',item.display_text)
 if(item.reply)el(a,'blockquote','管理员回复 · '+item.reply)
 }
 }
 }
}
search.oninput=render
body.oninput=()=>$('#count').textContent=body.value.length+'/400'
$('#open').onclick=()=>{
 const idea=current===2
 $('#heading').textContent=options[current][2];$('#subjects').hidden=$('#types').hidden=idea
 $('label[for=subject]').textContent=idea?'意见主题':'3. 书目名称'
 $('label[for=body]').textContent=idea?'意见详情':current?'4. 需求详情':'4. 勘误详情'
 title.placeholder=idea?'填写意见主题':'选择已有书目，或直接输入新书名'
 body.placeholder=options[current][3];chapter.hidden=current!==0;chapter.required=!current
 const draft=drafts[current]||['','','',category,'讲义']
 ;[title.value,body.value,chapter.value,subject,material]=draft
 select('#subjects',subject);select('#types',material);body.oninput();out.textContent=''
 modal.showModal();$('.fields').scrollTop=0
 if(!idea){suggest();catalog().then(data=>{books=data;suggest()}).catch(()=>{})}else $('#books').replaceChildren()
}
function cancel(){drafts[current]=[title.value,body.value,chapter.value,subject,material];modal.close()}
$('#close').onclick=$('#cancel').onclick=cancel
modal.oncancel=e=>{e.preventDefault();if(!$('form').inert)cancel()}
let retryAt=0
$('form').onsubmit=async e=>{
 e.preventDefault();const form=e.target
 if(form.inert)return
 if(Date.now()<retryAt){out.textContent='请等 '+Math.ceil((retryAt-Date.now())/1000)+' 秒再试。';return}
 if(!title.value.trim()||body.value.trim().length<3||(!current&&!chapter.value.trim())){out.textContent='请补全信息，说明至少 3 字。';return}
 form.inert=true;out.textContent='正在提交…'
 try{
 await rpc('submit',{kind:options[current][0],subject:title.value.trim(),body:body.value.trim(),category:current===2?'其他':subject,material:current===2?'其他':material,chapter:current?'':chapter.value.trim(),device,website:$('#website').value})
 drafts[current]=null;modal.close();el(box,'p','已收到，等待审核。无需重复提交。').setAttribute('role','status')
 }catch(e){if(e.message==="429")retryAt=Date.now()+60000;out.textContent=({'400':'请去掉联系方式、链接或标签。','429':'内容重复或提交过于频繁。','503':'服务繁忙，请稍后再试。'})[e.message]||'提交未确认，请稍后重试。'}
 finally{form.inert=false}
}
async function load(){
 $('#refresh').disabled=true;box.textContent='加载数据中…'
 try{rows=(await rpc('wall')).map(r=>({category:'其他',material:'其他',...r}));render()}
 catch{box.textContent='暂时无法加载，请刷新重试。'}
 finally{setTimeout(()=>$('#refresh').disabled=false,5000)}
}
$('#refresh').onclick=load;show(0);load()
