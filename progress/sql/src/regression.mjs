import {check,init,tasks} from './grade.js'
import {PGlite} from '@electric-sql/pglite'
import fs from 'node:fs'
const alt=fs.readFileSync('alternatives','utf8').trim().split('\n')
const db=new PGlite(),results=[]
async function test(n,label,q,ok){
 await db.exec('drop table if exists orders,clients;'+init)
 let msg=''
 try{msg=await check(db,n,q)}catch(e){await db.exec('rollback');msg=e.message;if(({syntax:'42601',unknown:'42703',readonly:'25006'})[label]!==e.code)throw e}
 results.push([n,label,ok===!msg])
 if(ok!==!msg)console.log(n,label,msg||'false pass')
}
for(let [i,[,,q]] of tasks.entries()){
 const n=i+1
 for(let [label,sql,ok] of [['reference',q,true],['alternative',alt[i],true],['comment','-- test\n'+q+';',true],['empty','select * from ('+q+') tmp where false',false],['column','select *,1 from ('+q+') tmp',false],['duplicate','('+q+') union all ('+q+')',false],['syntax','SELEC * FROM orders',false],['unknown','select unknown_field from clients',false],['readonly','delete from orders',false]])await test(n,label,sql,ok)
}
for(let [n,q] of [[12,'select id,litres from orders order by litres desc,id desc limit 2'],[20,'select id,litres from orders order by litres desc,id desc offset 1 limit 1'],[44,"select client_id,sum(litres) from orders where status='paid' group by 1 order by 2 desc limit 1"],[17,"select name from clients where name like '%а%'"],[13,"select id,litres from orders where litres>=400 order by litres desc,id"],[9,'select id from orders where litres<=450'],[8,'select id,litres from orders where litres>=400'],[14,"select id from orders where status='new' or litres<=250"],[48,'select client_id,sum(litres),rank() over(order by sum(litres) desc) from orders group by 1'],[50,tasks[49][2].replace('dense_rank','rank')]])await test(n,'edge '+q.slice(0,20),q,false)
console.log(results.length,results.filter(x=>x[2]).length)
if(results.length!==460 || results.some(r=>!r[2]))process.exitCode=1
await db.close()
