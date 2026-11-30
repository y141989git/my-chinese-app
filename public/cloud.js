(function(){
'use strict';
let db=null,records=new Map(),baseline=new Map(),started=false,busy=false,timer=null,remoteOK=false,signInPath='',currentStatus='Подключаю синхронизацию…';
const ready=new Promise(resolve=>{try{const r=indexedDB.open('my-chinese-sync',1);r.onupgradeneeded=()=>r.result.createObjectStore('metadata');r.onsuccess=()=>{db=r.result;const q=db.transaction('metadata').objectStore('metadata').get('records');q.onsuccess=()=>{records=new Map((q.result||[]).map(x=>[x.key,x]));resolve()};q.onerror=()=>resolve()};r.onerror=()=>resolve();r.onblocked=()=>resolve()}catch{resolve()}});
function remember(){if(!db)return;try{db.transaction('metadata','readwrite').objectStore('metadata').put([...records.values()],'records')}catch{}}
function pending(){return [...records.values()].filter(r=>r.dirty).length}
function offlineStatus(){return 'Офлайн · ожидают отправки: '+pending()}
function status(text){currentStatus=text;document.querySelectorAll('[data-sync-status]').forEach(el=>el.textContent=text)}
function toMap(p){const m=new Map();for(const [id,v]of Object.entries(p.hskMarks||{}))m.set('k:'+id,v);for(const [id,v]of Object.entries(p.activity||{}))m.set('v:'+id,v);for(const [id,d]of Object.entries(p.activeTime||{}))m.set('a:'+id,d);for(const [day,d]of Object.entries(p.training||{}))m.set('t:'+day,d);for(const [id,d]of Object.entries(p.writing||{}))m.set('w:'+id,d);for(const [id,d]of Object.entries(p.edits||{})){const {_search,...v}=d;m.set('e:'+id,v)}for(const id of p.deleted||[])m.set('d:'+id,true);for(const id of p.completed||[])m.set('c:'+id,true);for(const r of p.extraRaw||[])m.set('r:'+r.id,r);for(const h of p.history||[])m.set('h:'+h.time+':'+(h.id??h.index??'')+':'+(h.mode??''),h);return m}
function fromRecords(){const p={version:2,edits:{},deleted:[],completed:[],extraRaw:[],history:[],training:{},hskMarks:{},writing:{},activeTime:{},activity:{}};for(const r of records.values()){if(r.value===null)continue;const id=r.key.slice(2),value=structuredClone(r.value);if(r.key.startsWith('k:'))p.hskMarks[id]=value;else if(r.key.startsWith('v:'))p.activity[id]=value;else if(r.key.startsWith('a:'))p.activeTime[id]=value;else if(r.key.startsWith('t:'))p.training[id]=value;else if(r.key.startsWith('w:'))p.writing[id]=value;else if(r.key.startsWith('e:'))p.edits[id]=value;else if(r.key.startsWith('d:')&&r.value)p.deleted.push(id);else if(r.key.startsWith('c:')&&r.value)p.completed.push(id);else if(r.key.startsWith('r:'))p.extraRaw.push(value);else if(r.key.startsWith('h:'))p.history.push(value)}p.history.sort((a,b)=>a.time-b.time);p.history=p.history.slice(-500);return p}
function setBaseline(p){baseline=new Map([...toMap(p)].map(([k,v])=>[k,JSON.stringify(v)]))}
function capture(p,boot=false){const next=toMap(p),now=Date.now();for(const [key,value]of next){const text=JSON.stringify(value),existing=records.get(key);if(baseline.get(key)===text)continue;if(existing&&JSON.stringify(existing.value)===text)continue;let stamp=now;if(boot&&key.startsWith('w:'))stamp=Number.isSafeInteger(value.updatedAt)&&value.updatedAt>0?Math.min(value.updatedAt,now):1;if(boot&&key.startsWith('e:')&&value.state==='Новое'&&!value.due&&value.quality!=='Проверено вручную')stamp=1;records.set(key,{key,value:structuredClone(value),stamp,dirty:true})}if(!boot)for(const key of baseline.keys())if(!next.has(key))records.set(key,{key,value:null,stamp:now,dirty:true});setBaseline(p);remember()}
function merge(items){let changed=false;for(const r of items){if(!r||typeof r.key!=='string'||!Number.isSafeInteger(r.stamp))continue;const old=records.get(r.key);if(!old||r.stamp>old.stamp){records.set(r.key,{...r,dirty:false});changed=true}else if(r.stamp===old.stamp&&JSON.stringify(r.value)===JSON.stringify(old.value)){old.dirty=false}}return changed}

let cloudRevision = null;
let cloudUser = null;

async function connection(){
  const session = await window.ChineseAuth.session();
  if(!session){
    const e = Error('Требуется авторизация');
    e.auth = true;
    throw e;
  }

  if(cloudUser && cloudUser !== session.user.id){
    throw Error('Смена аккаунта запрещена');
  }

  cloudUser = session.user.id;
  return window.ChineseAuth.client;
}

async function pull(){
  const client = await connection();

  const {data,error} = await client
    .from('user_progress')
    .select('progress,revision')
    .eq('user_id',cloudUser)
    .maybeSingle();

  if(error) throw error;

  cloudRevision = data ? data.revision : null;

  if(!data) return false;

  const progress = data.progress;

  if(!progress || !Array.isArray(progress.records)){
    throw Error('Неизвестный формат облачного прогресса');
  }

  return merge(progress.records);
}

async function push(){
  const dirty = [...records.values()].filter(r=>r.dirty);
  if(!dirty.length) return;

  const client = await connection();

  const snapshot = [...records.values()].map(
    ({key,value,stamp})=>({
      key,value:structuredClone(value),stamp
    })
  );

  const progress = {
    format:'chinese-v86.1',
    records:snapshot
  };

  let result;

  if(cloudRevision === null){
    result = await client
      .from('user_progress')
      .insert({
        user_id:cloudUser,
        progress,
        revision:1,
        updated_at:new Date().toISOString()
      })
      .select('revision')
      .single();
  }else{
    result = await client
      .from('user_progress')
      .update({
        progress,
        revision:cloudRevision+1,
        updated_at:new Date().toISOString()
      })
      .eq('user_id',cloudUser)
      .eq('revision',cloudRevision)
      .select('revision')
      .maybeSingle();
  }

  if(result.error) throw result.error;

  if(!result.data){
    throw Error('Конфликт ревизий');
  }

  cloudRevision = result.data.revision;

  for(const sent of snapshot){
    const current = records.get(sent.key);
    if(current &&
       current.stamp === sent.stamp &&
       JSON.stringify(current.value) ===
       JSON.stringify(sent.value)){
      current.dirty = false;
    }
  }

  remember();
}

async function exchange(apply=true){if(busy||!started)return;if(!navigator.onLine){remoteOK=false;status(offlineStatus());return}busy=true;status('Сохраняю в аккаунте…');try{let changed=await pull();await push();changed=(await pull())||changed;remoteOK=true;remember();const result=fromRecords();if(changed&&apply&&window.applyCloudState){setBaseline(result);window.applyCloudState(result)}status('✓ Сохранено в аккаунте')}catch(e){remoteOK=false;status(e.auth?'Войти для синхронизации':offlineStatus());remember()}finally{busy=false;if(remoteOK&&[...records.values()].some(r=>r.dirty)){clearTimeout(timer);timer=setTimeout(()=>exchange(),1000)}}}
window.ChineseCloud={
 async start(local){await window.ChineseLoginReady;await ready;capture(local,true);started=true;await exchange(false);const p=fromRecords();setBaseline(p);return p},
 schedule(p){if(!started)return;capture(p);status(navigator.onLine?'Ожидает сохранения…':offlineStatus());clearTimeout(timer);timer=setTimeout(()=>exchange(),600)},
 async sync(){if(!started)return;if(signInPath){window.top.location.assign(signInPath);return}clearTimeout(timer);await exchange()},
 getStatus(){return currentStatus},
 isOnline(){return remoteOK},
 refreshStatus(){status(currentStatus)}
};
window.addEventListener('offline',()=>{remoteOK=false;status(offlineStatus())});window.addEventListener('online',()=>exchange());document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')exchange()});setInterval(()=>{if(document.visibilityState==='visible')exchange()},45000);
})();
