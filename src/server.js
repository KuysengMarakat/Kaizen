const page=/*HTML*/null
const json=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'private, no-store'}})
const validDate=d=>/^\d{4}-\d\d-\d\d$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().startsWith(d)
const obj=o=>o&&typeof o==='object'&&!Array.isArray(o)
const entries=(o,test)=>obj(o)&&Object.entries(o).every(([d,v])=>validDate(d)&&test(v))
const str=(s,n)=>typeof s==='string'&&s.length<=n
const num=(n,max)=>Number.isSafeInteger(n)&&n>=0&&n<=max
function valid(p){
 return obj(p)&&str(p.name,50)&&p.name.trim()&&Array.isArray(p.goals)&&p.goals.length<=500&&
 p.goals.every(g=>obj(g)&&num(g.id,Number.MAX_SAFE_INTEGER)&&str(g.name,80)&&str(g.u,24)&&num(g.t,99999)&&g.t>0&&['Code','Shield','Fitness','Journal','Language','Target'].includes(g.k)&&validDate(g.start)&&(!g.end||validDate(g.end)))&&
 entries(p.notes,v=>str(v,3000))&&entries(p.logs,row=>obj(row)&&Object.entries(row).every(([id,v])=>/^\d+$/.test(id)&&num(v,999999)))&&
 entries(p.skills||{},row=>obj(row)&&Object.entries(row).every(([id,v])=>/^\d+$/.test(id)&&num(v,100)))
}
export default {async fetch(req,env){
 const url=new URL(req.url)
 if(url.pathname==='/')return new Response(page,{headers:{'Content-Type':'text/html;charset=utf-8','Cache-Control':'no-cache'}})
 if(url.pathname!=='/api/profile')return json({},404)
 const owner=req.headers.get('oai-authenticated-user-id')
 if(!owner)return json({error:'Sign in required'},401)
 const db=env.DB
 if(req.method==='GET'){
 const row=await db.prepare('SELECT revision,payload FROM profiles WHERE owner=?').bind(owner).first()
 return json(row?{revision:row.revision,data:JSON.parse(row.payload)}:{revision:0,data:null})
 }
 if(req.method!=='PUT')return json({},405)
 if(req.headers.get('X-Kaizen')!=='1'||(req.headers.has('Origin')&&req.headers.get('Origin')!==url.origin))return json({},403)
 const body=await req.text()
 if(new TextEncoder().encode(body).length>1500000)return json({},413)
 let data,revision
 try{({data,revision}=JSON.parse(body))}catch{return json({},400)}
 if(!num(revision,Number.MAX_SAFE_INTEGER)||!valid(data))return json({},422)
 const payload=JSON.stringify(data)
 const result=revision===0?await db.prepare('INSERT OR IGNORE INTO profiles(owner,revision,payload) VALUES(?,1,?)').bind(owner,payload).run():
 await db.prepare('UPDATE profiles SET revision=revision+1,payload=? WHERE owner=? AND revision=?').bind(payload,owner,revision).run()
 return result.meta.changes?json({revision:revision+1}):json({error:'Newer version available'},409)
}}
