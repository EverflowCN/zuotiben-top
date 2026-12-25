const base='https://xzodetdohinktagxuwhs.supabase.co';
const apikey='sb_publishable_zODWdr4Dhh8FBxixEAvqaA_k0r50Y-i';
export async function api(path,body,token,signal){
 if(!token&&['/rest/v1/rpc/ztb_style','/rest/v1/rpc/ztb_catalog','/rest/v1/rpc/ztb_notes'].includes(path)){
  path=path.replace('/rest/v1/rpc/','/functions/v1/ztb-public/')
  signal??=AbortSignal.timeout?.(8000)
 }
 const headers={apikey,'Content-Type':'application/json'};
 if(token)headers.Authorization='Bearer '+token;
 const res=await fetch(base+path,{method:'POST',signal,headers,body:JSON.stringify(body),cache:'no-store',referrerPolicy:'no-referrer'});
 if(!res.ok)throw Error(String(res.status));
 return res.status===204?null:res.json();
}
// These are stable catalog IDs. Display years come from the settings below.
export const currentGroup=2026,previousGroup=2025;
export const defaults=Object.freeze({"cols":3,"badge":"NEW","theme":"ink","density":"regular","new_year":"2028","old_note":"(27年)","old_year":"2027","font_name":"system","font_size":"16","new_label":"28 届","old_label":"27 届","site_title":"考研做题本资料","footer_text":"安静做题，认真提分"});
const snapshotKey='ztb-public-settings-v21';
function valid(s){
 return s&&typeof s==='object'&&['new_year','old_year'].every(k=>/^[12][0-9]{3}$/.test(s[k]))&&
 ['new_label','old_label','site_title'].every(k=>typeof s[k]==='string'&&s[k].trim().length>0)&&s.new_year!==s.old_year
}
let site=defaults;
try{
 const saved=JSON.parse(localStorage.getItem(snapshotKey));
 if(valid(saved))site={...defaults,...saved}
}catch{}
const subscribers=new Set();
export function subscribeSite(fn){subscribers.add(fn);return ()=>subscribers.delete(fn)}
export const readSite=()=>site;
export function paint(s){
 site={...defaults,...s};subscribers.forEach(fn=>fn());
 if(document.getElementById('root')){
 document.title=site.site_title;
 document.querySelector('meta[property="og:title"]')?.setAttribute('content',site.site_title);
 const family={system:'system-ui,sans-serif',sans:'"Microsoft YaHei","PingFang SC",sans-serif',serif:'"Songti SC",SimSun,serif',kai:'KaiTi,"Kaiti SC",serif'}[site.font_name];
 document.documentElement.style.fontSize=site.font_size+'px';
 document.documentElement.style.setProperty('--site-font',family);
 }
 
 const root=document.documentElement;
 root.style.setProperty('--accent',({ink:'#3979b9',blue:'#2554ae',jade:'#176554',plum:'#704887'})[s.theme]||'#3979b9');
 root.style.setProperty('--cols',String(s.cols));root.dataset.density=s.density;
}
if(!document.querySelector('#login')){
 paint(site);
 const controller=new AbortController();
 const timer=setTimeout(()=>controller.abort(),6000);
 api('/rest/v1/rpc/ztb_style',{},null,controller.signal).then(s=>{
  if(!valid(s))return;
  const settings=Object.fromEntries(Object.keys(defaults).map(k=>[k,s[k]??defaults[k]]));
  paint(settings);
  try{localStorage.setItem(snapshotKey,JSON.stringify(settings))}catch{}
 }).catch(()=>{}).finally(()=>clearTimeout(timer))
}
