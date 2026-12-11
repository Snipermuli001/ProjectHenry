const json=(d,s=200)=>new Response(JSON.stringify(d),{status:s,headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store"}});
export async function onRequestGet({request,env}){
 const db=env.REVISION_DB,bucket=env.REVISION_FILES;if(!db||!bucket)return json({error:"Configure REVISION_DB and REVISION_FILES bindings."},503);
 const id=new URL(request.url).searchParams.get("id")||"";if(!/^[A-Za-z0-9_-]{1,80}$/.test(id))return json({error:"Invalid document ID."},400);
 try{const d=await db.prepare("SELECT original_filename,r2_key,mime_type FROM documents WHERE id=?").bind(id).first();if(!d?.r2_key)return json({error:"Document not found."},404);
 const o=await bucket.get(d.r2_key);if(!o)return json({error:"Original file not found in storage."},404);
 const h=new Headers();o.writeHttpMetadata(h);h.set("Content-Type",d.mime_type||h.get("Content-Type")||"application/octet-stream");h.set("Content-Disposition",'inline; filename="'+String(d.original_filename||"revision-document").replace(/[\r\n"]/g,"_").replace(/[^\x20-\x7E]/g,"_")+'"');h.set("Cache-Control","private, max-age=300");return new Response(o.body,{headers:h});
 }catch{return json({error:"Unable to retrieve the original document."},500);}
}
export function onRequest(c){return c.request.method==="GET"?onRequestGet(c):json({error:"Method not allowed."},405);}
