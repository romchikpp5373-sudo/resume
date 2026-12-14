import {oneDark} from '@codemirror/theme-one-dark'
import {EditorView,basicSetup} from 'codemirror'
import {sql,PostgreSQL} from '@codemirror/lang-sql'
import {syntaxTree} from '@codemirror/language'
import {indentWithTab} from '@codemirror/commands'
import {keymap} from '@codemirror/view'
import {startCompletion} from '@codemirror/autocomplete'
const get=id=>document.getElementById(id)
const schema={clients:['id','name'],orders:['id','client_id','litres','status']}
const out=get('output'),status=get('dbstate'),runs=[]
let worker,timer,ready=false,working=false,query='',last=''
const editor=new EditorView({parent:get('cm'),doc:get('answer').value,extensions:[oneDark,keymap.of([{key:'Mod-Enter',run:()=>{execute();return true}}]),basicSetup,sql({dialect:PostgreSQL,schema,upperCaseKeywords:true}),keymap.of([indentWithTab]),EditorView.updateListener.of(u=>{if(u.docChanged)get('answer').value=u.state.doc.toString()})]})
function reset(){
 clearTimeout(timer);worker?.terminate();working=false;ready=false;out.replaceChildren();status.textContent='Подключение к учебной базе…'
 worker=new Worker(new URL('./worker.js',import.meta.url),{type:'module'})
 worker.onerror=()=>status.textContent='Ошибка загрузки. Нажми «Сброс базы».'
 worker.onmessage=({data})=>{
 clearTimeout(timer);working=false
 if(data.ready){ready=true;status.textContent='PostgreSQL · база готова';return}
 out.replaceChildren()
 if(data.error){
 let before=query.slice(0,Number(data.position)-1).split('\n')
 status.textContent='Ошибка '+(data.position?'· строка '+before.length+', позиция '+(before.at(-1).length+1):'')
 let error=document.createElement('pre');error.textContent=data.error;out.append(error)
 }else{
 status.textContent='Готово · '+data.ms+' мс'
 for(let r of data.results){
 let label=document.createElement('small');label.textContent=r.fields.length?'Строк: '+r.total+(r.total>200?' · первые 200':''):'Изменено строк: '+(r.changed??0);out.append(label)
 if(!r.fields.length)continue
 let t=document.createElement('table')
 for(let [i,row] of [r.fields,...r.rows].entries()){
 let tr=t.insertRow()
 for(let x of row){let cell=document.createElement(i?'td':'th');cell.textContent=x===null?'NULL':typeof x==='object'?JSON.stringify(x):String(x);tr.append(cell)}
 }out.append(t)
 }}
 runs.unshift(query);runs.length=Math.min(30,runs.length)
 let h=get('runs');h.add(new Option((data.error?'Ошибка':'OK')+' · '+query.slice(0,60)),1);if(h.length>31)h.remove(31);h.selectedIndex=0
 }
 worker.postMessage(null)
}
function execute(script=false){
 if(!ready||working)return
 let state=editor.state,sel=state.selection.main
 let node=syntaxTree(state).topNode.firstChild,prev
 while(node&&node.to<sel.head){prev=node;node=node.nextSibling}
 node=node||prev
 query=(script?state.doc.toString():!sel.empty?state.sliceDoc(sel.from,sel.to):node?state.sliceDoc(node.from,node.to):'').trim()
 if(!query){status.textContent='Введи SQL-запрос';return}
 working=true;status.textContent='Выполнение…';worker.postMessage(query)
 timer=setTimeout(()=>{reset();out.textContent='Превышено 12 секунд. База восстановлена.'},12000)
}
function replace(text){editor.dispatch({changes:{from:0,to:editor.state.doc.length,insert:text}})}
get('execute').onclick=()=>execute()
get('script').onclick=()=>execute(true)
get('runs').onchange=e=>{if(e.target.selectedIndex)editor.dispatch(editor.state.replaceSelection(runs[e.target.selectedIndex-1]));e.target.selectedIndex=0;editor.focus()}
get('restore').onclick=()=>{if(confirm('Восстановить исходные таблицы? Изменения данных будут потеряны.'))reset()}
get('suggest').onclick=()=>{editor.focus();startCompletion(editor)}
get('example').onclick=()=>{editor.dispatch(editor.state.replaceSelection('SELECT * FROM clients;\n'));editor.focus()}
window.refreshSQL=()=>{let id=get('lessonList').value;if(last!==id||get('answer').value!==editor.state.doc.toString()){if(last!==id){runs.length=0;get('runs').length=1}last=id;replace(get('answer').value);out.replaceChildren()}editor.requestMeasure()}
reset()
