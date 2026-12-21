function preview(i){
  const f=frames[i],canvas=el('canvas')
  const scale=440/Math.max(state.dims[f.u],state.dims[f.v])
  const w=canvas.width=Math.max(1,Math.round(state.dims[f.u]*scale))
  const h=canvas.height=Math.max(1,Math.round(state.dims[f.v]*scale))
  paintSurface(canvas.getContext('2d'),i,w,h)
  const img=el('img');img.src=canvas.toDataURL();img.alt=f.name
  return img
}
function position(p){
  const round=v=>Math.round(v*10)/10
  return 'големина '+round(p.size)+'%, X '+round(p.x)+'%, Y '+round(p.y)+'%'+
    (p.rotation?', агол '+p.rotation+'°':'')+(p.opacity===100?'':', видливост '+p.opacity+'%')
}
const printed=l=>l.visible&&l.opacity>0&&(l.kind==='image'||l.message.trim())
function printedLine(l){
  const title=l.kind==='text'?'„'+l.message+'“ · '+l.ink+' · '+fonts[l.font][0]+
    (l.bold?', задебелено':'')+(l.italic?', закосено':'')+', '+({left:'лево',center:'средина',right:'десно'}[l.align]):
    l.filename+(['sun','sonne'].includes(l.image)?' (пример)':'')
  return title+' · '+position(l)+(l.wrap?' · Преку рабовите':'')
}
function summary(){
  const s=state,[name,,,questions]=models[s.model]
  const report=el('section',null,'summary')
  report.append(el('h2',s.title),el('small','Кутија   /   Барање за понуда   /   '+s.id+'   /   v'+s.version+'   ·   Неиспратен нацрт'))
  const rows=el('dl'),missing='За потврда'
  function row(label,value){rows.append(el('dt',label),el('dd',value||missing))}
  row('Тип на кутија',name)
  row('Предлог за отворање',mechanisms[structure()])
  row('Внатрешни мерки',s.dims.join(' × ')+' мм (должина × ширина × висина)')
  row('Количина',s.qty+(s.qty===1?' парче':' парчиња'))
  row('Производ и намена',s.product.trim())
  questions.forEach((q,i)=>row(q,s.questions[s.model][i].trim()))
  row('Материјал',materials[s.board]);row('Основна боја',s.base)
  row('Печат',s.printing.trim())
  row('Преземање',shipping[s.delivery]+(s.delivery===2?'':' · '+(s.town.trim()||'Место за потврда')))
  row('Посакуван датум',s.date?s.date.split('-').reverse().join('.'):'')
  if(s.reference.trim())row('Претходна понуда / нацрт',s.reference)
  if(s.notes.trim())row('Забелешки и прашања',s.notes)
  report.append(rows)
  const alerts=[]
  if(structure()===0&&s.faces.slice(0,2).some(f=>f.layers.some(printed)))alerts.push('Да се провери печатот на спојот на клапните.')
  if(structure()===3&&s.faces.slice(2).some(f=>f.layers.some(printed)))alerts.push('Да се провери печатот на работ на одделниот капак.')
  if(s.model===4)alerts.push('Потребна е рачна проверка на обликот. Правоаголниот приказ е приближен.')
  if(s.model===1||s.model===2)alerts.push('Да се потврдат соодветноста за контакт со храна и просторот до капакот.')
  if(s.faces.some(f=>f.layers.some(l=>printed(l)&&['sun','sonne'].includes(l.image))))alerts.push('Дизајнот содржи пример со сонце. Замени го ако сакаш свое лого.')
  if(s.faces.some(f=>f.checks&&(f.bg||s.base)===f.ink||f.layers.some(l=>printed(l)&&l.ink===(f.bg||s.base))))alerts.push('Провери го контрастот. Мастилото и подлогата имаат иста боја.')
  const wrapped=s.faces.some(f=>f.layers.some(l=>printed(l)&&l.wrap))
  if(wrapped)alerts.push('Провери го совпаѓањето на дизајнот преку рабовите со производителот на конечниот крој.')
  if(alerts.length)report.append(el('p',alerts.join(' '),'notice'))
  report.append(el('h3','Дизајн на надворешните страни'))
  const grid=el('div',null,'faceGrid')
  if(s.faces.some(f=>f.layers.filter(printed).length>2||f.layers.some(l=>l.message?.length>90)))grid.classList.add('extended')
  for(const [i,f] of s.faces.entries()){
    const area=el('div',null,'faceRow'),description=el('div')
    description.append(el('b',frames[i].name+' · '+(f.bg||s.base)))
    const lines=[]
    if(f.checks)lines.push('Карирана лента · '+f.ink)
    for(const {source,layer} of printLayers(ctx,i)){
      lines.push(source===i?printedLine(layer):'Продолжение од „'+frames[source].name+'“ · '+layerName(layer))
    }
    if(!lines.length)lines.push('Без текст и слика')
    for(const line of lines)description.append(el('p',line))
    area.append(preview(i),description);grid.append(area)
  }
  report.append(grid)
  if(wrapped)report.append(el('small','За слоевите „Преку рабовите“, X и Y се координати на центарот во % од целата страна. Големината е % од 96% од просторната дијагонала на кутијата.'))
  report.append(el('small','Прикажани се видливите слоеви, од долу нагоре. За обичните слоеви, X и Y се мерат одлево и одгоре во % од слободниот простор. Големината е % од максималниот приказ со маргина од 2%. Оригиналните слики се приложуваат одделно.'))
  report.append(el('p','Ништо не е испратено. Производителот ги потврдува конструкцијата, материјалот, минималната количина, печатот, цената, ДДВ, испораката и рокот. Пред производство одделно се одобруваат понудата и конечната подготовка за печат на фабричкиот шаблон.','notice'))
  return report
}
$('review').onclick=()=>{
  if(!validateNumbers()){
    selectTab('box');document.querySelector('[aria-invalid=true]').focus();return
  }
  if(uploading){toast('Сликата се вчитува. Почекај малку.');return}
  modal('Барање за понуда','report')
  content.append(summary())
  actions.append(button('Измени',closeDialog),button('Дополни детали',()=>{closeDialog();selectTab('details')}),button('Печати / PDF',()=>window.print(),'primary'))
}
window.addEventListener('beforeprint',()=>$('paper').replaceChildren(validateNumbers()&&!uploading?summary():el('p','Провери ги мерките, количината и сликите пред печатење.')))
window.addEventListener('afterprint',()=>$('paper').replaceChildren())
startEditor()
