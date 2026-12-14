import {PGlite} from '@electric-sql/pglite'
let db
onmessage=async({data})=>{
 try{
 if(!db){
 db=new PGlite()
 await db.exec(`CREATE TABLE clients(id integer PRIMARY KEY,name text NOT NULL);
CREATE TABLE orders(id integer PRIMARY KEY,client_id integer REFERENCES clients(id),litres integer,status text);
INSERT INTO clients VALUES(1,'Маяк'),(2,'Волга'),(3,'Луч');
INSERT INTO orders VALUES(11,1,500,'paid'),(12,2,300,'new'),(13,1,200,'paid'),(14,2,400,'paid');`)
 postMessage({ready:true});return
 }
 let start=performance.now()
 let results=await db.exec(data,{rowMode:'array'})
 postMessage({ms:Math.round(performance.now()-start),results:results.slice(-10).map(r=>({fields:r.fields.map(f=>f.name),rows:r.rows.slice(0,200),total:r.rows.length,changed:r.affectedRows}))})
 }catch(e){postMessage({error:[e.code,e.message,e.detail,e.hint].filter(Boolean).join(' · '),position:e.position})}
}
