const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store"}});
const SUPPORTED=new Set(["doc","docx","docm","dot","dotx","xls","xlsx","xlsm","ppt","pptx","pptm","pps","ppsx","odt","ods","odp","rtf","txt","csv","html","htm","jpg","jpeg","png","gif","bmp","tif","tiff","svg","webp","vsd","vsdx","pub","wpd","wps","xml","pdf"]);
const safeName=value=>String(value||"revision-document").replaceAll("/","_").replaceAll("\\","_").replace(/[\r\n"]/g,"_").replace(/[^\x20-\x7E]/g,"_").slice(0,180);
export async function onRequestGet({request,env}){
 const db=env.REVISION_DB,bucket=env.REVISION_FILES;
 if(!db||!bucket)return json({error:"Revision storage is not configured."},503);
 const id=new URL(request.url).searchParams.get("id")||"";
 if(!/^[A-Za-z0-9_-]{1,80}$/.test(id))return json({error:"Invalid document ID."},400);
 try{
  const d=await db.prepare("SELECT original_filename,r2_key,mime_type FROM documents WHERE id=?").bind(id).first();
  if(!d?.r2_key)return json({error:"Document not found."},404);
  const object=await bucket.get(d.r2_key);
  if(!object)return json({error:"Original file not found in storage."},404);
  const filename=safeName(d.original_filename),ext=(filename.split(".").pop()||"").toLowerCase();
  if(!SUPPORTED.has(ext))return json({error:"This file format is not supported by the document converter: ."+ext},415);
  if(ext==="pdf"){
   const headers=new Headers();object.writeHttpMetadata(headers);
   headers.set("Content-Type","application/pdf");headers.set("Content-Disposition",'inline; filename="'+filename+'"');
   headers.set("Cache-Control","private, max-age=300");headers.set("X-Content-Type-Options","nosniff");
   return new Response(object.body,{headers});
  }
  const base=String(env.GOTENBERG_URL||"").replace(/\\/+$/,"");
  if(!base)return json({error:"Document conversion is not configured yet. Set the GOTENBERG_URL Pages environment variable."},503);
  if(object.size>35*1024*1024)return json({error:"This document is larger than the current 35 MB conversion limit."},413);
  const bytes=await object.arrayBuffer();
  const form=new FormData();
  form.append("files",new Blob([bytes],{type:d.mime_type||"application/octet-stream"}),filename);
  form.append("locale","en-KE");
  const headers=new Headers();
  if(env.GOTENBERG_AUTH)headers.set("Authorization","Basic "+env.GOTENBERG_AUTH);
  const response=await fetch(base+"/forms/libreoffice/convert",{method:"POST",headers,body:form,signal:AbortSignal.timeout(120000)});
  if(!response.ok){
   const detail=(await response.text()).slice(0,500);
   return json({error:"The document conversion service returned HTTP "+response.status+".",detail},502);
  }
  const type=response.headers.get("Content-Type")||"";
  if(!type.toLowerCase().includes("application/pdf"))return json({error:"The conversion service did not return a PDF."},502);
  const pdfName=filename.replace(/\\.[^.]+$/,"")+".pdf";
  return new Response(response.body,{headers:{"Content-Type":"application/pdf",'Content-Disposition':'inline; filename="'+pdfName+'"',"Cache-Control":"private, max-age=300","X-Content-Type-Options":"nosniff"}});
 }catch(error){
  return json({error:error?.name==="TimeoutError"?"Document conversion timed out. Please try again.":"Unable to convert this document.",detail:String(error?.message||error).slice(0,250)},502);
 }
}
export function onRequest(context){return context.request.method==="GET"?onRequestGet(context):json({error:"Method not allowed."},405);}
