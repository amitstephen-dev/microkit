(() => {
 const $=id=>document.getElementById(id), sourceInput=$("source-file"), drop=$("dropzone"), workspace=$("workspace"), canvas=$("preview"),ctx=canvas.getContext("2d");
 const MAX=25*1024*1024,MAX_PIXELS=40000000;let sourceFile=null,sourceImg=null,sourceUrl=null,logoImg=null,logoUrl=null,mode="text",busy=false;
 const revoke=u=>{if(u)URL.revokeObjectURL(u)},bytes=n=>n<1048576?`${(n/1024).toFixed(1)} KB`:`${(n/1048576).toFixed(2)} MB`;
 function error(msg){$("error").textContent=msg;$("error").classList.remove("hidden")}
 function clearError(){$("error").classList.add("hidden");$("error").textContent=""}
 function reset(){if(busy)return;sourceFile=null;sourceImg=null;revoke(sourceUrl);sourceUrl=null;sourceInput.value="";workspace.classList.add("hidden");drop.classList.remove("hidden");$("download").disabled=true;clearError()}
 function loadSource(file){
  if(!file)return;clearError();
  if(!["image/png","image/jpeg","image/webp"].includes(file.type))return error("Choose a PNG, JPG or WebP image.");
  if(!file.size||file.size>MAX)return error("Choose a non-empty image up to 25 MB.");
  revoke(sourceUrl);sourceFile=file;sourceUrl=URL.createObjectURL(file);
  const img=new Image();img.onload=()=>{if(sourceFile!==file)return;if(img.naturalWidth*img.naturalHeight>MAX_PIXELS){reset();return error("This image exceeds the 40-megapixel safety limit.")}sourceImg=img;$("file-name").textContent=file.name;$("file-info").textContent=`${file.type.split("/")[1].toUpperCase()} · ${bytes(file.size)} · ${img.naturalWidth} × ${img.naturalHeight} px`;drop.classList.add("hidden");workspace.classList.remove("hidden");draw()};
  img.onerror=()=>{reset();error("The selected image could not be opened.")};img.src=sourceUrl;
 }
 function fitCanvas(){
  const maxSide=3000,scale=Math.min(1,maxSide/Math.max(sourceImg.naturalWidth,sourceImg.naturalHeight));
  canvas.width=Math.max(1,Math.round(sourceImg.naturalWidth*scale));canvas.height=Math.max(1,Math.round(sourceImg.naturalHeight*scale));
 }
 function watermarkPositions(w,h,ww,wh,margin,position){
  const pad=Math.min(w,h)*margin, left=pad,top=pad,right=w-pad-ww,bottom=h-pad-wh;
  if(position==="tile"){const arr=[];const sx=Math.max(ww*1.8,ww+40),sy=Math.max(wh*2.4,wh+40);for(let y=top;y+wh<=h-pad;y+=sy)for(let x=left;x+ww<=w-pad;x+=sx)arr.push([x,y]);return arr}
  const x=position.includes("left")?left:position.includes("right")?right:(w-ww)/2;
  const y=position.includes("top")?top:position.includes("bottom")?bottom:(h-wh)/2;
  return [[x,y]];
 }
 function draw(){
  if(!sourceImg)return;fitCanvas();ctx.clearRect(0,0,canvas.width,canvas.height);ctx.drawImage(sourceImg,0,0,canvas.width,canvas.height);
  const opacity=Number($("opacity").value)/100,margin=Number($("margin").value)/100,pos=$("position").value;
  ctx.save();ctx.globalAlpha=opacity;
  if(mode==="text"){
   const text=$("watermark-text").value.trim();if(!text){ctx.restore();$("download").disabled=true;return}
   const px=Math.max(8,Number($("font-size").value)||42)*canvas.width/sourceImg.naturalWidth;
   const style=$("text-style").value,family=$("font-family").value;
   ctx.font=`${style} ${px}px ${family}`;ctx.textBaseline="top";
   const tw=ctx.measureText(text).width,th=px*1.25,positions=watermarkPositions(canvas.width,canvas.height,tw,th,margin,pos);
   ctx.fillStyle=$("text-color").value;
   positions.forEach(([x,y])=>ctx.fillText(text,x,y));
  }else if(logoImg){
   const targetW=canvas.width*Number($("logo-size").value)/100,scale=targetW/logoImg.naturalWidth,targetH=logoImg.naturalHeight*scale;
   const positions=watermarkPositions(canvas.width,canvas.height,targetW,targetH,margin,pos);
   positions.forEach(([x,y])=>ctx.drawImage(logoImg,x,y,targetW,targetH));
  }
  ctx.restore();$("download").disabled=mode==="image"&&!logoImg;
 }
 function setMode(next){mode=next;document.querySelectorAll("[data-mode]").forEach(b=>b.classList.toggle("active",b.dataset.mode===mode));$("text-controls").classList.toggle("hidden",mode!=="text");$("image-controls").classList.toggle("hidden",mode!=="image");draw()}
 sourceInput.addEventListener("change",()=>loadSource(sourceInput.files?.[0]));
 $("remove").addEventListener("click",reset);
 ["dragenter","dragover"].forEach(t=>drop.addEventListener(t,e=>{e.preventDefault();drop.classList.add("dragover")}));
 ["dragleave","drop"].forEach(t=>drop.addEventListener(t,e=>{e.preventDefault();drop.classList.remove("dragover")}));
 drop.addEventListener("drop",e=>loadSource(e.dataTransfer?.files?.[0]));
 document.querySelectorAll("[data-mode]").forEach(b=>b.addEventListener("click",()=>setMode(b.dataset.mode)));
 ["watermark-text","font-family","font-size","text-color","text-style","position","opacity","margin","logo-size"].forEach(id=>$(id).addEventListener("input",()=>{if(id==="opacity")$("opacity-value").textContent=$("opacity").value+"%";if(id==="margin")$("margin-value").textContent=$("margin").value+"%";if(id==="logo-size")$("logo-size-value").textContent=$("logo-size").value+"% of image width";draw()}));
 $("position").addEventListener("change",draw);
 $("logo-file").addEventListener("change",()=>{
  const f=$("logo-file").files?.[0];if(!f)return;if(!["image/png","image/jpeg","image/webp"].includes(f.type)){error("Choose a PNG, JPG or WebP logo.");return}
  if(f.size>8*1024*1024){error("Logo files must be 8 MB or smaller.");return}
  const u=URL.createObjectURL(f),img=new Image();img.onload=()=>{revoke(logoUrl);logoUrl=u;logoImg=img;clearError();draw()};img.onerror=()=>{revoke(u);error("The logo could not be opened.")};img.src=u;
 });
 $("output-format").addEventListener("change",()=>{$("quality-control").classList.toggle("hidden",$("output-format").value==="image/png")});
 $("quality").addEventListener("input",()=>$("quality-value").textContent=$("quality").value+"%");
 $("download").addEventListener("click",()=>{
  if(!sourceImg||busy)return;busy=true;const btn=$("download");btn.disabled=true;btn.textContent="Preparing download…";
  try{
   const out=document.createElement("canvas");out.width=sourceImg.naturalWidth;out.height=sourceImg.naturalHeight;const c=out.getContext("2d",{alpha:$("output-format").value!=="image/jpeg"});
   if($("output-format").value==="image/jpeg"){c.fillStyle="#fff";c.fillRect(0,0,out.width,out.height)}
   c.drawImage(sourceImg,0,0);
   const scale=out.width/canvas.width;c.save();c.globalAlpha=Number($("opacity").value)/100;
   const pos=$("position").value,margin=Number($("margin").value)/100;
   if(mode==="text"){
    const text=$("watermark-text").value.trim();if(!text)throw new Error("Enter watermark text first.");
    const px=Math.max(8,Number($("font-size").value)||42);c.font=`${$("text-style").value} ${px}px ${$("font-family").value}`;c.textBaseline="top";c.fillStyle=$("text-color").value;
    const tw=c.measureText(text).width,th=px*1.25;watermarkPositions(out.width,out.height,tw,th,margin,pos).forEach(([x,y])=>c.fillText(text,x,y));
   }else{
    if(!logoImg)throw new Error("Choose a logo image first.");
    const ww=out.width*Number($("logo-size").value)/100,hh=logoImg.naturalHeight*(ww/logoImg.naturalWidth);
    watermarkPositions(out.width,out.height,ww,hh,margin,pos).forEach(([x,y])=>c.drawImage(logoImg,x,y,ww,hh));
   }
   c.restore();const mime=$("output-format").value,q=Number($("quality").value)/100;
   out.toBlob(blob=>{busy=false;btn.textContent="Download watermarked image ↓";btn.disabled=false;if(!blob){error("Could not export this image in that format.");return}
    const a=document.createElement("a"),url=URL.createObjectURL(blob),stem=sourceFile.name.replace(/\.[^.]+$/,"");a.href=url;a.download=`${stem}-watermarked.${mime==="image/jpeg"?"jpg":mime.split("/")[1]}`;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>revoke(url),1500);
   },mime,mime==="image/png"?undefined:q);
  }catch(e){busy=false;btn.textContent="Download watermarked image ↓";btn.disabled=false;error(e.message||"Export failed.")}
 });
 $("opacity-value").textContent=$("opacity").value+"%";$("margin-value").textContent=$("margin").value+"%";
 window.addEventListener("pagehide",()=>{revoke(sourceUrl);revoke(logoUrl)});
})();