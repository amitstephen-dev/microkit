(() => {
  const $=id=>document.getElementById(id);
  const input=$("file-input"),dropzone=$("dropzone"),editor=$("editor"),result=$("result"),error=$("error");
  const MAX_BYTES=25*1024*1024,MAX_PIXELS=40_000_000,MAX_SIDE=12000;
  let file=null,sourceUrl=null,outputUrl=null,outputBlob=null,sourceImage=null,locked=true,busy=false,ratio=1,outName="resized-image.png";
  let cropRect=null,cropDisplayScale=1,cropDragging=false,cropStart=null;
  const bytes=n=>n<1024?`${n} B`:n<1048576?`${(n/1024).toFixed(1)} KB`:`${(n/1048576).toFixed(2)} MB`;
  const revoke=u=>{if(u)URL.revokeObjectURL(u)};
  function showError(msg){error.textContent=msg;error.classList.remove("hidden")}
  function clearError(){error.textContent="";error.classList.add("hidden")}
  function clearResult(){result.classList.add("hidden");outputBlob=null;revoke(outputUrl);outputUrl=null}
  function reset(){if(busy)return;file=null;sourceImage=null;input.value="";editor.classList.add("hidden");dropzone.classList.remove("hidden");clearResult();clearError();revoke(sourceUrl);sourceUrl=null}
  function validDimension(v){return Number.isInteger(v)&&v>=1&&v<=MAX_SIDE}
  function dimensionsFromWidth(w){return Math.max(1,Math.round(w/ratio))}
  function dimensionsFromHeight(h){return Math.max(1,Math.round(h*ratio))}
  function updateHint(){const w=Number($("width").value),h=Number($("height").value);if(!validDimension(w)||!validDimension(h)){$("size-hint").textContent=`Enter whole-number dimensions from 1 to ${MAX_SIDE.toLocaleString()} px.`;return}const megapixels=(w*h/1e6).toFixed(1);$("size-hint").textContent=`Output: ${w.toLocaleString()} × ${h.toLocaleString()} px · ${megapixels} megapixels. Very large outputs may use more memory.`}
  function setDimensions(w,h){$("width").value=w;$("height").value=h;updateHint();clearResult()}
  function drawCropCanvas(){
    if(!sourceImage)return;
    const canvas=$("crop-canvas"),maxW=Math.min(660,canvas.parentElement.clientWidth||660);
    const scale=Math.min(1,maxW/sourceImage.naturalWidth,500/sourceImage.naturalHeight);
    cropDisplayScale=scale;
    canvas.width=Math.max(1,Math.round(sourceImage.naturalWidth*scale));
    canvas.height=Math.max(1,Math.round(sourceImage.naturalHeight*scale));
    const ctx=canvas.getContext("2d");
    ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.drawImage(sourceImage,0,0,canvas.width,canvas.height);
    if(cropRect){
      const x=cropRect.x*scale,y=cropRect.y*scale,w=cropRect.w*scale,h=cropRect.h*scale;
      ctx.fillStyle="rgba(17,24,39,.48)";
      ctx.fillRect(0,0,canvas.width,canvas.height);
      ctx.clearRect(x,y,w,h);
      ctx.drawImage(sourceImage,cropRect.x,cropRect.y,cropRect.w,cropRect.h,x,y,w,h);
      ctx.strokeStyle="#ffffff";ctx.lineWidth=2;ctx.setLineDash([6,4]);ctx.strokeRect(x,y,w,h);ctx.setLineDash([]);
      const handle=7;ctx.fillStyle="#fff";
      [[x,y],[x+w,y],[x,y+h],[x+w,y+h]].forEach(([hx,hy])=>ctx.fillRect(hx-handle/2,hy-handle/2,handle,handle));
    }else{
      ctx.strokeStyle="rgba(255,255,255,.9)";ctx.lineWidth=1;ctx.setLineDash([5,5]);ctx.strokeRect(1,1,canvas.width-2,canvas.height-2);ctx.setLineDash([]);
    }
  }
  function canvasPoint(event){
    const rect=$("crop-canvas").getBoundingClientRect();
    const scaleX=$("crop-canvas").width/rect.width,scaleY=$("crop-canvas").height/rect.height;
    return {x:(event.clientX-rect.left)*scaleX,y:(event.clientY-rect.top)*scaleY};
  }
  function setCropFromDisplay(a,b){
    const x=Math.max(0,Math.min(a.x,b.x)),y=Math.max(0,Math.min(a.y,b.y));
    const right=Math.min($("crop-canvas").width,Math.max(a.x,b.x)),bottom=Math.min($("crop-canvas").height,Math.max(a.y,b.y));
    const minPixels=8;
    if(right-x<minPixels||bottom-y<minPixels)return;
    const scale=cropDisplayScale;
    cropRect={x:Math.round(x/scale),y:Math.round(y/scale),w:Math.max(1,Math.round((right-x)/scale)),h:Math.max(1,Math.round((bottom-y)/scale))};
    cropRect.w=Math.min(cropRect.w,sourceImage.naturalWidth-cropRect.x);
    cropRect.h=Math.min(cropRect.h,sourceImage.naturalHeight-cropRect.y);
    locked=true;ratio=cropRect.w/cropRect.h;
    $("aspect-lock").classList.add("locked");$("aspect-lock").classList.remove("unlocked");
    $("aspect-lock").innerHTML="🔒 <span>Aspect ratio locked</span>";$("aspect-lock").setAttribute("aria-pressed","true");
    setDimensions(cropRect.w,cropRect.h);
    $("crop-status").textContent=`Crop area: ${cropRect.w.toLocaleString()} × ${cropRect.h.toLocaleString()} px`;
    $("clear-crop").disabled=false;drawCropCanvas();
  }
  function loadFile(f){
    if(busy||!f)return;clearError();clearResult();
    if(!["image/jpeg","image/png","image/webp"].includes(f.type))return showError("Choose a JPG, PNG or WebP image.");
    if(!f.size)return showError("This file is empty. Choose another image.");
    if(f.size>MAX_BYTES)return showError("This tool supports images up to 25 MB.");
    revoke(sourceUrl);file=f;sourceUrl=URL.createObjectURL(f);
    const im=new Image();
    im.onload=()=>{
      if(file!==f)return;
      const w=im.naturalWidth,h=im.naturalHeight;
      if(!w||!h||w*h>MAX_PIXELS){revoke(sourceUrl);sourceUrl=null;file=null;return showError("This image is larger than the 40-megapixel safety limit. Choose a smaller image.")}
      sourceImage=im;cropRect=null;ratio=w/h;locked=true;$("aspect-lock").classList.add("locked");$("aspect-lock").classList.remove("unlocked");$("aspect-lock").innerHTML="🔒 <span>Aspect ratio locked</span>";$("aspect-lock").setAttribute("aria-pressed","true");
      $("file-name").textContent=f.name;$("file-details").textContent=`${bytes(f.size)} · ${w.toLocaleString()} × ${h.toLocaleString()} px`;$("preview").src=sourceUrl;
      setDimensions(w,h);dropzone.classList.add("hidden");editor.classList.remove("hidden");$("crop-panel").classList.add("hidden");$("toggle-crop").setAttribute("aria-expanded","false");$("toggle-crop").textContent="✂ Crop image";$("crop-status").textContent="No crop selected — the full image will be used.";$("clear-crop").disabled=true;
    };
    im.onerror=()=>{revoke(sourceUrl);sourceUrl=null;file=null;showError("The image could not be opened. Try another file.")};
    im.src=sourceUrl;
  }
  input.addEventListener("change",()=>loadFile(input.files?.[0]));
  $("remove-file").addEventListener("click",reset);$("resize-another").addEventListener("click",reset);
  $("aspect-lock").addEventListener("click",()=>{
    locked=!locked;$("aspect-lock").classList.toggle("locked",locked);$("aspect-lock").classList.toggle("unlocked",!locked);
    $("aspect-lock").innerHTML=locked?"🔒 <span>Aspect ratio locked</span>":"🔓 <span>Aspect ratio unlocked</span>";$("aspect-lock").setAttribute("aria-pressed",String(locked));
  });
  $("width").addEventListener("input",()=>{const w=Number($("width").value);if(locked&&validDimension(w))$("height").value=dimensionsFromWidth(w);updateHint();clearResult()});
  $("height").addEventListener("input",()=>{const h=Number($("height").value);if(locked&&validDimension(h))$("width").value=dimensionsFromHeight(h);updateHint();clearResult()});
  document.querySelectorAll("[data-preset]").forEach(b=>b.addEventListener("click",()=>{if(sourceImage)setDimensions(sourceImage.naturalWidth,sourceImage.naturalHeight)}));
  document.querySelectorAll("[data-width]").forEach(b=>b.addEventListener("click",()=>{const w=Number(b.dataset.width),h=Number(b.dataset.height);locked=false;$("aspect-lock").classList.remove("locked");$("aspect-lock").classList.add("unlocked");$("aspect-lock").innerHTML="🔓 <span>Aspect ratio unlocked</span>";$("aspect-lock").setAttribute("aria-pressed","false");setDimensions(w,h)}));
  $("toggle-crop").addEventListener("click",()=>{
    const panel=$("crop-panel"),open=panel.classList.contains("hidden");
    panel.classList.toggle("hidden",!open);$("toggle-crop").setAttribute("aria-expanded",String(open));
    $("toggle-crop").textContent=open?"✂ Close cropper":"✂ Crop image";
    if(open)requestAnimationFrame(drawCropCanvas);
  });
  $("crop-canvas").addEventListener("pointerdown",e=>{
    if(!sourceImage)return;
    const point=canvasPoint(e);cropDragging=true;cropStart=point;$("crop-canvas").setPointerCapture(e.pointerId);
    cropRect=null;drawCropCanvas();
  });
  $("crop-canvas").addEventListener("pointermove",e=>{
    if(!cropDragging||!cropStart)return;
    const point=canvasPoint(e),canvas=$("crop-canvas"),ctx=canvas.getContext("2d");
    drawCropCanvas();const x=Math.min(cropStart.x,point.x),y=Math.min(cropStart.y,point.y),w=Math.abs(point.x-cropStart.x),h=Math.abs(point.y-cropStart.y);
    ctx.fillStyle="rgba(17,24,39,.45)";ctx.fillRect(0,0,canvas.width,canvas.height);ctx.clearRect(x,y,w,h);
    ctx.drawImage(sourceImage,Math.round(x/cropDisplayScale),Math.round(y/cropDisplayScale),Math.max(1,Math.round(w/cropDisplayScale)),Math.max(1,Math.round(h/cropDisplayScale)),x,y,w,h);
    ctx.strokeStyle="#fff";ctx.lineWidth=2;ctx.setLineDash([6,4]);ctx.strokeRect(x,y,w,h);ctx.setLineDash([]);
  });
  const finishCrop=e=>{
    if(!cropDragging)return;cropDragging=false;
    const point=canvasPoint(e);setCropFromDisplay(cropStart,point);cropStart=null;
  };
  $("crop-canvas").addEventListener("pointerup",finishCrop);
  $("crop-canvas").addEventListener("pointercancel",()=>{cropDragging=false;cropStart=null;drawCropCanvas()});
  $("clear-crop").addEventListener("click",()=>{
    cropRect=null;if(sourceImage){ratio=sourceImage.naturalWidth/sourceImage.naturalHeight;setDimensions(sourceImage.naturalWidth,sourceImage.naturalHeight)}
    $("crop-status").textContent="No crop selected — the full image will be used.";$("clear-crop").disabled=true;drawCropCanvas();
  });
  $("format").addEventListener("change",()=>{$("quality-wrap").classList.toggle("hidden",$("format").value==="image/png");clearResult()});
  $("quality").addEventListener("input",()=>{$("quality-value").textContent=`${$("quality").value}%`;clearResult()});
  ["dragenter","dragover"].forEach(t=>dropzone.addEventListener(t,e=>{e.preventDefault();dropzone.classList.add("dragover")}));
  ["dragleave","drop"].forEach(t=>dropzone.addEventListener(t,e=>{e.preventDefault();dropzone.classList.remove("dragover")}));
  dropzone.addEventListener("drop",e=>loadFile(e.dataTransfer?.files?.[0]));
  $("resize-button").addEventListener("click",async()=>{
    clearError();if(!file||!sourceImage)return showError("Choose an image first.");
    const w=Number($("width").value),h=Number($("height").value);
    if(!validDimension(w)||!validDimension(h))return showError(`Enter whole-number dimensions from 1 to ${MAX_SIDE.toLocaleString()} px.`);
    if(w*h>MAX_PIXELS)return showError("The requested output exceeds 40 megapixels. Choose smaller dimensions to protect browser memory.");
    const button=$("resize-button");busy=true;button.disabled=true;button.textContent="Resizing…";
    try{
      const canvas=document.createElement("canvas");canvas.width=w;canvas.height=h;
      const mime=$("format").value,ctx=canvas.getContext("2d",{alpha:mime!=="image/jpeg"});
      if(mime==="image/jpeg"){ctx.fillStyle="#fff";ctx.fillRect(0,0,w,h)}
      ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";
      if(cropRect)ctx.drawImage(sourceImage,cropRect.x,cropRect.y,cropRect.w,cropRect.h,0,0,w,h);
      else ctx.drawImage(sourceImage,0,0,w,h);
      const q=Number($("quality").value)/100;
      const blob=await new Promise(resolve=>canvas.toBlob(resolve,mime,mime==="image/png"?undefined:q));
      if(!blob)throw new Error("Your browser could not create the resized image. Try another output format.");
      outputBlob=blob;const ext=mime==="image/png"?"png":mime==="image/webp"?"webp":"jpg";
      outName=`${file.name.replace(/\\.[^.]+$/,"")}-${w}x${h}.${ext}`;
      const sourceW=cropRect?cropRect.w:sourceImage.naturalWidth,sourceH=cropRect?cropRect.h:sourceImage.naturalHeight;
      $("original-dimensions").textContent=`${sourceW.toLocaleString()} × ${sourceH.toLocaleString()}`;
      $("new-dimensions").textContent=`${w.toLocaleString()} × ${h.toLocaleString()}`;$("output-size").textContent=bytes(blob.size);
      revoke(outputUrl);outputUrl=URL.createObjectURL(blob);$("before-preview").src=sourceUrl;$("after-preview").src=outputUrl;result.classList.remove("hidden");
    }catch(err){showError(err?.message||"Resizing failed. Try another image or smaller dimensions.")}
    finally{busy=false;button.disabled=false;button.innerHTML='Resize image <span>→</span>'}
  });
  $("download-button").addEventListener("click",()=>{if(!outputBlob)return;const url=URL.createObjectURL(outputBlob),a=document.createElement("a");a.href=url;a.download=outName;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>revoke(url),1500)});
  window.addEventListener("pagehide",()=>{revoke(sourceUrl);revoke(outputUrl)});
})();