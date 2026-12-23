// Face layers are stored from the back of the print to the front.
// The inspector displays the same stack with the topmost row first.
const layerName=l=>l.kind==='shape'?shapeNames[l.shape]:l.kind==='barcode'?'UPC '+l.digits:l.kind==='text'?l.message.trim()||T('Нов текст'):l.filename
function selectLayer(l){
  selected[active]=l.id;endGroup();faceUI();redraw()
}
function showStack(){
  const list=$('layerList'),layers=face().layers
  const linked=surfaces().flatMap((f,i)=>i===active?[]:f.layers.filter(l=>l.band&&bandProjection(l,i,active,inside)).map(l=>({i,l})))
  $('count').textContent=layers.length+linked.length
  const y=list.scrollTop
  list.replaceChildren()
  if(!layers.length&&!linked.length){
    list.append(el('small',T('Празна страна. Додај текст или слики за да започнеш.'),'emptyStack'))
    return
  }
  for(const l of layers.slice().reverse()){
    const row=el('div',null,'layerRow')
    const pick=button('',()=>selectLayer(l),'layerPick')
    pressed(pick,l.id===selected[active])
    row.classList.toggle('picked',l.id===selected[active])
    row.classList.toggle('off',!l.visible)
    const name=el('span',layerName(l),'crop')
    name.title=name.textContent
    if(l.kind==='shape'||l.kind==='barcode'){
      const thumb=el('canvas');thumb.width=thumb.height=68
      const c=thumb.getContext('2d')
      if(l.kind==='shape')drawShape(c,l,68,68)
      else drawBarcode(c,l,68,68)
      pick.append(thumb)
    }else if(l.kind==='text'){
      const glyph=el('span','T','glyph')
      glyph.style.fontFamily=fonts[l.font][1];glyph.style.color=l.ink
      pick.append(glyph)
    }else{
      const pic=el('canvas'),c=pic.getContext('2d'),src=logoSource(l.image)
      pic.width=pic.height=68
      if(src){
        const k=68/Math.max(src[3],src[4])
        c.drawImage(...src,(68-src[3]*k)/2,(68-src[4]*k)/2,src[3]*k,src[4]*k)
      }
      pick.append(pic)
    }
    pick.append(name)
    const vis=button('',()=>{
      change('',()=>l.visible=!l.visible);faceUI()
    },'visibility')
    vis.title=l.visible?T('Скриј слој'):T('Прикажи слој')
    vis.setAttribute('aria-label',vis.title)
    vis.append(icon(l.visible?'eye':'hidden'))
    row.append(pick,vis);list.append(row)
  }
  for(const {i,l} of linked){
    const link=button('',()=>showBand(i,l),'bandLink')
    link.append(icon('band'),el('span',layerName(l),'crop'))
    list.append(link)
  }
  list.scrollTop=y
  const picked=list.querySelector('.picked')
  if(picked&&list.clientHeight){
    const r=picked.getBoundingClientRect(),parent=list.getBoundingClientRect()
    if(r.top<parent.top)list.scrollTop+=r.top-parent.top
    else if(r.bottom>parent.bottom)list.scrollTop+=r.bottom-parent.bottom
  }
}
const ranges={}
for(const [key,label,min,max] of [
  ['span',T('Ширина'),1,100],['size',T('Големина'),1,100],['rotation',T('Агол'),-180,180],['x',T('Положба X'),0,100],
  ['y',T('Положба Y'),0,100],['opacity',T('Видливост'),0,100]
]){
  const row=el('div',null,'controlRow')
  const name=el('label',label),range=el('input'),amount=el('input')
  range.type='range';amount.type='number'
  range.id='layer-'+key;amount.id='value-'+key
  name.htmlFor=range.id;amount.setAttribute('aria-label',label+T(' · вредност'))
  for(const input of [range,amount]){
    input.min=min;input.max=max
    input.oninput=()=>{
      const l=currentLayer()
      if(!l||!input.value||!input.validity.valid)return
      change(key+l.id,()=>{
        l[key]=+input.value
        if(l.band&&(key==='x'||l.hinge<0))l.hinge=0
      })
      range.value=amount.value=input.value;pointUI(l)
      if(l.band)bandPreview(l)
    }
    input.onchange=()=>{endGroup();sliderUI()}
    input.onblur=sliderUI
  }
  const unit=el('span',key==='rotation'?'°':'%')
  row.append(name,range,amount,unit);$('transforms').append(row)
  ranges[key]=[range,amount]
}
function sliderUI(){
  const l=currentLayer()
  if(!l)return
  pointUI(l)
  if(l.band)bandPreview(l)
  for(const key in ranges)if(key in l)for(const input of ranges[key])input.value=Math.round(l[key])
}
for(const [key,info] of Object.entries(fonts))$('font').add(new Option(info[0],key))
for(const [key,title] of [['left',T('Лево')],['center',T('Средина')],['right',T('Десно')]]){
  const b=button('',()=>editStyle('align',key),'style')
  b.title=title;b.setAttribute('aria-label',title);b.append(icon(key));b.dataset.align=key
  $('alignment').append(b)
}
function editStyle(key,value){
  const l=currentLayer()
  if(l?.kind!=='text')return
  change('',()=>l[key]=value)
  faceUI()
}
function faceUI(){
  const f=face()
  if(!currentLayer())selected[active]=f.layers.at(-1)?.id||null
  const l=currentLayer(),index=f.layers.indexOf(l)
  $('side').value=active
  studioFaceUI(f,l);bandUI(l)
  $('faceColor').value=f.bg||baseColor();$('inherit').disabled=!f.bg
  $('checks').checked=f.checks;$('stripeLabel').hidden=!f.checks;$('stripeInk').value=f.ink
  $('clearFace').disabled=!f.checks&&!f.bg&&!f.layers.length
  $('blank').disabled=surfaces().every(s=>!s.checks&&!s.bg&&!s.layers.length)
  showStack()
  $('layerPanel').hidden=!l
  if(!l)return
  $('up').disabled=index===f.layers.length-1
  $('down').disabled=index===0
  $('typeSettings').hidden=l.kind!=='text';$('imageSettings').hidden=l.kind!=='image'
  if(l.kind==='text'){
    $('message').value=l.message;$('ink').value=l.ink;$('font').value=l.font
    for(const k of ['bold','italic'])pressed($(k),l[k])
    for(const b of $('alignment').children)pressed(b,b.dataset.align===l.align)
  }else if(l.kind==='image')$('filename').textContent=l.filename
  sliderUI()
}
function revealSide(){
  if(flat&&flatSide!==active)frontOn(active)
  if(!flat&&!net&&camera&&!panels.some(p=>p.i===active&&!p.inside))frontOn(active,true)
}
function addTo(target,l){
  const n=target.layers.length
  if(n){
    l.x=[50,50,50,18,82,18,82][n%7]
    l.y=[50,17,83,32,32,68,68][n%7]
    l.size=38
  }
  fitToPanel(l,[...state.faces,...state.inner].indexOf(target)%6)
  target.layers.push(l)
}
function focusSettings(){
  const inspector=$('inspector'),panel=$('layerPanel')
  if(panel.getBoundingClientRect().top>inspector.getBoundingClientRect().bottom-175)
    inspector.scrollTop+=panel.getBoundingClientRect().top-inspector.getBoundingClientRect().top-$('upload').parentElement.offsetHeight-12
}
$('editFlat').onclick=()=>setFlat(!flat)
$('addText').onclick=()=>{
  revealSide()
  const l=newLayer('text')
  change('',()=>addTo(face(),l));selectLayer(l)
  focusSettings();$('message').focus({preventScroll:true})
}
$('message').oninput=e=>{
  const l=currentLayer()
  if(l?.kind!=='text')return
  change('text'+l.id,()=>l.message=e.target.value)
  const name=$('layerList').querySelector('.picked .crop')
  name.title=name.textContent=layerName(l);pointUI(l)
}
$('font').onchange=e=>editStyle('font',e.target.value)
for(const key of ['bold','italic'])$(key).onclick=()=>editStyle(key,!currentLayer()[key])
$('ink').oninput=e=>{
  const l=currentLayer()
  change('color'+l.id,()=>l.ink=e.target.value)
  $('layerList').querySelector('.picked .glyph').style.color=l.ink
}
$('faceColor').oninput=e=>{change('bg'+active,()=>face().bg=e.target.value);faceUI()}
$('inherit').onclick=()=>{change('',()=>face().bg=null);faceUI()}
$('checks').onchange=e=>{change('',()=>face().checks=e.target.checked);faceUI()}
$('stripeInk').oninput=e=>change('stripe'+active,()=>face().ink=e.target.value)
$('center').onclick=()=>{
  const l=currentLayer()
  const x=l.band&&active>=2?(l.span===100?0:circular((100*faceSize(active).w/perimeter()-l.span)/2,100)):50
  change('',()=>{Object.assign(l,{x,y:50});if(l.band)l.hinge=0});sliderUI()
}
$('restoreLayer').onclick=()=>{
  change('',()=>{
    const l=currentLayer()
    Object.assign(l,{size:50,x:50,y:50,rotation:0,opacity:100,flip:false,stretch:false})
    if(l.band)fitBand(l,active)
    else fitToPanel(l,active)
  })
  faceUI()
}
$('duplicate').onclick=()=>{
  const l=currentLayer()
  if(!l)return
  const copy={...l,id:localId(),visible:true,x:l.x+(l.x<84?12:-12),y:l.y+(l.y<84?12:-12)}
  change('',()=>face().layers.push(copy));selectLayer(copy)
}
$('remove').onclick=()=>{
  const stack=face().layers,i=stack.indexOf(currentLayer())
  if(i<0)return
  change('',()=>stack.splice(i,1))
  selected[active]=stack[Math.min(i,stack.length-1)]?.id
  faceUI()
}
for(const [id,step] of [['up',1],['down',-1]]){
  $(id).onclick=()=>{
    const stack=face().layers,i=stack.indexOf(currentLayer())
    if(i<0||!stack[i+step])return
    change('',()=>{[stack[i],stack[i+step]]=[stack[i+step],stack[i]]});faceUI()
  }
}
$('toFace').onclick=()=>{
  const l=currentLayer(),from=face()
  modal(T('Избери друга страна'))
  const targetSide=el('select')
  options(targetSide,[T('Однадвор'),T('Одвнатре')]);targetSide.value=+inside
  targetSide.setAttribute('aria-label',T('Печат'))
  const destination=el('select')
  destination.id='destination';destination.setAttribute('aria-label',T('Страна'))
  function populate(){
    destination.replaceChildren()
    frames.forEach((item,i)=>{if(i!==active||+targetSide.value!==+inside)destination.add(new Option(item.name,i))})
    if(+targetSide.value!==+inside)destination.value=active
  }
  targetSide.onchange=populate;populate()
  function transfer(move){
    const i=+destination.value,copy={...l,id:localId()}
    change('',()=>{
      transferImage(copy,i)
      surfaces(!!+targetSide.value)[i].layers.push(copy)
      if(move)from.layers.splice(from.layers.indexOf(l),1)
    })
    switchSurface(!!+targetSide.value);selected[i]=copy.id;closeDialog();frontOn(i)
  }
  content.append(targetSide,destination)
  actions.append(button(T('Премести'),()=>transfer(true)),button(T('Копирај'),()=>transfer(false),'primary'))
}
$('clearFace').onclick=()=>confirmAction(T('Исчисти ја страната?'),frames[active].name+T(' · Ќе се отстранат сите слоеви и бојата на оваа страна.'),T('Исчисти'),()=>{
  change('',()=>surfaces()[active]=emptyFace());faceUI()
})
$('blank').onclick=()=>confirmAction(T('Исчисти ги сите страни?'),T('Ќе се отстранат слоевите, лентите и посебните бои само од избраната површина (однадвор или одвнатре). Мерките и деталите остануваат.'),T('Исчисти'),()=>{
  change('',()=>state[inside?'inner':'faces']=Array.from({length:6},emptyFace));faceUI()
})
let uploading=0
async function readPicture(file){
  check(file.size<=10*1024*1024)
  if(file.type==='image/svg+xml'||/\.svg$/i.test(file.name))return rasterSVG(file)
  if(file.type==='application/pdf'||/\.(pdf|ai)$/i.test(file.name))return rasterPDF(file)
  check(['image/jpeg','image/png','image/webp'].includes(file.type))
  const reader=new FileReader()
  const source=await new Promise((resolve,reject)=>{
    reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(file)
  })
  check(validRaster(source))
  const img=await decodeImage(source)
  check(img.width*img.height<=24000000)
  return {img,filename:file.name,source}
}
async function addPictures(files,replaceLayer=null,destination=null){
  if(!files.length)return
  // The unturned 3D overview starts with the lid selected. Put ordinary
  // uploads on the walls there, while keeping explicitly chosen caps usable.
  const overview=active===0&&direct<0&&!flat&&!net&&!opened&&!currentLayer()
  destination??=!replaceLayer&&overview?2:active
  const dest=surfaces()[destination],loaded=[]
  uploading++;$('uploadStatus').hidden=false
  $('uploadStatus').textContent=T('Се вчитуваат слики…')
  try{
    for(const file of files){
      try{loaded.push(await readPicture(file))}catch{}
    }
    if(![...state.faces,...state.inner].includes(dest)||replaceLayer&&!dest.layers.includes(replaceLayer))return
    if(loaded.length!==files.length)toast(T('Прескокнати слики: ')+(files.length-loaded.length)+T('. Провери го форматот, до 10 MB и 24 MP по слика.'))
    if(!loaded.length)return
    let latest
    change('',()=>{
      for(const {img,filename,source} of loaded){
        const key=registerImage(img,source)
        latest=replaceLayer||newLayer('image')
        Object.assign(latest,{image:key,filename})
        if(!replaceLayer){
          fitBand(latest,destination)
          dest.layers.push(latest)
        }
      }
    })
    if(surfaces().includes(dest))selected[surfaces().indexOf(dest)]=latest.id
    if(latest.band&&surfaces().includes(dest))showBand(surfaces().indexOf(dest),latest)
    else if(dest===face()){revealSide();faceUI()}
  }finally{
    uploading--;$('uploadStatus').hidden=!uploading
  }
}
$('upload').onclick=()=>$('file').click()
$('changeImage').onclick=()=>$('replacement').click()
for(const id of ['file','replacement'])$(id).onchange=e=>{
  const files=[...e.target.files];e.target.value=''
  addPictures(files,id==='replacement'?currentLayer():null)
}
function receive(files,destination=null){
  if(!files.length||dialog.open)return
  if(stage.classList.contains('full'))expand()
  selectTab('design');addPictures(files,null,destination)
}
listen(document,'paste',e=>{
  if(dialog.open||!e.clipboardData.files.length)return
  e.preventDefault();receive([...e.clipboardData.files])
})
listen(document,'dragover',e=>{if(e.dataTransfer.types.includes('Files'))e.preventDefault()})
listen(document,'drop',e=>{
  if(!e.dataTransfer.files.length)return
  e.preventDefault()
  const panel=e.target===canvas?panelAt(point(e)):null
  receive([...e.dataTransfer.files],panel&&!panel.inside&&panel.i>=0?panel.i:null)
})
listen(document,'keydown',e=>{
  if(dialog.open||tab!=='design'||!currentLayer()||e.target.matches('input,textarea,select'))return
  if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();$('remove').click()}
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='d'){e.preventDefault();$('duplicate').click()}
})
