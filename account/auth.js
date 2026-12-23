import {base,apikey} from '/assets/connection.js'
const d=k=>document.querySelector('[data-'+k+']'),id=k=>document.getElementById(k),val=k=>d(k).value;
const admin=new URLSearchParams(location.search).has('manage'),key='ztb-access',pending={};
let token=sessionStorage.getItem(key),email='',recovery='',busy=false;
if(admin){id('heading').textContent='做题本管理';id('intro').textContent='站长创建的账号直接输入用户名和密码。邮件邀请请先验证邮箱。'}
function view(mode){
 for(const k of ['auth-guest','password-recovery','auth-signed'])d(k).hidden=mode!==k;
 id('inviteBox').hidden=!admin||mode==='password-recovery';id('redeem').hidden=mode!=='auth-signed';
 id('notice').textContent=''
}
function notice(s){const e=id('notice');e.textContent=s;if(s)e.scrollIntoView({block:'nearest'})}
async function request(path,data,bearer,method='POST'){
 const headers={apikey,'Content-Type':'application/json'};if(bearer)headers.Authorization='Bearer '+bearer;
 const r=await fetch(base+path,{method,headers,body:data?JSON.stringify(data):undefined,cache:'no-store'});
 if(!r.ok){const err=await r.json().catch(()=>({}));throw new Error(r.status===429?'请求过于频繁，请稍后再试。':err.error_code==='invalid_credentials'?'账号或密码不正确。':err.error_code==='email_not_confirmed'?'请先完成邮箱验证。':path.endsWith('/verify')?'验证码错误或已过期，请重新获取。':path.includes('ztb_manage')?'账号已登录，暂未获得管理权限。请核对受邀邮箱或专属邀请码。':'操作未完成，请核对邮箱、密码或稍后重试。')}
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
 id('invite').value='';d('user-role').textContent=info.owner?'站长':'管理员';id('panel').hidden=false;
 if(admin)location.replace('/manage/')
}
async function signed(t){
 if(!t)throw Error('请先完成邮箱验证。');
 const user=await auth('user',null,t,'GET');
 if(!user.email_confirmed_at)throw Error('请先完成邮箱验证。');
 token=t;sessionStorage.setItem(key,t);email=user.email;d('user-email').textContent=email.replace(/@admin\.zuotiben\.invalid$/,'');d('user-role').textContent='普通账号';
 document.querySelectorAll('input[type=password],.otp-boxes input').forEach(x=>x.value='');
 if(admin){try{await permission()}catch(e){view('auth-signed');throw e}}else{view('auth-signed');await permission().catch(()=>{})}
}
bind('#redeem',permission);
function loginAddress(){
 const name=val('auth-email').trim().toLowerCase();
 if(/^[a-z0-9][a-z0-9_-]{3,29}$/.test(name))return name+'@admin.zuotiben.invalid';
 return checkEmail('auth')
}
bind('login-password',async()=>{
 if(!val('auth-password'))throw Error('请填写密码。');
 await signed((await auth('token?grant_type=password',{email:loginAddress(),password:val('auth-password')})).access_token)
});
d('auth-password').onkeydown=e=>{if(e.key==='Enter')d('login-password').click()};
bind('forgot-password',()=>{if(val('auth-email')&&!val('auth-email').includes('@'))throw Error('用户名账号无法通过邮箱重置，请联系站长。');view('password-recovery');d('recovery-email').value=val('auth-email');d('recovery-email').focus()});
bind('recovery-cancel',()=>{recovery='';d('recovery-code-stage').hidden=false;d('recovery-password-stage').hidden=true;view('auth-guest')});
function countdown(k){
 const buttons=[d(k+'-resend'),d(k+'-send')];let left=60;
 buttons.forEach(b=>{b.dataset.wait='1';b.disabled=true});
 const timer=setInterval(()=>{buttons[0].textContent=--left+' 秒后重发';if(left<=0){clearInterval(timer);buttons.forEach(b=>{delete b.dataset.wait;b.disabled=false});buttons[0].textContent='重新发送'}},1000)
}
for(const k of ['register','otp','recovery']){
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
 else await auth('signup',{email:address,password:checkPass(k)});
 }else if(k==='otp')await auth('otp',{email:address,create_user:false});
 else await auth('recover',{email:address});
 pending[k]=address;stage.hidden=false;digits.forEach(x=>x.value='');digits[0].focus();countdown(k);notice('请查收 '+address+' 的 6 位验证码。')
 };
 bind(k+'-send',()=>send(false));bind(k+'-resend',()=>send(true));
 bind(k+'-verify',async()=>{
 const code=digits.map(x=>x.value).join('');if(code.length!==6)throw Error('请输入完整的 6 位验证码。');
 const r=await auth('verify',{type:k==='register'?'signup':k==='otp'?'email':'recovery',email:pending[k],token:code});
 if(k==='recovery'){recovery=r.access_token;d('recovery-code-stage').hidden=true;d('recovery-password-stage').hidden=false;d('recovery-password').focus()}else await signed(r.access_token)
 })
}
bind('recovery-save',async()=>{await auth('user',{password:checkPass('recovery')},recovery,'PUT');await signed(recovery);recovery=''});
bind('account-password-save',async()=>{const password=checkPass('account-new');
 const r=await auth('token?grant_type=password',{email,password:val('account-old-password')});
 await auth('user',{password},r.access_token,'PUT');await signed(r.access_token);notice('密码已更新，Evera 和做题本共用新密码。')
});
bind('#logout',async()=>{sessionStorage.removeItem(key);try{await auth('logout?scope=local',{},token)}finally{location.reload()}});
const hash=new URLSearchParams(location.hash.slice(1));
if(location.hash)history.replaceState(null,'',location.pathname+location.search);
addEventListener('pagehide',()=>{document.querySelector('main').hidden=true});
addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
if(hash.get('type')==='recovery'&&hash.has('access_token')){
 recovery=hash.get('access_token');view('password-recovery');d('recovery-code-stage').hidden=true;d('recovery-password-stage').hidden=false
}else if(hash.has('access_token')||token){
 notice('正在核对登录状态…');try{await signed(hash.get('access_token')||token)}catch(e){if(!email){sessionStorage.removeItem(key);view('auth-guest')}notice(e.message)}
}else{view('auth-guest');if(hash.has('error'))notice('验证链接已失效，请重新获取验证码。')}
