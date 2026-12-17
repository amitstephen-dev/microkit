(() => {
const $ = id => document.getElementById(id);
const cfg = window.MK_TOOL || {};
const input = $('input-text'), output = $('output-text'), status = $('status');
const action = $('process'), copy = $('copy'), clear = $('clear');
const setStatus = (s, bad=false) => { status.textContent=s; status.classList.toggle('bad',bad); };
const esc = s => s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const words = s => s.trim() ? s.trim().split(/\s+/u).length : 0;
function processText(){
 let s=input.value, result='', mode=$('mode')?.value || 'default';
 const opt=id=>$(id)?.value ?? '';
 try {
 switch(cfg.id){
 case 'word-counter': {
  const chars=s.length, noSpaces=s.replace(/\s/g,'').length, sentences=(s.match(/[.!?]+(?=\s|$)/g)||[]).length, paragraphs=s.trim()?s.trim().split(/\n\s*\n/).length:0;
  result=`Words: ${words(s)}\nCharacters: ${chars}\nCharacters (no spaces): ${noSpaces}\nSentences: ${sentences}\nParagraphs: ${paragraphs}\nEstimated reading time: ${Math.max(1,Math.ceil(words(s)/200))} min`; $('stats').innerHTML=[['Words',words(s)],['Characters',chars],['Sentences',sentences],['Paragraphs',paragraphs]].map(x=>`<div class="stat"><b>${x[1]}</b><span>${x[0]}</span></div>`).join(''); break;
 }
 case 'case-converter': result=({upper:s.toUpperCase(),lower:s.toLowerCase(),title:s.toLowerCase().replace(/\b[\p{L}\p{N}]/gu,c=>c.toUpperCase()),sentence:s.toLowerCase().replace(/(^\s*\p{L}|[.!?]\s+\p{L})/gu,c=>c.toUpperCase())})[mode]||s; break;
 case 'remove-extra-spaces': result=s.replace(/[ \t]{2,}/g,' ').replace(/\n[ \t]+/g,'\n').replace(/\n{3,}/g,'\n\n').trim(); break;
 case 'text-reverser': result=mode==='words'?s.split(/(\s+)/).reverse().join(''):mode==='lines'?s.split('\n').reverse().join('\n'):[...s].reverse().join(''); break;
 case 'duplicate-line-remover': {const seen=new Set(); result=s.split(/\r?\n/).filter(line=>{const k=$('case-sensitive')?.checked?line:line.toLocaleLowerCase(); if(seen.has(k))return false;seen.add(k);return true;}).join('\n');break;}
 case 'sort-text-lines': {let a=s.split(/\r?\n/); result=(mode==='desc'?a.sort((x,y)=>y.localeCompare(x,undefined,{numeric:true,sensitivity:'base'})):mode==='numeric'?a.sort((x,y)=>Number(x)-Number(y)):a.sort((x,y)=>x.localeCompare(y,undefined,{numeric:true,sensitivity:'base'}))).join('\n');break;}
 case 'find-replace': {const f=opt('find'),r=opt('replace'); if(!f)throw Error('Enter text to find.'); const re=new RegExp(f.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),$('case-sensitive')?.checked?'g':'gi'); result=s.replace(re,r); setStatus(`Replaced ${(s.match(re)||[]).length} occurrence(s).`);break;}
 case 'text-compare': {const a=s.split(/\r?\n/),b=opt('second-text').split(/\r?\n/),setA=new Set(a),setB=new Set(b); result='ADDED (in second text)\n'+b.filter(x=>!setA.has(x)).join('\n')+'\n\nREMOVED (from first text)\n'+a.filter(x=>!setB.has(x)).join('\n');break;}
 case 'text-to-slug': result=s.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');break;
 case 'lorem-ipsum-generator': {const n=Math.max(1,Math.min(100,Number(opt('amount'))||3)),unit=mode;const pool='Lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua'.split(' ');let sentence=()=>Array.from({length:12},(_,i)=>pool[Math.floor(Math.random()*pool.length)]).join(' ')+'.';result=unit==='words'?Array.from({length:n},()=>pool[Math.floor(Math.random()*pool.length)]).join(' '):Array.from({length:n},sentence).join(unit==='sentences'?' ':'\n\n');break;}
 case 'random-text-generator': {const n=Math.max(1,Math.min(500,Number(opt('amount'))||30)),pool='amber breeze cobalt drift ember forest glacier harbor island juniper kinetic lunar meadow nebula orbit prairie quartz river solar timber velvet willow'.split(' ');result=Array.from({length:n},()=>pool[Math.floor(Math.random()*pool.length)]).join(' ');if(mode==='sentences')result=result.match(/.{1,75}(?:\s|$)/g)?.map(x=>x.trim().replace(/^./,c=>c.toUpperCase())+'.').join(' ')||result;break;}
 case 'character-frequency-counter': {const m=new Map();for(const c of s)m.set(c,(m.get(c)||0)+1);result=[...m].sort((a,b)=>b[1]-a[1]).map(([c,n])=>`${c===' '?'[space]':c==='\\n'?'[newline]':c}\t${n}`).join('\n');break;}
 case 'text-trimmer': {const n=Math.max(0,Number(opt('amount'))||0);result=mode==='start'?s.slice(n):mode==='end'?s.slice(0,Math.max(0,s.length-n)):s.slice(n,Math.max(n,s.length-n));break;}
 case 'line-break-remover': result=s.split(/\r?\n/).map(x=>x.trim()).filter((x,i,a)=>x||mode==='keep').join(opt('separator')||' ');break;
 case 'add-line-numbers': {const start=Number(opt('amount'))||1,sep=opt('separator')||'. ';result=s.split(/\r?\n/).map((x,i)=>String(start+i).padStart(Number(opt('padding'))||1,'0')+sep+x).join('\n');break;}
 case 'text-prefix-suffix': result=s.split(/\r?\n/).map(x=>opt('prefix')+x+opt('suffix')).join('\n');break;
 case 'text-encoder-decoder': result=mode==='html-encode'?s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])):mode==='html-decode'?new DOMParser().parseFromString(s,'text/html').documentElement.textContent:mode==='url-encode'?encodeURIComponent(s):decodeURIComponent(s);break;
 case 'markdown-to-html': result=s.replace(/^### (.*)$/gm,'<h3>$1</h3>').replace(/^## (.*)$/gm,'<h2>$1</h2>').replace(/^# (.*)$/gm,'<h1>$1</h1>').replace(/\*\*(.*?)\*\*/g,'<strong>$1</strong>').replace(/\*(.*?)\*/g,'<em>$1</em>').replace(/`([^`]+)`/g,'<code>$1</code>').replace(/^\- (.*)$/gm,'<li>$1</li>').replace(/(?:<li>.*<\/li>\n?)+/g,m=>'<ul>'+m+'</ul>').replace(/\n{2,}/g,'</p><p>').replace(/\n/g,'<br>');break;
 case 'html-to-text': {const d=new DOMParser().parseFromString(s,'text/html');d.querySelectorAll('script,style').forEach(x=>x.remove());result=(d.body.textContent||'').replace(/[ \t]+/g,' ').replace(/\n{3,}/g,'\n\n').trim();break;}
 case 'json-formatter-validator': {const j=JSON.parse(s);result=mode==='minify'?JSON.stringify(j):JSON.stringify(j,null,2);break;}
 case 'xml-formatter': {const doc=new DOMParser().parseFromString(s,'application/xml');if(doc.querySelector('parsererror'))throw Error('Invalid XML markup.');const raw=new XMLSerializer().serializeToString(doc);let depth=0;result=raw.replace(/(>)(<)(\/*)/g,'$1\n$2$3').split('\n').map(line=>{if(/^<\/.+>/.test(line))depth=Math.max(0,depth-1);const out='  '.repeat(depth)+line;if(/^<[^!?/][^>]*[^/]?>$/.test(line)&&!/<\/.+>$/.test(line))depth++;return out;}).join('\n');break;}
 case 'csv-to-json': {const rows=parseCSV(s);if(rows.length<1)throw Error('Enter CSV data with a header row.');const h=rows.shift();result=JSON.stringify(rows.map(r=>Object.fromEntries(h.map((k,i)=>[k,r[i]??'']))),null,2);break;}
 case 'json-to-csv': {const arr=JSON.parse(s);if(!Array.isArray(arr))throw Error('JSON must be an array of objects.');const headers=[...new Set(arr.flatMap(o=>Object.keys(o)))];result=[headers,...arr.map(o=>headers.map(h=>o[h]??''))].map(row=>row.map(csvCell).join(',')).join('\n');break;}
 case 'text-to-binary': result=mode==='decode'?new TextDecoder().decode(new Uint8Array(s.trim().split(/\s+/).filter(Boolean).map(x=>parseInt(x,2)))):[...new TextEncoder().encode(s)].map(b=>b.toString(2).padStart(8,'0')).join(' ');break;
 case 'text-to-ascii': result=mode==='decode'?s.trim().split(/[\s,]+/).filter(Boolean).map(x=>String.fromCodePoint(parseInt(x,mode==='hex'?16:10))).join(''):[...s].map(c=>{const n=c.codePointAt(0);return mode==='hex'?'U+'+n.toString(16).toUpperCase():n;}).join(' ');break;
 default: result=s;
 }
 output.value=result;
 if(cfg.id!=='word-counter' && !status.textContent.startsWith('Replaced'))setStatus(`Done · ${result.length.toLocaleString()} output characters.`);
 }catch(e){setStatus(e.message||'Could not process this text.',true);}
}
function csvCell(v){let s=String(v??'');return /[",\n\r]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s;}
function parseCSV(str){const rows=[];let row=[],v='',q=false;for(let i=0;i<str.length;i++){const c=str[i];if(q&&c==='"'&&str[i+1]==='"'){v+='"';i++;}else if(c==='"')q=!q;else if(c===','&&!q){row.push(v);v='';}else if((c==='\n'||c==='\r')&&!q){if(c==='\r'&&str[i+1]==='\n')i++;row.push(v);rows.push(row);row=[];v='';}else v+=c;}row.push(v);if(row.some(x=>x!==''))rows.push(row);return rows;}
action.addEventListener('click',processText);
copy.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(output.value);setStatus('Output copied to clipboard.');}catch{output.select();document.execCommand('copy');setStatus('Output copied.');}});
clear.addEventListener('click',()=>{input.value='';output.value='';setStatus('Ready.');if($('stats'))$('stats').innerHTML='';});
input.addEventListener('input',()=>{if(cfg.id==='word-counter')processText();});
if(cfg.id==='word-counter')processText();
})();
