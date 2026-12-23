// Render imported documents to pixels. Neither SVG markup nor PDF content
// becomes part of the live document or an executable part of a saved project.
const validRaster=source=>typeof source==='string'&&source.length<14000000&&
  /^data:image\/(png;base64,iVBORw0KGgo|jpeg;base64,\/9j\/|webp;base64,UklGR)/.test(source)
async function pictureFromCanvas(c,filename){
  const source=c.toDataURL('image/png')
  check(validRaster(source))
  return {source,img:await decodeImage(source),filename}
}
function rasterCanvas(w,h,limit=3000){
  const k=limit/Math.max(w,h),c=el('canvas')
  c.width=Math.max(1,Math.round(w*k));c.height=Math.max(1,Math.round(h*k))
  return c
}
async function rasterSVG(file){
  const xml=new DOMParser().parseFromString(await file.text(),'image/svg+xml')
  const svg=xml.documentElement
  check(svg.localName==='svg'&&!xml.querySelector('parsererror,script,foreignObject,animate,animateMotion,animateTransform,set'))
  const vb=svg.getAttribute('viewBox')?.trim().split(/[ ,]+/).map(Number)
  const w=vb?.[2]||parseFloat(svg.getAttribute('width')),h=vb?.[3]||parseFloat(svg.getAttribute('height'))
  check(Number.isFinite(w)&&Number.isFinite(h)&&w>0&&h>0)
  const c=rasterCanvas(w,h,2200)
  if(!vb)svg.setAttribute('viewBox',[0,0,w,h].join(' '))
  svg.setAttribute('width',c.width);svg.setAttribute('height',c.height)
  const url=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)],{type:'image/svg+xml'}))
  try{
    c.getContext('2d').drawImage(await decodeImage(url),0,0,c.width,c.height)
    return await pictureFromCanvas(c,file.name)
  }finally{URL.revokeObjectURL(url)}
}
// PDF.js 6.5.438, Mozilla Foundation, Apache-2.0 (src/vendor/pdfjs/LICENSE).
// Load the bundled modules only when the user selects a PDF.
async function loadPDF(){
  const [library,worker]=await Promise.all(pdfModules.map(async data=>{
    const stream=new Blob([Uint8Array.from(atob(data),c=>c.charCodeAt(0))]).stream()
    const bytes=await new Response(stream.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
    return URL.createObjectURL(new Blob([bytes],{type:'text/javascript'}))
  }))
  const lib=await import(library)
  lib.GlobalWorkerOptions.workerSrc=worker
  return lib
}
async function rasterPDF(file){
  const pdf=await (pdfLibrary??=loadPDF())
  const task=pdf.getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false,
    useWasm:false,maxImageSize:24000000,enableXfa:false,stopAtErrors:true,useSystemFonts:true})
  try{
    const doc=await task.promise,page=await doc.getPage(1)
    const box=page.getViewport({scale:1}),scale=Math.min(300/72,3000/Math.max(box.width,box.height))
    const viewport=page.getViewport({scale}),c=el('canvas')
    c.width=Math.ceil(viewport.width);c.height=Math.ceil(viewport.height)
    await page.render({canvasContext:c.getContext('2d'),viewport,background:'rgba(0,0,0,0)'}).promise
    return await pictureFromCanvas(c,file.name)
  }finally{await task.destroy()}
}
function download(blob,ending){
  const a=el('a')
  a.href=URL.createObjectURL(blob);a.download='Kutija-'+state.id+'-v'+state.version+'-'+ending
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
async function copyText(value){
  try{await navigator.clipboard.writeText(value);toast(T('Копирано.'))}
  catch{
    modal(T('Копирај текст'))
    const area=el('textarea');area.value=value;area.rows=8;content.append(area);area.select()
  }
}
// Reuse the renderer and isolate its hit testing and camera state.
function renderModel(target,mini=false){
  const prev={ctx,ratio,panels,targets,grips,camera,zoom,pan,pose,orbit,cleanRender}
  try{
    const w=target.width=mini?440:2400,h=target.height=mini?320:1800
    ctx=target.getContext('2d');ratio=1;cleanRender=true;panels=[];targets=[];grips=[]
    ctx.fillStyle=state.scene;ctx.fillRect(0,0,w,h)
    const auto=mini||net||flat
    if(auto)orbit={...defaultOrbit(),pitch:inside?-48:-28}
    pose={lid:auto?Number(inside||opened):pose.lid,sheet:0}
    zoom=100;pan={x:0,y:0}
    camera=new DOMMatrix().rotate(orbit.pitch,0,0).rotate(0,orbit.yaw,0)
    const [a,b,c]=state.dims,m=camera
    if(pose.lid){
      drawAssembly(w,h*.03,h*.97,h*.94,w*.94);return
    }
    const bw=Math.abs(m.m11)*a+Math.abs(m.m21)*c+Math.abs(m.m31)*b
    const bh=Math.abs(m.m12)*a+Math.abs(m.m22)*c+Math.abs(m.m32)*b
    const k=.82*Math.min(w/bw,h/bh)
    shadow(w/2,h/2,k,bw*k,bh*k)
    frames.forEach((item,i)=>paint3D(i,m.multiply(item.frame),k,w/2,h/2))
  }finally{
    ;({ctx,ratio,panels,targets,grips,camera,zoom,pan,pose,orbit,cleanRender}=prev)
  }
}
function photo(){
  const c=el('canvas');renderModel(c)
  c.toBlob(blob=>blob?download(blob,'3D.png'):toast(T('Грешка при извоз.')))
}
$('capture').onclick=photo
function flatParts(reverse){
  const pitch=[0,4].includes(structure())?0:90
  const view=new DOMMatrix().rotate(0,reverse?180:0,0).rotate(pitch,0,0)
  return parts3D(view,1,1)
}
function netGeometry(reverse){
  const parts=flatParts(reverse)
  const pts=parts.flatMap(p=>p.pts)
  const xs=pts.map(p=>p.x),ys=pts.map(p=>p.y)
  const pad=state.spec.bleed+1,x=Math.min(...xs)-pad,y=Math.min(...ys)-pad
  const width=Math.max(...xs)-x+pad,height=Math.max(...ys)-y+pad
  const edges=new Map(),windows=[]
  for(const p of parts){
    const {m,shape,clip}=p
    p.transform=new DOMMatrix([m.m11,m.m12,m.m21,m.m22,m.m41-x,m.m42-y])
    p.vertices=shape.map(([a,b])=>new DOMPoint(a,b).matrixTransform(p.transform))
    for(let i=0;i<4;i++){
      const edge='trbl'[i]
      if(p.tag==='overlap'&&edge==='b'||p.tag==='tray'&&edge==='t')continue
      const line=[p.vertices[i],p.vertices[(i+1)%4]]
      const key=line.map(v=>[v.x.toFixed(4),v.y.toFixed(4)].join(',')).sort().join(' ')
      const fold=p.folds.includes(edge)
      if(!edges.has(key)||fold)edges.set(key,{line,fold})
    }
    if(p.i<0)continue
    const {w,h}=faceSize(p.i)
    p.print=p.transform.translate(-clip.x,-clip.y)
    if(reverse)p.print=p.print.multiply(backTransform(p.i,w,h))
    if(windowOn(p.i)){
      const x1=Math.max(.2*w,clip.x),x2=Math.min(.8*w,clip.x+p.w)
      const y1=Math.max(.2*h,clip.y),y2=Math.min(.8*h,clip.y+p.h)
      if(x2>x1&&y2>y1){
        const rect=[[x1,y1],[x2,y1],[x2,y2],[x1,y2]].map(([u,v])=>new DOMPoint(u-clip.x,v-clip.y).matrixTransform(p.transform))
        windows.push(rect)
      }
    }
  }
  return {parts,width,height,edges:[...edges.values()],windows}
}
const mm=n=>+n.toFixed(4)
const pathD=pts=>'M'+pts.map(p=>mm(p.x)+' '+mm(p.y)).join('L')
function faceRaster(i,reverse){
  const {w,h}=faceSize(i),c=rasterCanvas(w,h,Math.min(2400,Math.ceil(Math.max(w,h)*300/25.4)))
  paintSurface(c.getContext('2d'),i,c.width,c.height,null,reverse)
  return c
}
function flapColor(p,reverse){
  if(p.tag==='glue')return liner()
  return reverse?baseColor(true):state.faces[p.owner]?.bg||state.base
}
// Paint the ink extension first. The face proofs and the bare glue tab
// cover every internal fold, so the additional color only shows past cuts.
function inkBleeds(parts,reverse){
  if(!state.spec.bleed)return []
  const bare=reverse?liner():stock()
  return parts.flatMap(p=>{
    if(p.tag==='glue')return []
    const color=p.i<0?flapColor(p,reverse):surfaces(reverse)[p.i].bg||baseColor(reverse)
    return color===bare?[]:[{points:p.vertices,color}]
  })
}
function dieline(reverse=inside,art=false){
  const {width,height,parts,edges,windows}=netGeometry(reverse)
  const svg=['<svg data-kutija="'+dieCode()+'" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="'+mm(width)+'mm" height="'+mm(height)+'mm" viewBox="0 0 '+mm(width)+' '+mm(height)+'">',
    '<title>Kutija '+state.id+' | '+(reverse?'Inside':'Outside')+' | Concept only - confirm final die with supplier</title>']
  if(art){
    svg.push('<defs>')
    for(const i of frames.keys()){
      const {w,h}=faceSize(i)
      svg.push('<image id="face'+i+'" width="'+w+'" height="'+h+'" preserveAspectRatio="none" xlink:href="'+faceRaster(i,reverse).toDataURL()+'"/>')
    }
    svg.push('</defs><g id="proof"><g id="background-bleed" fill="none" stroke-linejoin="round" stroke-width="'+2*state.spec.bleed+'">')
    for(const {points,color} of inkBleeds(parts,reverse))svg.push('<path stroke="'+color+'" d="'+pathD(points)+'Z"/>')
    svg.push('</g>')
    parts.forEach((p,i)=>{
      const d=pathD(p.vertices)+'Z'
      if(p.i<0){
        svg.push('<path fill="'+flapColor(p,reverse)+'" d="'+d+'"/>');return
      }
      const m=p.print,transform=[m.a,m.b,m.c,m.d,m.e,m.f].map(mm).join(' ')
      svg.push('<clipPath id="part'+i+'"><path d="'+d+'"/></clipPath><g clip-path="url(#part'+i+')"><use xlink:href="#face'+p.i+'" transform="matrix('+transform+')"/></g>')
    })
    svg.push('</g>')
  }
  const path=fold=>edges.filter(e=>e.fold===fold).map(e=>pathD(e.line)).join('')
  const cut=path(false)+windows.map(w=>pathD(w)+'Z').join('')
  svg.push('<g fill="none" stroke-width="0.25">')
  if(state.spec.bleed)svg.push('<path id="bleed-guide" opacity=".18" stroke="#ff196a" stroke-width="'+state.spec.bleed*2+'" d="'+cut+'"/>')
  svg.push('<path id="cut" stroke="#da2867" d="'+cut+'"/>','<path id="crease" stroke="#1966d7" stroke-dasharray="3 2" d="'+path(true)+'"/>')
  const safe=state.spec.safe
  if(safe)for(const p of parts)if(p.i>=0&&Math.min(p.w,p.h)>2*safe){
    const points=[[safe,safe],[p.w-safe,safe],[p.w-safe,p.h-safe],[safe,p.h-safe]].map(([u,v])=>new DOMPoint(u,v).matrixTransform(p.transform))
    svg.push('<path stroke="#00806c" stroke-dasharray="2 2" d="'+pathD(points)+'Z"/>')
  }
  svg.push('</g></svg>')
  download(new Blob(svg,{type:'image/svg+xml'}),(reverse?'inside':'outside')+(art?'-proof':'-blank')+'.svg')
}
function printTools(){
  modal(T('Крој и водилки'))
  const controls=el('div',null,'specGrid')
  for(const [k,text] of [['safe',T('Безбедна зона (мм)')],['bleed',T('Напуст (мм)')]]){
    const label=el('label',text),input=el('input')
    input.type='number';input.min=0;input.max=25;input.required=true;input.value=state.spec[k]
    input.oninput=()=>{if(input.validity.valid)change(k,()=>state.spec[k]=+input.value)}
    input.onblur=()=>input.value=state.spec[k]
    label.append(input);controls.append(label)
  }
  content.append(tabControls(),el('p',T('Зелена линија за безбедна зона, розова за напуст, испрекината за превој. Во SVG и PDF со дизајн, бојата на подлогата се продолжува преку резот. Сликите и текстот остануваат во границите на кројот.')),controls,
    el('small',T('SVG во милиметри · ')+(inside?T('одвнатре'):T('однадвор'))+T('. Ова е приближен крој. Побарај фабрички шаблон пред печат.')),
    dieButtons(),
    button(T('Шаблон за обвитка на 4 страни · SVG'),downloadBandTemplate),
    el('small',T('Лента за четирите страни. Отстрани ги водилките пред да ја вчиташ сликата.')),
    button(T('Слика преку целиот расклоп'),()=>$('sheetFile').click()))
  actions.append(button(T('Прикажи водилки'),()=>{
    guides=true;$('guides').checked=true;studioViewUI();closeDialog();showSheet();redraw()
  },'primary'))
}
$('printTools').onclick=printTools
$('sheetFile').onchange=async e=>{
  const file=e.target.files[0];e.target.value=''
  if(!file)return
  const reverse=inside,design=state
  uploading++
  try{
    const img=await readPicture(file)
    const {width,height,parts}=netGeometry(reverse)
    const ratio=img.img.width/img.img.height/(width/height)
    const label=Math.abs(1-ratio)>.02?T('Размерот се разликува. Сликата ќе се растегне. '):''
    confirmAction(T('Слика преку расклоп'),label+T('Користи слика во мерки на SVG кројот без водилки. Ќе се додадат шест слоеви за главните страни. Помошните клапни остануваат празни.'),T('Примени'),async()=>{
      uploading++
      try{
        const layers=[]
        for(const i of frames.keys()){
          const {w,h}=faceSize(i),c=rasterCanvas(w,h,Math.min(2048,Math.max(1,Math.round(Math.max(w,h)*img.img.width/width))))
          const g=c.getContext('2d')
          g.scale(c.width/w,c.height/h)
          for(const p of parts.filter(p=>p.i===i)){
            const {x,y}=reverse?backClip(i,p.clip):p.clip,m=p.print.inverse()
            g.save();g.beginPath();g.rect(x,y,p.w,p.h);g.clip()
            g.transform(m.a,m.b,m.c,m.d,m.e,m.f);g.drawImage(img.img,0,0,width,height);g.restore()
          }
          layers.push(await pictureFromCanvas(c,file.name))
        }
        if(state!==design)return
        change('',()=>layers.forEach(({img,source,filename},i)=>{
          surfaces(reverse)[i].layers.push({...newLayer('image'),image:registerImage(img,source),filename,size:100,stretch:true,stretchFace:i})
        }))
        switchSurface(reverse,false);selected.fill(null);selectTab('design');showSheet()
      }catch{toast(T('Сликата не може да се распореди.'))}finally{uploading--}
    })
  }catch{modal(T('Невалидна слика'));content.append(el('p',T('Избери PNG, JPEG, WebP, SVG или PDF до 10 MB.')))}
  finally{uploading--}
}
function printIssues(){
  const issues=[]
  for(const reverse of [false,true])for(const [i,f] of surfaces(reverse).entries()){
    const prefix=(reverse?T('Одвнатре'):T('Однадвор'))+' · '+frames[i].name+' — '
    const {w,h}=faceSize(i),d=state.spec.safe
    for(const l of f.layers){
      if(!l.visible||!l.opacity)continue
      const warn=text=>issues.push({text,reverse,i,l})
      if(l.band){
        const g=bandSegment(l,i,i,reverse)
        const ppi=25.4*Math.min(g.pic[3]/g.width,g.pic[4]/g.height)
        if(ppi<300)warn(prefix+l.filename+' · '+Math.floor(ppi)+T(' ppi, под целта од 300 ppi.'))
        const rise=(Math.abs(Math.sin(g.angle))*g.width+Math.abs(Math.cos(g.angle))*g.height)/2
        let extra=0
        if(i<2)extra=state.dims[2]
        else if(l.hinge>=0)extra=state.dims[frames[bandWall(l,i,reverse)].depth]
        if(g.y-rise<-extra-.001||g.y+rise>h+extra+.001)warn(prefix+T('Дел од обвитката се отсекува по висина.'))
        for(const panel of [0,2]){
          if(!windowOn(panel))continue
          const view=bandProjection(l,i,panel,reverse)
          if(!view)continue
          const size=faceSize(panel)
          const map=new DOMMatrix().translate(-.2*size.w,-.2*size.h).multiply(view.map)
          if(view.pieces.some(part=>overlaps(part,map,.6*size.w,.6*size.h)))warn(prefix+T('провери преклоп со прозорецот.'))
        }
        continue
      }
      const g=layout(ctx,l,w,h)
      if(!g){warn(prefix+T('празен текст.'));continue}
      const x=(Math.abs(Math.cos(g.angle))*g.width+Math.abs(Math.sin(g.angle))*g.height)/2
      const y=(Math.abs(Math.sin(g.angle))*g.width+Math.abs(Math.cos(g.angle))*g.height)/2
      if(Math.min(g.x-x,w-g.x-x,g.y-y,h-g.y-y)<d)warn(prefix+T('провери ја безбедната зона од ')+d+T(' мм.'))
      if(windowOn(i)&&g.x+x>.2*w&&g.x-x<.8*w&&g.y+y>.2*h&&g.y-y<.8*h)warn(prefix+T('провери преклоп со прозорецот.'))
      if(l.kind==='image'){
        const ppi=25.4*Math.min(g.pic[3]/g.width,g.pic[4]/g.height)
        if(ppi<300)warn(prefix+l.filename+' · '+Math.floor(ppi)+T(' ppi, под целта од 300 ppi.'))
      }
      if(l.kind==='barcode')warn(prefix+T('провери го читањето на UPC на физички примерок.'))
      if(l.kind==='text'){
        if(g.factor*100*72/25.4<6)warn(prefix+T('текст помал од 6 pt.'))
        if(/_{3}|Поднаслов|Мојата кутија|Subtitle|My box/.test(l.message))warn(prefix+T('замени го примерниот текст.'))
      }
      if(l.ink===(f.bg||baseColor(reverse)))warn(prefix+T('бојата на слојот е иста со подлогата.'))
    }
  }
  if(state.spec.windowFace)issues.push({text:T('Прозорецот е предлог. Потребна е конструкциска проверка.')})
  if(state.spec.service===1)issues.push({text:T('Достави ја готовата подготовка одделно.')})
  return issues
}
function preflight(){
  return [...new Set(printIssues().map(issue=>issue.text))]
}
function proofDialog(){
  modal(T('Проверка пред печат'))
  const alerts=preflight()
  content.append(el('p',alerts.join(' ')||T('Нема автоматски предупредувања. Потребна е проверка на финалниот крој и боите од производителот.'),alerts.length?'notice':''))
  const name=el('input'),confirm=button(T('Потврди локално'),()=>{
    change('approval',()=>state.approval=name.value.trim()+' · '+new Date().toLocaleString(locale))
    $('review').click()
  },'primary')
  name.maxLength=80;name.placeholder=T('Име и презиме');name.setAttribute('aria-label',name.placeholder)
  const checks=[T('Ги проверив текстот, ознаките и содржината.'),T('Ги проверив мерките, материјалот и страните за печат.'),T('Ги разгледав предупредувањата. Боите на екранот се приближни.')].map(message=>{
    const label=el('label',null,'row'),box=el('input')
    box.type='checkbox';box.onchange=enable;label.append(box,message);content.append(label);return box
  })
  function enable(){confirm.disabled=!name.value.trim()||!checks.every(x=>x.checked)}
  name.oninput=enable;enable()
  content.append(name,el('small',T('Само запис во овој нацрт. Се брише при измени. Ништо не се нарачува или испраќа.')))
  actions.append(button(T('Назад'),()=>$('review').click()),confirm)
}
