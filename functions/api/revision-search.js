const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store"}});
const fail=(message,status)=>json({error:message},status);
export async function onRequestGet({request,env}){
 const db=env.REVISION_DB;if(!db)return fail("REVISION_DB binding is not configured.",503);
 const url=new URL(request.url),action=url.searchParams.get("action")||"search";
 try{
  if(action==="courses"){const [rows,total]=await Promise.all([db.prepare("SELECT course_code,COUNT(DISTINCT document_id) AS documents FROM document_courses GROUP BY course_code ORDER BY course_code COLLATE NOCASE").all(),db.prepare("SELECT COUNT(*) AS total FROM documents").first()]);return json({courses:rows.results||[],totalDocuments:Number(total?.total||0)});}
  if(action==="documents"){
   const course=(url.searchParams.get("course")||"").trim().toUpperCase();
   const page=Math.max(1,parseInt(url.searchParams.get("page")||"1",10)||1),limit=Math.max(10,Math.min(100,parseInt(url.searchParams.get("limit")||"50",10)||50));
   const where=course?" WHERE dc.course_code=?":"";
   const join=course?" JOIN document_courses dc ON dc.document_id=d.id":"";
   const count=await db.prepare("SELECT COUNT(DISTINCT d.id) AS total FROM documents d"+join+where).bind(...(course?[course]:[])).first();
   const rows=await db.prepare("SELECT d.id,d.original_filename,COUNT(DISTINCT p.id) AS passages FROM documents d"+join+" LEFT JOIN passages p ON p.document_id=d.id"+where+" GROUP BY d.id,d.original_filename ORDER BY d.original_filename COLLATE NOCASE LIMIT ? OFFSET ?").bind(...(course?[course]:[]),limit,(page-1)*limit).all();
   return json({course:course||null,page,pageSize:limit,total:Number(count?.total||0),totalPages:Math.ceil(Number(count?.total||0)/limit),documents:rows.results||[]});
  }
  const q=(url.searchParams.get("q")||"").trim(),course=(url.searchParams.get("course")||"").trim().toUpperCase();
  const page=Math.max(1,parseInt(url.searchParams.get("page")||"1",10)||1),limit=Math.max(5,Math.min(30,parseInt(url.searchParams.get("limit")||"15",10)||15));
  if(q.length<2)return fail("Enter at least two characters to search.",400);if(q.length>160)return fail("Search query is too long.",400);
  const terms=q.replace(/["']/g," ").split(/\s+/).filter(Boolean).slice(0,12);if(!terms.length)return fail("Enter a valid search phrase.",400);
  const match=terms.map(t=>'"'+t+'"').join(" AND "),wc=course?" AND EXISTS (SELECT 1 FROM document_courses dc WHERE dc.document_id=p.document_id AND dc.course_code=?)":"",args=course?[match,course]:[match];
  const count=await db.prepare("SELECT COUNT(*) AS total FROM passages_fts JOIN passages p ON p.id=passages_fts.rowid WHERE passages_fts MATCH ?"+wc).bind(...args).first(),total=Number(count?.total||0);
  const rows=await db.prepare("SELECT p.id,p.document_id,p.passage_number,p.page_number,p.content,d.original_filename,d.course_code,d.course_codes_json FROM passages_fts JOIN passages p ON p.id=passages_fts.rowid LEFT JOIN documents d ON d.id=p.document_id WHERE passages_fts MATCH ?"+wc+" ORDER BY bm25(passages_fts),d.original_filename,p.passage_number LIMIT ? OFFSET ?").bind(...args,limit,(page-1)*limit).all();
  const results=(rows.results||[]).map(r=>{let codes=[];try{codes=JSON.parse(r.course_codes_json||"[]")}catch{}if(!codes.length&&r.course_code)codes=[r.course_code];return{id:r.id,documentId:r.document_id,passageNumber:r.passage_number,pageNumber:r.page_number,content:r.content,filename:r.original_filename||r.document_id,courses:codes}});
  return json({query:q,course:course||null,page,pageSize:limit,total,totalPages:Math.ceil(total/limit),results});
 }catch(e){return fail("Revision search failed: "+(e?.message||"database error"),500);}
}
export function onRequest(c){return c.request.method==="GET"?onRequestGet(c):fail("Method not allowed.",405);}
