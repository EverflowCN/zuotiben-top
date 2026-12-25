import {api} from './theme.js?v=21';
let pending;
export function catalog(){
 return pending??=load().then(rows=>rows.map(r=>({...r,url:/^https:\/\//.test(r.url)?r.url:null}))).catch(e=>{pending=null;throw e});
}
async function load(){
 const controller=new AbortController();
 const timer=setTimeout(()=>controller.abort(),8000);
 try{return await api('/rest/v1/rpc/ztb_catalog',{},null,controller.signal)}
 finally{clearTimeout(timer)}
}
