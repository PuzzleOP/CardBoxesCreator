// The working copy and immutable snapshots live only in this browser.
// JSON exports contain the user-provided artwork. Never inject imported markup.
let db,saveError=false,ready=false
const past=[],future=[]
let lastKey='',lastTime=0
const snapshot=s=>({...s,dims:[...s.dims],questions:s.questions.map(q=>q.slice()),
  faces:s.faces.map(f=>({...f,layers:f.layers.map(l=>({...l}))}))})
function historyUI(){
  $('undo').disabled=!past.length;$('redo').disabled=!future.length
}
function endGroup(){lastKey=''}
function change(key,fn,dirtyFace){
  if(!ready)return
  if(!key||lastKey!==key||(!key.startsWith('drag')&&Date.now()-lastTime>900)){
    past.push(snapshot(state))
    if(past.length>60)past.shift()
  }
  lastTime=Date.now();lastKey=key;future.length=0
  fn();historyUI();invalidate(dirtyFace);scheduleSave()
}
function travel(src,dst){
  if(!src.length)return
  const id=currentLayer()?.id
  dst.push(snapshot(state));state=src.pop();endGroup()
  const owner=state.faces.findIndex(f=>f.layers.some(l=>l.id===id))
  if(owner>=0&&owner!==active){
    active=owner;selected[owner]=id
    if(flat)flatSide=owner
  }
  syncUI();invalidate();scheduleSave()
}
function database(){
  return new Promise((resolve,reject)=>{
    const r=indexedDB.open('kutija-local-v2',1)
    r.onupgradeneeded=()=>r.result.createObjectStore('projects')
    r.onsuccess=()=>resolve(r.result)
    r.onerror=()=>reject(r.error)
    r.onblocked=()=>reject(Error('blocked'))
  })
}
function operation(method,...args){
  return new Promise((resolve,reject)=>{
    const t=db.transaction('projects',method.startsWith('get')?'readonly':'readwrite')
    const r=t.objectStore('projects')[method](...args)
    t.oncomplete=()=>resolve(r.result)
    t.onabort=t.onerror=()=>reject(t.error)
  })
}
function warnStorage(){
  if(!saveError)toast('Нема автоматско зачувување. Преземи копија преку „Мои дизајни“.')
  saveError=true
}
// Commit the layer list immediately. Image data is written only on first
// use. One transaction keeps the working copy and its referenced bytes in sync.
// Library versions and JSON downloads remain completely self-contained.
const assetKey=id=>'draft-image:'+id
let queuedMedia=new Set()
function writeDraft(){
  const draft=snapshot(state)
  const keys=new Set(imageKeys(draft))
  draft.imageIds=[...keys]
  return new Promise((resolve,reject)=>{
    const t=db.transaction('projects','readwrite')
    const store=t.objectStore('projects')
    // Queue the complete write before yielding the event loop. Waiting for
    // a read callback here could lose the last edit during navigation.
    for(const key of keys)if(!queuedMedia.has(key))store.put(sources.get(key),assetKey(key))
    for(const key of queuedMedia)if(!keys.has(key))store.delete(assetKey(key))
    store.put(draft,'draft')
    queuedMedia=keys
    t.oncomplete=resolve
    t.onabort=t.onerror=()=>{queuedMedia=new Set();reject(t.error)}
    t.commit?.()
  })
}
async function loadDraft(){
  const data=await operation('get','draft')
  if(!data)return
  if(data.imageIds){
    const pairs=await Promise.all(data.imageIds.map(async k=>[k,await operation('get',assetKey(k))]))
    data.assets=Object.fromEntries(pairs)
    queuedMedia=new Set(data.imageIds)
  }
  state=await validateProject(data,true)
}
async function persist(){
  if(!ready)return
  if(!db){warnStorage();return}
  try{await writeDraft();saveError=false}catch{warnStorage()}
}
let cleanupTimer
function scheduleSave(){
  persist()
  clearTimeout(cleanupTimer)
  cleanupTimer=setTimeout(pruneImages,500)
}
window.addEventListener('pagehide',persist)
document.addEventListener('visibilitychange',()=>{if(document.hidden)persist()})
// Keep one decoded image per distinct upload, across duplicated layers,
// undo snapshots and faces. Backups carry one copy of each used source.
const sources=new Map()
function registerImage(img,source,existing){
  for(const [id,value] of sources)if(value===source)return id
  const key=existing&&!images.has(existing)?existing:localId()
  images.set(key,img);sources.set(key,source)
  return key
}
function imageKeys(s){
  return s.faces.flatMap(f=>f.layers.filter(l=>l.kind==='image'&&sources.has(l.image)).map(l=>l.image))
}
function packed(s){
  const data=snapshot(s)
  data.assets=Object.fromEntries([...new Set(imageKeys(s))].map(k=>[k,sources.get(k)]))
  return data
}
let validating=0
function pruneImages(){
  if(validating||dialog.open)return
  const used=new Set([state,...past,...future].flatMap(imageKeys))
  for(const k of sources.keys())if(!used.has(k)){sources.delete(k);images.delete(k)}
}
function check(ok){if(!ok)throw Error('Invalid design')}
function convertLegacy(f){
  const next=emptyFace()
  Object.assign(next,{bg:f.bg,checks:f.checks,ink:f.ink})
  if(f.image)next.layers.push({...newLayer('image'),...f.logo,image:f.image,filename:f.filename})
  if(f.message)next.layers.push({...newLayer('text'),...f.text,message:f.message,ink:f.ink,font:'serif'})
  return next
}
function untouchedStarter(faces){
  const [lid,,front,,,right]=faces
  return lid.image==='sonne'&&lid.logo.size===79&&lid.logo.x===50&&lid.logo.y===50&&
    front.message==='Убав ден!'&&front.checks&&front.ink==='#202021'&&front.text.size===60&&front.text.x===50&&front.text.y===42&&
    right.image==='sun'&&right.logo.size===74&&right.logo.x===50&&right.logo.y===50
}
async function validateProject(data,recover=false){
  validating++
  try{
    const clean=fresh()
    const valid=(n,lo,hi)=>Number.isInteger(n)&&n>=lo&&n<=hi
    const color=s=>typeof s==='string'&&/^#[\da-f]{6}$/i.test(s)
    function copy(target,source){
      for(const k of Object.keys(target)){
        if(k==='faces')continue
        if(typeof target[k]==='object'){
          check(Array.isArray(source[k])&&target[k].length===source[k].length)
          copy(target[k],source[k])
        }else{
          check(typeof source[k]===typeof target[k])
          if(typeof source[k]==='string'&&!['message','image'].includes(k))check(source[k].length<=500)
          target[k]=source[k]
        }
      }
    }
    copy(clean,{construction:4,...data})
    check(valid(clean.construction,0,mechanisms.length-1))
    check(color(clean.base)&&color(clean.scene)&&/^[A-F0-9]{8}$/.test(clean.id))
    check(clean.dims.every(n=>valid(n,1,3000))&&valid(clean.qty,1,1000000)&&valid(clean.version,1,1e8))
    check(models[clean.model]&&materials[clean.board]&&shipping[clean.delivery]&&clean.title.trim()&&clean.title.length<=60)
    check(Array.isArray(data.faces)&&data.faces.length===6)
    const legacy=!data.faces[0].layers
    const strip=legacy&&recover&&untouchedStarter(data.faces)
    const known=new Map()
    for(const [i,original] of data.faces.entries()){
      const row=legacy?convertLegacy(original):original
      const f=clean.faces[i]
      check((row.bg===null||color(row.bg))&&color(row.ink)&&typeof row.checks==='boolean'&&Array.isArray(row.layers))
      Object.assign(f,{bg:row.bg,checks:row.checks,ink:row.ink})
      for(const entry of row.layers){
        check(['text','image'].includes(entry.kind))
        const l=newLayer(entry.kind)
        copy(l,{wrap:false,...entry});l.id=localId()
        check([l.x,l.y,l.opacity].every(n=>Number.isFinite(n)&&n>=0&&n<=100))
        check(Number.isFinite(l.size)&&l.size>0&&l.size<=100&&valid(l.rotation,-180,180))
        if(l.kind==='text'){
          check(color(l.ink)&&Object.hasOwn(fonts,l.font)&&['left','center','right'].includes(l.align))
        }else if(['sun','sonne'].includes(l.image)){
          if(!images.has(l.image)){
            const sun=await decodeImage(sample)
            images.set('sonne',sun);images.set('sun',sun)
          }
        }else{
          const key=l.image
          if(!known.has(key)){
            const source=legacy?key:data.assets?.[key]
            check(typeof source==='string'&&/^data:image\/(jpeg|png);base64,(iVBORw0KGgo|\/9j\/)/.test(source)&&source.length<7000000)
            const img=await decodeImage(source)
            check(img.width*img.height<=24000000)
            known.set(key,registerImage(img,source,recover&&!legacy?key:null))
          }
          l.image=known.get(key)
        }
        f.layers.push(l)
      }
    }
    // Only remove the original complete demo from an automatically restored
    // draft. Explicitly saved versions and imported examples are kept intact.
    if(strip){
      const previous=snapshot(clean)
      clean.faces[0].layers=clean.faces[0].layers.filter(l=>l.image!=='sonne')
      clean.faces[2].layers=clean.faces[2].layers.filter(l=>l.kind!=='text')
      clean.faces[2].checks=false
      clean.faces[5].layers=clean.faces[5].layers.filter(l=>l.image!=='sun')
      past.push(previous)
    }
    return clean
  }finally{validating--}
}
function replace(next){
  change('',()=>state=next)
  active=0;selectTab('box');home();syncUI()
}
function exportFile(){
  const blob=new Blob([JSON.stringify({kutija:3,design:packed(state)})],{type:'application/json'})
  const a=el('a')
  a.download='Kutija-'+state.id+'-v'+state.version+'.json'
  a.href=URL.createObjectURL(blob);a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
function rename(returnToList=false){
  modal('Име на дизајнот')
  const input=el('input');input.value=state.title;input.maxLength=60
  input.setAttribute('aria-label','Име на дизајнот')
  const done=button('Зачувај',()=>{
    if(!input.value.trim())return input.focus()
    change('',()=>state.title=input.value.trim())
    $('project').textContent=state.title
    if(returnToList)library();else closeDialog()
  },'primary')
  input.onkeydown=e=>{if(e.key==='Enter')done.click()}
  content.append(input);actions.append(button('Откажи',closeDialog),done)
  input.focus();input.select()
}
async function library(){
  if(uploading){toast('Почекај да се вчитаат сликите.');return}
  modal('Мои дизајни')
  const intro=el('div')
  const label=el('h3',state.title+' · '+state.id+' / v'+state.version)
  const info=el('small',db&&!saveError?'Нацртот се зачувува автоматски во овој прелистувач. Преземи датотека за пренос или резервна копија. Во неа се и твоите слики.':'Автоматското зачувување не е достапно. Преземи датотека со дизајнот и сликите.')
  intro.append(label,info,button('Преименувај',()=>rename(true),'link'))
  const save=button('Зачувај верзија',async()=>{
    save.disabled=true
    const item={design:packed(state),time:Date.now(),key:localId()}
    try{
      await operation('put',item,item.key)
      if(state.id===item.design.id&&state.version===item.design.version){
        state.version++
        for(const s of [...past,...future])if(s.id===state.id)s.version=state.version
        persist()
      }
      if(dialog.open)library()
    }catch{info.textContent='Верзијата не е зачувана. Преземи датотека со дизајнот.';save.disabled=false}
  },'primary')
  save.disabled=!db
  const controls=el('div',null,'row wrap')
  controls.append(save,button('Преземи датотека',exportFile),button('Вчитај датотека',()=>$('import').click()))
  const newDesign=()=>confirmAction('Замени го нацртот?','Зачуваните верзии остануваат. Можеш да го вратиш овој чекор.','Продолжи',()=>replace(fresh()))
  const start=el('div',null,'row wrap')
  start.append(button('Нова празна кутија',newDesign))
  const list=el('div')
  content.append(intro,controls,start,el('hr'),el('h3','Зачувани верзии'),list)
  if(!db){list.textContent='Нема пристап до локалната меморија.';return}
  try{
    const items=(await operation('getAll')).filter(r=>r.key).sort((a,b)=>b.time-a.time)
    if(!items.length)list.append(el('small','Сè уште нема зачувани верзии.'))
    for(const item of items){
      const s=item.design
      const row=el('div',null,'row saved'),detail=el('div')
      detail.append(el('b',s.title+' · v'+s.version),el('small',s.id+' · '+s.dims.join(' × ')+' мм · '+s.qty+' парч.'),el('small',new Date(item.time).toLocaleString('mk-MK')))
      const open=button('Копирај',()=>confirmAction('Копирај во ново барање?','Ќе се замени тековниот нацрт. Оригиналот останува зачуван. Повторно провери ги количината и рокот.','Копирај',async()=>{
        try{
          const next=await validateProject(s)
          next.id=fresh().id;next.version=1;next.date=''
          next.title=('Копија · '+s.title).slice(0,60)
          next.reference=s.reference||('Нацрт '+s.id+' / v'+s.version)
          replace(next)
        }catch{toast('Верзијата не може да се отвори.')}
      }))
      const remove=button('',()=>confirmAction('Избриши ја верзијата?',s.title+' · v'+s.version+'. Бришењето е трајно.','Избриши',async()=>{
        try{await operation('delete',item.key);library()}catch{toast('Бришењето не успеа.')}
      }),'square')
      remove.setAttribute('aria-label','Избриши верзија');remove.append(icon('trash'))
      row.append(detail,open,remove);list.append(row)
    }
  }catch{list.textContent='Грешка при читање на зачуваните верзии.'}
}
$('import').onchange=async e=>{
  const file=e.target.files[0];e.target.value=''
  if(!file)return
  try{
    const data=JSON.parse(await file.text());check([2,3].includes(data.kutija))
    const next=await validateProject(data.design)
    confirmAction('Вчитај дизајн?',next.title+' ќе го замени тековниот нацрт.','Вчитај',()=>replace(next))
  }catch{modal('Невалидна датотека');content.append(el('p','Избери целосна JSON датотека преземена од Кутија. Тековниот нацрт остана непроменет.'))}
}
async function startEditor(){
  $('app').inert=true
  try{
    db=await database()
    await loadDraft()
  }catch{db=null;warnStorage()}
  ready=true;$('app').inert=false
  restoreOrbit();syncUI();viewUI()
  window.addEventListener('pagehide',saveOrbit)
  new ResizeObserver(redraw).observe(canvas)
}
