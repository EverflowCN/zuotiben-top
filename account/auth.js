import {remember,clear,renew} from '/assets/session.js';
import {base,apikey} from '/assets/connection.js'
const d=k=>document.querySelector('[data-'+k+']'),id=k=>document.getElementById(k),val=k=>d(k).value;
const admin=new URLSearchParams(location.search).has('manage'),key='ztb-access',pending={};
let token=sessionStorage.getItem(key),email='',recovery='',busy=false;
if(admin){id('heading').textContent='做题本管理';id('intro').textContent='请先注册或登录，管理权限由站长审批。'}
function view(mode){
 for(const k of ['auth-guest','auth-signed'])d(k).hidden=mode!==k;
 id('inviteBox').hidden=!admin||mode==='password-recovery';id('redeem').hidden=mode!=='auth-signed';
 id('notice').textContent=''
}
function notice(s){const e=id('notice');e.textContent=s;if(s)e.scrollIntoView({block:'nearest'})}
async function request(path,data,bearer,method='POST',retry=false){
 const headers={apikey,'Content-Type':'application/json'};if(bearer)headers.Authorization='Bearer '+bearer;
 const r=await fetch(base+path,{method,headers,body:data?JSON.stringify(data):undefined,cache:'no-store',signal:AbortSignal.timeout(15000)});
 if(!retry&&r.status===401&&bearer&&bearer===sessionStorage.getItem(key)){
 const next=await renew(bearer);if(next&&next!==bearer){token=next;return request(path,data,next,method,true)}
 clear();view('auth-guest');throw Error('登录已过期，请重新登录。')
 }
 if(r.status===403&&path.includes('ztb_manage')){
 id('panel').hidden=true;id('apply').hidden=false;d('user-role').textContent='普通账号';
 throw Error('登录成功，暂无管理权限。可提交申请，站长批准后重新检查权限。')
 }
 if(!r.ok){const err=await r.json().catch(()=>({}));throw new Error(r.status===429?'请求过于频繁，请稍后再试。':err.error_code==='invalid_credentials'?'账号或密码不正确。':err.error_code==='email_not_confirmed'?'请先完成邮箱验证。':path.endsWith('/verify')?'验证码错误或已过期，请重新获取。':path.includes('ztb_manage')?'权限服务暂不可用，请重新检查。':'操作未完成，请核对邮箱、密码或稍后重试。')}
 return r.status===204?{}:r.json()
}
const auth=(p,...args)=>request('/auth/v1/'+p,...args);
function checkEmail(k){const input=d(k+'-email');input.required=true;if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(input.value.trim())||!input.reportValidity())throw Error('请填写有效邮箱。');return input.value.trim().toLowerCase()}
function checkPass(k){let p=val(k+'-password');if(p.length<8)throw Error('密码至少需要 8 位。');if(p!==val(k+'-password-confirm'))throw Error('两次密码输入不一致。');return p}
function bind(name,fn){
 const btn=name.startsWith('#')?id(name.slice(1)):d(name);
 btn.onclick=async()=>{if(busy)return;busy=true;btn.disabled=true;notice('');
 try{await fn()}catch(e){notice(e.message==='Failed to fetch'?'暂时无法连接账户服务，请检查网络。':e.message)}
 finally{busy=false;if(!btn.dataset.wait)btn.disabled=false}}
}
async function permission(){
 const code=id('invite').value.trim();
 const info=await request('/rest/v1/rpc/ztb_manage',{op:'read',args:code?{code}:{}},token);
 id('apply').hidden=true;id('invite').value='';d('user-role').textContent=info.owner?'站长':'管理员';id('panel').hidden=false;
 if(admin&&!new URLSearchParams(location.search).has('denied'))location.replace('/manage/')
}
bind('#check',permission);
bind('#apply',async()=>{await request('/rest/v1/rpc/ztb_access',{action:'apply'},token);notice('申请已提交，批准后请点击重新检查权限。')});
async function signed(data){
 let t=data.access_token;
 if(t&&data.refresh_token)remember(data);
 if(!t)throw Error('请先完成邮箱验证。');
 const user=await auth('user',null,t,'GET');
 if(!user.email_confirmed_at)throw Error('请先完成邮箱验证。');
 token=sessionStorage.getItem(key)||t;if(!data.refresh_token&&t!==sessionStorage.getItem(key)){remember(data);token=t}email=user.email;d('user-email').textContent=email.replace(/@admin\.zuotiben\.invalid$/,'');d('user-role').textContent='普通账号';
 document.querySelectorAll('input[type=password],.otp-boxes input').forEach(x=>x.value='');
 view('auth-signed');await permission()
}
bind('#redeem',permission);
function loginAddress(){
 const name=val('auth-email').trim().toLowerCase();
 if(/^[a-z0-9][a-z0-9_-]{3,29}$/.test(name))return name+'@admin.zuotiben.invalid';
 return checkEmail('auth')
}
bind('login-password',async()=>{
 if(!val('auth-password'))throw Error('请填写密码。');
 await signed(await auth('token?grant_type=password',{email:loginAddress(),password:val('auth-password')}))
});
d('auth-password').onkeydown=e=>{if(e.key==='Enter')d('login-password').click()};
function countdown(k){
 const buttons=[d(k+'-resend'),d(k+'-send')];let left=60;
 buttons.forEach(b=>{b.dataset.wait='1';b.disabled=true});
 const timer=setInterval(()=>{buttons[0].textContent=--left+' 秒后重发';if(left<=0){clearInterval(timer);buttons.forEach(b=>{delete b.dataset.wait;b.disabled=false});buttons[0].textContent='重新发送'}},1000)
}
for(const k of ['register','otp']){
 const prefix=k==='otp'?'otp':k+'-otp',stage=d(prefix+'-stage'),digits=[...d(prefix+'-boxes').querySelectorAll('input')];
 function spread(s,start){let a=s.replace(/\D/g,'').slice(0,6);if(a.length===6)start=0;for(let i=0;i<a.length&&i+start<6;i++)digits[i+start].value=a[i];digits[Math.min(5,start+a.length)].focus()}
 digits.forEach((x,i)=>{
 x.maxLength=6;x.onpaste=e=>{e.preventDefault();spread(e.clipboardData.getData('text'),i)};
 x.oninput=()=>{const s=x.value;x.value='';if(s)spread(s,i)};
 x.onkeydown=e=>{if(e.key==='Backspace'&&!x.value&&i)digits[i-1].focus();if(e.key==='Enter')d(k+'-verify').click()};
 x.onfocus=()=>x.select()
 });
 const send=async resend=>{
 const address=checkEmail(k==='otp'?'auth':k);
 if(k==='register'){
 if(resend&&pending[k]===address)await auth('resend',{type:'signup',email:address});
 else {
 const result=await auth('signup',{email:address,password:checkPass(k)});
 if(result.access_token)return signed(result);
 if(result.identities?.length===0)throw Error('若邮箱已注册，请直接登录或使用验证码登录。')
 }
 }else if(k==='otp')await auth('otp',{email:address,create_user:false});
 
 pending[k]=address;stage.hidden=false;digits.forEach(x=>x.value='');digits[0].focus();countdown(k);notice('请查收 '+address+' 的 6 位验证码。')
 };
 bind(k+'-send',()=>send(false));bind(k+'-resend',()=>send(true));
 bind(k+'-verify',async()=>{
 if(checkEmail(k==='otp'?'auth':k)!==pending[k])throw Error('邮箱已变更，请重新发送验证码。');const code=digits.map(x=>x.value).join('');if(code.length!==6)throw Error('请输入完整的 6 位验证码。');
 const r=await auth('verify',{type:k==='register'?'signup':k==='otp'?'email':'recovery',email:pending[k],token:code});
 await signed(r)
 })
}
bind('#logout',async()=>{clear();try{await auth('logout?scope=local',{},token)}finally{location.reload()}});
const hash=new URLSearchParams(location.hash.slice(1));
if(location.hash)history.replaceState(null,'',location.pathname+location.search);
addEventListener('pagehide',()=>{document.querySelector('main').hidden=true});
addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
if(hash.get('type')==='recovery'){view('auth-guest');notice('请使用邮箱验证码登录。')}
else if(hash.has('access_token')||token){
 notice('正在核对登录状态…');try{await signed(hash.has('access_token')?Object.fromEntries(hash):{access_token:token})}catch(e){if(!email)view('auth-guest');notice(e.message)}
}else{view('auth-guest');if(hash.has('error'))notice('验证链接已失效，请重新获取验证码。')}
