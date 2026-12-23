import {api,paint} from '../assets/theme.js';
const $=s=>document.getElementById(s),msg=$('msg');
let token='';
function display(data){
 $('login').hidden=true;$('exit').hidden=false;$('styleForm').hidden=false;$('accounts').hidden=!data.owner;
 paint(data.style);
 for(const [k,v] of Object.entries(data.style))$('styleForm').elements.namedItem(k).value=v;
 $('people').replaceChildren();
 for(const acc of data.accounts){
 const row=document.createElement('div'),btn=document.createElement('button');
 row.textContent=acc.email;btn.type='button';btn.textContent='撤销';
 btn.onclick=()=>{if(confirm('撤销 '+acc.email+' 的管理权限？'))run('revoke',{uid:acc.uid})};row.append(btn);$('people').append(row);
 }
}
async function run(op,args){
 msg.textContent='正在处理…';
 try{
 if(op==='read'){token=(await api('/auth/v1/token?grant_type=password',args)).access_token;$('login').reset();args={}}
 const data=await api('/rest/v1/rpc/ztb_manage',{op,args},token);
 display(data);$('accounts').reset();msg.textContent=op==='read'?(data.owner?'已登录 · 站长':'已登录 · 管理员'):'已保存，刷新首页即可查看。';
 }catch(e){
 if(op==='read'){token='';$('login').reset()}
 msg.textContent=op==='read'?'登录失败，请检查邮箱、密码和管理权限。':op==='grant'?'授权失败，请确认邮箱已验证且账号有效。':'操作失败，请刷新并重新登录。';
 }
}
for(const [id,op] of [['login','read'],['styleForm','style'],['accounts','grant']]){
 $(id).onsubmit=async e=>{e.preventDefault();const btn=e.submitter;if(btn)btn.disabled=true;await run(op,Object.fromEntries(new FormData($(id))));if(btn)btn.disabled=false}
}
$('exit').onclick=async()=>{try{await api('/auth/v1/logout?scope=local',{},token)}finally{token='';location.reload()}};
