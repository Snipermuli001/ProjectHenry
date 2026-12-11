const json=(d,s=200)=>new Response(JSON.stringify(d),{status:s,headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store"}});
const TYPES={pdf:"application/pdf",doc:"application/msword",docx:"application/vnd.openxmlformats-officedocument.wordprocessingml.document",xls:"application/vnd.ms-excel",xlsx:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",ppt:"application/vnd.ms-powerpoint",pptx:"application/vnd.openxmlformats-officedocument.presentationml.presentation",odt:"application/vnd.oasis.opendocument.text",ods:"application/vnd.oasis.opendocument.spreadsheet",odp:"application/vnd.oasis.opendocument.presentation",rtf:"application/rtf",txt:"text/plain; charset=utf-8",csv:"text/csv; charset=utf-8",jpg:"image/jpeg",jpeg:"image/jpeg",png:"image/png",gif:"image/gif",webp:"image/webp",svg:"image/svg+xml",bmp:"image/bmp",tif:"image/tiff",tiff:"image/tiff"};
const safeName=value=>String(value||"revision-document").replaceAll("/","_").replaceAll("\\","_").replace(/[\r\n"]/g,"_").replace(/[^\x20-\x7E]/g,"_").slice(0,180);
export async function onRequestGet({request,env}){
 const db=env.REVISION_DB,bucket=env.REVISION_FILES;
 if(!db||!bucket)return json({error:"Configure REVISION_DB and REVISION_FILES bindings."},503);
 const id=new URL(request.url).searchParams.get("id")||"";
 if(!/^[A-Za-z0-9_-]{1,80}$/.test(id))return json({error:"Invalid document ID."},400);
 try{
  const d=await db.prepare("SELECT original_filename,r2_key,mime_type FROM documents WHERE id=?").bind(id).first();
  if(!d?.r2_key)return json({error:"Document not found."},404);
  const o=await bucket.get(d.r2_key);
  if(!o)return json({error:"Original file not found in storage."},404);
  const filename=safeName(d.original_filename),ext=(filename.split(".").pop()||"").toLowerCase();
  const h=new Headers();o.writeHttpMetadata(h);
  h.set("Content-Type",TYPES[ext]||d.mime_type||"application/octet-stream");
  h.set("Content-Disposition",'inline; filename="'+filename+'"');
  h.set("Cache-Control","public, max-age=300");h.set("X-Content-Type-Options","nosniff");
  return new Response(o.body,{headers:h});
 }catch{return json({error:"Unable to retrieve the original document."},500);}
}
export function onRequest(c){return c.request.method==="GET"?onRequestGet(c):json({error:"Method not allowed."},405);}
