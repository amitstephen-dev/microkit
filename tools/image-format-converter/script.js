(() => {
  const $=id=>document.getElementById(id);
  const input=$("file-input"),dropzone=$("dropzone"),workspace=$("workspace"),result=$("result"),error=$("error");
  const MAX_BYTES=25*1024*1024,MAX_PIXELS=40_000_000;
  let file=null,sourceUrl=null,outputUrl=null,outputBlob=null,image=null,busy=false,format="image/webp",outputName="converted-image.webp";
  const bytes=n=>n<1024?`${n} B`:n<1048576?`${(n/1024).toFixed(1)} KB`:`${(n/1048576).toFixed(2)} MB`;
  const label=m=>m==="image/png"?"PNG":m==="image/jpeg"?"JPG":"WebP";
  const ext=m=>m==="image/png"?"png":m==="image/jpeg"?"jpg":"webp";
  const revoke=u=>{if(u)URL.revokeObjectURL(u)};
  function showError(msg){error.textContent=msg;error.classList.remove("hidden")}
  function clearError(){error.textContent="";error.classList.add("hidden")}
  function clearResult(){result.classList.add("hidden");outputBlob=null;revoke(outputUrl);outputUrl=null}
  function updateFormat(){
    document.querySelectorAll("[data-format]").forEach(b=>b.classList.toggle("selected",b.dataset.format===format));
    $("quality-panel").classList.toggle("hidden",format==="image/png");
    $("transparency-note").classList.toggle("hidden",format!=="image/jpeg"||!file);
    $("converted-format").textContent=label(format);
    clearResult();
  }
  function reset(){
    if(busy)return;file=null;image=null;input.value="";workspace.classList.add("hidden");dropzone.classList.remove("hidden");
    clearResult();clearError();revoke(sourceUrl);sourceUrl=null;$("transparency-note").classList.add("hidden");
  }
  function loadFile(f){
    if(busy||!f)return;clearError();clearResult();
    if(!["image/jpeg","image/png","image/webp"].includes(f.type))return showError("Choose a PNG, JPG or WebP image.");
    if(!f.size)return showError("This file is empty. Choose another image.");
    if(f.size>MAX_BYTES)return showError("This tool supports images up to 25 MB.");
    revoke(sourceUrl);file=f;sourceUrl=URL.createObjectURL(f);
    const im=new Image();
    im.onload=()=>{
      if(file!==f)return;
      if(!im.naturalWidth||!im.naturalHeight||im.naturalWidth*im.naturalHeight>MAX_PIXELS){
        revoke(sourceUrl);sourceUrl=null;file=null;return showError("This image exceeds the 40-megapixel safety limit. Choose a smaller image.");
      }
      image=im;$("file-name").textContent=f.name;
      $("file-info").textContent=`${label(f.type)} · ${bytes(f.size)} · ${im.naturalWidth.toLocaleString()} × ${im.naturalHeight.toLocaleString()} px`;
      $("original-format").textContent=label(f.type);
      $("transparency-note").classList.toggle("hidden",format!=="image/jpeg");
      dropzone.classList.add("hidden");workspace.classList.remove("hidden");updateFormat();
    };
    im.onerror=()=>{revoke(sourceUrl);sourceUrl=null;file=null;showError("The image could not be opened. Try another file.")};
    im.src=sourceUrl;
  }
  input.addEventListener("change",()=>loadFile(input.files?.[0]));
  $("remove-file").addEventListener("click",reset);$("convert-another").addEventListener("click",reset);
  document.querySelectorAll("[data-format]").forEach(b=>b.addEventListener("click",()=>{format=b.dataset.format;updateFormat()}));
  $("quality").addEventListener("input",()=>{$("quality-value").textContent=`${$("quality").value}%`;clearResult()});
  ["dragenter","dragover"].forEach(t=>dropzone.addEventListener(t,e=>{e.preventDefault();dropzone.classList.add("dragover")}));
  ["dragleave","drop"].forEach(t=>dropzone.addEventListener(t,e=>{e.preventDefault();dropzone.classList.remove("dragover")}));
  dropzone.addEventListener("drop",e=>loadFile(e.dataTransfer?.files?.[0]));
  $("convert-button").addEventListener("click",async()=>{
    clearError();if(!file||!image)return showError("Choose an image first.");
    if(format===file.type){/* Still export a fresh file in the selected format. */}
    const button=$("convert-button");busy=true;button.disabled=true;button.textContent="Converting…";
    try{
      const canvas=document.createElement("canvas");canvas.width=image.naturalWidth;canvas.height=image.naturalHeight;
      const ctx=canvas.getContext("2d",{alpha:format!=="image/jpeg"});
      if(format==="image/jpeg"){ctx.fillStyle="#fff";ctx.fillRect(0,0,canvas.width,canvas.height)}
      ctx.drawImage(image,0,0);
      const quality=Number($("quality").value)/100;
      const blob=await new Promise(resolve=>canvas.toBlob(resolve,format,format==="image/png"?undefined:quality));
      if(!blob)throw new Error("Your browser could not export this format. Try another format.");
      outputBlob=blob;outputName=`${file.name.replace(/\\.[^.]+$/,"")}-converted.${ext(format)}`;
      revoke(outputUrl);outputUrl=URL.createObjectURL(blob);
      $("before-preview").src=sourceUrl;$("after-preview").src=outputUrl;
      $("original-size").textContent=bytes(file.size);$("converted-size").textContent=bytes(blob.size);
      const delta=((blob.size-file.size)/file.size)*100;
      $("size-change").textContent=delta<=0?`${Math.abs(delta).toFixed(1)}% smaller`:`${delta.toFixed(1)}% larger`;
      $("result-note").textContent=delta<=0?"The converted file is smaller than the original.":"The converted file is larger. Try another format or lower quality if reducing size is your goal.";
      $("converted-format").textContent=label(format);result.classList.remove("hidden");
    }catch(err){showError(err?.message||"Conversion failed. Try another image.")}
    finally{busy=false;button.disabled=false;button.innerHTML='Convert image <span>→</span>'}
  });
  $("download-button").addEventListener("click",()=>{
    if(!outputBlob)return;const url=URL.createObjectURL(outputBlob),a=document.createElement("a");
    a.href=url;a.download=outputName;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>revoke(url),1500);
  });
  window.addEventListener("pagehide",()=>{revoke(sourceUrl);revoke(outputUrl)});
  updateFormat();
})();