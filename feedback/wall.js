import {api} from '../assets/theme.js?v=21'
const $=s=>document.querySelector(s),tabs=[...document.querySelectorAll('nav button')],box=$('section'),title=$('#subject'),body=$('#body'),out=$('output');
const options=[
 ['error','题本名称与版本','例如：数学二 660 · 2027 版','页码、题号及错误说明','例如：第 32 页第 6 题，答案与解析不一致…'],
 ['want','想要哪本资料？','书名、老师或科目','年份、版本与排版需求','例如：2027 版，希望增加平板单题版…'],
 ['idea','意见主题','例如：网盘链接复制','具体建议','请描述遇到的问题或希望增加的功能…']
];
let current=0,device=crypto.randomUUID();const drafts=[];
try{device=localStorage.getItem('ztb-note-id')||device;localStorage.setItem('ztb-note-id',device)}catch{}
body.oninput=()=>$('#count').textContent=body.value.length+'/400';
tabs.forEach((button,i)=>button.onclick=()=>{
 drafts[current]=[title.value,body.value];current=i;
 tabs.forEach((el,n)=>el.setAttribute('aria-pressed',n===i));
 const [,label,placeholder,detail,hint]=options[i];
 $('label[for=subject]').textContent=label;title.placeholder=placeholder;
 $('label[for=body]').textContent=detail;body.placeholder=hint;
 [title.value,body.value]=drafts[i]||['',''];body.oninput();out.textContent=''
});
tabs[0].click();
const rpc=(op,args={})=>api('/rest/v1/rpc/ztb_notes',{op,args});
$('form').onsubmit=async e=>{
 e.preventDefault();const subject=title.value.trim(),text=body.value.trim();
 if(!subject||text.length<3){out.textContent='请补全标题和至少 3 个字的说明。';return}
 const form=e.target;form.inert=true;out.textContent='正在提交…';
 try{
 await rpc('submit',{kind:options[current][0],subject,body:text,device,website:$('#website').value});
 title.value=body.value='';body.oninput();out.textContent='已收到，等待审核。无需重复提交。'
 }catch(e){out.textContent=({'400':'请去掉网址、联系方式或标签后重试。','429':'内容重复或提交过于频繁，请稍后再试。','503':'反馈箱已满，暂时无法提交。'})[e.message]||'暂时无法确认提交结果，内容已留在输入框。'}
 finally{form.inert=false}
};
function text(parent,tag,value){const el=document.createElement(tag);el.textContent=value;parent.append(el)}
async function load(){
 $('#refresh').disabled=true;box.textContent='加载中…';
 try{
 const rows=await rpc('wall');box.replaceChildren();
 if(!rows.length)box.textContent='暂时没有公开反馈。';
 for(const r of rows){
 const card=document.createElement('article');box.append(card);
 text(card,'small',tabs[options.findIndex(o=>o[0]===r.kind)].textContent+' · '+r.day);
 text(card,'div',r.display_text);if(r.reply)text(card,'blockquote','管理员回复 · '+r.reply)
 }
 }catch{box.textContent='暂时无法读取留言，请刷新重试。'}finally{$('#refresh').disabled=false}
}
$('#refresh').onclick=load;load();
