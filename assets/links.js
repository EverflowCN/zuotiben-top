const prefix='https://zuotiben.top/links/#';
const providers={'pan.baidu.com':'百度网盘','pan.quark.cn':'夸克网盘','www.alipan.com':'阿里云盘','www.aliyundrive.com':'阿里云盘','cloud.189.cn':'天翼云盘','pan.xunlei.com':'迅雷网盘','pan.uc.cn':'UC网盘','www.123pan.com':'123云盘'};
function validate([name,url]){
 const address=new URL(url);
 if(!/^https:\/\/[^\s\\]+$/.test(url)||address.username||address.password||url.startsWith(prefix)||typeof name!=='string'||name.length>32)throw Error();
 return [name.trim(),url]
}
function read(url){
 if(!url)return [];
 const rows=url.startsWith(prefix)?JSON.parse(decodeURIComponent(url.slice(prefix.length))):[['',url]];
 if(!Array.isArray(rows)||!rows.length||rows.length>12)throw Error();
 return rows.map(validate)
}
export function controls(parent,url){
 let links;try{links=read(url)}catch{parent.append('链接无效');return}
 for(const [label,href] of links){
 const host=new URL(href).hostname;
 const row=document.createElement('div'),a=document.createElement('a'),copy=document.createElement('button');
 row.style.cssText='display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:6px 0;overflow-wrap:anywhere';
 a.href=href;a.target='_blank';a.rel='noopener noreferrer';a.textContent=(label||providers[host]||'资料链接')+' ↗';a.title=host;
 if(location.pathname.startsWith('/links/'))a.textContent+=' · '+host;
 copy.type='button';copy.textContent='复制链接';copy.style.cssText='padding:6px 10px;background:#edf4ff;color:#245db2;border:0;border-radius:9px;cursor:pointer';
 copy.onclick=async()=>{try{await navigator.clipboard.writeText(href);copy.textContent='已复制';setTimeout(()=>copy.textContent='复制链接',1600)}catch{
 const field=row.querySelector('input')||document.createElement('input');field.value=href;field.readOnly=true;field.style.width='100%';row.append(field);field.focus();field.select();copy.textContent='手动复制'}};
 row.append(a,copy);parent.append(row)
 }
}
export function editor(container,add){
 function append(name='',url=''){
 const row=document.createElement('div'),title=document.createElement('input'),address=document.createElement('input'),remove=document.createElement('button');
 title.placeholder='自定义名称（留空自动识别网盘）';title.maxLength=32;title.value=name;
 address.type='url';address.placeholder='https://';address.value=url;
 for(const field of [title,address]){field.setAttribute('aria-label',field.placeholder);field.style.width='100%'}
 remove.type='button';remove.textContent='移除';remove.onclick=()=>{row.remove();add.disabled=false};
 row.append(title,address,remove);container.append(row);add.disabled=container.childElementCount>=12
 }
 add.onclick=()=>append();
 return {load(url){container.replaceChildren();add.disabled=false;try{for(const pair of read(url))append(...pair)}catch{append('',url)}if(!container.childElementCount)append()},
 save(){
 const rows=Array.from(container.children,r=>[r.children[0].value.trim(),r.children[1].value.trim()]).filter(([n,u])=>n||u);
 if(!rows.length)return '';
 try{rows.forEach(validate)}catch{throw Error('每行请填写有效的 HTTPS 直达链接。')}
 if(new Set(rows.map(r=>r[1])).size!==rows.length)throw Error('请移除重复的链接。');
 const result=rows.length===1&&!rows[0][0]?rows[0][1]:prefix+encodeURIComponent(JSON.stringify(rows));
 if(result.length>2048)throw Error('链接总长度超出限制，请缩短名称或减少链接。');
 return result
 }}
}
