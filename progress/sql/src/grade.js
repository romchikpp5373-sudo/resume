import {PGlite} from '@electric-sql/pglite'
import tasks from './tasks.json' with {type:'json'}
const init=`CREATE TABLE clients(id integer PRIMARY KEY,name text NOT NULL);
CREATE TABLE orders(id integer PRIMARY KEY,client_id integer REFERENCES clients(id),litres integer,status text);
INSERT INTO clients VALUES(1,'Маяк'),(2,'Волга'),(3,'Луч');
INSERT INTO orders VALUES(11,1,500,'paid'),(12,2,300,'new'),(13,1,200,'paid'),(14,2,400,'paid');`
const extra=`INSERT INTO clients VALUES(4,'Альфа'),(5,'Бор'),(6,'Мир');
INSERT INTO orders VALUES(15,4,400,'new'),(16,2,600,'paid'),(17,4,200,'new'),(18,1,500,'paid'),(19,5,300,'cancelled'),(20,2,100,'paid'),(21,5,650,'new'),(22,4,150,'new');
INSERT INTO clients VALUES(7,'Аист'),(8,'Кедр'),(9,'Порт'),(10,'Мост');
INSERT INTO orders VALUES(23,7,1500,'paid'),(24,8,1500,'paid'),(25,9,250,'paid'),(26,9,350,'paid'),(27,10,450,'cancelled');`
function canon(r,ordered){
 const a=r.rows.map(row=>JSON.stringify(row.map(x=>typeof x==='bigint'?Number(x):typeof x==='string'&&/^-?\d+(\.\d+)?$/.test(x)?Number(x):x)))
 return JSON.stringify(ordered?a:a.sort())
}
async function check(db,n,q){
 const ordered=[11,12,13,18,20,27,50].includes(n)
 for(let test=0;test<2;test++){
 if(test)await db.exec(extra)
 let opts={rowMode:'array'}
 let ref=await db.query(tasks[n-1][2],[],opts)
 await db.exec('BEGIN READ ONLY')
 let user=await db.query(q,[],opts)
 await db.exec('ROLLBACK')
 if(user.fields.length!==ref.fields.length)return 'Ожидается столбцов: '+ref.fields.length+'. Получено: '+user.fields.length+'.'
 if(canon(ref,ordered)!==canon(user,ordered))return test?'На исходных данных верно. На дополнительных строках результат отличается. Проверь условия и граничные значения.':user.rows.length!==ref.rows.length?'Ожидается строк: '+ref.rows.length+'. Получено: '+user.rows.length+'.':'Проверь значения и порядок столбцов'+(ordered?', а также сортировку.':'.')
 }
 return ''
}
export {check,init,tasks}
if(typeof self!=='undefined')self.onmessage=async({data:{n,q}})=>{
 try{
 const db=new PGlite()
 await db.exec(init)
 let msg=await check(db,n,q)
 postMessage(msg)
 }catch(e){postMessage([e.code,e.message].filter(Boolean).join(' · '))}
}
