// Flat templates and the assembled model share the same hinge dimensions.
function tabSummary(){
  return state.spec.tabScale+'% · '+[T('Лепење'),T('Крилца и јазиче'),T('Крилца и јазиче'),T('Раб на капакот'),
    state.spec.straightTuck?T('Иста страна'):T('Спротивни страни')][structure()]
}
function tabControls(){
  const section=el('div'),label=el('label'),slider=el('input')
  slider.type='range';slider.min=30;slider.max=100;slider.value=state.spec.tabScale
  const describe=()=>label.firstChild.textContent=T('Конструкциски јазичиња')+' · '+tabSummary()
  label.append(' ',slider);section.append(label);describe()
  slider.oninput=()=>{change('tabs',()=>state.spec.tabScale=+slider.value);describe()}
  if(structure()===4){
    const input=el('input'),line=el('label',null,'row')
    input.type='checkbox';input.checked=state.spec.straightTuck
    input.onchange=()=>{change('',()=>state.spec.straightTuck=input.checked);describe()}
    line.append(input,T('Право затворање'));section.append(line)
  }
  return section
}
function dieButtons(){
  const group=el('div',null,'specGrid')
  for(const [title,action] of [
    [T('Празен крој · SVG'),()=>dieline()],[T('Крој со дизајн · SVG'),()=>dieline(inside,true)],
    [T('Празен крој · PDF'),()=>diePDF(inside,false)],[T('Крој со дизајн · PDF'),()=>diePDF(inside,true)],
    [T('Празен крој · DXF'),dieDXF],[T('Вчитај крој'),()=>$('dieFile').click()]
  ])group.append(button(title,action))
  return group
}
function dieCode(){
  const {model,construction,dims,spec}=state
  return ['KUTD1',model,construction,...dims,spec.tabScale,+spec.straightTuck,spec.windowFace,spec.bleed,spec.safe].join('-')
}
function cutLines(geo){
  const result=geo.edges.slice()
  for(const rect of geo.windows)rect.forEach((a,i)=>result.push({line:[a,rect[(i+1)%4]],fold:false}))
  return result
}
function dieDXF(){
  const geo=netGeometry(inside)
  const records=[999,dieCode(),0,'SECTION',2,'HEADER',9,'$INSUNITS',70,4,0,'ENDSEC',0,'SECTION',2,'ENTITIES']
  for(const {line:[a,b],fold} of cutLines(geo)){
    records.push(0,'LINE',8,fold?'CREASE':'CUT',62,fold?5:1,10,mm(a.x),20,mm(geo.height-a.y),11,mm(b.x),21,mm(geo.height-b.y))
  }
  records.push(0,'ENDSEC',0,'EOF','')
  download(new Blob([records.join('\r\n')],{type:'application/dxf'}),'template.dxf')
}
// Direct 1:1 PDF, independent of the browser's A4 quote print settings.
// Six reusable panel images are clipped under vector cut and crease lines.
function diePDF(reverse,art){
  const geo=netGeometry(reverse),{width,height}=geo
  const unit=Math.max(1,Math.ceil(Math.max(width,height)*72/25.4/14400))
  const k=72/25.4/unit,ops=[mm(k)+' 0 0 '+mm(-k)+' 0 '+mm(height*k)+' cm']
  const objects=[],resources=[]
  const stream=(data,dict='')=>['<< '+dict+' /Length '+data.length+' >>\nstream\n',data,'\nendstream']
  const path=pts=>pts.map(({x,y},n)=>mm(x)+' '+mm(y)+(n?' l':' m')).join(' ')
  if(art){
    const rgb=color=>color.slice(1).match(/../g).map(s=>mm(parseInt(s,16)/255)).join(' ')
    ops.push('q 1 j '+mm(2*state.spec.bleed)+' w')
    for(const {points,color} of inkBleeds(geo.parts,reverse))ops.push(rgb(color)+' RG '+path(points)+' h S')
    ops.push('Q')
    for(const i of frames.keys()){
      const c=faceRaster(i,reverse)
      const data=Uint8Array.from(atob(c.toDataURL('image/jpeg',.94).split(',')[1]),s=>s.charCodeAt(0))
      resources.push('/F'+i+' '+(i+5)+' 0 R')
      objects.push(stream(data,'/Type /XObject /Subtype /Image /Width '+c.width+' /Height '+c.height+' /BitsPerComponent 8 /ColorSpace /DeviceRGB /Filter /DCTDecode'))
    }
    for(const p of geo.parts){
      if(p.i<0){
        const color=flapColor(p,reverse)
        ops.push(rgb(color)+' rg '+path(p.vertices)+' h f')
        continue
      }
      const {w,h}=faceSize(p.i),m=p.print.translate(0,h).scale(w,-h)
      ops.push('q '+path(p.vertices)+' h W n '+[m.a,m.b,m.c,m.d,m.e,m.f].map(mm).join(' ')+' cm /F'+p.i+' Do Q')
    }
  }
  for(const fold of [false,true]){
    ops.push(fold?'0.08 0.35 0.8 RG 0.22 w [3 2] 0 d':'0.85 0.1 0.34 RG 0.22 w')
    for(const item of cutLines(geo))if(fold===item.fold)ops.push(path(item.line)+' S')
  }
  objects.unshift(['<< /Type /Catalog /Pages 2 0 R >>'],['<< /Type /Pages /Count 1 /Kids [3 0 R] >>'],
    ['<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+mm(width*k)+' '+mm(height*k)+'] /UserUnit '+unit+' /Resources << /XObject << '+resources.join(' ')+' >> >> /Contents 4 0 R >>'],
    stream(ops.join('\n')))
  const chunks=[],offsets=[]
  let bytes=0
  function append(...pieces){for(const piece of pieces){chunks.push(piece);bytes+=piece.length}}
  append('%PDF-1.7\n% '+dieCode()+'\n% Concept only - confirm tooling with manufacturer\n')
  objects.forEach((obj,i)=>{offsets.push(bytes);append((i+1)+' 0 obj\n',...obj,'\nendobj\n')})
  const xref=bytes
  append('xref\n0 '+(objects.length+1)+'\n0000000000 65535 f \n')
  for(const offset of offsets)append(String(offset).padStart(10,'0')+' 00000 n \n')
  append('trailer\n<< /Size '+(objects.length+1)+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n')
  download(new Blob(chunks,{type:'application/pdf'}),(reverse?'inside':'outside')+(art?'-proof':'-blank')+'.pdf')
}
// Infer dimensions only from one unambiguous set of four parallel creases.
// External cut contours are never substituted for the editor’s own hinges.
function detectStrip(text){
  const rows=text.trim().split(/\r?\n/).map(v=>v.trim()),lines=[]
  const unit=text.match(/\$INSUNITS\s+70\s+(\d+)/)?.[1]||'4'
  const scale=({1:25.4,4:1,5:10,6:1000})[unit]
  check(scale)
  for(let i=0;i<rows.length;i+=2){
    if(rows[i]!=='0'||rows[i+1]!=='LINE')continue
    const line={}
    for(let j=i+2;j<rows.length&&rows[j]!=='0';j+=2)line[rows[j]]=rows[j+1]
    if(!/fold|crease|score|bend/i.test(line[8]))continue
    lines.push([10,20,11,21].map(k=>+line[k]*scale))
  }
  return creaseDimensions(lines)
}
function creaseDimensions(lines){
  const groups=new Map(),results=new Map()
  for(const line of lines){
    if(!line.every(Number.isFinite))continue
    let [a,b,c,d]=line.map(Math.round)
    const horizontal=b===d
    if(horizontal)[a,b,c,d]=[b,a,d,c]
    if(a!==c||b===d)continue
    const key=[Math.min(b,d),Math.max(b,d),+horizontal].join('/')
    if(!groups.has(key))groups.set(key,new Set())
    groups.get(key).add(a)
  }
  for(const [key,xs] of groups){
    const X=[...xs].sort((a,b)=>a-b),[min,max,horizontal]=key.split('/').map(Number)
    if(X.length!==4||X[1]-X[0]!==X[3]-X[2])continue
    const values=[4,4,X[1]-X[0],X[2]-X[1],max-min,100,0,0,3,3]
    // A tuck flap can have four horizontal creases as well. Prefer the
    // strip with more transverse folds that span individual wall widths.
    const boundaries=[X[0]-values[3],...X,X[3]+values[3]]
    let support=0
    for(let j=1;j<boundaries.length;j++){
      const cross=groups.get([boundaries[j-1],boundaries[j],1-horizontal].join('/'))
      if(cross?.has(min))support++
      if(cross?.has(max))support++
    }
    if(!results.has(values.join())||results.get(values.join()).support<support)
      results.set(values.join(),{support,values})
  }
  const matches=[...results.values()].sort((a,b)=>b.support-a.support)
  check(matches.length&&matches[0].support!==matches[1]?.support)
  return matches[0].values
}
$('dieFile').onchange=async e=>{
  const file=e.target.files[0];e.target.value=''
  if(!file)return
  try{
    check(file.size<=20*1024*1024)
    const dxf=/\.dxf$/i.test(file.name),source=await (dxf?file:file.slice(0,4096)).text()
    const marker=source.match(/KUTD1((?:-\d{1,5}){10})(?![\d-])/)
    const values=marker?marker[1].slice(1).split('-').map(Number):dxf?detectStrip(source):
      /\.svg$/i.test(file.name)?svgCreases(await file.text()):/\.pdf$/i.test(file.name)?await pdfCreases(file):[]
    check(values.length===10)
    const [model,construction,a,b,c,tabScale,straight,windowFace,bleed,safe]=values
    check(models[model]&&mechanisms[construction]&&[a,b,c].every(v=>v>=1&&v<=3000)&&[0,1].includes(straight))
    const spec={...state.spec,tabScale,straightTuck:!!straight,windowFace,bleed,safe}
    validateSpec(spec)
    const message=(marker?'':T('Мерки од четири превои. Провери ги мерките и ориентацијата. Се користи стандарден крој со вметнувачки капак. '))+models[model][0]+' · '+[a,b,c].join(' × ')+T(' мм')
    confirmAction(T('Вчитај крој'),message,T('Примени'),()=>{
      change('',()=>Object.assign(state,{model,construction,dims:[a,b,c],spec}))
      home();syncUI();showSheet()
    })
  }catch{
    modal(T('Вчитај крој'))
    content.append(el('p',T('Избери крој од Кутија или датотека со четири паралелни превои. Во SVG и DXF означи ги со CREASE. Во PDF користи испрекинати векторски линии на првата страница.')))
  }
}
// Read inert vector geometry only. No imported element enters the document.
function svgCreases(text){
  const xml=new DOMParser().parseFromString(text,'image/svg+xml')
  const root=xml.documentElement
  check(root.localName==='svg'&&!xml.querySelector('parsererror,script,foreignObject'))
  const mmLength=value=>{
    if(!value)return 0
    const match=value.trim().match(/^([\d.]+)\s*(mm|cm|pt|in|px)?$/i)
    check(match)
    return +match[1]*({mm:1,cm:10,in:25.4,pt:25.4/72,px:25.4/96})[(match[2]||'px').toLowerCase()]
  }
  const vb=root.viewBox.baseVal
  let sx=25.4/96,sy=sx
  if(vb.width&&vb.height){
    sx=mmLength(root.getAttribute('width'))/vb.width
    sy=mmLength(root.getAttribute('height'))/vb.height
    check(sx||sy)
    sx||=sy;sy||=sx
    if(root.getAttribute('preserveAspectRatio')!=='none')sx=sy=Math.min(sx,sy)
  }
  const lines=[]
  for(const node of xml.querySelectorAll('line,path,polyline')){
    if(node.closest('defs,clipPath,mask,symbol'))continue
    let marked=false,m=new DOMMatrix()
    for(let item=node;item;item=item.parentElement){
      const attr=k=>item.getAttribute(k)||''
      const dash=item.style.strokeDasharray||attr('stroke-dasharray')
      if(/crease|fold|score|bend/i.test([item.id,attr('class'),attr('inkscape:label')].join(' '))||parseFloat(dash)>0)marked=true
      const t=item.transform?.baseVal.consolidate()?.matrix
      if(t)m=new DOMMatrix([t.a,t.b,t.c,t.d,t.e,t.f]).multiply(m)
    }
    if(!marked)continue
    const point=(x,y)=>[(m.a*x+m.c*y+m.e)*sx,(m.b*x+m.d*y+m.f)*sy]
    if(node.localName==='line'){
      const coord=k=>node[k].baseVal.value
      lines.push([...point(coord('x1'),coord('y1')),...point(coord('x2'),coord('y2'))])
      continue
    }
    // Absolute and relative straight segments, including implicit line-tos.
    const data=node.localName==='path'?node.getAttribute('d'):'M'+node.getAttribute('points')
    if(!data||/[^MmLlHhVvZz0-9eE.,+\s-]/.test(data))continue
    const tokens=data.match(/[MmLlHhVvZz]|[+-]?(?:\d*\.)?\d+(?:e[+-]?\d+)?/gi)||[]
    let j=0,x=0,y=0,op=''
    while(j<tokens.length){
      if(/^[a-z]$/i.test(tokens[j]))op=tokens[j++]
      if(!op||/z/i.test(op))break
      const rel=op===op.toLowerCase(),nextX=/v/i.test(op)?x:+tokens[j++]+(rel?x:0)
      const nextY=/h/i.test(op)?y:+tokens[j++]+(rel?y:0)
      if(!Number.isFinite(nextX+nextY))break
      if(!/m/i.test(op))lines.push([...point(x,y),...point(nextX,nextY)])
      else op=rel?'l':'L'
      x=nextX;y=nextY
    }
  }
  return creaseDimensions(lines)
}
async function pdfCreases(file){
  const pdf=await (pdfLibrary??=loadPDF()),op=pdf.OPS
  const task=pdf.getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false,
    enableXfa:false,useWasm:false,maxImageSize:24000000,stopAtErrors:true})
  try{
    const doc=await task.promise,page=await doc.getPage(1)
    const {fnArray,argsArray}=await page.getOperatorList()
    const stack=[],lines=[]
    let m=new DOMMatrix(page.getViewport({scale:25.4/72}).transform),dashed=false
    for(let i=0;i<fnArray.length;i++){
      const fn=fnArray[i],args=argsArray[i]
      if(fn===op.save)stack.push({m,dashed})
      else if(fn===op.restore&&stack.length)({m,dashed}=stack.pop())
      else if(fn===op.transform)m=m.multiply(new DOMMatrix(args))
      else if(fn===op.setDash)dashed=args[0].some(n=>n>0)
      else if(fn===op.constructPath&&dashed&&[op.stroke,op.closeStroke].includes(args[0])){
        // The bundled PDF.js supplies packed move-to (0) and line-to (1) data.
        for(const path of args[1]){
          let prev
          for(let j=0;j<path.length;){
            const kind=path[j++]
            if(kind!==0&&kind!==1)break
            const next=new DOMPoint(path[j++],path[j++]).matrixTransform(m)
            if(kind&&prev)lines.push([prev.x,prev.y,next.x,next.y])
            prev=next
          }
        }
      }
    }
    return creaseDimensions(lines)
  }finally{await task.destroy()}
}
