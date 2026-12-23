const base='https://xzodetdohinktagxuwhs.supabase.co';
const apikey='sb_publishable_zODWdr4Dhh8FBxixEAvqaA_k0r50Y-i';
export async function api(path,body,token){
 const headers={apikey,'Content-Type':'application/json'};
 if(token)headers.Authorization='Bearer '+token;
 const res=await fetch(base+path,{method:'POST',headers,body:JSON.stringify(body),cache:'no-store',referrerPolicy:'no-referrer'});
 if(!res.ok)throw Error(String(res.status));
 return res.status===204?null:res.json();
}
export function paint(s){
 const root=document.documentElement;
 root.style.setProperty('--accent',({ink:'#3979b9',blue:'#2554ae',jade:'#176554',plum:'#704887'})[s.theme]||'#3979b9');
 root.style.setProperty('--cols',String(s.cols));root.dataset.density=s.density;
}
if(!document.querySelector('#login'))api('/rest/v1/rpc/ztb_style',{}).then(paint).catch(()=>{});
