function selectTab(next){
  tab=next
  document.querySelectorAll('[data-tab]').forEach(b=>{
    const selected=b.dataset.tab===tab
    pressed(b,selected);$(b.dataset.tab).hidden=!selected
  })
  $('inspector').scrollTop=0
  if(next==='design'){faceUI();checkCount()}
  if(next==='details')specUI()
  if(next==='price'||next==='details')priceUI()
  redraw()
}
document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>selectTab(b.dataset.tab))
const refreshBase=palette('palette',colors,colorNames,v=>{
  change('base',()=>state.base=v);refreshBase(v);faceUI()
})
const refreshScene=palette('scenePalette',[defaultScene,'#ffffff','#eae1d7','#bdd2e7','#393e48'],[T('Сива'),T('Бела'),T('Песочна'),T('Сина'),T('Темна')],v=>{
  change('scene',()=>state.scene=v);refreshScene(v)
})
$('scene').onclick=()=>$('popover').hidden=!$('popover').hidden
listen(document,'pointerdown',e=>{if(!e.target.closest('#scene,#popover'))$('popover').hidden=true})
function expand(){
  const on=stage.classList.toggle('full')
  $('expand').replaceChildren(icon(on?'shrink':'expand'))
  $('expand').title=on?T('Намали го приказот'):T('Прошири го приказот')
  $('expand').setAttribute('aria-label',$('expand').title)
  $('app').querySelector('aside').inert=on
  document.querySelector('header').inert=on
}
$('expand').onclick=expand
$('reset').onclick=home
$('volume').onclick=()=>setFlat(false)
$('net').onclick=showSheet
$('openBox').onclick=toggleLid
$('flat').onclick=()=>setFlat(true)
$('startDesign').onclick=()=>selectTab('design')
$('zoomOut').onclick=()=>magnify(zoom-10)
$('zoomIn').onclick=()=>magnify(zoom+10)
$('scale').onclick=()=>{resetZoom();redraw()}
$('undo').onclick=()=>travel(past,future)
$('redo').onclick=()=>travel(future,past)
$('rename').onclick=()=>rename()
$('library').onclick=library
listen(document,'keydown',e=>{
  if(dialog.open)return
  if(e.key==='Escape'){
    if(!$('popover').hidden)$('popover').hidden=true
    else if(stage.classList.contains('full'))expand()
  }
  if(!e.ctrlKey&&!e.metaKey||e.target.matches('input,textarea,select'))return
  const key=e.key.toLowerCase()
  if(key==='z'||key==='y'){
    e.preventDefault()
    $(key==='y'||e.shiftKey?'redo':'undo').click()
  }
})
options($('side'),frames.map(f=>f.name))
frames.forEach((f,i)=>{
  const b=button('',()=>frontOn(i),'floating')
  b.innerHTML=sideIcon(i);b.append(f.name)
  $('sides').append(b)
})
$('side').onchange=e=>frontOn(+e.target.value)
function validateNumbers(){
  const dimOk=axes.map(id=>{
    const valid=$(id).validity.valid
    $(id).setAttribute('aria-invalid',String(!valid))
    return valid
  }).every(Boolean)
  $('dimError').textContent=dimOk?'':T('Внеси цели броеви од 1 до 3000 мм.')
  const qtyOk=$('qty').validity.valid
  $('qty').setAttribute('aria-invalid',String(!qtyOk))
  $('qtyError').textContent=qtyOk?'':T('Внеси цел број од 1 до 1 000 000.')
  return dimOk&&qtyOk
}
axes.forEach((id,i)=>{
  $(id).oninput=()=>{
    validateNumbers()
    if($(id).validity.valid)change(id,()=>state.dims[i]=+$(id).value)
  }
})
function qtyUI(){
  const value=$('qty').value
  $('qty').style.setProperty('--digits',clamp(value.length,1,8))
  $('unit').textContent=+value===1?T('парче'):T('парчиња')
  $('less').disabled=+value===1;$('more').disabled=+value===1000000
}
$('qty').oninput=()=>{
  qtyUI();validateNumbers()
  if($('qty').validity.valid)change('qty',()=>state.qty=+$('qty').value)
}
for(const [id,n] of [['less',-1],['more',1]]){
  $(id).onclick=()=>{$('qty').value=clamp(state.qty+n,1,1000000);$('qty').oninput()}
}
$('choose').onclick=()=>{
  modal(T('Тип на кутија'))
  content.append(el('small',T('Мерките се примери. Со промена на типот, дизајнот останува на истите страни. Производителот ги потврдува конструкцијата и мерките.')))
  models.forEach(([label,dims,use],i)=>{
    const option=button('',()=>{
      if(state.model!==i){
        change('',()=>{state.model=i;state.dims=[...dims]})
        if(net||opened||flat){resetZoom();syncUI()}
        else{syncUI();home()}
      }
      closeDialog()
    },'option'+(state.model===i?' current':''))
    option.innerHTML=miniature(i)
    const text=el('div',label)
    text.append(el('small',(i===4?T('Избери начин на отворање'):mechanisms[i])+' · '+dims.join(' × ')+T(' мм')))
    option.append(text);content.append(option)
  })
}
$('measure').onclick=()=>{
  modal(T('Внатрешни димензии'))
  const diagram=el('div')
  diagram.innerHTML='<svg class="diagram" viewBox="0 0 400 212" role="img" aria-label="'+T('Должината е долж предниот раб, ширината оди кон задниот, а висината од дното до капакот.')+'"><defs><marker id="tip" markerWidth="7" markerHeight="7" refX="3" refY="3" orient="auto-start-reverse"><path fill="#de4814" d="M0 0 6 3 0 6Z"/></marker></defs><g stroke="#805c3a" stroke-linejoin="round"><path fill="#b8844e" d="M55 67 135 18 333 18V118L254 167H55Z"/><path fill="#d29c61" d="M55 67 135 18V118L55 167Z"/><path fill="#ffdfaf" d="M55 167 135 118H333L254 167Z"/><path fill="#f7cd9344" d="M55 67H254V167H55ZM254 67 333 18V118L254 167Z"/></g><g stroke="#de4814" stroke-width="2" marker-start="url(#tip)" marker-end="url(#tip)"><path d="M61 178H248"/><path d="M343 27V111"/><path d="M267 174 334 132"/></g><g font-size="14" text-anchor="middle" font-weight="600"><text x="155" y="201">'+T('Должина')+'</text><text transform="translate(365 68) rotate(-90)">'+T('Висина')+'</text><text transform="translate(317 165) rotate(-32)">'+T('Ширина')+'</text></g></svg>'
  content.append(diagram,el('p',T('Измери го производот со подлогата, заштитата и украсите. Остави простор до капакот. Внеси ги внатрешните мерки во милиметри (1 см = 10 мм).')),el('small',T('Ако не си сигурен колку простор е потребен, запиши ги мерките на производот во „Детали“ и побарај проверка. Опсегот во уредувачот не е производствено ограничување.')))
}
options($('construction'),mechanisms)
$('construction').onchange=e=>{
  change('',()=>state.construction=+e.target.value)
  syncUI()
}
options($('board'),materials);options($('delivery'),shipping)
for(const k of fields)$(k).oninput=e=>change(k,()=>state[k]=e.target.value)
for(const k of ['board','delivery'])$(k).onchange=e=>{
  change('',()=>{if(k==='board')setBoard(+e.target.value);else state[k]=+e.target.value})
  specUI();faceUI();refreshBase(state.base)
  $('townLabel').hidden=state.delivery===2
}
function syncUI(){
  $('project').textContent=state.title
  const [name,,,questions]=models[state.model]
  $('thumb').innerHTML=miniature(structure());$('model').textContent=name
  $('customHint').hidden=state.model!==4
  $('construction').value=state.construction
  $('mechanism').textContent=mechanisms[structure()]
  $('openBox').title=mechanisms[structure()]
  axes.forEach((k,i)=>$(k).value=state.dims[i]);$('qty').value=state.qty
  qtyUI();validateNumbers();refreshBase(state.base);refreshScene(state.scene)
  for(const k of [...fields,'board','delivery'])$(k).value=state[k]
  $('townLabel').hidden=state.delivery===2
  $('food').hidden=![1,2].includes(state.model)
  $('questions').replaceChildren(...questions.map((q,i)=>{
    const label=el('label',q),input=el('input')
    input.maxLength=140;input.placeholder=T('За потврда');input.value=state.questions[state.model][i]
    input.oninput=()=>change('q'+i,()=>state.questions[state.model][i]=input.value)
    label.append(input);return label
  }))
  specUI();priceUI();faceUI();historyUI();viewUI();redraw()
  if(tab==='design')checkCount()
}
