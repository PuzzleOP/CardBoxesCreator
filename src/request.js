function preview(i,reverse){
  const f=frames[i],canvas=el('canvas')
  const scale=440/Math.max(state.dims[f.u],state.dims[f.v])
  const w=canvas.width=Math.max(1,Math.round(state.dims[f.u]*scale))
  const h=canvas.height=Math.max(1,Math.round(state.dims[f.v]*scale))
  const previewContext=canvas.getContext('2d')
  paintSurface(previewContext,i,w,h,null,reverse)
  windowPreview(i,w,h,previewContext)
  const img=el('img');img.src=canvas.toDataURL();img.alt=f.name
  return img
}
function position(p,g){
  const round=v=>Math.round(v*10)/10
  return T('големина ')+round(g.width)+' × '+round(g.height)+T(' мм · ')+'X '+round(p.x)+'%, Y '+round(p.y)+'%'+
    (p.rotation?T(', агол ')+p.rotation+'°':'')+(p.opacity===100?'':T(', видливост ')+p.opacity+'%')
}
const printed=l=>l.visible&&l.opacity>0&&(l.kind!=='text'||l.message.trim())
function printedLine(l,g){
  if(l.band&&!g.fold)return layerName(l)+' · '+mm(g.width)+' × '+mm(g.height)+T(' мм · ')+T('Поместување')+' '+mm(l.x)+'% · Y '+mm(l.y)+'%'+(l.rotation?T(', агол ')+l.rotation+'°':'')+(l.flip?T(' · Пресликано'):'')+T(', видливост ')+l.opacity+'%'
  const title=l.kind==='text'?(english?'“':'„')+l.message+(english?'” · ':'“ · ')+l.ink+' · '+fonts[l.font][0]+
    (l.bold?T(', задебелено'):'')+(l.italic?T(', закосено'):'')+', '+({left:T('лево'),center:T('средина'),right:T('десно')}[l.align]):
    layerName(l)+(['sun','sonne'].includes(l.image)?T(' (пример)'):'')
  return title+(l.kind==='shape'?' · '+l.ink:'')+(l.stretch?T(' · Раширено'):'')+(l.flip?T(' · Пресликано'):'')+' · '+position(l,g)
}
function summary(){
  const s=state,[name,,,questions]=models[s.model]
  const report=el('section',null,'summary')
  report.append(el('h2',s.title),el('small',T('Кутија   /   Барање за понуда   /   ')+s.id+'   /   v'+s.version+T('   ·   Неиспратен нацрт')))
  const rows=el('dl'),missing=T('За потврда')
  function row(label,value){rows.append(el('dt',label),el('dd',value||missing))}
  row(T('Тип на кутија'),name)
  row(T('Предлог за отворање'),mechanisms[structure()])
  row(T('Конструкциски јазичиња'),tabSummary())
  row(T('Внатрешни мерки'),s.dims.join(' × ')+T(' мм (должина × ширина × висина)'))
  row(T('Количина'),s.qty+(s.qty===1?T(' парче'):T(' парчиња')))
  row(T('Производ и намена'),s.product.trim())
  questions.forEach((q,i)=>row(q,s.questions[s.model][i].trim()))
  row(T('Материјал'),materials[s.board]);row(T('Основна боја'),s.base)
  row(T('Печат'),s.printing.trim())
  row(T('Печатени површини'),[hasArt(false)||s.spec.service===1?T('Однадвор'):'',printsInside()?T('Одвнатре'):''].filter(Boolean).join(' · ')||T('Без печат'))
  row(T('Завршница и боја'),[choices.finish[s.spec.finish],choices.spot[s.spec.spot],s.spec.colorNote].filter(Boolean).join(' · '))
  row(T('Конструкција'),[choices.tooling[s.spec.tooling],choices.windowFace[s.spec.windowFace],choices.supplied[s.spec.supplied]].join(' · '))
  row(T('Подготовка и проверка'),[choices.service[s.spec.service],choices.proof[s.spec.proof]].join(' · '))
  row(T('Производство'),choices.speed[s.spec.speed])
  row(T('Водилки'),T('Напуст ')+s.spec.bleed+T(' мм · безбедна зона ')+s.spec.safe+T(' мм'))
  if(s.spec.foodContact)row(T('Контакт со храна'),T('Да · за потврда'))
  const cost=estimate()
  row(T('Примерна цена'),money(cost.unit)+T(' / парче · ')+money(cost.total)+T(' вкупно (вкл. превоз ')+money(cost.freight)+T(' и ДДВ ')+money(cost.tax)+')')
  if(s.approval)row(T('Локална проверка'),s.approval)
  row(T('Преземање'),shipping[s.delivery]+(s.delivery===2?'':' · '+(s.town.trim()||T('Место за потврда'))))
  row(T('Посакуван датум'),s.date?s.date.split('-').reverse().join('.'):'')
  if(s.reference.trim())row(T('Претходна понуда / нацрт'),s.reference)
  if(s.notes.trim())row(T('Забелешки и прашања'),s.notes)
  report.append(rows)
  const alerts=preflight()
  if(structure()===0&&s.faces.slice(0,2).some(f=>f.layers.some(printed)))alerts.push(T('Да се провери печатот на спојот на клапните.'))
  if(structure()===3&&s.faces.slice(2).some(f=>f.layers.some(printed)))alerts.push(T('Да се провери печатот на работ на одделниот капак.'))
  if(s.model===4)alerts.push(T('Потребна е рачна проверка на обликот. Правоаголниот приказ е приближен.'))
  if(s.model===1||s.model===2||s.spec.foodContact)alerts.push(T('Да се потврдат соодветноста за контакт со храна и просторот до капакот.'))
  if(s.faces.some(f=>f.layers.some(l=>printed(l)&&['sun','sonne'].includes(l.image))))alerts.push(T('Дизајнот содржи пример со сонце. Замени го ако сакаш свое лого.'))
  if(s.faces.some(f=>f.checks&&(f.bg||s.base)===f.ink||f.layers.some(l=>printed(l)&&l.ink===(f.bg||s.base))))alerts.push(T('Провери го контрастот. Мастилото и подлогата имаат иста боја.'))
  let wrapped=false
  for(const reverse of printsInside()?[false,true]:[false]){
  const surface=surfaces(reverse)
  report.append(el('h3',reverse?T('Внатрешни страни'):T('Надворешни страни')))
  const grid=el('div',null,'faceGrid')
  if(surface.some(f=>f.layers.filter(printed).length>2||f.layers.some(l=>l.message?.length>90)))grid.classList.add('extended')
  for(const [i,f] of surface.entries()){
    const area=el('div',null,'faceRow'),description=el('div')
    description.append(el('b',frames[i].name+' · '+(f.bg||baseColor(reverse))))
    const lines=[]
    if(f.checks)lines.push(T('Карирана лента · ')+f.ink)
    const seen=new Set()
    for(const {source,layer,g} of printLayers(ctx,i,reverse)){
      seen.add(layer)
      if(source!==i)wrapped=true
      lines.push(source===i?printedLine(layer,g):T('Продолжение од „')+frames[source].name+(english?'” · ':'“ · ')+layerName(layer))
    }
    for(const l of f.layers)if(l.band&&printed(l)&&!seen.has(l))lines.push(printedLine(l,bandSegment(l,i,i,reverse)))
    if(!lines.length)lines.push(T('Без текст и слика'))
    for(const line of lines)description.append(el('p',line))
    area.append(preview(i,reverse),description);grid.append(area)
  }
  report.append(grid)
  }
  if([...s.faces.slice(2),...s.inner.slice(2)].some(f=>f.layers.some(l=>l.band&&printed(l))))report.append(el('small',T('Кај сликите на страничните ѕидови, поместувањето се мери по обемот од почетната страна.')))
  if(wrapped)alerts.push(T('Провери го совпаѓањето на дизајнот преку рабовите со производителот на конечниот крој.'))
  if(alerts.length)rows.after(el('p',alerts.join(' '),'notice'))
  report.append(el('small',T('Прикажани се видливите слоеви, од долу нагоре. X и Y го означуваат центарот на слојот во проценти од ширината и висината на страната, мерено од горниот лев агол. Оригиналните слики се приложуваат одделно.')))
  report.append(el('p',T('Ништо не е испратено. Производителот ги потврдува конструкцијата, материјалот, минималната количина, печатот, цената, ДДВ, испораката и рокот. Пред производство одделно се одобруваат понудата и конечната подготовка за печат на фабричкиот шаблон.'),'notice'))
  return report
}
$('review').onclick=()=>{
  if(!validateNumbers()){
    selectTab('box');document.querySelector('[aria-invalid=true]').focus();return
  }
  if(uploading){toast(T('Сликата се вчитува. Почекај малку.'));return}
  modal(T('Барање за понуда'),'report')
  const downloads=el('div',null,'row wrap downloads')
  downloads.append(button('3D · PNG',photo),button(T('Крој · PDF'),()=>diePDF(false,true)),button(T('Крој · SVG'),()=>dieline(false)),button(T('Дизајн · SVG'),()=>dieline(false,true)),button('JSON',exportFile))
  if(printsInside())downloads.append(button(T('Одвнатре · SVG'),()=>dieline(true,true)))
  content.append(downloads,summary())
  actions.append(button(T('Копирај'),()=>copyText(content.querySelector('.summary').innerText)),button(T('Проверка'),proofDialog))
  actions.append(button(T('Измени'),closeDialog),button(T('Печати / PDF'),()=>window.print(),'primary'))
}
listen(window,'beforeprint',()=>{
  const list=dialog.open&&dialog.classList.contains('basketReport')
  const design=()=>validateNumbers()&&!uploading?summary():el('p',T('Провери ги мерките, количината и сликите пред печатење.'))
  $('paper').replaceChildren(list?basketReport():design())
})
listen(window,'afterprint',()=>$('paper').replaceChildren())
startEditor(session)
