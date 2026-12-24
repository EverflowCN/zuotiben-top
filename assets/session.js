import {base,apikey} from './connection.js';
const store=sessionStorage;
export function remember(r){
 store.setItem('ztb-access',r.access_token);
 if(r.refresh_token)store.setItem('ztb-refresh',r.refresh_token);else store.removeItem('ztb-refresh')
}
export function clear(){store.removeItem('ztb-access');store.removeItem('ztb-refresh')}
let renewing;
export async function renew(old){
 if(old!==store.getItem('ztb-access'))return store.getItem('ztb-access');
 const refresh_token=store.getItem('ztb-refresh');
 if(!refresh_token)return null;
 return renewing??=fetch(base+'/auth/v1/token?grant_type=refresh_token',{method:'POST',headers:{apikey,'Content-Type':'application/json'},body:JSON.stringify({refresh_token}),signal:AbortSignal.timeout(15000)}).then(async r=>{
 if([400,401].includes(r.status))return null;
 if(!r.ok)throw Error('暂时无法续期，请稍后重试。');
 const data=await r.json();if(store.getItem('ztb-refresh')!==refresh_token)return null;
 remember(data);return data.access_token
 }).finally(()=>renewing=null)
}
