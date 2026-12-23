// Run after building the two offline entry points. No installation required.
const {test}=require('node:test')
const assert=require('node:assert/strict')
const vm=require('node:vm')
const path=require('node:path')
const fs=require('node:fs')
const read=file=>fs.readFileSync(path.resolve(__dirname,'..',file),'utf8')
const dictionary=JSON.parse(read('src/en.json'))

test('English and Macedonian files contain the same self-contained editor',()=>{
  const mk=read('index.html'),en=read('index.en.html')
  assert.ok(en.includes('<html lang="en">'))
  assert.ok(mk===en.replace('<html lang="en">','<html lang="mk">'))
  assert.doesNotMatch(mk,/<script[^>]+src=|__SONNE__|\/\*(EDITOR|ENGLISH|SCRIPT|PDFJS)\*\//)
  new vm.Script(mk.split('<script>')[1].split('</script>')[0])
  const ids=Array.from(read('src/shell.html').matchAll(/\bid="([^"]+)"/g),m=>m[1])
  assert.equal(ids.length,new Set(ids).size)
})
test('all Macedonian UI strings have an English translation',()=>{
  const keys=new Set()
  for(const file of fs.readdirSync(path.resolve(__dirname,'../src')).filter(f=>f.endsWith('.js'))){
    for(const match of read('src/'+file).matchAll(/\bT\('([^']+)'\)/g))keys.add(match[1].replaceAll('\\n','\n'))
  }
  for(const match of read('src/shell.html').matchAll(/"([^"]*)"|>([^<>]*)</g)){
    const text=(match[1]||match[2]||'').trim()
    if(/[а-яѓќ]/i.test(text))keys.add(text)
  }
  for(const key of keys){
    assert.ok(dictionary[key],key)
    assert.doesNotMatch(dictionary[key],/[а-яѓќ]/i)
  }
})
const options=vm.runInNewContext(read('src/options.js')+'\n;({upcCode,defaultSpec,validateSpec})',{
  T:k=>k,check:ok=>assert.ok(ok)
})
test('UPC-A calculates the final digit, preserves zeroes and rejects invalid codes',()=>{
  assert.equal(options.upcCode('03600029145'),'036000291452')
  assert.equal(options.upcCode('036000291452'),'036000291452')
  for(const bad of ['036000291459','123','1234-123456'])assert.equal(options.upcCode(bad),null)
})
test('specification validation rejects invalid cost, guide and tab data',()=>{
  const spec=options.defaultSpec()
  options.validateSpec(spec)
  for(const overrides of [{tabScale:0},{bleed:26},{finish:99},{safe:-1},{boardRate:Infinity},{tax:101},{innerBase:'bad'}]){
    assert.throws(()=>options.validateSpec({...spec,...overrides}))
  }
})
test('DXF crease recognition accepts matching strip panels and rejects missing creases',()=>{
  const code=read('src/dielines.js')
  const detect=vm.runInNewContext(code.slice(code.indexOf('function detectStrip'),code.indexOf("$('dieFile').onchange"))+'\n;detectStrip',{check:ok=>assert.ok(ok)})
  const file=widths=>widths.map(x=>'0\nLINE\n8\nCREASE\n10\n'+x+'\n20\n0\n11\n'+x+'\n21\n160\n').join('')
  assert.deepEqual([...detect(file([10,80,120,190])).slice(2,5)],[70,40,160])
  assert.throws(()=>detect(file([10,80,120,200])))
  assert.throws(()=>detect(file([10,80,120])))
})
test('artwork crosses edges automatically while preserving old panel placements',()=>{
  assert.doesNotMatch(read('src/shell.html'),/wrapArt|wrapRow/)
  const renderer=read('src/renderer.js'),ui=read('src/ui.js')
  const state={dims:[300,200,100]}
  const {newLayer,layout,fitToPanel}=vm.runInNewContext([
    ui.slice(ui.indexOf('function newLayer'),ui.indexOf('function localId')),
    renderer.slice(renderer.indexOf('function layout'),renderer.indexOf('function artwork')),
    renderer.slice(renderer.indexOf('function place('),renderer.indexOf('function gripCursor')),
    read('src/folds.js'),
    '({newLayer,layout,fitToPanel})'
  ].join('\n'),{
    frames:[{u:0,v:1},{u:0,v:2}],state,ctx:{},localId:()=>1,
    clamp:(n,lo,hi)=>Math.min(hi,Math.max(lo,n))
  })
  for(const kind of ['text','shape','image','barcode'])assert.equal(newLayer(kind).wrap,true)
  const layer={...newLayer('shape'),wrap:false,aspect:100,x:25,y:75}
  const dims=[200,100,40]
  fitToPanel(layer,0,dims)
  state.dims=dims
  const draw=()=>layout({},layer,200,100)
  const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,a+' ≠ '+b)
  assert.equal(layer.wrap,true)
  close(draw().width,48)
  close(draw().x,62)
  close(draw().y,63)
  layer.x=100
  close(draw().x,200)
  assert.ok(draw().x+draw().width/2>200)
  Object.assign(layer,{size:100,stretch:true,x:50,y:50})
  fitToPanel(layer,0)
  const across=layout({},layer,200,40)
  close(across.width,200)
  close(across.height,100)
})
test('legacy wall-only artwork stays clipped to the walls and reverses inside',()=>{
  const code=read('src/band.js')
  const frames=[{u:0,v:1},{u:0,v:1},{u:0,v:2},{u:0,v:2},{u:1,v:2},{u:1,v:2}]
  const state={dims:[125,65,175]}
  const walls=Array.from(frames,()=>({layers:[]}))
  const layer={kind:'image',band:true,span:100,x:0,y:50,size:100,visible:true,opacity:100}
  const {printLayers}=vm.runInNewContext(code.slice(0,code.indexOf('function drawBand'))+
    read('src/folds.js')+'\n;seamMap=()=>null;({printLayers})',{
    state,frames,DOMMatrix:class {},surfaces:()=>walls,logoSource:()=>[null,0,0,1900,350]
  })
  for(const order of [[2,5,3,4],[2,4,3,5]])for(const source of order){
    walls[source].layers.push(layer)
    const reverse=order[1]===4
    const segments=frames.map((_,i)=>printLayers(null,i,reverse))
    assert.equal(segments[0].length+segments[1].length,0)
    let offset=0
    for(let j=0;j<4;j++){
      const i=order[(order.indexOf(source)+j)%4]
      assert.equal(segments[i].length,1)
      const {g,layer:part}=segments[i][0]
      assert.equal(part,layer)
      assert.equal(g.start,offset)
      assert.equal(g.height,175)
      assert.equal(g.width,380)
      const panelWidth=state.dims[frames[i].u]
      const covered=segments[i][0].pieces.reduce((sum,p)=>sum+Math.min(panelWidth,p.x+p.width/2)-Math.max(0,p.x-p.width/2),0)
      assert.equal(covered,panelWidth)
      offset+=covered
    }
    assert.equal(offset,380)
    walls[source].layers.pop()
  }
  walls[2].layers.push(layer)
  Object.assign(layer,{natural:true,x:25,y:20})
  const g=printLayers(null,2,false)[0].g
  assert.equal(g.start,285)
  assert.equal(g.height,70)
  assert.equal(g.y,35)
  state.dims=[100,90,50]
  assert.equal(printLayers(null,5,false)[0].g.start,5)
  layer.visible=false
  assert.equal(printLayers(null,3,false).length,0)
})
test('one image extends over both horizontal folds with the opposite edge fixed',()=>{
  const code=read('src/band.js')
  const state={dims:[300,220,110]}
  const layer={kind:'image',visible:true,opacity:100}
  const faces=Array.from({length:6},()=>({layers:[]}))
  faces[2].layers.push(layer)
  // In a front-facing net both fold maps are simple translations.
  class Translation{
    constructor(e=0,f=0){Object.assign(this,{a:1,b:0,c:0,d:1,e,f})}
    translate(x,y){return new Translation(this.e+x,this.f+y)}
    rotate(angle){assert.equal(angle,0);return this}
  }
  const ctx={
    state,DOMMatrix:Translation,frames:[{u:0,v:1},{u:0,v:1},{u:0,v:2},{u:0,v:2},{u:1,v:2},{u:1,v:2}],
    surfaces:()=>faces,logoSource:()=>[null,0,0,400,400],
    change:(_,fn)=>fn(),sliderUI(){},bandDelta:p=>p,clamp:(n,a,b)=>Math.max(a,Math.min(b,n))
  }
  const api=vm.runInNewContext([
    code.slice(0,code.indexOf('function showBand')),read('src/folds.js'),
    code.slice(code.indexOf('function unfoldedHeight')),
    'seamMap=(a,b)=>new DOMMatrix(0,b===0?220:b===1?-110:0)',
    ';({fitBand,printLayers,resizeBand})'
  ].join('\n'),ctx)
  const prints=i=>api.printLayers(null,i,false)
  const counts=()=>faces.map((_,i)=>prints(i).length)
  function resize(sy,dy){
    const {g}=prints(2)[0]
    ctx.drag={t:{i:2,panel:{i:2},layer,g},band:{...layer},
      resize:{sx:0,sy,w:g.width,h:g.height,ax:0,ay:-sy*g.height/2}}
    api.resizeBand({dx:0,dy})
  }
  api.fitBand(layer,2,true)
  assert.deepEqual(counts(),[0,0,1,0,0,0])
  resize(-1,-45)
  assert.deepEqual(counts(),[1,0,1,0,0,0])
  resize(1,60)
  assert.deepEqual(counts(),[1,1,1,0,0,0])
  const [lid]=prints(0),[floor]=prints(1)
  assert.equal(lid.layer,layer)
  assert.equal(floor.layer,layer)
  assert.ok(Math.abs(lid.map.f+lid.g.y-lid.g.height/2-175)<1e-8)
  assert.ok(Math.abs(floor.map.f+floor.g.y+floor.g.height/2-60)<1e-8)
  layer.span=100
  assert.deepEqual(counts(),[1,1,1,1,1,1])
  assert.equal(faces.flatMap(f=>f.layers).length,1)
  layer.hinge=-1
  assert.deepEqual(counts(),[0,0,1,1,1,1])
})
test('a drag around a corner keeps a single orientation and returns to the same print coordinates',()=>{
  const code=read('src/band.js')
  // Front, right and lid in a common unfolded plane, in millimetres.
  class Translation{
    constructor(x=0,y=0){this.x=x;this.y=y}
    inverse(){return new Translation(-this.x,-this.y)}
  }
  class Point{
    constructor(x,y,i){this.x=x;this.y=y;this.panel={i,inverse:new Translation()}}
    matrixTransform(m){return new Point(this.x+m.x,this.y+m.y)}
  }
  const layer={kind:'image',band:true,natural:true,span:10,size:100,rotation:0,
    x:100*(291-52)/1040,y:10,hinge:2}
  const start=new Point(291,11,2)
  const ctx={
    state:{dims:[300,220,110]},inside:false,active:2,DOMPoint:Point,DOMMatrix:Translation,
    faceSize:i=>({w:i<4?300:220,h:i<2?220:110}),logoSource:()=>[null,0,0,600,600],
    overlaps:(g,m,w,h)=>Math.abs(g.x+m.x-w/2)<(w+g.width)/2&&Math.abs(g.y+m.y-h/2)<(h+g.height)/2,
    seamMap:(i,j)=>{
      assert.equal(i,2)
      return new Translation(j===5?-300:0,j===0?220:0)
    },
    drag:{start,lastPanel:start.panel,t:{layer,i:2}},panelAt:p=>p.panel,
    clamp:(x,a,b)=>Math.max(a,Math.min(b,x)),change:(_,fn)=>fn(),sliderUI(){}
  }
  const api=vm.runInNewContext([
    code.slice(0,code.indexOf('function drawBand')),
    code.slice(code.indexOf('function foldAngle'),code.indexOf('strip.onpointerdown')),
    '({dragBand,bandProjection})'
  ].join('\n'),ctx)
  const segments=()=>[2,5,0].map(i=>api.bandProjection(layer,2,i,false).pieces[0])
  const initial=segments()
  let previous=initial
  for(const [i,x,y] of [[2,299,11],[5,1,11],[5,10,10],[5,10,5],[5,10,1],
                        [0,299,210],[0,295,210],[0,290,210],[0,290,219],[2,290,1],[2,291,6],[2,291,11]]){
    const crossing=i!==ctx.drag.lastPanel.i
    api.dragBand(new Point(x,y,i))
    const next=segments()
    assert.equal(layer.hinge,2)
    assert.equal(layer.rotation,0)
    for(const [j,g] of next.entries()){
      assert.equal(g.width,104)
      assert.equal(g.height,104)
      assert.ok(Math.hypot(g.x-previous[j].x,g.y-previous[j].y)<(crossing?3:10))
    }
    previous=next
  }
  for(const [j,g] of previous.entries())assert.ok(Math.hypot(g.x-initial[j].x,g.y-initial[j].y)<1e-8)
})
test('carton detection selects the supported wall strip and rejects ambiguous folds',()=>{
  const code=read('src/dielines.js')
  const detect=vm.runInNewContext(code.slice(code.indexOf('function creaseDimensions'),code.indexOf("$('dieFile').onchange"))+'\n;creaseDimensions',{check:ok=>assert.ok(ok)})
  const body=[69,194,259,384].map(x=>[x,75,x,250])
  const flaps=[10,75,250,315].map(y=>[259,y,384,y])
  assert.throws(()=>detect([...body,...flaps]))
  assert.deepEqual([...detect([...body,...flaps,[69,75,194,75],[69,250,194,250]])].slice(2,5),[125,65,175])
  assert.deepEqual([...detect(body.map(([a,b,c,d])=>[b,a,d,c]))].slice(2,5),[125,65,175])
})
test('new wall uploads fit one panel at source aspect and can grow across three folds',async()=>{
  const code=read('src/band.js'),layers=read('src/layers.js')
  const faces=Array.from({length:6},()=>({layers:[]}))
  const ctx={
    state:{dims:[300,220,110],faces,inner:[]},surfaces:()=>faces,
    active:0,direct:-1,flat:false,net:false,opened:false,inside:false,currentLayer:()=>null,selected:[],uploading:0,
    $:()=>({}),T:s=>s,showBand(){},change:(_,fn)=>fn(),sliderUI(){},
    newLayer:kind=>({kind}),readPicture:img=>({img}),registerImage:img=>img,
    logoSource:img=>[null,0,0,...img],faceSize:i=>({w:i<4?300:220,h:110}),
    clamp:(v,lo,hi)=>Math.max(lo,Math.min(v,hi)),panelAt:p=>p.panel
  }
  const api=vm.runInNewContext([
    code.slice(0,code.indexOf('function showBand')),
    code.slice(code.indexOf('function bandDelta'),code.indexOf('function dragBand')),
    code.slice(code.indexOf('function unfoldedHeight')),
    layers.slice(layers.indexOf('async function addPictures'),layers.indexOf("$('upload').onclick")),
    '({addPictures,bandPieces,resizeBand})'
  ].join('\n'),ctx)
  await api.addPictures([[500,500]])
  await api.addPictures([[400,600],[1600,400]],null,4)
  assert.equal(faces[2].layers.length,1)
  assert.equal(faces[4].layers.length,2)
  for(const i of [2,4])for(const layer of faces[i].layers){
    const [g]=api.bandPieces(layer,i,i,false)
    const {w,h}=ctx.faceSize(i)
    assert.ok(layer.band&&layer.natural)
    assert.ok(Math.abs(g.x-w/2)<1e-8&&g.y===h/2)
    assert.ok(g.width<=w&&g.height<=h)
    assert.ok(Math.abs(g.width/g.height-layer.image[0]/layer.image[1])<1e-8)
    for(const j of [2,3,4,5])if(i!==j)assert.equal(api.bandPieces(layer,i,j,false).length,0)
  }
  const layer=faces[4].layers[1],panel={i:4}
  const [g]=api.bandPieces(layer,4,4,false)
  const point=(i,x,y)=>({panel:{i},matrixTransform:()=>({x,y})})
  ctx.drag={t:{layer,g,panel},band:{...layer},start:point(4,g.x+g.width/2,g.y+g.height/2),
    resize:{sx:1,sy:1,w:g.width,h:g.height,ax:-g.width/2,ay:-g.height/2}}
  for(const p of [point(2,200,55),point(5,100,55),point(3,250,55)]){
    const prev=layer.span
    api.resizeBand(p)
    assert.ok(layer.span>prev&&layer.natural)
  }
  for(const i of [2,5,3,4]){
    const [piece]=api.bandPieces(layer,4,i,false)
    assert.ok(piece.width>900)
    assert.equal(piece.width/piece.height,4)
  }
})
test('wall images are directly resizable without a separate wrap action',()=>{
  const html=read('src/shell.html')
  assert.doesNotMatch(html,/id="(?:bandUpload|bandFile|makeBand|unband)"/)
  const code=read('src/band.js'),state={dims:[300,220,110]}
  const layer={kind:'image',visible:true,opacity:100}
  const frames=[{u:0,v:1},{u:0,v:1},{u:0,v:2},{u:0,v:2},{u:1,v:2},{u:1,v:2}]
  const ctx={
    state,frames,logoSource:()=>[null,0,0,1040,110],
    clamp:(v,lo,hi)=>Math.max(lo,Math.min(v,hi)),
    change:(_,fn)=>fn(),sliderUI(){},bandDelta:p=>p
  }
  const api=vm.runInNewContext([
    code.slice(0,code.indexOf('function showBand')),
    read('src/folds.js'),
    code.slice(code.indexOf('function unfoldedHeight')),
    '({fillBand,bandPieces,bandSegment,resizeBand})'
  ].join('\n'),ctx)
  api.fillBand(layer)
  const pieces=i=>api.bandPieces(layer,2,i,false)
  const covered=()=>[2,5,3,4].filter(i=>pieces(i).length)
  assert.deepEqual(covered(),[2,5,3,4])
  function resize(sx,sy,dx,dy){
    const g=pieces(2)[0]
    ctx.drag={t:{g,layer},band:{...layer},resize:{sx,sy,w:300,h:g.height,ax:-g.width/2,ay:-g.height/2}}
    api.resizeBand({dx,dy})
  }
  resize(1,1,-150,-55)
  assert.equal(layer.span,50)
  assert.equal(layer.size,50)
  assert.deepEqual(covered(),[2,5])
  resize(1,0,300,0)
  assert.equal(layer.span,100)
  assert.equal(layer.size,50)
  resize(0,1,0,55)
  assert.equal(layer.size,100)
  assert.deepEqual(covered(),[2,5,3,4])
  layer.x=12
  assert.equal(pieces(2).length,2)
  layer.span=10
  layer.x=95
  assert.deepEqual(covered(),[2,4])
  assert.equal(pieces(2).length,1)
  assert.equal(pieces(4).length,1)
})
