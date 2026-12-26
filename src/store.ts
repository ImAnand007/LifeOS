import {validate as legacy, validDate, localDate, shiftDate, weekDates} from './model.js';
export {localDate, shiftDate, weekDates, validDate};
export type Task={id:string;title:string;date:string;done:boolean;priority:'low'|'normal'|'high';minutes:number;actual:number;time:string;project:string;recurrence:'none'|'daily'|'weekly';series:string};
export type Project={id:string;title:string;detail:string;date:string;color:string;status:'active'|'paused'|'done'};
export type Habit={id:string;title:string;detail:string;days:string[]};
export type Note={id:string;title:string;body:string;tags:string;date:string};
export type Transaction={id:string;title:string;date:string;amount:number;category:string;type:'income'|'expense'};
export type Goal={id:string;title:string;detail:string;date:string;target:number;current:number;unit:string};
export type Grocery={id:string;title:string;quantity:string;category:string;done:boolean};
export type Workout={id:string;title:string;date:string;minutes:number;detail:string};
export type Vision={id:string;title:string;detail:string;color:string;image:string};
export type Day={date:string;water:number;sleep:number;mood:number;energy:number;reflection:string};
export type Event={id:string;title:string;date:string;time:string;minutes:number;repeat:'none'|'daily'|'weekly';until:string};
export type Move={id:string;from:string;to:string;fromTime:string;toTime:string;title:string};
export type Branch={id:string;title:string;created:string;moves:Move[]};
export type Checkpoint={id:string;title:string;created:string;moves:Move[];undone:boolean};
export type Routine={id:string;kind:'must'|'good'|'avoid';title:string;time:string;minutes:number;days:string[]};
export type Walk={id:string;date:string;steps:number;meters:number;source:'manual'|'device'};
export type Profile={age:number;work:string;now:string[];want:string[];span:'days'|'month'|'year'|'years';wake:string};
export const noProfile=():Profile=>({age:0,work:'',now:[],want:[],span:'month',wake:'07:00'});
export type Data={version:2;revision:number;tasks:Task[];projects:Project[];habits:Habit[];notes:Note[];transactions:Transaction[];goals:Goal[];groceries:Grocery[];workouts:Workout[];visions:Vision[];days:Day[];events:Event[];branches:Branch[];history:Checkpoint[];routine:Routine[];profile:Profile;walks:Walk[];settings:{stepGoal:number;name:string;capacity:number;budget:number;currency:string;waterGoal:number;onboarded:boolean}};
export type Collection='tasks'|'projects'|'habits'|'notes'|'transactions'|'goals'|'groceries'|'workouts'|'visions'|'events';
export const KEY='lifeos.workspace.v2', LEGACY_KEY='lifeos.prototype.v1', BACKUP_KEY=KEY+'.previous';
export const uid=()=>globalThis.crypto.randomUUID();
export const fresh=():Data=>({version:2,revision:0,tasks:[],projects:[],habits:[],notes:[],transactions:[],goals:[],groceries:[],workouts:[],visions:[],days:[],events:[],branches:[],history:[],routine:[],profile:noProfile(),walks:[],settings:{stepGoal:8000,name:'',capacity:360,budget:0,currency:'INR',waterGoal:8,onboarded:false}});
const obj=(v:unknown):Record<string,any>=>{if(!v||typeof v!=='object'||Array.isArray(v))throw Error('Invalid record in backup');return v as Record<string,any>};
const str=(v:unknown,max=300,required=false)=>{if(typeof v!=='string'||v.length>max||(required&&!v.trim()))throw Error('Invalid text in backup');return v;};
const num=(v:unknown,min=0,max=1000000000)=>{if(typeof v!=='number'||!Number.isFinite(v)||v<min||v>max)throw Error('Invalid number in backup');return v;};
const integer=(v:unknown,min=0,max=1000000000)=>{const n=num(v,min,max);if(!Number.isInteger(n))throw Error('Expected a whole number');return n;};
const bool=(v:unknown)=>{if(typeof v!=='boolean')throw Error('Invalid checkbox in backup');return v;};
const date=(v:unknown,optional=false)=>{if(optional&&v==='')return '';if(!validDate(v))throw Error('Invalid calendar date');return v;};
const choice=<T extends string>(v:unknown,options:readonly T[]):T=>{if(!options.includes(v as T))throw Error('Invalid option in backup');return v as T};
const time=(v:unknown)=>{const s=str(v,5);if(s&&!/^([01]\d|2[0-3]):[0-5]\d$/.test(s))throw Error('Invalid time');return s;};
const color=(v:unknown)=>choice(v,['cyan','violet','amber','rose','green'] as const);
function rows<T>(v:unknown,fn:(v:Record<string,any>)=>T,max=10000):T[]{if(!Array.isArray(v)||v.length>max)throw Error('Invalid or oversized collection');const seen=new Set<string>();return v.map(x=>{const o=obj(x);const id=str(o.id,150,true);if(seen.has(id))throw Error('Duplicate record ID');seen.add(id);return fn(o);});}
function moves(v:unknown):Move[]{return rows(v,o=>{const m={id:str(o.id,150,true),from:date(o.from),to:date(o.to),fromTime:time(o.fromTime),toTime:time(o.toTime),title:str(o.title,300,true)};if(m.from===m.to&&m.fromTime===m.toTime)throw Error('Timeline has an unchanged task');return m;});}
const words=(v:unknown)=>{if(!Array.isArray(v)||v.length>20)throw Error('Invalid list in backup');return [...new Set(v.map(x=>str(x,100,true)))];};
function profile(v:unknown):Profile{const p=obj(v),wake=time(p.wake);if(!wake)throw Error('Invalid wake-up time');return {age:integer(p.age,0,120),work:str(p.work,100),now:words(p.now),want:words(p.want),span:choice(p.span,['days','month','year','years']),wake};}
export function validate(value:unknown):Data {
 const o=obj(value);if(o.version===1)return migrate(legacy(o));if(o.version!==2)throw Error('This backup version is not supported');
 const s=obj(o.settings);const x:Data={version:2,revision:integer(o.revision),
 tasks:rows(o.tasks,t=>({id:str(t.id,150,true),title:str(t.title,300,true),date:date(t.date),done:bool(t.done),priority:choice(t.priority,['low','normal','high']),minutes:integer(t.minutes,1,1440),actual:integer(t.actual,0,10080),time:time(t.time),project:str(t.project,150),recurrence:choice(t.recurrence,['none','daily','weekly']),series:str(t.series,150)})),
 projects:rows(o.projects,t=>({id:str(t.id,150,true),title:str(t.title,300,true),detail:str(t.detail,5000),date:date(t.date,true),color:color(t.color),status:choice(t.status,['active','paused','done'])})),
 habits:rows(o.habits,t=>{if(!Array.isArray(t.days)||t.days.length>10000)throw Error('Invalid habit history');return {id:str(t.id,150,true),title:str(t.title,300,true),detail:str(t.detail,5000),days:[...new Set(t.days.map(d=>date(d)))]};}),
 notes:rows(o.notes,t=>({id:str(t.id,150,true),title:str(t.title,300,true),body:str(t.body,100000),tags:str(t.tags,500),date:date(t.date)}),1000),
 transactions:rows(o.transactions,t=>({id:str(t.id,150,true),title:str(t.title,300,true),date:date(t.date),amount:integer(t.amount,1,100000000000),category:str(t.category,100,true),type:choice(t.type,['income','expense'])})),
 goals:rows(o.goals,t=>({id:str(t.id,150,true),title:str(t.title,300,true),detail:str(t.detail,5000),date:date(t.date,true),target:num(t.target,1,100000000),current:num(t.current),unit:str(t.unit,50,true)})),
 groceries:rows(o.groceries,t=>({id:str(t.id,150,true),title:str(t.title,300,true),quantity:str(t.quantity,100,true),category:str(t.category,100,true),done:bool(t.done)})),
 workouts:rows(o.workouts,t=>({id:str(t.id,150,true),title:str(t.title,300,true),date:date(t.date),minutes:integer(t.minutes,1,1440),detail:str(t.detail,5000)})),
 visions:rows(o.visions,t=>{const image=str(t.image,700000);if(image&&!/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(image))throw Error('Vision images must be local PNG, JPEG or WebP data');return {id:str(t.id,150,true),title:str(t.title,300,true),detail:str(t.detail,5000),color:color(t.color),image};},30),
 events:rows(o.events,t=>{const e={id:str(t.id,150,true),title:str(t.title,300,true),date:date(t.date),time:time(t.time),minutes:integer(t.minutes,1,1440),repeat:choice(t.repeat,['none','daily','weekly']),until:date(t.until,true)};if(!e.time||e.until&&e.until<e.date)throw Error('Invalid event schedule');return e;}),
 branches:rows(o.branches,t=>({id:str(t.id,150,true),title:str(t.title,300,true),created:str(t.created,50,true),moves:moves(t.moves)}),40),
 history:rows(o.history,t=>({id:str(t.id,150,true),title:str(t.title,300,true),created:str(t.created,50,true),moves:moves(t.moves),undone:bool(t.undone)}),100),
 // Added in v0.11. Older saves and backups do not have them.
 routine:o.routine===undefined?[]:rows(o.routine,t=>{if(!Array.isArray(t.days)||t.days.length>10000)throw Error('Invalid routine history');return {id:str(t.id,150,true),kind:choice(t.kind,['must','good','avoid']),title:str(t.title,300,true),time:time(t.time),minutes:integer(t.minutes,0,1440),days:[...new Set(t.days.map(d=>date(d)))]};},60),
 profile:o.profile===undefined?noProfile():profile(o.profile),
 // Added in v0.12.
 walks:o.walks===undefined?[]:rows(o.walks,t=>({id:str(t.id,150,true),date:date(t.date),steps:integer(t.steps,0,1000000),meters:integer(t.meters,0,1000000),source:choice(t.source,['manual','device'])})),
 days:[],settings:{stepGoal:s.stepGoal===undefined?8000:integer(s.stepGoal,100,100000),name:str(s.name,80),capacity:integer(s.capacity,30,1440),budget:integer(s.budget,0,100000000000),currency:choice(s.currency,['INR','USD','EUR','GBP']),waterGoal:integer(s.waterGoal,1,30),onboarded:bool(s.onboarded)}};
 if(!Array.isArray(o.days)||o.days.length>10000)throw Error('Invalid daily log');const seen=new Set();x.days=o.days.map((v:unknown)=>{const d=obj(v),ds=date(d.date);if(seen.has(ds))throw Error('Duplicate daily log');seen.add(ds);return {date:ds,water:integer(d.water,0,50),sleep:num(d.sleep,0,24),mood:integer(d.mood,0,5),energy:integer(d.energy,0,5),reflection:str(d.reflection,10000)};});
 const projectIds=new Set(x.projects.map(p=>p.id));if(x.tasks.some(t=>t.project&&!projectIds.has(t.project)))throw Error('Task refers to a missing project');return x;
}
export function migrate(old:ReturnType<typeof legacy>):Data {const d=fresh();d.tasks=old.tasks.map(t=>({...t,priority:'normal',minutes:30,actual:0,time:'',project:'',recurrence:'none',series:''}));if(old.forge?.length)d.history=[{id:'legacy-checkpoint',title:'Imported LifeForge checkpoint',created:'Imported from v0.1.3',undone:false,moves:old.forge.map(m=>({...m,fromTime:'',toTime:'',title:old.tasks.find(t=>t.id===m.id)?.title||'Imported task'}))}];return d;}
export function task(input:Partial<Task>&Pick<Task,'title'|'date'>):Task{return {id:uid(),done:false,priority:'normal',minutes:30,actual:0,time:'',project:'',recurrence:'none',series:'',...input};}
export function toggleTask(d:Data,id:string):void {const t=d.tasks.find(t=>t.id===id);if(!t)throw Error('Task not found');t.done=!t.done;if(t.done&&t.recurrence!=='none'){const next=shiftDate(t.date,t.recurrence==='daily'?1:7);t.series ||=t.id;if(!d.tasks.some(x=>x.series===t.series&&x.date===next))d.tasks.push({...t,id:uid(),date:next,done:false,actual:0});}}
export function streak(h:Habit,day=localDate()):number{const set=new Set(h.days);let n=0,d=set.has(day)?day:shiftDate(day,-1);while(set.has(d)&&n<10000){n++;d=shiftDate(d,-1);}return n;}
export function dayLog(d:Data,date:string):Day {let log=d.days.find(x=>x.date===date);if(!log){log={date,water:0,sleep:0,mood:0,energy:0,reflection:''};d.days.push(log);}return log;}
export const minutesAt=(time:string)=>{const [h,m]=time.split(':').map(Number);return h*60+m;};
export function eventsOn(d:Data,date:string):Event[]{const weekday=new Date(date+'T12:00:00').getDay();return d.events.filter(e=>e.date===date||(date>e.date&&(!e.until||date<=e.until)&&(e.repeat==='daily'||e.repeat==='weekly'&&new Date(e.date+'T12:00:00').getDay()===weekday)));}
export function conflicts(d:Data,date:string):{a:string;b:string}[]{const entries=[...d.tasks.filter(t=>t.date===date&&!t.done&&t.time),...eventsOn(d,date)];const out:{a:string;b:string}[]=[];entries.forEach((a,i)=>entries.slice(i+1).forEach(b=>{if(minutesAt(a.time)<minutesAt(b.time)+b.minutes&&minutesAt(b.time)<minutesAt(a.time)+a.minutes)out.push({a:a.title,b:b.title});}));return out;}
export function moveFor(t:Task,to:string,toTime=t.time):Move {return {id:t.id,title:t.title,from:t.date,to,fromTime:t.time,toTime};}
export function moveConflicts(d:Data,m:Move):string {const t=d.tasks.find(t=>t.id===m.id);if(!t)return 'Task was deleted';if(t.done)return 'Task is now complete';if(t.date!==m.from||t.time!==m.fromTime)return 'Task schedule changed';return '';}
export function mergeBranch(data:Data,branchId:string,selected:string[]):Data {const d=structuredClone(data),branch=d.branches.find(b=>b.id===branchId);if(!branch)throw Error('Timeline not found');const unique=new Set(selected);if(!unique.size)throw Error('Select at least one change');if([...unique].some(id=>!branch.moves.some(m=>m.id===id)))throw Error('Selected change not found');const changes=branch.moves.filter(m=>unique.has(m.id));for(const m of changes){const error=moveConflicts(d,m);if(error)throw Error(`${m.title}: ${error}`);}for(const m of changes){const t=d.tasks.find(t=>t.id===m.id)!;t.date=m.to;t.time=m.toTime;}branch.moves=branch.moves.filter(m=>!unique.has(m.id));d.history.unshift({id:uid(),title:branch.title,created:new Date().toISOString(),moves:changes,undone:false});d.history=d.history.slice(0,100);return validate(d);}
export function undoMerge(data:Data,id:string):Data {const d=structuredClone(data),h=d.history.find(h=>h.id===id);if(!h||h.undone)throw Error('Checkpoint unavailable');for(const m of h.moves){const t=d.tasks.find(t=>t.id===m.id);if(!t||t.date!==m.to||t.time!==m.toTime)throw Error(`${m.title} changed after this checkpoint. Undo would overwrite it.`);}for(const m of h.moves){const t=d.tasks.find(t=>t.id===m.id)!;t.date=m.from;t.time=m.fromTime;}h.undone=true;return validate(d);}
export function preview(data:Data,moves:Move[]):Data{const d=structuredClone(data);for(const m of moves){const t=d.tasks.find(t=>t.id===m.id);if(t){t.date=m.to;t.time=m.toTime;}}return d;}
export function loadMinutes(d:Data,date:string):number{return d.tasks.filter(t=>t.date===date&&!t.done).reduce((n,t)=>n+t.minutes,0)+eventsOn(d,date).reduce((n,e)=>n+e.minutes,0);}
export function suggestBranch(d:Data,date:string):Branch {let load=loadMinutes(d,date);const candidates=d.tasks.filter(t=>t.date===date&&!t.done).sort((a,b)=>({low:0,normal:1,high:2}[a.priority]-{low:0,normal:1,high:2}[b.priority])||b.minutes-a.minutes);const moves:Move[]=[];for(const t of candidates){if(load<=d.settings.capacity)break;let target=shiftDate(date,1);for(let i=1;i<=7;i++){target=shiftDate(date,i);if(loadMinutes(preview(d,moves),target)+t.minutes<=d.settings.capacity)break;}moves.push(moveFor(t,target,''));load-=t.minutes;}return {id:uid(),title:'A little more breathing room',created:new Date().toISOString(),moves};}
export function amountCents(raw:string):number {if(!/^\d{1,9}(\.\d{1,2})?$/.test(raw.trim()))throw Error('Use a positive amount with at most two decimal places');const [whole,decimal='']=raw.trim().split('.');return Number(whole)*100+Number(decimal.padEnd(2,'0'));}
export function monthTotals(d:Data,month:string){return d.transactions.filter(t=>t.date.startsWith(month)).reduce((a,t)=>{a[t.type]+=t.amount;return a;},{income:0,expense:0});}
export function review(d:Data,date=localDate()){const dates=weekDates(date),tasks=d.tasks.filter(t=>dates.includes(t.date)),done=tasks.filter(t=>t.done),recorded=done.filter(t=>t.actual>0);return {planned:tasks.length,done:done.length,minutes:done.reduce((s,t)=>s+t.minutes,0),ratio:recorded.length?recorded.reduce((n,t)=>n+t.actual,0)/recorded.reduce((n,t)=>n+t.minutes,0):null,samples:recorded.length,overloaded:dates.filter(day=>loadMinutes(d,day)>d.settings.capacity).length};}

export interface StoragePort{getItem(key:string):string|null;setItem(key:string,value:string):void;removeItem(key:string):void}
export class Repository {
 raw:string|null=null;data:Data=fresh();blocked='';migrated=false;
 constructor(public storage:StoragePort){this.read();}
 read(){try{this.raw=this.storage.getItem(KEY);const old=this.storage.getItem(LEGACY_KEY);this.data=this.raw?validate(JSON.parse(this.raw)):old?validate(JSON.parse(old)):fresh();this.migrated=!this.raw&&!!old;this.blocked='';}catch(e){this.blocked=`Your saved data could not be read. Export the raw copy before restoring a backup. ${e instanceof Error?e.message:''}`;}}
 save(transform:(draft:Data)=>Data|void):Data{if(this.blocked)throw Error(this.blocked);const current=this.storage.getItem(KEY);if(current!==this.raw)throw Error('Another tab changed your workspace. Reload before saving.');const draft=structuredClone(this.data);const next=validate(transform(draft)||draft);next.revision=this.data.revision+1;const text=JSON.stringify(next);if(text.length>4500000)throw Error('Workspace is nearly full. Export it and reduce large images or notes.');this.storage.setItem(KEY,text);this.raw=text;this.data=next;return next;}
 import(text:string):Data{if(text.length>5000000)throw Error('Backup exceeds 5 MB');const incoming=validate(JSON.parse(text));const current=this.storage.getItem(KEY);if(current!==this.raw)throw Error('Another tab changed your workspace. Reload before importing.');if(current)this.storage.setItem(BACKUP_KEY,current);else{const old=this.storage.getItem(LEGACY_KEY);if(old)this.storage.setItem(BACKUP_KEY,old);}incoming.revision=this.data.revision+1;const encoded=JSON.stringify(incoming);if(encoded.length>4500000)throw Error('Backup is too large for this workspace');this.storage.setItem(KEY,encoded);this.raw=encoded;this.data=incoming;this.blocked='';return incoming;}
}
