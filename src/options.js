// Reuse existing board IDs when reading old designs. Costs are editable
// examples for comparing configurations, never a manufacturer's price list.
const boardColors=['#cea16a','#cea16a','#ffffff','#ba925d','#cea16a','#eeece6','#fffdf9','#bf8e55','#cfab73','#f4ede3']
const boardDepth=[1,0.45,0.5,3,1,0.6,0.5,0.42,1.5,2]
const boardPrices=[52,48,58,64,52,50,72,45,59,120]
const stock=()=>boardColors[state.board]
const liner=()=>state.board===5?'#bbbbaf':stock()
const shapeNames=[T('Правоаголник'),T('Елипса'),T('Линија'),T('Ленти'),T('Точки'),T('Рамка'),T('Ромб'),T('Ѕвезда')]
const choices={
  finish:[T('Без премаз'),T('Мат лак'),T('Сјаен лак'),T('Мека ламинација')],
  spot:[T('Без специјална боја'),T('Златна'),T('Сребрена')],
  tooling:[T('По договор'),T('Ласерско сечење'),T('Нов нож'),T('Постоен нож')],
  proof:[T('Основна проверка'),T('PDF проба'),T('Пробен отпечаток')],
  windowFace:[T('Без прозорец'),T('На капакот'),T('На предната страна')],
  speed:[T('Стандардно · 10 работни дена'),T('Брзо · 5 работни дена'),T('Економично · 15 работни дена')],
  supplied:[T('Расклопена'),T('Склопена')],
  service:[T('Сопствен дизајн'),T('Ќе приложам подготовка'),T('Барам дизајнер')]
}
const rateFields={
  boardRate:[T('Картон / м²'),52],press:[T('Печат / м² по површина'),24],setup:[T('Подготовка'),650],
  work:[T('Изработка / парче'),4],freight:[T('Испорака по нарачка'),0],tax:[T('ДДВ (%)'),0],
  toolingFee:[T('Нов нож'),1800],waste:[T('Отпад (%)'),12]
}
const defaultSpec=()=>({
  ...Object.fromEntries(Object.keys(choices).map(k=>[k,0])),
  ...Object.fromEntries(Object.entries(rateFields).map(([k,v])=>[k,v[1]])),
  tabScale:100,straightTuck:false,innerBase:'',foodContact:false,insidePrint:false,bleed:3,safe:3,colorNote:''
})
function validateSpec(spec){
  for(const [key,items] of Object.entries(choices))check(Number.isInteger(spec[key])&&!!items[spec[key]])
  for(const key of Object.keys(rateFields))check(Number.isFinite(spec[key])&&spec[key]>=0&&spec[key]<=rateLimit(key))
  for(const key of ['safe','bleed'])check(Number.isInteger(spec[key])&&spec[key]>=0&&spec[key]<=25)
  check(Number.isInteger(spec.tabScale)&&spec.tabScale>=30&&spec.tabScale<=100)
  check(!spec.innerBase||/^#[\da-f]{6}$/i.test(spec.innerBase))
}
const rateLimit=key=>['tax','waste'].includes(key)?100:1000000
function upcCode(value){
  if(!/^\d{11,12}$/.test(value))return null
  const start=value.slice(0,11)
  const sum=Array.from(start,(c,i)=>+c*(i%2?1:3)).reduce((a,b)=>a+b,0)
  const full=start+(10-sum%10)%10
  return value.length===11||value===full?full:null
}
