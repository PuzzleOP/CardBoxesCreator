const money=n=>n.toLocaleString(english?'en-US':'de-DE',{minimumFractionDigits:2,maximumFractionDigits:2})+T(' ден.')
const qtyText=n=>n.toLocaleString(locale)+(n===1?T(' парче'):T(' парчиња'))
function hasArt(reverse){
  return baseColor(reverse)!==(reverse?liner():stock())||surfaces(reverse).some(f=>f.bg||f.checks||f.layers.some(printed))
}
const printsInside=()=>state.spec.insidePrint||hasArt(true)
function setBoard(index){
  const bare=state.base===stock()
  state.board=index
  if(bare)state.base=stock()
  state.spec.boardRate=boardPrices[index]
}
function bindSpec(key){
  const input=$(key)
  if(choices[key])options(input,choices[key])
  input[input.type==='text'||input.type==='number'?'oninput':'onchange']=()=>{
    if(!input.validity.valid)return
    const value=input.type==='checkbox'?input.checked:input.type==='text'?input.value:+input.value
    change('spec-'+key,()=>state.spec[key]=value)
    if(key==='insidePrint'&&value){selectTab('design');switchSurface(true)}
    if(key==='boardRate')boardInfo()
  }
}
for(const [key,[label]] of Object.entries(rateFields)){
  const input=el('input'),row=el('label',label)
  input.type='number';input.id=key;input.required=true;input.min=0;input.max=rateLimit(key);input.step=.01
  row.append(input);$(key==='freight'?'shippingCost':'rates').append(row)
  input.onblur=()=>{if(!input.validity.valid){input.value=state.spec[key];toast(T('Врати ја последната важечка вредност.'))}}
}
for(const k of [...Object.keys(choices),...Object.keys(rateFields),'foodContact','insidePrint','colorNote'])bindSpec(k)
$('resetRates').onclick=()=>{
  change('',()=>{for(const [key,[,v]] of Object.entries(rateFields))state.spec[key]=v
    state.spec.boardRate=boardPrices[state.board]})
  specUI()
}
options($('shipMethod'),shipping)
$('shipMethod').onchange=e=>{$('delivery').value=e.target.value;$('delivery').dispatchEvent(new Event('change'))}
function specUI(){
  for(const [key,value] of Object.entries(state.spec)){
    if(!$(key))continue
    if(typeof value==='boolean')$(key).checked=value
    else $(key).value=value
  }
  boardInfo()
  $('shipMethod').value=state.delivery
}
function boardInfo(){
  $('boardInfo').textContent=T('Приближна дебелина ')+boardDepth[state.board]+T(' мм · ')+money(state.spec.boardRate)+T('/м². Промената на картон ја обновува тарифата.')
}
let areaCache={}
function boardArea(){
  const key=[structure(),state.spec.tabScale,state.spec.straightTuck,...state.dims].join('/')
  if(key!==areaCache.key){
    const area=flatParts(false).reduce((sum,p)=>sum+p.h*(p.w-p.shape[3][0]),0)/1e6
    areaCache={key,area}
  }
  return areaCache.area
}
function estimate(q=state.qty){
  const s=state.spec
  const sides=Number(hasArt(false)||s.service===1)+Number(printsInside())
  const area=boardArea()*(1+s.waste/100)
  const board=area*s.boardRate
  const ink=area*(s.press*sides+[0,8,11,20][s.finish]+(s.spot?22:0))
  const labor=s.work+[0,3,0,0][s.tooling]+(s.windowFace?4:0)+2*s.supplied
  const setup=s.setup+(s.tooling===2?s.toolingFee:0)+[0,250,850][s.proof]
  const factor=[1,1.25,.93][s.speed]*(q>=1000?.82:q>=500?.87:q>=250?.92:q>=100?.97:1)
  const freight=state.delivery===2?0:s.freight
  const variable=(board+ink+labor)*factor*q
  const round=n=>Math.round(n*100)/100
  const net=round(setup+variable+freight),tax=round(net*s.tax/100),total=round(net+tax)
  return {area,sides,variable,setup,freight,net,tax,total,unit:total/q}
}
function priceUI(){
  const q=state.qty,p=estimate()
  $('insidePrint').checked=printsInside()
  $('insidePrint').disabled=hasArt(true)
  $('insidePrint').parentElement.title=hasArt(true)?T('Отстрани ги внатрешните бои и слоеви за да го исклучиш печатот.'):''
  $('capacity').textContent=Number((state.dims.reduce((a,b)=>a*b)/1e6).toPrecision(4)).toLocaleString(locale,{maximumFractionDigits:6})+T(' л')
  $('estimate').textContent=money(p.unit)+T(' / парче →')
  if(tab!=='price')return
  $('perItem').textContent=money(p.unit);$('total').textContent=money(p.total)
  $('totalLabel').textContent=T('Вкупно за ')+qtyText(q)
  function priceRow(tag,columns){
    const row=el(tag)
    row.append(...columns.map(v=>el('span',v)))
    $('breaks').append(row)
    return row
  }
  $('breaks').replaceChildren()
  priceRow('div',[T('Парчиња'),T('По парче'),T('Вкупно')])
  for(const n of [...new Set([1,100,250,500,1000,q])].sort((a,b)=>a-b)){
    const r=estimate(n),row=priceRow('button',[n.toLocaleString(locale),money(r.unit),money(r.total)])
    pressed(row,q===n)
    row.title=n===1?T('Примерок'):qtyText(n)
    row.onclick=()=>{
      change('',()=>state.qty=n);$('qty').value=n;qtyUI();validateNumbers()
      $('breaks').querySelector('[aria-pressed=true]').focus({preventScroll:true})
    }
  }
  const breakdown=$('breakdown')
  breakdown.replaceChildren()
  for(const [label,value] of [
    [T('Површина со отпад'),p.area.toFixed(4)+T(' м²')],[T('Печатени површини'),p.sides],
    [T('Материјал и изработка'),money(p.variable)],[T('Подготовка и проби'),money(p.setup)],
    [T('Испорака'),money(p.freight)],[T('Нето'),money(p.net)],[T('ДДВ'),money(p.tax)]
  ]){
    const line=el('div',null,'row between');line.append(el('span',label),el('b',value));breakdown.append(line)
  }
  breakdown.append(el('small',T('Попуст за 100 / 250 / 500 / 1.000 парчиња од 3 / 8 / 13 / 18 % на материјал и изработка. Брзо +25 %, економично −7 %. Дизајнерски услуги се договараат одделно.')))
  $('freight').disabled=state.delivery===2
  const date=new Date()
  for(let days=[10,5,15][state.spec.speed]+state.spec.proof;days;){
    date.setDate(date.getDate()+1)
    if(date.getDay()%6)days--
  }
  $('eta').textContent=T('Примерен крај на изработка до ')+date.toLocaleDateString(locale)+T(' ако се започне денес, без празници и транспорт. Внеси трошок за превоз според договор.')
}
$('estimate').onclick=()=>selectTab('price')

// Share only the physical configuration. The editable artwork and contact
// details are deliberately excluded, and no remote service is involved.
function shareSpec(){
  const {dims,board,qty,model,construction,spec}=state
  const settings=Object.fromEntries([...Object.keys(choices),'tabScale','straightTuck'].map(k=>[k,spec[k]]))
  const code='KUT1-'+btoa(JSON.stringify({dims,board,qty,model,construction,settings,inside:printsInside(),food:spec.foodContact}))
  modal(T('Сподели конфигурација'))
  const area=el('textarea'),error=el('small','','error')
  area.value=code;area.setAttribute('aria-label',T('Код за конфигурација'))
  content.append(el('p',T('Испрати го кодот за мерките, материјалот и опциите. Во него нема дизајн, тарифи или лични податоци. Залепи друг код за да ги примениш неговите опции.')),area,error)
  actions.append(button(T('Примени код'),()=>{
    try{
      const raw=area.value.trim()
      check(raw.startsWith('KUT1-')&&raw.length<2048)
      const data=JSON.parse(atob(raw.slice(5)))
      check(data.dims.length===3&&data.dims.every(v=>Number.isInteger(v)&&v>0&&v<=3000))
      check(Number.isInteger(data.qty)&&data.qty>=1&&data.qty<=1000000)
      for(const [key,items] of Object.entries({model:models,board:materials,construction:mechanisms}))check(Number.isInteger(data[key])&&items[data[key]])
      const settings=Object.fromEntries(Object.keys(choices).map(k=>[k,data.settings[k]]))
      settings.tabScale=data.settings.tabScale??100
      settings.straightTuck=data.settings.straightTuck??false
      check(typeof settings.straightTuck==='boolean')
      validateSpec({...defaultSpec(),...settings})
      check(typeof data.inside==='boolean'&&typeof data.food==='boolean')
      change('',()=>{
        if(data.board!==state.board)setBoard(data.board)
        Object.assign(state,{dims:data.dims,model:data.model,qty:data.qty,construction:data.construction})
        Object.assign(state.spec,settings,{insidePrint:data.inside,foodContact:data.food})
      })
      closeDialog();home();syncUI();selectTab('box')
    }catch{error.textContent=T('Провери го кодот за конфигурација.')}
  }),button(T('Копирај'),()=>copyText(area.value),'primary'))
  area.select()
}
$('shareSpec').onclick=shareSpec
const formats=[
  [T('Поштенска · S'),0,180,120,70],[T('Поштенска · M'),0,300,220,110],[T('Поштенска · L'),0,400,300,200],
  ...[7,9,12,14,16].map(n=>[T('Пица · ')+n+'″',1,Math.round(n*25.4),Math.round(n*25.4),40]),
  [T('Торта · S'),2,240,240,160],[T('Торта · L'),2,320,320,220],
  [T('Подарок'),3,180,120,65],[T('Подарок · L'),3,250,200,90],
  [T('Козметика'),4,45,45,120],[T('Малопродажба'),4,80,50,140],[T('Шише'),4,90,90,320]
]
$('findSize').onclick=()=>{
  modal(T('Избор на големина'))
  const unit=el('select'),axesRow=el('div',null,'sizeInputs'),gap=el('input'),suggest=el('div')
  const fields=state.dims.map((v,i)=>{
    const field=el('input'),label=el('label',[T('Должина'),T('Ширина'),T('Висина')][i])
    field.value=v;label.append(field);axesRow.append(label);return field
  })
  const gapLabel=el('label',T('Простор по раб'));gapLabel.append(gap);gap.value=0;axesRow.append(gapLabel)
  options(unit,[T('мм'),T('см'),T('инчи')]);unit.setAttribute('aria-label',T('Единици'))
  const search=el('input')
  search.type='search';search.placeholder=T('Пребарај производ или формат');search.setAttribute('aria-label',search.placeholder)
  let measureSearch=false
  search.oninput=()=>{
    const match=search.value.replaceAll(',','.').match(/^\s*(\d*\.?\d+)\s*[x×*]\s*(\d*\.?\d+)\s*[x×*]\s*(\d*\.?\d+)\s*(mm|cm|in|″|"|мм|см)?\s*$/i)
    measureSearch=!!match
    if(match){
      if(match[4]){
        const suffix=match[4].toLowerCase()
        unit.value=/mm|мм/.test(suffix)?0:/cm|см/.test(suffix)?1:2
        unit.onchange()
      }
      fields.forEach((f,i)=>f.value=match[i+1])
    }
    render()
  }
  search.placeholder=T('Производ или 80 × 50 × 140 mm')
  let multiplier=1
  unit.onchange=()=>{
    const next=[1,10,25.4][+unit.value]
    for(const f of [...fields,gap])f.value=+(+f.value*multiplier/next).toFixed(5)
    multiplier=next;render()
  }
  const info=el('small')
  function apply(model,dims,board,preset=false){
    change('',()=>{
      state.model=model;state.dims=dims
      if(model===4&&preset)state.construction=4
      if(board&&board!==state.board)setBoard(board)
    })
    closeDialog();home();syncUI()
  }
  function render(){
    suggest.replaceChildren();actions.replaceChildren()
    const dims=fields.map(f=>Math.ceil((+f.value+2*+gap.value)*multiplier-.0005))
    if([...fields,gap].some(f=>!f.validity.valid)||dims.some(v=>v>3000||v<1)){
      info.textContent=T('Провери ги мерките. Внатрешната мера мора да е од 1 до 3.000 мм.');return
    }
    const board=[8,8,6,9,6][structure()]
    info.textContent=T('Внатре ')+dims.join(' × ')+T(' мм · надвор приближно ')+dims.map(d=>+(d+boardDepth[state.board]*2).toFixed(2)).join(' × ')+T(' мм')
    const ranked=formats.map(([name,index,...size])=>({name,index,size,
      fits:size.every((d,i)=>d>=dims[i]),distance:Math.hypot(...size.map((d,i)=>d-dims[i]))}))
    ranked.sort((a,b)=>Number(b.fits)-Number(a.fits)||a.distance-b.distance)
    const query=measureSearch?'':search.value.trim().toLowerCase()
    const filtered=ranked.filter(r=>[r.name,models[r.index][0],models[r.index][2],r.size.join(' × ')].join(' ').toLowerCase().includes(query))
    if(!filtered.length)suggest.append(el('small',T('Нема таков формат. Можеш да ги примениш своите мерки.')))
    for(const item of filtered){
      const {name,index,size,fits}=item
      const option=button('',()=>apply(index,size,[8,8,6,9,6][index],true),'option')
      option.innerHTML=miniature(index)
      const text=el('div',name)
      text.append(el('small',size.join(' × ')+T(' мм · ')+(fits?T('Одговара'):T('Премало'))+' · '+materials[[8,8,6,9,6][index]]))
      option.append(text);suggest.append(option)
    }
    actions.append(button(T('Само мерки'),()=>apply(state.model,dims)),button(T('Мерки и ')+materials[board],()=>apply(state.model,dims,board),'primary'))
  }
  for(const f of [...fields,gap]){
    f.type='number';f.required=true;f.step='any';f.min=f===gap?0:.0001;f.oninput=render
  }
  content.append(el('p',T('Измери го производот. Просторот се додава од двете страни на секоја мера.')),unit,axesRow,info,el('h3',T('Најблиски примерни формати')),el('small',T('Изборот на формат ги менува типот, мерките и картонот. Провери ги мерките и печатот пред нарачка.')),search,suggest)
  render()
}
