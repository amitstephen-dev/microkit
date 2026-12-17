(() => {
 const $=id=>document.getElementById(id),input=$("file-input"),drop=$("dropzone"),workspace=$("workspace"),preview=$("preview"),pctx=preview.getContext("2d");
 const MAX=25*1024*1024,MAX_PIXELS=40000000;
 let file=null,img=null,srcUrl=null,angle=0,flipX=1,flipY=1,busy=false;
 const revoke=u=>{if(u)URL.revokeObjectURL(u)};
 function showError(s){$("error").textContent=s;$("error").classList.remove("hidden")}
 function clearError(){$("error").textContent="";$("error").classList.add("hidden")}
 function resetFile(){if(busy)return;file=null;img=null;revoke(srcUrl);srcUrl=null;input.value="";workspace.classList.add("hidden");drop.classList.remove("hidden");$("download").disabled=true;clearError()}
 function load(f){
  if(!f||busy)return;clearError();
  if(!["image/png","image/jpeg","image/webp"].includes(f.type))return showError("Choose a PNG, JPG or WebP image.");
  if(!f.size||f.size>MAX)return showError("Choose a non-empty image up to 25 MB.");
  revoke(srcUrl);file=f;srcUrl=URL.createObjectURL(f);const im=new Image();
  im.onload=()=>{if(file!==f)return;if(im.naturalWidth*im.naturalHeight>MAX_PIXELS){resetFile();return showError("This image exceeds the 40-megapixel safety limit.")}img=im;angle=0;flipX=1;flipY=1;$("angle").value=0;$("angle-value").textContent="0°";$("file-name").textContent=f.name;$("file-info").textContent=`${f.type.split("/")[1].toUpperCase()} · ${(f.size/1048576).toFixed(2)} MB · ${im.naturalWidth} × ${im.naturalHeight} px`;drop.classList.add("hidden");workspace.classList.remove("hidden");drawPreview()};
  im.onerror=()=>{resetFile();showError("The selected image could not be opened.")};im.src=srcUrl;
 }
 function transformedSize(w,h,a){const r=a*Math.PI/180,c=Math.abs(Math.cos(r)),s=Math.abs(Math.sin(r));return {w:Math.max(1,Math.ceil(w*c+h*s)),h:Math.max(1,Math.ceil(w*s+h*c))}}
 function render(ctx,w,h){
  const out=transformedSize(w,h,angle),r=angle*Math.PI/180;ctx.canvas.width=out.w;ctx.canvas.height=out.h;
  ctx.save();ctx.translate(out.w/2,out.h/2);ctx.rotate(r);ctx.scale(flipX,flipY);ctx.drawImage(img,-w/2,-h/2,w,h);ctx.restore();return out;
 }
 function drawPreview(){
  if(!img)return;const max=1800,scale=Math.min(1,max/Math.max(img.naturalWidth,img.naturalHeight));
  const w=Math.max(1,Math.round(img.naturalWidth*scale)),h=Math.max(1,Math.round(img.naturalHeight*scale));
  const result=render(pctx,w,h);preview.style.width="auto";preview.style.height="auto";$("dimension-label").textContent=`${result.w.toLocaleString()} × ${result.h.toLocaleString()} px`;preview.style.maxWidth="100%";preview.style.maxHeight="540px";$("download").disabled=false;
 }
 function changed(){if(!img)return;drawPreview()}
 input.addEventListener("change",()=>load(input.files?.[0]));$("remove").addEventListener("click",resetFile);
 ["dragenter","dragover"].forEach(t=>drop.addEventListener(t,e=>{e.preventDefault();drop.classList.add("dragover")}));
 ["dragleave","drop"].forEach(t=>drop.addEventListener(t,e=>{e.preventDefault();drop.classList.remove("dragover")}));
 drop.addEventListener("drop",e=>load(e.dataTransfer?.files?.[0]));
 $("rotate-left").addEventListener("click",()=>{angle=((angle-90)%360+360)%360;$("angle").value=angle>180?angle-360:angle;$("angle-value").textContent=angle+"°";changed()});
 $("rotate-right").addEventListener("click",()=>{angle=(angle+90)%360;$("angle").value=angle>180?angle-360:angle;$("angle-value").textContent=angle+"°";changed()});
 $("flip-horizontal").addEventListener("click",()=>{flipX*=-1;changed()});$("flip-vertical").addEventListener("click",()=>{flipY*=-1;changed()});
 $("angle").addEventListener("input",()=>{angle=Number($("angle").value);$("angle-value").textContent=angle+"°";changed()});
 $("reset").addEventListener("click",()=>{angle=0;flipX=1;flipY=1;$("angle").value=0;$("angle-value").textContent="0°";changed()});
 $("format").addEventListener("change",()=>{$("quality-panel").classList.toggle("hidden",$("format").value==="image/png")});
 $("quality").addEventListener("input",()=>{$("quality-value").textContent=$("quality").value+"%"});
 $("download").addEventListener("click",()=>{
  if(!img||busy)return;busy=true;const b=$("download");b.disabled=true;b.textContent="Preparing download…";
  try{
   const out=document.createElement("canvas"),ctx=out.getContext("2d",{alpha:$("format").value!=="image/jpeg"});
   const size=transformedSize(img.naturalWidth,img.naturalHeight,angle),MAX_OUT=40000000;
   if(size.w*size.h>MAX_OUT||size.w>12000||size.h>12000)throw new Error("The transformed image is too large to export safely.");
   out.width=size.w;out.height=size.h;
   if($("format").value==="image/jpeg"){ctx.fillStyle="#fff";ctx.fillRect(0,0,out.width,out.height)}
   const r=angle*Math.PI/180;ctx.save();ctx.translate(out.width/2,out.height/2);ctx.rotate(r);ctx.scale(flipX,flipY);ctx.drawImage(img,-img.naturalWidth/2,-img.naturalHeight/2);ctx.restore();
   const mime=$("format").value,q=Number($("quality").value)/100;
   out.toBlob(blob=>{
    busy=false;b.disabled=false;b.textContent="Download edited image ↓";
    if(!blob){showError("Your browser could not export this image. Try another format.");return}
    const a=document.createElement("a"),url=URL.createObjectURL(blob),stem=file.name.replace(/\.[^.]+$/,"");a.href=url;a.download=`${stem}-edited.${mime==="image/jpeg"?"jpg":mime.split("/")[1]}`;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>revoke(url),1500);
   },mime,mime==="image/png"?undefined:q);
  }catch(e){busy=false;b.disabled=false;b.textContent="Download edited image ↓";showError(e.message||"Export failed.")}
 });
 $("quality-value").textContent=$("quality").value+"%";window.addEventListener("pagehide",()=>revoke(srcUrl));
})();