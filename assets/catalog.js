import {api} from './theme.js?v=16';
let pending;
export function catalog(){
 return pending??=api('/rest/v1/rpc/ztb_catalog',{}).then(rows=>rows.map(r=>({...r,url:/^https:\/\//.test(r.url)?r.url:null}))).catch(e=>{pending=null;throw e});
}