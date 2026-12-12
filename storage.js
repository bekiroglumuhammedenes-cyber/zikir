/* Versioned local state with bounded history, recovery and serialized native writes. */
(()=>{
 const KEY='zikir-data-v3',BACKUP='zikir-data-v3-backup';
 let current=null,lastGood=null,timer=null,pending=false,prefs=null,queue=Promise.resolve();
 const read=k=>{try{return localStorage.getItem(k)}catch{return null}};
 const log=e=>console.warn('Zikir storage:',e?.message||e);
 function valid(raw){try{const v=JSON.parse(raw);if(v?.schemaVersion!==3||!Number.isFinite(v.updatedAt)||!v.data||v.data.version!==2||!v.data.progress||typeof v.data.progress!=='object'||Array.isArray(v.data.progress))return null;
 const names=['Sabah','Öğle','İkindi','Akşam','Yatsı'];
 for(const [date,day] of Object.entries(v.data.progress)){if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!day||typeof day!=='object'||Array.isArray(day))return null;for(const [name,e] of Object.entries(day)){if(!names.includes(name)||!e||!Number.isInteger(e.stepIndex)||e.stepIndex<0||e.stepIndex>2||!Number.isInteger(e.count)||e.count<0||e.count>33)return null}}
 return v}catch{return null}}
 function compact(data){const copy=JSON.parse(JSON.stringify(data));const d=new Date();d.setDate(d.getDate()-365);const cutoff=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;for(const field of ['progress','done'])if(copy[field])for(const key of Object.keys(copy[field]))if(key<cutoff)delete copy[field][key];return copy}
 function save(data){current={schemaVersion:3,updatedAt:Date.now(),data:compact(data)};pending=true;clearTimeout(timer);timer=setTimeout(flush,400)}
 function flush(){clearTimeout(timer);if(!pending||!current)return queue;pending=false;const text=JSON.stringify(current),previous=lastGood;
 // Each localStorage replacement is atomic; keep a separate last-valid snapshot.
 try{if(previous)localStorage.setItem(BACKUP,previous);localStorage.setItem(KEY,text);lastGood=text}catch(e){pending=true;log(e)}
 if(prefs){queue=queue.then(async()=>{if(previous)await prefs.set({key:BACKUP,value:previous});await prefs.set({key:KEY,value:text});lastGood=text}).catch(e=>{pending=true;log(e)})}return queue}
 async function init(){const candidates=[valid(read(KEY)),valid(read(BACKUP))].filter(Boolean);
 if(window.Capacitor?.isNativePlatform()){try{prefs=Capacitor.registerPlugin('Preferences');await prefs.configure({group:'ZikirData'});for(const key of [KEY,BACKUP]){const result=valid((await prefs.get({key})).value);if(result)candidates.push(result)}const app=Capacitor.registerPlugin('App');await app.addListener('appStateChange',s=>{if(!s.isActive)flush()})}catch(e){log(e)}}
 candidates.sort((a,b)=>b.updatedAt-a.updatedAt);current=candidates[0]||null;
 if(current){lastGood=JSON.stringify(current);pending=true;await flush();return current.data}
 try{return JSON.parse(read('zikir-state')||read('huzur-state')||'{}')||{}}catch(e){log(e);return {}}
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)flush()});window.addEventListener('pagehide',flush);
 window.ZikirStorage={init,save,flush,get:()=>current?.data,valid};
})();
