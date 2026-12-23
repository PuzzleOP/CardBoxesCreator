// Requests stay on this device. A basket item freezes both the design
// and its estimate, so edits to the current draft cannot change it.
const basketKey='quote-basket-v1'
let basket=session?.basket||[]
async function storeBasket(next){
  try{if(db)await operation('put',next,basketKey)}
  catch{toast(T('Нема автоматско зачувување. Преземи копија преку „Мои дизајни“.'));return false}
  basket=next
  basketUI()
  return true
}
function basketUI(){
  $('basket').textContent=T('Корпа за понуда')+' ('+basket.length+')'
}
function basketReport(){
  const report=el('section',null,'summary')
  report.append(el('h2',T('Корпа за понуда')),el('small',T('Локална листа со примерни цени. Секоја ставка има своја подготовка и испорака. Ништо не се испраќа.')))
  let total=0
  for(const [i,{design:s,cost}] of basket.entries()){
    const div=el('div',null,'quoteLine')
    total+=cost.total
    const kind=s.model===4?s.construction:s.model
    div.append(el('h3',(i+1)+'. '+s.title+' · '+s.id+' / v'+s.version),
      el('p',models[s.model][0]+' · '+mechanisms[kind]+' · '+s.dims.join(' × ')+T(' мм')),
      el('p',[materials[s.board],choices.finish[s.spec.finish],choices.speed[s.spec.speed],shipping[s.delivery]].join(' · ')),
      el('b',qtyText(s.qty)+' · '+money(cost.unit)+T(' / парче · ')+money(cost.total)))
    report.append(div)
  }
  report.append(el('h3',T('Вкупно')+' · '+money(total)))
  return report
}
function showBasket(){
  modal(T('Корпа за понуда'),'basketReport')
  if(!basket.length){
    content.append(el('p',T('Додај го тековниот дизајн преку „Цена“ за да споредиш повеќе понуди.')))
    return
  }
  const report=basketReport()
  const plain=[...report.querySelectorAll('h2,small,h3,p,b')].map(el=>el.textContent).join('\n')
  for(const [index,line] of report.querySelectorAll('.quoteLine').entries()){
    const item=basket[index],controls=el('div',null,'row wrap')
    controls.append(button(T('Копирај'),()=>confirmAction(T('Копирај во ново барање?'),T('Ќе се замени тековниот нацрт. Оригиналот останува зачуван. Повторно провери ги количината и рокот.'),T('Копирај'),async()=>{
      try{
        const next=await validateProject(item.design)
        next.id=fresh().id;next.approval='';next.version=1;next.date=''
        next.reference=item.design.id+' / v'+item.design.version
        replace(next)
      }catch{toast(T('Верзијата не може да се отвори.'))}
    })),button('JSON',()=>download(new Blob([JSON.stringify({kutija:4,design:item.design})],{type:'application/json'}),item.design.id+'.json')),
    button(T('Избриши'),()=>confirmAction(T('Отстрани од корпата?'),item.design.title,T('Избриши'),async()=>{
      if(await storeBasket(basket.filter(v=>v!==item)))showBasket()
    })))
    line.append(controls)
  }
  content.append(report)
  if(!db)content.append(el('small',T('Нема пристап до локалната меморија.')))
  actions.append(button(T('Копирај текст'),()=>copyText(plain)),button(T('Печати / PDF'),()=>window.print(),'primary'))
}
$('basket').onclick=showBasket
$('addBasket').onclick=async()=>{
  if(!validateNumbers()){selectTab('box');return}
  if(uploading||!ready){toast(T('Почекај да се вчитаат сликите.'));return}
  $('addBasket').disabled=true
  try{
    const item={design:packed(state),cost:estimate()}
    if(await storeBasket([...basket,item]))showBasket()
  }finally{$('addBasket').disabled=false}
}
