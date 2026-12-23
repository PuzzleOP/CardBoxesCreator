const $ = id => document.getElementById(id)
const clamp = (v,low,high) => Math.min(high,Math.max(low,v))
const icons={
  band:'M2 6l5-2 10 2 5-2v14l-5 2-10-2-5 2zM7 4v14M17 6v14M12 5v14',
  price:'M3 4h9l9 9-8 8-10-10ZM8 8a1 1 0 1 0-2 0 1 1 0 0 0 2 0',
  spin:'M18 5l3 4-5 1M21 9C17 3 2 5 2 12c0 6 14 8 20 2M12 2v20',
  camera:'M3 6h4l2-3h6l2 3h4v14H3zM16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
  shape:'M3 3h11v11H3zM21 15a6 6 0 1 1-12 0 6 6 0 0 1 12 0',
  tune:'M3 6h5m4 0h9M3 18h9m4 0h5M8 3h4v6H8zM12 15h4v6h-4z',
  download:'M12 3v12m-5-5 5 5 5-5M3 15v6h18v-6',
  edit:'M14 5l5 5M3 21l5-1L21 7q1-1 0-2l-2-2q-1-1-2 0L4 16z',
  undo:'M9 5L3 11l6 6M4 11h10c8 0 8 9 2 10',
  redo:'M15 5l6 6-6 6m5-6H10c-8 0-8 9-2 10',
  folder:'M2 6q0-2 2-2h6l2.5 3H20q2 0 2 2v9q0 2-2 2H4q-2 0-2-2Z',
  arrow:'M3 12h17m-7-7 7 7-7 7',
  cube:'M12 2 22 7.5v10L12 23 2 17.5v-10zM2 7.5l10 5.4L22 7.5M12 13v10',
  net:'M9 2h6v5h6v6h-6v9H9v-9H3V7h6zM9 7h6v6H9zM9 17.5h6',
  openLid:'M3 10h18v11H3zM3 10l3-7h12l3 7M8 10l1 3h6l1-3',
  flat:'M3 3.5h18v17H3z',
  expand:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
  shrink:'M9 3v6H3m18 0h-6V3m0 18v-6h6M3 15h6v6',
  plus:'M4 12h16M12 4v16',minus:'M4 12h16',
  reset:'M21 3v7h-7m7 0A9.1 9.1 0 1 0 21 15',
  box:'M12 2 22 6.8v10.4L12 22 2 17.2V6.8zM2 7l10 4.5L22 7M12 11.5V22M7 4.5l10 4.8',
  brush:'M9 13c3-4 9-11 12-11 3 1-5 10-10 13m0 0-2-2C3 12 6 18 2 21c4 1 10-1 9-6Z',
  clip:'M9 4H6q-2 0-2 2v14q0 2 2 2h12q2 0 2-2V6q0-2-2-2h-3M9 2h6v4H9zM8 11h8M8 16h6',
  info:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M12 11v6m0-10v.5',
  down:'M4 8l8 8 8-8',mouse:'M5 9a7 7 0 1 1 14 0v6a7 7 0 1 1-14 0ZM12 6v4',
  trash:'M3 6h18M9 6V3h6v3M5 6l1.5 15h11L19 6m-9 4v7m4-7v7',
  upload:'M12 16V3M6 9l6-6 6 6M3 16v5h18v-5',
  eraser:'M10 21 3 14 15 2l7 7-12 12h11M8 9l7 7',x:'M5 5l14 14M19 5 5 19'
}
Object.assign(icons,{
  text:'M4 7V4h16v3M12 4v16m-4 0h8',
  image:'M4 3h16q1 0 1 1v16q0 1-1 1H4q-1 0-1-1V4q0-1 1-1ZM3 17l6-6 5 5 3-3 4 4M17 8a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0',
  up:'M5 15l7-7 7 7',
  copy:'M8 8h13v13H8zM3 16V3h13',
  eye:'M2 12Q12-3 22 12 12 27 2 12zM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
  hidden:'M3 3l18 18m-3-4Q10 23 2 12l3-4m4-2q7-3 13 6l-2 3',
  left:'M4 5h16M4 10h10M4 15h16M4 20h10',
  center:'M4 5h16M7 10h10M4 15h16M7 20h10',
  right:'M4 5h16M10 10h10M4 15h16M10 20h10'
})
function icon(key){
  const temp=document.createElement('template')
  temp.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.72" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+icons[key]+'"/></svg>'
  return temp.content.firstChild
}
document.querySelectorAll('[data-i]').forEach(el=>el.replaceWith(icon(el.dataset.i)))
function el(tag,text,cls){
  const node=document.createElement(tag)
  if(text!=null)node.textContent=text
  if(cls)node.className=cls
  return node
}
function button(label,action,cls='secondary'){
  const b=el('button',label,cls)
  b.onclick=action
  return b
}
const pressed=(b,selected)=>b.setAttribute('aria-pressed',String(selected))
let toastTimer
function toast(text){
  const t=$('toast')
  t.textContent=text;t.hidden=false
  clearTimeout(toastTimer)
  toastTimer=setTimeout(()=>t.hidden=true,4000)
}
const dialog=$('dialog'), content=$('content'), actions=$('actions')
function modal(title,cls=''){
  $('heading').textContent=title
  dialog.className=cls
  content.replaceChildren()
  actions.replaceChildren()
  if(!dialog.open)dialog.showModal()
  content.scrollTop=0
}
const closeDialog=()=>dialog.close()
$('close').onclick=closeDialog
function confirmAction(title,text,label,fn){
  modal(title)
  content.append(el('p',text))
  actions.append(button(T('Откажи'),closeDialog),button(label,()=>{closeDialog();fn()},'primary'))
}
function options(select,items){
  select.replaceChildren(...items.map((v,i)=>new Option(v,i)))
}
const colors=['#cea16a','#ffffff','#ffca30','#ff704d','#94deb1','#779ae8','#252527']
const colorNames=[T('Крафт'),T('Бела'),T('Жолта'),T('Корална'),T('Зелена'),T('Сина'),T('Црна')]
function palette(id,list,labels,apply){
  const group=$(id)
  const entries=list.map((value,i)=>{
    const b=button('',()=>apply(value),'swatch'+(value==='#ffffff'?' light':''))
    b.title=labels[i];b.setAttribute('aria-label',labels[i]);b.style.backgroundColor=value
    group.append(b)
    return b
  })
  const pick=el('label','','swatch picker')
  const input=el('input')
  input.type='color';input.setAttribute('aria-label',T('Друга боја'))
  input.oninput=()=>apply(input.value)
  pick.append(icon('plus'),input);group.append(pick)
  return value=>{
    entries.forEach((b,i)=>{b.classList.toggle('picked',value===list[i]);pressed(b,value===list[i])})
    input.value=value
    const other=!list.includes(value)
    pick.classList.toggle('picked',other)
    pick.style.backgroundColor=other?value:''
    pick.style.color=other&&parseInt(value.slice(1,3),16)<130?'white':''
  }
}
function sideIcon(i){
  // Opposite faces are indicated with a narrow visible inner return.
  const shape=['M2 10 20 1 38 10 20 19Z','M2 29 20 24 38 29 20 38Z','M2 10 20 19V38L2 29Z','M20 1 38 10V29L31 25V13L20 8Z','M2 10 20 1V8L9 13V25L2 29Z','M20 19 38 10V29L20 38Z'][i]
  return '<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-linejoin="round" aria-hidden="true"><path d="M2 10 20 1 38 10V29L20 38 2 29ZM2 10 20 19 38 10M20 19V38"/><path d="'+shape+'" fill="currentColor"/></svg>'
}
function miniature(i){
  // Show the mechanism on the picker as well as in the viewport.
  if(i===0||i===3){
    const svg='<svg viewBox="0 0 88 64" aria-hidden="true"><ellipse cx="44" cy="57" rx="37" ry="4" fill="#24130514"/><g stroke="#89603a" stroke-width=".65" stroke-linejoin="round">'
    const box='<path fill="#ac7e4c" d="M9 36 25 24 76 28 60 40Z"/><path fill="#855c36" d="M9 36 25 24v13L20 42Z"/><path fill="#bb8955" d="M60 40 76 28v17L60 57Z"/><path fill="#dba970" d="M9 36 60 40v17L9 53Z"/>'
    return svg+box+(i===0?
      '<path fill="#c79259" d="M25 24 76 28 80 11 29 7Z"/><path fill="#dab07b" d="M9 36 25 24 17 12 1 24ZM60 40 76 28 86 18 70 30Z"/><path fill="#f1cd96" d="M9 36 60 40 54 28 3 24Z"/>':
      '<path fill="#eec68b" d="M9 15 25 3 76 7 60 19Z"/><path fill="#cc965f" d="M9 15 60 19v8L9 23Z"/><path fill="#a47246" d="M60 19 76 7v8L60 27Z"/>')+'</g></svg>'
  }
  const h=[19,8,29,23,27][i],top=55-h
  return '<svg viewBox="0 0 86 62" aria-hidden="true"><ellipse cx="43" cy="55" rx="37" ry="4" fill="#24130514"/><g stroke="#90633d" stroke-linejoin="round" stroke-width=".5" transform="translate(0 '+top+')">'+
   (i<2?'<path fill="#bc8a55" d="M18-7 23-34 68-37 76-12Z"/><path fill="#deb483" d="M21-8 25-32 66-35 74-12Z"/><path fill="#ad7b4b" d="M23-34 17-30 11-5 18-7z"/>':'')+
   '<path fill="#b98654" d="M6 0 20-10 76-14 62-4Z"/><path fill="#865d39" d="M6 0 20-10 76-14 62-4Z"/><path fill="#9f703f" d="M6 0 20-10v'+h+'L6 '+h+'Z"/><path fill="#b28955" d="M62-4 76-14v'+h+'L62 '+(h-4)+'Z"/><path fill="#ddb17c" d="M6 0 62-4v'+h+'L6 '+h+'Z"/>'+
   (i>=2?'<path fill="#edcb98" d="M6 0 20-10 76-14 62-4Z"/>':'<path fill="#c5945f" d="M6 0 20-10l-3 12L6 '+h+'Z"/>')+
   (i===2?'<path fill="#ffedca" d="M17 6l35-2v13l-35 3z"/>':'')+'</g></svg>'
}
const models=[
  [T('Поштенска кутија'),[300,220,110],T('Испорака и е-трговија'),[T('Тежина со пакувањето'),T('Заштита од удари'),T('Услови при транспорт')]],
  [T('Кутија за пица'),[320,320,40],T('Пица и храна за носење'),[T('Дијаметар на пицата'),T('Висина и простор до капакот'),T('Температура, маснотии и контакт со храна')]],
  [T('Кутија за торта'),[300,300,180],T('Торти и колачи'),[T('Димензии на подлогата'),T('Висина со декорации'),T('Прозорец, рачка и контакт со храна')]],
  [T('Кутија за подарок'),[180,120,65],T('Продажба и подароци'),[T('Изложбени страни'),T('Влошки и завршна обработка'),T('Начин на отворање')]],
  [T('Кутија по мерка'),[600,400,300],T('Посебна конструкција'),[T('Облик и отворање'),T('Посебни барања за конструкцијата')]]
]
const mechanisms=[
  T('Четири клапни'),T('Капак со странични крилца'),T('Капак и спуштање на предната страна'),
  T('Одделен капак'),T('Вметнувачки капак')
]
const structure=()=>state.model===4?state.construction:state.model
const materials=[T('Нека препорача производителот'),T('Крафт картон'),T('Бел картон'),T('Брановиден картон'),T('Друго (во забелешки)'),T('Рециклиран · 400 g/m²'),T('Бел премиум · 350 g/m²'),T('Крафт · 280 g/m²'),T('Е-бран · 1,5 мм'),T('Цврст картон · 2 мм')]
const shipping=[T('По договор'),T('Испорака'),T('Лично преземање')]
const fields=['product','printing','town','date','reference','notes']
const axes=['length','width','height']
const defaultScene='#f3f5f8'
const extraFonts=Object.fromEntries(['Verdana','Tahoma','Arial Black','Palatino','Baskerville','Didot','Optima','Impact','Gill Sans','Helvetica Neue','Avenir','Futura','Rockwell','Apple Chancery','Brush Script MT','Menlo','Monaco','Times New Roman'].map(name=>[name,[name,'"'+name+'", sans-serif']]))
const fonts={
  sans:[T('Модерен'),'Arial, sans-serif'],
  serif:[T('Класичен'),'Georgia, "Times New Roman", serif'],
  slab:[T('Моно'),'"Courier New", monospace'],
  round:[T('Заоблен'),'"Trebuchet MS", sans-serif'],
  narrow:[T('Тесен'),'"Arial Narrow", Impact, sans-serif'],
  ...extraFonts
}
function emptyFace(){return {bg:null,checks:false,ink:'#202021',layers:[]}}
function newLayer(kind){
  return {id:localId(),kind,flip:false,stretch:false,x:50,y:50,size:50,rotation:0,opacity:100,visible:true,wrap:true,
    ...(kind==='text'?{message:'',ink:'#202021',font:'sans',bold:true,italic:false,align:'center'}:kind==='shape'?{shape:0,ink:'#202021',aspect:150,repeat:8}:kind==='barcode'?{digits:''}:{image:'',filename:'',band:false,natural:false,span:100,hinge:0})}
}
function localId(){
  if(crypto.randomUUID)return crypto.randomUUID()
  return Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join('')
}
function fresh(){
  const faces=Array.from({length:6},emptyFace)
  return {title:T('Мојата кутија'),id:localId().slice(0,8).toUpperCase(),version:1,model:0,construction:4,
    dims:[...models[0][1]],qty:100,base:colors[0],scene:defaultScene,faces,
    inner:Array.from({length:6},emptyFace),spec:defaultSpec(),swatches:[],approval:'',board:0,delivery:0,questions:models.map(m=>m[3].map(()=>'')),...Object.fromEntries(fields.map(k=>[k,'']))}
}
let state=fresh(), active=0, tab='box', flat=false
let inside=false
const surfaces=(reverse=inside)=>reverse?state.inner:state.faces
const baseColor=(reverse=inside)=>reverse?(state.spec.innerBase||liner()):state.base
const face=()=>surfaces()[active]
const selected=Array(6).fill(null)
const currentLayer=()=>face().layers.find(l=>l.id===selected[active])
const images=new Map()
function decodeImage(source){
  const img=new Image()
  img.src=source
  return img.decode().then(()=>img)
}
