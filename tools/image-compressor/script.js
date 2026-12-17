(() => {
  const $ = id => document.getElementById(id);
  const input=$("file-input"),dropzone=$("dropzone"),editor=$("editor"),result=$("result"),errorBox=$("error"),preview=$("preview");
  let selectedFile=null,outputBlob=null,outputName="compressed-image.webp",originalUrl=null,outputUrl=null,isBusy=false;
  const formatBytes=n=>n<1024?`${n} B`:n<1048576?`${(n/1024).toFixed(1)} KB`:`${(n/1048576).toFixed(2)} MB`;
  const revoke=url=>{if(url)URL.revokeObjectURL(url)};
  function showError(msg){errorBox.textContent=msg;errorBox.classList.remove("hidden")}
  function clearError(){errorBox.textContent="";errorBox.classList.add("hidden")}
  function resetResult(){result.classList.add("hidden");outputBlob=null;revoke(outputUrl);outputUrl=null}
  function reset(){if(isBusy)return;selectedFile=null;input.value="";editor.classList.add("hidden");dropzone.classList.remove("hidden");resetResult();clearError();revoke(originalUrl);originalUrl=null;preview.removeAttribute("src")}
  function loadFile(file){
    if(isBusy)return;clearError();resetResult();if(!file)return;
    if(!["image/jpeg","image/png","image/webp"].includes(file.type))return showError("Please choose a JPG, PNG or WebP image.");
    if(!file.size)return showError("That file appears to be empty. Choose another image.");
    if(file.size>25*1024*1024)return showError("This tool supports images up to 25 MB.");
    revoke(originalUrl);selectedFile=file;originalUrl=URL.createObjectURL(file);
    const img=new Image();
    img.onload=()=>{if(selectedFile!==file)return;preview.src=originalUrl;$("file-name").textContent=file.name;$("file-details").textContent=`${formatBytes(file.size)} · ${img.naturalWidth.toLocaleString()} × ${img.naturalHeight.toLocaleString()} px`;dropzone.classList.add("hidden");editor.classList.remove("hidden")};
    img.onerror=()=>{revoke(originalUrl);originalUrl=null;selectedFile=null;showError("This image could not be opened. Try another JPG, PNG or WebP file.")};
    img.src=originalUrl;
  }
  input.addEventListener("change",()=>loadFile(input.files?.[0]));
  $("remove-file").addEventListener("click",reset);$("compress-another").addEventListener("click",reset);
  $("quality").addEventListener("input",e=>{$("quality-value").textContent=`${e.target.value}%`;resetResult()});
  $("format").addEventListener("change",resetResult);
  ["dragenter","dragover"].forEach(t=>dropzone.addEventListener(t,e=>{e.preventDefault();dropzone.classList.add("dragover")}));
  ["dragleave","drop"].forEach(t=>dropzone.addEventListener(t,e=>{e.preventDefault();dropzone.classList.remove("dragover")}));
  dropzone.addEventListener("drop",e=>loadFile(e.dataTransfer?.files?.[0]));
  $("compress-button").addEventListener("click",async()=>{
    clearError();if(!selectedFile||!originalUrl)return showError("Choose an image first.");
    const button=$("compress-button");isBusy=true;button.disabled=true;button.textContent="Compressing…";
    try{
      const img=new Image();img.src=originalUrl;await img.decode();
      const canvas=document.createElement("canvas");canvas.width=img.naturalWidth;canvas.height=img.naturalHeight;
      const mime=$("format").value,ctx=canvas.getContext("2d",{alpha:mime==="image/webp"});
      if(mime==="image/jpeg"){ctx.fillStyle="#fff";ctx.fillRect(0,0,canvas.width,canvas.height)}
      ctx.drawImage(img,0,0);
      const blob=await new Promise(resolve=>canvas.toBlob(resolve,mime,Number($("quality").value)/100));
      if(!blob)throw new Error("Your browser could not create this output. Try another format.");
      outputBlob=blob;outputName=`${selectedFile.name.replace(/\\.[^.]+$/,"")}-compressed.${mime==="image/webp"?"webp":"jpg"}`;
      $("original-size").textContent=formatBytes(selectedFile.size);$("compressed-size").textContent=formatBytes(blob.size);
      revoke(outputUrl);outputUrl=URL.createObjectURL(blob);$("before-preview").src=originalUrl;$("after-preview").src=outputUrl;
      const pct=(1-blob.size/selectedFile.size)*100,saving=$("saving");
      saving.textContent=pct>=0?`${pct.toFixed(1)}% smaller`:`${Math.abs(pct).toFixed(1)}% larger`;
      saving.classList.toggle("is-larger",pct<0);
      $("result-note").textContent=pct>=0?"Your output is smaller than the original.":"This export is larger than the original. Try a lower quality or WebP.";
      result.classList.remove("hidden");
    }catch(err){showError(err?.message||"Compression failed. Try another image.")}
    finally{isBusy=false;button.disabled=false;button.innerHTML='Compress image <span>→</span>'}
  });
  $("download-button").addEventListener("click",()=>{if(!outputBlob)return;const url=URL.createObjectURL(outputBlob),a=document.createElement("a");a.href=url;a.download=outputName;document.body.appendChild(a);a.click();a.remove();window.setTimeout(()=>revoke(url),1500)});
  window.addEventListener("pagehide",()=>{revoke(originalUrl);revoke(outputUrl)});
})();