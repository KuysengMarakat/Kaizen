import './build.mjs'
const {default:app}=await import('./dist/server/index.js')
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import {createServer} from 'node:http'
export function database(file=':memory:'){
const conn=new DatabaseSync(file)
conn.exec(readFileSync('drizzle/0000_profiles.sql','utf8').replace('CREATE TABLE profiles','CREATE TABLE IF NOT EXISTS profiles'))
return {prepare(sql){const stmt=conn.prepare(sql);return {bind(...a){return {first:()=>stmt.get(...a),run:()=>({meta:stmt.run(...a)})}}}}}
}
if(import.meta.main){
process.umask(0o077)
const DB=database('kaizen.sqlite')
createServer(async (req,res)=>{
let body='';for await(const b of req)body+=b
const url='http://'+req.headers.host+req.url
const headers={...req.headers,'oai-authenticated-user-id':'local-test'}
if(!/^127[.]0[.]0[.]1(:[0-9]+)?$/i.test(req.headers.host)){res.writeHead(403);res.end();return}
const result=await app.fetch(new Request(url,{headers,method:req.method,body:body||undefined}),{DB})
res.writeHead(result.status,Object.fromEntries(result.headers));res.end(await result.text())
}).listen(Number(process.argv.includes('--port')?process.argv[process.argv.indexOf('--port')+1]:process.env.PORT||4173), '127.0.0.1',function(){console.log('Open http://127.0.0.1:'+this.address().port)})
}
