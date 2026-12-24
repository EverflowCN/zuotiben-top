const base='https://xzodetdohinktagxuwhs.supabase.co';
const apikey='sb_publishable_zODWdr4Dhh8FBxixEAvqaA_k0r50Y-i';
export async function api(path,body,token){
 const headers={apikey,'Content-Type':'application/json'};
 if(token)headers.Authorization='Bearer '+token;
 const res=await fetch(base+path,{method:'POST',headers,body:JSON.stringify(body),cache:'no-store',referrerPolicy:'no-referrer'});
 if(!res.ok)throw Error(String(res.status));
 return res.status===204?null:res.json();
}
export const defaults={"site_title":"考研做题本资料","new_label":"27 届","old_label":"26 届","new_year":"2026","old_year":"2025","badge":"NEW","old_note":"(25年)","footer_text":"安静做题，认真提分","font_name":"system","font_size":"16"};
let site=defaults;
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
if(!document.querySelector('#login'))api('/rest/v1/rpc/ztb_style',{}).then(paint).catch(()=>{});
