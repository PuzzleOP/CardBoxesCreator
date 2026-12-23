// Offline starting points, independent of supplier inventory or prices.
const productIdeas=[
  [T('Шише со капалка'),/dropper|serum|капалк|серум/i,4,[38,38,108],6,1],
  [T('Тегла или свеќа'),/jar|candle|тегл|свеќ/i,4,[82,82,96],7,0],
  [T('Шише'),/bottle|шиш/i,4,[86,86,316],6,2],
  [T('Козметика'),/cosmetic|cream|soap|козмет|крем|сапун/i,4,[41,41,116],6,1],
  [T('Пица'),/pizza|пица/i,1,[300,300,35],8,0],
  [T('Торта или колачи'),/cake|bakery|pastry|торт|колач|пецив/i,2,[235,235,155],6,0],
  [T('Подарок'),/gift|watch|jewel|подар|часовник|накит/i,3,[176,116,61],9,1],
  [T('Пратка'),/mail|shipping|post|parcel|пратк|испорак|пошт/i,0,[296,216,106],8,0],
  [T('Малопродажба'),/retail|carton|малопродаж/i,4,[76,46,136],6,1]
]
$('recommend').onclick=()=>{
  modal(T('Предложи кутија'),'suggestBox')
  function field(label,id,type){
    const node=el('label',label,'question'),input=el(type==='select'?'select':'input')
    input.id=id
    if(type!=='select')input.type=type
    node.append(input);content.append(node)
    return input
  }
  const product=field(T('Што ќе спакуваш?'),'planProduct','text')
  product.maxLength=140;product.placeholder=T('На пример, серум или свеќа');product.value=state.product
  const type=field(T('Производ или намена'),'planType','select')
  options(type,productIdeas.map(p=>p[0]))
  const grid=el('div',null,'sizeInputs')
  const inputs=[T('Должина'),T('Ширина'),T('Висина'),T('Простор по раб')].map((name,i)=>{
    const label=el('label',name+T(' (мм)')),input=el('input')
    Object.assign(input,{type:'number',min:i===3?0:.01,max:3000,step:'any',required:true})
    label.append(input);grid.append(label)
    return input
  })
  inputs[3].value=2
  content.append(grid)
  const run=field(T('Количина'),'planQty','number')
  Object.assign(run,{min:1,max:1000000,required:true,value:state.qty})
  const quantities=el('div',null,'row segment')
  for(const [label,n] of [[T('Примерок'),1],[T('Прва серија'),100],[T('Дополнување'),500]]){
    quantities.append(button(label+' · '+n,()=>{run.value=n;update()},''))
  }
  content.append(quantities)
  const result=el('div');result.id='suggestion';result.setAttribute('aria-live','polite')
  content.append(result,el('small',T('Локален предлог со примерни мерки. Измери го производот и провери го картонот со производителот. Дизајнот се задржува.')))
  const apply=button(T('Примени предлог'),()=>update(true),'primary')
  actions.append(button(T('Откажи'),closeDialog),apply)
  function update(save=false){
    const [title,,model,,board,finish]=productIdeas[+type.value]
    ;[1,100,500].forEach((n,i)=>pressed(quantities.children[i],+run.value===n))
    const dims=inputs.slice(0,3).map(f=>Math.ceil(+f.value+2*+inputs[3].value))
    apply.disabled=![...inputs,run].every(f=>f.validity.valid)||dims.some(d=>d<1||d>3000)
    if(apply.disabled){result.textContent=T('Провери ги мерките и количината.');return}
    const match=formats.filter(([,m,...size])=>m===model&&size.every((v,i)=>v>=dims[i]))
      .sort((a,b)=>a[2]*a[3]*a[4]-b[2]*b[3]*b[4])[0]
    result.replaceChildren(el('b',mechanisms[model]+' · '+dims.join(' × ')+T(' мм')),
      el('div',materials[board]+' · '+choices.finish[finish]+' · '+qtyText(+run.value)))
    if(match)result.append(el('small',T('Најмал примерен формат што одговара')+' · '+match[0]+' · '+match.slice(2).join(' × ')+T(' мм')))
    if(save){
      change('',()=>{
        Object.assign(state,{product:product.value.trim()||title,model,dims,qty:+run.value})
        if(model===4)state.construction=4
        if(state.board!==board)setBoard(board)
        state.spec.finish=finish
      })
      closeDialog();home();syncUI()
    }
  }
  function choose(index){
    type.value=index
    productIdeas[index][3].forEach((v,i)=>inputs[i].value=v)
    update()
  }
  const detect=()=>productIdeas.findIndex(([,pattern])=>pattern.test(product.value))
  const initial=detect()
  choose(initial>=0?initial:productIdeas.findIndex(p=>p[2]===state.model))
  product.oninput=()=>{const i=detect();if(i>=0&&+type.value!==i)choose(i)}
  type.onchange=()=>choose(+type.value)
  for(const f of [...inputs,run])f.oninput=()=>update()
  product.focus()
}

function checkCount(){
  const n=printIssues().length
  $('liveCheck').textContent=T('Проверка')+' · '+n
  $('liveCheck').dataset.alert=n>0
}
$('liveCheck').onclick=()=>{
  modal(T('Проверка пред печат'))
  const issues=printIssues()
  content.append(el('small',issues.length?T('Избери предупредување за да го уредиш слојот.'):T('Нема автоматски предупредувања. Потребна е проверка на финалниот крој и боите од производителот.')))
  for(const {text,reverse,i,l} of issues){
    if(!l){content.append(el('p',text,'notice'));continue}
    const item=button('',()=>{
      closeDialog();switchSurface(reverse,false)
      selected[i]=l.id;frontOn(i)
      if(l.band)showBand(i,l)
      else{setFlat(true);focusSettings()}
    },'secondary issue')
    item.append(el('b',layerName(l).slice(0,80)),el('small',text));content.append(item)
  }
  actions.append(button(T('Назад'),closeDialog),button(T('Преглед на барање'),()=>$('review').click(),'primary'))
}
$('clearBoth').onclick=()=>confirmAction(T('Исчисти однадвор и одвнатре'),T('Ќе се избришат сите слоеви и бои од двете површини. Мерките и деталите остануваат.'),T('Исчисти'),()=>{
  change('',()=>{
    state.faces=Array.from({length:6},emptyFace);state.inner=Array.from({length:6},emptyFace)
    state.base=stock();state.spec.innerBase=''
  })
  selected.fill(null);syncUI()
})
function starterLayout(){
  const title=state.product.trim()||state.title
  const items=[
    [2,title,T('Поднаслов')],[5,T('Состав'),T('Состојки  ________')],
    [3,T('Податоци за производот'),'LOT ________  /  EXP ________'],[4,T('Упатство за отворање'),T('Отвори одозгора')]
  ]
  change('',()=>{
    for(const [i,headline,caption] of items){
      const f=surfaces()[i],dark=i===4||i===5
      f.bg??=dark?'#133f3a':'#fff6df'
      const ink=dark?'#fff6df':'#133f3a'
      const layers=[
        {...newLayer('shape'),shape:2,aspect:800,ink:'#ef6b38',size:62,y:20},
        {...newLayer('text'),message:headline,ink,font:'serif',size:66,y:45},
        {...newLayer('text'),message:caption,ink,bold:false,size:33,y:79}
      ]
      for(const l of layers)fitToPanel(l,i)
      f.layers.push(...layers);selected[i]=layers[1].id
    }
  })
  closeDialog();frontOn(2);faceUI()
}
