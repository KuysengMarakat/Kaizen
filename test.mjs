import test from 'node:test'
import assert from 'node:assert/strict'
import {database} from './preview.mjs'
const {default:app}=await import('./dist/server/index.js')
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
const env={DB:database()}
const data={name:"Marakat",goals:[{id:0,name:"Python",u:"min",t:60,k:"Code",start:"2026-01-01"}],logs:{"2026-01-02":{0:30}},notes:{"2026-01-02":"First day"},skills:{"2026-01-02":{0:70}}}
async function call(owner,revision,profile=data){
 const headers={'X-Kaizen':'1','oai-authenticated-user-id':owner}
 return app.fetch(new Request('https://example.org/api/profile',{headers,method:revision===undefined?'GET':'PUT',body:revision===undefined?undefined:JSON.stringify({data:profile,revision})}),env)
}
test('authentication and account isolation',async()=>{
 assert.equal((await call('')).status,401)
 assert.equal((await call('A',0)).status,200)
 assert.deepEqual((await (await call('A')).json()).data,data)
 assert.equal((await (await call('B')).json()).data,null)
})
test('stale concurrent writes rejected',async()=>{
 const results=await Promise.all([call('A',1),call('A',1)])
 assert.deepEqual(results.map(r=>r.status).sort(),[200,409])
 assert.equal((await call('A',0)).status,409)
})
test('reject invalid score and goal',async()=>{
 assert.equal((await call('B',0,{...data,skills:{'2026-01-01':{0:101}}})).status,422)
 assert.equal((await call('B',0,{...data,goals:[{...data.goals[0],t:0}]})).status,422)
})
const script=readFileSync('src/index.html','utf8').split('<script>')[1].split('</script>')[0].split('\nstart()')[0]
function ui(code){return vm.runInNewContext(script+'\n'+code,{setInterval(){},document:{querySelector:()=>({})},window:{addEventListener(){}},assert})}
test('partial progress, historical scores, views and forecasts',()=>{
 ui(`db=seed();db.skills={};assert.equal(score(day),85);assert.equal(done(day),3);assert.match(progress(),/Daily history/);assert.match(stats(),/Achievements/);assert.match(coach(),/Programming/);let h=Array.from({length:20},(_,i)=>({d:shift(day,i-19),p:1,met:true}));assert.ok(predict(h)>.7);assert.ok(predict(h.map(x=>({...x,p:0,met:false})))<.3);db=clean();assert.equal(score(day),0);assert.equal(goals(day).length,5);assert.equal(goals(shift(day,-1)).length,0)`)
})
