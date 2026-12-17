(()=>{'use strict';
const $=id=>document.getElementById(id), STORE='microkit-api-history-v1';
let params=[],headers=[],lastResponse='';
const method=$('method'),url=$('url'),send=$('send'),requestStatus=$('request-status');
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function addRow(type,key='',value='',enabled=true){const list=type==='params'?params:headers;list.push({key,value,enabled});renderRows(type);}
function renderRows(type){const list=type==='params'?params:headers,host=$(type+'-rows');$(type+'-count').textContent=list.filter(x=>x.enabled).length;
host.innerHTML='<div class="kv-head"><span>On</span><span>Key</span><span>Value</span><span></span></div>'+list.map((x,i)=>`<div class="kv-row"><input type="checkbox" data-i="${i}" data-f="enabled" ${x.enabled?'checked':''}><input data-i="${i}" data-f="key" placeholder="${type==='params'?'parameter':'header'}" value="${esc(x.key)}"><input data-i="${i}" data-f="value" placeholder="value" value="${esc(x.value)}"><button class="remove" data-remove="${i}" aria-label="Remove row">×</button></div>`).join('');
host.querySelectorAll('input').forEach(el=>el.addEventListener('input',()=>{list[+el.dataset.i][el.dataset.f]=el.type==='checkbox'?el.checked:el.value;$(type+'-count').textContent=list.filter(x=>x.enabled).length;}));
host.querySelectorAll('[data-remove]').forEach(el=>el.addEventListener('click',()=>{list.splice(+el.dataset.remove,1);renderRows(type);}));
}
function activeTab(name){document.querySelectorAll('[data-tab]').forEach(b=>b.classList.toggle('active',b.dataset.tab===name));document.querySelectorAll('.tab-panel').forEach(p=>p.classList.toggle('active',p.id==='tab-'+name));}
document.querySelectorAll('[data-tab]').forEach(b=>b.addEventListener('click',()=>activeTab(b.dataset.tab)));
document.querySelectorAll('[data-add]').forEach(b=>b.addEventListener('click',()=>addRow(b.dataset.add)));
function authHeaders(){let type=$('auth-type').value, h={};if(type==='bearer'){let t=$('token')?.value||'';if(t)h.Authorization='Bearer '+t;}if(type==='basic'){let u=$('username')?.value||'',p=$('password')?.value||'';h.Authorization='Basic '+btoa(unescape(encodeURIComponent(u+':'+p)));}if(type==='apikey'){let k=$('api-key-name')?.value||'X-API-Key',v=$('api-key-value')?.value||'';if(k&&v)h[k]=v;}return h;}
function renderAuth(){let t=$('auth-type').value,host=$('auth-fields');host.innerHTML=t==='bearer'?'<label class="field">Bearer token<input id="token" type="password" autocomplete="off" placeholder="Paste token"></label>':t==='basic'?'<label class="field">Username<input id="username" autocomplete="off"></label><label class="field">Password<input id="password" type="password" autocomplete="off"></label>':t==='apikey'?'<label class="field">Header name<input id="api-key-name" value="X-API-Key"></label><label class="field">API key<input id="api-key-value" type="password" autocomplete="off"></label>':'<p class="empty">No authorization will be added.</p>';}
$('auth-type').addEventListener('change',renderAuth);renderAuth();
document.querySelectorAll('[data-response-tab]').forEach(b=>b.addEventListener('click',()=>{document.querySelectorAll('[data-response-tab]').forEach(x=>x.classList.toggle('active',x===b));document.querySelectorAll('.response-view').forEach(x=>x.classList.toggle('active',x.id==='response-'+b.dataset.responseTab));}));
function buildUrl(){let u=new URL(url.value);params.filter(x=>x.enabled&&x.key).forEach(x=>u.searchParams.set(x.key,x.value));return u;}
function requestHeaders(){let h={...authHeaders()};headers.filter(x=>x.enabled&&x.key).forEach(x=>h[x.key]=x.value);return h;}
function bodyValue(){let type=$('body-type').value,s=$('body').value;if(type==='none')return undefined;if(type==='json'){JSON.parse(s||'{}');return s||'{}';}if(type==='form'){let p=new URLSearchParams();s.split(/\r?\n/).forEach(line=>{let i=line.indexOf('=');if(i>=0)p.append(line.slice(0,i).trim(),line.slice(i+1).trim());});return p.toString();}return s;}
async function sendRequest(){
 let started=performance.now();send.disabled=true;send.textContent='Sending…';requestStatus.textContent='Sending request…';
 try{let u=buildUrl(),h=requestHeaders(),body=bodyValue(),m=method.value;if(['GET','HEAD'].includes(m)&&body!==undefined)throw Error(m+' requests cannot include a request body in this browser tool.');
 if($('body-type').value==='json'&&body!==undefined&&!Object.keys(h).some(k=>k.toLowerCase()==='content-type'))h['Content-Type']='application/json';
 if($('body-type').value==='form'&&body!==undefined&&!Object.keys(h).some(k=>k.toLowerCase()==='content-type'))h['Content-Type']='application/x-www-form-urlencoded;charset=UTF-8';
 const response=await fetch(u.toString(),{method:m,headers:h,body,mode:'cors',credentials:'omit',redirect:'follow'});
 const text=await response.text(),elapsed=Math.round(performance.now()-started),size=new Blob([text]).size;
 lastResponse=text;$('status-code').textContent=response.status+' '+response.statusText;$('status-code').className=response.ok?'ok':'bad';
 $('response-time').textContent=elapsed+' ms';$('response-size').textContent=size.toLocaleString()+' B';$('response-summary').textContent=response.url||u.toString();
 $('raw-output').textContent=text;$('response-headers-output').textContent=[...response.headers].map(([k,v])=>k+': '+v).join('\n')||'No readable response headers (or headers hidden by CORS).';
 try{let j=JSON.parse(text);$('pretty-output').textContent=JSON.stringify(j,null,2);}catch{$('pretty-output').textContent=text;}
 requestStatus.textContent='Request completed.';saveHistory({method:m,url:u.toString(),status:response.status,time:elapsed,at:new Date().toISOString()});
 }catch(e){lastResponse='';$('status-code').textContent='Failed';$('status-code').className='bad';$('response-time').textContent=Math.round(performance.now()-started)+' ms';$('response-size').textContent='—';$('response-summary').textContent='The browser could not complete this request.';$('pretty-output').textContent='Request failed: '+e.message+'\n\nThis may be caused by CORS, DNS, TLS, network restrictions, or an invalid URL. MicroKit does not proxy or bypass CORS.';$('raw-output').textContent=$('pretty-output').textContent;$('response-headers-output').textContent='Unavailable';requestStatus.textContent='Request failed. See response details.';}
 finally{send.disabled=false;send.textContent='Send request';}
}
send.addEventListener('click',sendRequest);$('url').addEventListener('keydown',e=>{if(e.key==='Enter')sendRequest();});
function curlText(){let u=buildUrl(),m=method.value,h=requestHeaders(),body=bodyValue();let parts=['curl','-X',m,quote(u.toString())];Object.entries(h).forEach(([k,v])=>parts.push('-H',quote(k+': '+v)));if(body!==undefined)parts.push('--data-raw',quote(body));return parts.join(' ');}
function quote(s){return "'"+String(s).replace(/'/g,"'\\''")+"'";}
$('curl').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(curlText());requestStatus.textContent='cURL command copied.';}catch(e){requestStatus.textContent='Could not copy cURL: '+e.message;}});
function currentRequest(){return {method:method.value,url:url.value,params,headers,bodyType:$('body-type').value,body:$('body').value,authType:$('auth-type').value};}
function saveHistory(entry){let arr=loadHistory();arr.unshift({...entry,request:currentRequest()});arr=arr.slice(0,30);localStorage.setItem(STORE,JSON.stringify(arr));renderHistory();}
$('save').addEventListener('click',()=>{saveHistory({method:method.value,url:url.value,status:'Saved',time:0,at:new Date().toISOString()});requestStatus.textContent='Request saved in this browser.';});
function loadHistory(){try{return JSON.parse(localStorage.getItem(STORE)||'[]');}catch{return [];}}
function renderHistory(){let arr=loadHistory(),host=$('history-list');host.innerHTML=arr.length?arr.map((x,i)=>`<div class="history-item" data-history="${i}"><strong>${esc(x.method)}</strong><span>${esc(x.url)}</span><small>${esc(String(x.status))} · ${new Date(x.at).toLocaleString()}</small></div>`).join(''):'<p class="empty">No requests saved yet.</p>';host.querySelectorAll('[data-history]').forEach(el=>el.addEventListener('click',()=>{let x=arr[+el.dataset.history],r=x.request;if(!r)return;method.value=r.method;url.value=r.url;params=r.params||[];headers=r.headers||[];renderRows('params');renderRows('headers');$('body-type').value=r.bodyType||'none';$('body').value=r.body||'';$('auth-type').value=r.authType||'none';renderAuth();requestStatus.textContent='Loaded saved request. Re-enter authorization secrets if needed.';}));}
$('clear-history').addEventListener('click',()=>{localStorage.removeItem(STORE);renderHistory();});
$('clear').addEventListener('click',()=>{url.value='';method.value='GET';params=[];headers=[];renderRows('params');renderRows('headers');$('body').value='';$('body-type').value='none';$('auth-type').value='none';renderAuth();requestStatus.textContent='Request cleared.';});
$('copy-response').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(lastResponse||$('raw-output').textContent);requestStatus.textContent='Response copied.';}catch(e){requestStatus.textContent='Could not copy response.';}});
addRow('params');addRow('headers');renderHistory();
})();