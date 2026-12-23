let spinning=false,lastSpin=0,spaceHeld=false,guides=false
function stopSpin(){
  spinning=false;pressed($('spin'),false)
  $('spin').querySelector('span').textContent=T('Врти')
}
$('spin').onclick=()=>{
  if(spinning){stopSpin();return}
  spinning=true;direct=-1;lastSpin=performance.now()
  pressed($('spin'),true);$('spin').querySelector('span').textContent=T('Стоп')
  viewUI();redraw()
}
listen(document,'visibilitychange',()=>{if(!document.hidden)redraw()})
dialog.addEventListener('close',redraw)
canvas.oncontextmenu=e=>e.preventDefault()
canvas.ondblclick=home
listen(document,'keydown',e=>{
  if(dialog.open||e.target.matches('input,textarea,select'))return
  if(e.key===' '&&e.target===canvas){spaceHeld=true;e.preventDefault()}
  if(e.key==='Escape'){
    $('viewMenu').hidden=true;stopSpin()
    if(tab==='design'){selected[active]=null;$('layerPanel').hidden=true;showStack();redraw()}
  }
  if(e.key==='Tab'&&e.target===canvas&&tab==='design'){
    const list=face().layers.filter(l=>l.visible)
    const at=list.indexOf(currentLayer())
    const next=at<0&&e.shiftKey?list.length-1:at+(e.shiftKey?-1:1)
    if(list[next]){e.preventDefault();selectLayer(list[next])}
  }
})
listen(document,'keyup',e=>{if(e.key===' ')spaceHeld=false})
listen(window,'blur',()=>spaceHeld=false)
$('adjustView').onclick=()=>$('viewMenu').hidden=!$('viewMenu').hidden
listen(document,'pointerdown',e=>{if(!e.target.closest('#adjustView,#viewMenu'))$('viewMenu').hidden=true})
$('quarter').onclick=()=>{
  stopSpin();if(flat||net)setFlat(false)
  turn(-34,-23);resetZoom();$('viewMenu').hidden=true
}
$('pip').onclick=()=>setFlat(false)
$('dimensions').onchange=$('inset').onchange=redraw
$('guides').onchange=e=>{guides=e.target.checked;studioViewUI();if(guides&&!flat&&!net)showSheet();redraw()}
for(const id of ['lidRange','foldRange'])$(id).oninput=()=>{
  stopSpin()
  const v=+$(id).value/100
  if(flat)setFlat(false)
  motion=null
  if(id==='lidRange'){
    net=false;opened=v>0;pose={lid:v,sheet:0}
  }else{
    if(!net)saveOrbit()
    net=v>0;opened=true;pose={lid:1,sheet:v}
  }
  resetZoom();viewUI();redraw()
}
function studioViewUI(){
  $('spin').hidden=flat||net
  $('approxNet').hidden=guides
  $('guideKey').hidden=!guides
  $('glueKey').hidden=![0,4].includes(structure())
  $('lidRange').value=(opened||net?motion?1:pose.lid:0)*100
  $('foldRange').value=(net?motion?1:pose.sheet:0)*100
}
function viewExtras(){
  const dims=$('measurements')
  dims.hidden=!$('dimensions').checked
  if(!dims.hidden)dims.textContent=flat?Object.values(faceSize(flatSide)).join(' × ')+T(' мм'):state.dims.join(' × ')+T(' мм')
  $('pip').hidden=!$('inset').checked||!(flat||net)||!!motion
  if(!$('pip').hidden)renderModel($('liveView'),true)
}
function switchSurface(next,reveal=true){
  if(next===inside)return
  inside=next;selected.fill(null);endGroup()
  if(reveal&&!net&&!flat){
    if(inside&&!opened){turn(-48,-24);toggleLid()}
    else if(!inside&&opened)toggleLid()
  }
  faceUI();viewUI();redraw()
}
$('outside').onclick=()=>switchSurface(false)
$('inside').onclick=()=>switchSurface(true)
function windowOn(i){
  return state.spec.windowFace===(i===0?1:i===2?2:-1)
}
function windowPreview(i,w,h,c=ctx){
  if(!windowOn(i))return
  c.save()
  const x=w*.2,y=h*.2
  const pane=c.createLinearGradient(x,y,w*.8,h*.8)
  pane.addColorStop(0,'#9aaeb8');pane.addColorStop(.45,'#f2f9fc');pane.addColorStop(.52,'#bed0d9');pane.addColorStop(1,'#889ca5')
  c.fillStyle=pane;c.strokeStyle='#544232';c.lineWidth=1
  c.fillRect(x,y,w*.6,h*.6);c.strokeRect(x,y,w*.6,h*.6);c.restore()
}
function guideRect(c,i,w,h,k=w/faceSize(i).w){
  c.save()
  const d=k*state.spec.safe
  c.strokeStyle='#c92262';c.lineWidth=2*state.spec.bleed*k
  if(state.spec.bleed&&flat)c.strokeRect(0,0,w,h)
  c.setLineDash([4,3]);c.lineWidth=1.4;c.strokeStyle='#007865'
  if(d>0&&w>2*d&&h>2*d)c.strokeRect(d,d,w-d*2,h-d*2)
  c.restore()
}
function drawShape(c,l,w,h){
  c.fillStyle=c.strokeStyle=l.ink
  const n=l.repeat
  switch(l.shape){
    case 0: c.fillRect(0,0,w,h);break
    case 1: c.beginPath();c.ellipse(w/2,h/2,w/2,h/2,0,0,Math.PI*2);c.fill();break
    case 2: c.fillRect(0,h*.42,w,h*.16);break
    case 3: for(let i=0;i<n;i++)c.fillRect(i*w/n,0,w/n*.48,h);break
    case 4:{
      const rows=Math.min(96,Math.max(1,Math.round(n*h/w)))
      c.beginPath()
      for(let y=0;y<rows;y++)for(let x=0;x<n;x++){
        const r=Math.min(w/n,h/rows)*.21,a=(x+.5)*w/n,b=(y+.5)*h/rows
        c.moveTo(a+r,b);c.arc(a,b,r,0,Math.PI*2)
      }
      c.fill();break
    }
    case 5:{
      const s=Math.min(w,h)*.05;c.lineWidth=s;c.strokeRect(s/2,s/2,w-s,h-s);break
    }
    case 6:case 7:{
      c.beginPath()
      const count=l.shape===6?4:10
      for(let i=0;i<count;i++){
        const a=i*2*Math.PI/count,r=count===10&&i%2?.22:.5
        c.lineTo(w*(.5+r*Math.sin(a)),h*(.5-r*Math.cos(a)))
      }
      c.closePath();c.fill();break
    }
  }
}
function drawBarcode(c,l,w,h){
  const codes=['0001101','0011001','0010011','0111101','0100011','0110001','0101111','0111011','0110111','0001011']
  const left=Array.from(l.digits.slice(0,6),d=>codes[d]).join('')
  const right=Array.from(l.digits.slice(6),d=>codes[d]).join('').replace(/[01]/g,d=>d==='0'?'1':'0')
  const bars='101'+left+'01010'+right+'101'
  c.save();c.scale(w/115,h/76);c.fillStyle='#fff';c.fillRect(0,0,115,76);c.fillStyle='#000'
  for(let i=0;i<bars.length;i++)if(bars[i]==='1')c.fillRect(i+10,3,1,i<3||i>91||i>=45&&i<=49?60:56)
  c.font='10px monospace';c.textAlign='center';c.fillText(l.digits,57.5,72);c.restore()
}
function studioFaceUI(f,l){
  pressed($('inside'),inside);pressed($('outside'),!inside)
  $('baseInk').value=baseColor();$('hex').value=f.bg||baseColor()
  $('shapeSettings').hidden=l?.kind!=='shape'
  $('barcodeEdit').hidden=l?.kind!=='barcode'
  $('fillLayer').hidden=!['image','shape'].includes(l?.kind)
  $('flipLayer').hidden=l?.kind==='barcode'
  if(l?.kind==='shape'){
    $('shape').value=l.shape;$('shapeInk').value=l.ink
    $('aspect').value=l.aspect;$('aspect').disabled=l.stretch
    $('repeat').value=l.repeat;$('repeatRow').hidden=![3,4].includes(l.shape)
  }
  if(l?.kind==='barcode')$('barcodeEdit').textContent='UPC-A · '+l.digits
  const swatches=$('swatches');swatches.replaceChildren()
  for(const value of state.swatches){
    const pick=button('',()=>{change('',()=>face().bg=value);faceUI()},'swatch')
    pick.style.backgroundColor=value;pick.title=value;pick.setAttribute('aria-label',value);swatches.append(pick)
  }
}
function pointUI(l){
  if(l.kind!=='text')return
  const {w,h}=faceSize(active)
  const g=layout(ctx,l,w,h)
  $('points').disabled=!g
  if(g&&document.activeElement!==$('points'))$('points').value=+(g.factor*100*72/25.4).toFixed(1)
}
$('points').onchange=e=>{
  const l=currentLayer(),{w,h}=faceSize(active)
  if(e.target.validity.valid&&e.target.value)change('',()=>l.size=fitArtwork(l,+e.target.value*25.4/7200,w,h))
  e.target.blur();sliderUI()
}
function addSpecial(l){
  revealSide();fitToPanel(l,active);change('',()=>face().layers.push(l));selectLayer(l);focusSettings()
}
$('addShape').onclick=()=>addSpecial(newLayer('shape'))
options($('shape'),shapeNames)
for(const k of ['shape','shapeInk','aspect','repeat'])$(k).oninput=e=>{
  const l=currentLayer()
  change(k+l.id,()=>{
    if(k==='shapeInk')l.ink=e.target.value
    else l[k]=+e.target.value
    if(k==='shape')l.aspect=[150,100,600,150,150,150,100,100][l.shape]
  })
  faceUI()
}
for(const id of ['fitLayer','fillLayer','quarterTurn','flipLayer'])$(id).onclick=()=>{
  const l=currentLayer()
  change('',()=>{
    if(id==='quarterTurn')l.rotation=(l.rotation+630)%360-180
    else if(id==='flipLayer')l.flip=!l.flip
    else if(l.band)fitBand(l,active,id==='fillLayer')
    else{
      Object.assign(l,{size:100,x:50,y:50,rotation:0,stretch:id==='fillLayer'})
      fitToPanel(l,active)
    }
  })
  faceUI()
}
$('baseInk').oninput=e=>{
  change('base'+inside,()=>{if(inside)state.spec.innerBase=e.target.value;else state.base=e.target.value})
  refreshBase(state.base);faceUI()
}
$('bare').onclick=()=>{
  change('',()=>{
    if(inside)state.spec.innerBase=''
    else state.base=stock()
    surfaces().forEach(f=>f.bg=null)
  })
  refreshBase(state.base);faceUI()
}
$('saveInk').onclick=()=>{
  const hex=$('hex').value.toLowerCase()
  if(!/^#[0-9a-f]{6}$/.test(hex)){toast(T('Внеси HEX боја, на пример #125599.'));return}
  change('',()=>{state.swatches=[hex,...state.swatches.filter(x=>x!==hex)].slice(0,12);face().bg=hex})
  faceUI()
}
for(const id of ['allText','allFaces'])$(id).onclick=()=>{
  const ink=$('hex').value
  if(!/^#[0-9a-f]{6}$/i.test(ink)){toast(T('Внеси HEX боја.'));return}
  change('',()=>{
    for(const f of surfaces()){
      if(id==='allText')f.layers.filter(l=>l.kind==='text').forEach(l=>l.ink=ink)
      else f.bg=ink
    }
  })
  faceUI()
}
function barcodeDialog(layer=null){
  modal(T('Баркод UPC-A'))
  const digits=el('input'),error=el('small','','error')
  digits.inputMode='numeric';digits.maxLength=12;digits.placeholder=T('11 или 12 цифри');digits.value=layer?.digits||''
  digits.setAttribute('aria-label','UPC-A')
  content.append(el('p',T('Внеси свој код. Последната цифра се пресметува или се проверува. Провери го баркодот на печатен примерок.')),digits,error)
  actions.append(button(T('Зачувај'),()=>{
    const value=upcCode(digits.value)
    if(!value){error.textContent=T('Провери ги цифрите и контролната цифра.');return}
    closeDialog()
    if(layer){change('',()=>layer.digits=value);faceUI()}
    else addSpecial({...newLayer('barcode'),digits:value})
  },'primary'))
  digits.focus()
}
$('barcodeEdit').onclick=()=>barcodeDialog(currentLayer())
$('templates').onclick=()=>{
  modal(T('Шаблони и ознаки'))
  content.append(el('small',T('Додај слоеви на избраната страна. Уреди ги сите примерни текстови пред печат.')))
  const title=state.product||state.title
  const text=(message,size,y,extra={})=>({...newLayer('text'),message,size,y,...extra})
  const templates=[
    [T('Наслов и поднаслов'),[text(title,55,35),text(T('Поднаслов'),17,76,{bold:false})]],
    [T('Подарок'),[{...newLayer('shape'),shape:5,stretch:true,size:95},text(T('Благодарам!'),60,50,{font:'serif',italic:true})]],
    [T('Серија и рок'),[{...newLayer('shape'),aspect:220,ink:'#ffffff'},text('LOT __________\nEXP __________',38,50,{font:'slab',align:'left'})]],
    [T('Податоци за производот'),[text(T('Состав: ________\nКоличина: ________\nПорција: ________\nСостојки по порција: ________'),70,50,{align:'left',bold:false})]],
    [T('Податоци за додаток во исхраната'),[
      {...newLayer('shape'),stretch:true,size:94,ink:'#ffffff'},
      text(T('Додаток во исхраната'),72,10,{align:'left'}),
      text(T('Порција  ________\nПорции во пакување  ________\nКоличина по порција  ________\nДневна вредност  ________'),68,62,{align:'left',bold:false})]],
    [T('Упатство за отворање'),[text(T('Притисни и заврти\nЗатвори по употреба'),54,50)]]
  ]
  for(const [name,layers] of templates)content.append(button(name,()=>{
    closeDialog();revealSide()
    for(const l of layers)fitToPanel(l,active)
    change('',()=>face().layers.push(...layers));selectLayer(layers.at(-1));focusSettings()
  }))
  content.append(button(T('Почетен дизајн на четири страни'),starterLayout))
  content.append(button(T('Баркод UPC-A'),()=>barcodeDialog()),button(T('Слика преку целиот расклоп'),()=>{$('sheetFile').click()}))
}
