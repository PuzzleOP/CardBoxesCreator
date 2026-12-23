// Orthographic projection. Every face owns a right/down coordinate frame, even
// on the underside. The camera never changes the stored face coordinates.
const frames=[
 [T('Капак'),90,0,0,1,2],[T('Дно'),-90,0,0,1,2],
 [T('Предна'),0,0,0,2,1],[T('Задна'),0,180,0,2,1],
 [T('Лева'),0,-90,1,2,0],[T('Десна'),0,90,1,2,0]
].map(([name,rx,ry,u,v,depth])=>({name,u,v,depth,frame:new DOMMatrix().rotate(rx,ry,0)}))
const canvas=$('viewport'),stage=$('stage')
let ctx=canvas.getContext('2d')
// A fixed world-up orbit is computed from absolute angles. A pointer path
// that returns to its origin returns to exactly the same camera.
const views=[[-90,0],[90,0],[0,0],[0,180],[0,90],[0,-90]]
const defaultOrbit=()=>({pitch:-34,yaw:-23,zoom:100,x:0,y:0,direct:-1,active:0})
let orbit=defaultOrbit(), camera,zoom=100,pan={x:0,y:0},targets=[],panels=[],direct=-1,frameId
let flatSide=0,grips=[],artCache=[],viewTimer
function redraw(){
  if(!frameId)frameId=requestAnimationFrame(()=>{frameId=0;draw()})
}
function invalidate(side){
  if(side===undefined)artCache.forEach(cache=>{cache.dirty=true})
  else for(const key of [side,side+6])if(artCache[key])artCache[key].dirty=true
  redraw()
}
function saveOrbit(){
  if(!flat&&!net)Object.assign(orbit,{zoom,x:pan.x,y:pan.y,direct})
  orbit.active=active
  try{sessionStorage.setItem('kutija-view-'+state.id,JSON.stringify(orbit))}catch{}
}
function restoreOrbit(){
  orbit=defaultOrbit()
  try{
    const o=JSON.parse(sessionStorage.getItem('kutija-view-'+state.id))
    if(o&&Object.keys(orbit).every(k=>Number.isFinite(o[k]))&&o.zoom>=35&&o.zoom<=400&&Math.abs(o.pitch)<=90)orbit=o
  }catch{}
  active=frames[orbit.active]?orbit.active:0
  flat=true
  setFlat(false)
}
function resetZoom(){zoom=100;pan={x:0,y:0}}
function home(){
  stopSpin();stopAssembly();orbit=defaultOrbit();flat=false;direct=-1;resetZoom()
  if(inside)toggleLid()
  viewUI();redraw()
}
function setFlat(next){
  stopSpin()
  if(next)flatSide=active
  if(net){
    if(!next){leaveSheet();return}
    net=false;stopAssembly()
    flat=true;resetZoom();viewUI();redraw();return
  }
  if(flat===next)return
  if(next){
    saveOrbit();stopAssembly();resetZoom()
  }else{
    zoom=orbit.zoom;pan={x:orbit.x,y:orbit.y};direct=orbit.direct
  }
  flat=next
  if(!flat&&inside&&!opened)toggleLid()
  viewUI();redraw()
}
function frontOn(i,closeBox=false){
  stopSpin()
  active=i
  if(inside&&!net&&!flat)setFlat(true)
  if(flat){flatSide=i;resetZoom()}
  else if(!net){
    if(closeBox||!opened)stopAssembly()
    direct=i
    ;[orbit.pitch,orbit.yaw]=views[i]
    pan={x:0,y:0}
  }
  faceUI();viewUI();redraw()
}
function turn(pitch,yaw){
  orbit.pitch=clamp(pitch,-90,90);orbit.yaw=yaw%360
  if(direct!==-1){direct=-1;viewUI()}
  redraw()
}
function magnify(value){
  const old=zoom
  zoom=clamp(Math.round(value),35,400)
  if(zoom<=100)pan={x:0,y:0}
  else{pan.x*=zoom/old;pan.y*=zoom/old}
  redraw()
}
function viewUI(){
  studioViewUI()
  pressed($('volume'),!flat&&!net);pressed($('flat'),flat);pressed($('net'),net)
  $('openBox').hidden=flat||net
  pressed($('openBox'),opened)
  $('openBox').querySelector('span').textContent=opened?T('Затвори'):T('Отвори')
  $('netNote').style.visibility=net?'visible':'hidden'
  $('netNote').hidden=false
  $('sides').style.visibility=net?'hidden':'visible'
  $('editFlat').replaceChildren(icon(flat?'cube':'flat'),flat?T('3D приказ'):T('Рамен приказ'))
  Array.from($('sides').children).forEach((b,i)=>pressed(b,i===(flat?flatSide:direct)))
  $('guide').textContent=net?T('Приближен расклоп. Фабриката го потврдува кројот пред печатење.'):flat?T('Повлечи за да поместиш текст или слика'):T('Влечи дизајн меѓу страните или празен дел за вртење.')
}
const fiber=(()=>{
  const tile=el('canvas');tile.width=tile.height=192
  const c=tile.getContext('2d'),d=c.createImageData(192,192)
  for(let y=0;y<192;y++){
    const line=Math.cos(y*Math.PI/2)*.14
    for(let x=0;x<192;x++){
      const n=Math.random()-.5+line,ink=n>0?255:0
      d.data.set([ink,ink,ink,Math.abs(n)*38],(y*192+x)*4)
    }
  }
  c.putImageData(d,0,0)
  return tile
})()
function logoSource(key){
  const img=images.get(key)
  if(!img)return null
  const w=img.width,h=img.height
  return key==='sun'?[img,318,8,825,760]:[img,0,0,w,h]
}
// Normal editing uses a panel-relative centre and a scale shared by all
// faces. Panel fitting is only needed when placing or importing artwork.
function layout(c,l,w,h,panelFit=false){
  const pic=l.kind==='image'?logoSource(l.image):null
  let font,lines,iw,ih
  if(l.kind==='text'){
    if(!l.message.trim())return null
    font=(l.italic?'italic ':'')+(l.bold?'bold ':'')+'100px '+fonts[l.font][1]
    c.font=font;lines=l.message.split('\n')
    iw=lines.reduce((max,line)=>Math.max(max,c.measureText(line).width),1)
    ih=120*lines.length
  }else if(l.kind==='shape'){
    iw=l.aspect;ih=100
  }else if(l.kind==='barcode'){
    iw=115;ih=76
  }else{
    if(!pic)return null
    iw=pic[3];ih=pic[4]
  }
  const angle=l.rotation*Math.PI/180
  const stretch=l.stretch&&['image','shape'].includes(l.kind)
  if(stretch){
    const ref=panelFit?{w,h}:faceSize(l.stretchFace)
    iw=ref.w;ih=ref.h
  }
  let x=w*l.x/100,y=h*l.y/100
  let factor=l.size/100
  if(panelFit){
    const co=Math.abs(Math.cos(angle)),sn=Math.abs(Math.sin(angle))
    const bw=iw*co+ih*sn,bh=iw*sn+ih*co
    factor*=(stretch?1:.96)*Math.min(w/bw,h/bh)
    x=w/2+(w-bw*factor)*(l.x-50)/100
    y=h/2+(h-bh*factor)*(l.y-50)/100
  }else if(!stretch)factor*=.96*Math.hypot(...state.dims)/Math.max(iw,ih)
  return {x,y,width:iw*factor,height:ih*factor,angle,iw,ih,factor,font,lines,pic}
}
// Convert the old fit and remaining-space offsets once. Use the incoming
// dimensions during import, even when a different box is open.
function fitToPanel(l,i,dims=state.dims){
  const {w,h}=faceSize(i,dims)
  const g=layout(ctx,l,w,h,true)
  if(g)place(l,g.x,g.y,w,h)
  if(l.stretch){
    // Keep the original panel's aspect ratio when crossing a narrower face.
    l.stretchFace=i
    l.size=100*g.factor
  }else{
    delete l.stretchFace
    const length=g?Math.max(g.width,g.height):.96*w*l.size/100
    l.size=100*length/(.96*Math.hypot(...dims))
  }
  l.wrap=true
}
function artwork(c,l,g){
  const {x,y,width,height,angle,iw,ih,factor,font,lines,pic}=g
  c.save();c.globalAlpha=l.opacity/100
  if(l.band){drawBand(c,l,g);c.restore();return}
  c.translate(x,y);c.rotate(angle);c.translate(-width/2,-height/2)
  if(l.flip){c.translate(width,0);c.scale(-1,1)}
  if(l.kind==='text'){
    c.scale(factor,factor);c.font=font;c.textAlign=l.align
    c.fillStyle=c.strokeStyle=l.ink;c.textBaseline='middle';c.lineWidth=2;c.lineJoin='round'
    const offset=l.align==='center'?iw/2:l.align==='right'?iw:0
    lines.forEach((line,index)=>{
      if(l.bold)c.strokeText(line,offset,60+120*index)
      c.fillText(line,offset,60+120*index)
    })
  }else{
    if(l.kind==='shape')drawShape(c,l,width,height)
    else if(l.kind==='barcode')drawBarcode(c,l,width,height)
    else if(l.image==='sun'){
      c.beginPath()
      for(const [u,v] of [[.17,0],[.87,0],[1,.32],[1,.72],[.86,.91],[.73,1],[.26,1],[.054,.84],[0,.74],[0,.39],[.112,.227]]){
        c.lineTo(u*width,v*height)
      }
      c.closePath();c.clip()
    }
    if(pic)c.drawImage(...pic,0,0,width,height)
  }
  c.restore()
}
function paintSurface(c,i,w,h,matrix,reverse=inside){
  const f=surfaces(reverse)[i]
  c.fillStyle=f.bg||baseColor(reverse);c.fillRect(0,0,w,h)
  if(f.checks){
    const unit=Math.min(h*.095,w/34),count=Math.ceil(w/unit),size=w/count
    c.fillStyle=f.ink
    for(let j=0;j<count;j++)c.fillRect(j*size,h*.91-size*(j%2+1),size+.24,size+.1)
  }
  const list=printLayers(c,i,reverse),size=faceSize(i)
  c.save();c.scale(w/size.w,h/size.h)
  c.beginPath();c.rect(0,0,size.w,size.h);c.clip()
  for(const {layer,g,map:m,pieces} of list){
    c.save();c.transform(m.a,m.b,m.c,m.d,m.e,m.f)
    if(pieces)for(const piece of pieces)artwork(c,layer,piece)
    else artwork(c,layer,g)
    c.restore()
  }
  c.restore()
  if(matrix)addTargets(list,i,matrix,w,h)
  return list
}
// Bake each printed face once per change, then project the texture as a
// single image while orbiting, independent of the number of layers.
function texturedFace(i,w,h,a,clip=null,reverse=false){
  const key=i+(reverse?6:0)
  let cache=artCache[key]
  const longest=Math.max(w,h)
  if(!cache||Math.abs(cache.aspect-w/h)>.00001||
    !motion&&Math.max(cache.surface.width,cache.surface.height)<Math.min(1920,longest*ratio*.85)){
    const surface=el('canvas')
    const k=Math.min(1920/longest,ratio*1.35)
    surface.width=Math.max(1,Math.round(w*k));surface.height=Math.max(1,Math.round(h*k))
    cache=artCache[key]={surface,dirty:true,aspect:w/h}
  }
  const {surface}=cache
  if(cache.dirty){
    cache.list=paintSurface(surface.getContext('2d'),i,surface.width,surface.height,null,reverse)
    cache.dirty=false
  }
  const {list}=cache
  ctx.drawImage(surface,0,0,w,h)
  if(inside!==reverse){
    const matrix=a.scale(w/faceSize(i).w,h/faceSize(i).h)
    panels.push({i,...faceSize(i),matrix,inverse:matrix.inverse(),inside:true,clip,reverse})
    return
  }
  addTargets(list,i,a.scale(w/surface.width,h/surface.height),surface.width,surface.height,clip)
}
// Project the outline through the same layer-to-canvas mapping as the
// printed face. Draw the controls in screen pixels, even on tilted faces.
function drawSelection(){
  if(tab!=='design'||cleanRender)return
  const layer=currentLayer()
  const pieces=targets.filter(item=>item.layer===layer)
  if(!pieces.length)return
  const main=layer.band?mainBandTarget(pieces):pieces.find(t=>t.panel.i===active&&containsPoint(t.panel,t.g))||
    pieces.find(t=>t.panel.i===active)||pieces[0]
  for(const t of pieces)if(t!==main)drawPiece(t,false)
  drawPiece(main,true)
}
function drawPiece(t,primary){
  const {g,project:m}=t
  const project=(x,y)=>new DOMPoint(x,y).matrixTransform(m)
  const center=project(0,0)
  const w=g.width/2,h=g.height/2
  const corners=[project(w,h),project(-w,h),project(-w,-h),project(w,-h)]
  const accent='#f14b12'
  const top=project(0,-h)
  const length=Math.hypot(m.c,m.d)
  // Extend the layer's own up axis, so inverse projection gives the exact
  // rotation angle even if the face is foreshortened.
  const lift=30/length
  let knob=project(0,-h-lift)
  const panel=t.panel
  const inside=p=>containsPoint(panel,p.matrixTransform(panel.inverse),.001)
  ctx.save()
  function outline(){
    ctx.lineJoin='round'
    ctx.strokeStyle='#ffffffdf';ctx.lineWidth=3;ctx.stroke()
    ctx.strokeStyle=accent;ctx.lineWidth=1.6;ctx.stroke()
  }
  ctx.save()
  const {x:x0,y:y0,w:pw,h:ph}=panel.clip||{x:0,y:0,w:panel.w,h:panel.h}
  const boundary=[[x0,y0],[x0+pw,y0],[x0+pw,y0+ph],[x0,y0+ph]]
    .map(([x,y])=>new DOMPoint(x,y).matrixTransform(panel.matrix))
  ctx.beginPath()
  for(const v of boundary)ctx.lineTo(v.x,v.y)
  ctx.closePath();ctx.clip()
  ctx.beginPath()
  for(const p of corners)ctx.lineTo(p.x,p.y)
  ctx.closePath()
  outline();ctx.restore()
  const rotateHandle=primary&&(!t.layer.band||inside(top))
  if(rotateHandle){
    let anchor=top
    if(!inside(top)){
      const v=top.matrixTransform(panel.inverse)
      anchor=new DOMPoint(clamp(v.x,x0,x0+pw),clamp(v.y,y0,y0+ph)).matrixTransform(panel.matrix)
      knob=new DOMPoint(anchor.x-m.c*lift,anchor.y-m.d*lift)
    }
    ctx.beginPath();ctx.moveTo(anchor.x,anchor.y);ctx.lineTo(knob.x,knob.y);outline()
  }
  function handle(p,action,resize){
    const rotate=action==='rotate'
    const x=p.x,y=p.y
    grips.push({x,y,action,t,center,resize})
    ctx.beginPath();ctx.arc(x,y,rotate?10:5.5,0,Math.PI*2)
    ctx.fillStyle=rotate?accent:'white';ctx.fill()
    ctx.lineWidth=1.6;ctx.strokeStyle=rotate?'white':accent;ctx.stroke()
    if(rotate){
      ctx.beginPath();ctx.arc(x,y,4.7,-.1,Math.PI*1.77)
      ctx.lineCap='round'
      ctx.lineTo(x+3.6,y-6);ctx.moveTo(x+3.6,y-3);ctx.lineTo(x+.7,y-3)
      ctx.stroke()
    }
  }
  if(t.layer.kind==='image'){
    drawBandHandles(t,primary,corners,boundary,handle)
    if(rotateHandle)handle(knob,'rotate')
    ctx.restore();return
  }
  // Keep a central grab area for very small layers. Pull overlapping
  // handles outside the outline, keeping them on their original rays.
  let anchors=corners.filter(inside)
  if(primary&&!anchors.length&&!grips.length){
    // A very large wrap can cover several panels with all four corners
    // out of sight. Keep scale controls on the visible boundary.
    anchors=clippedPolygon(corners,boundary,1)
  }
  for(const p of anchors){
    const dx=p.x-center.x,dy=p.y-center.y,r=Math.hypot(dx,dy)
    const factor=Math.max(1,18/Math.max(r,.001))
    const grip={x:center.x+dx*factor,y:center.y+dy*factor}
    if(grips.some(v=>Math.hypot(v.x-grip.x,v.y-grip.y)<13))continue
    if(factor>1){
      ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(grip.x,grip.y);ctx.stroke()
    }
    handle(grip,'size')
  }
  if(primary)handle(knob,'rotate')
  ctx.restore()
}
function construction(c,i,w,h,split=false){
  const short=Math.min(w,h),t=Math.min(9,short*.027)
  if(t<.2)return
  const dark='rgba(44,18,0,.63)',light='rgba(255,247,199,.65)'
  function line(x,y,a,b,color,thick){
    c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.strokeStyle=color;c.lineWidth=thick;c.stroke()
  }
  function seam(x,y,a,b){
    const dx=x===a?t*.21:0,dy=y===b?t*.21:0
    line(x+dx,y+dy,a+dx,b+dy,light,t*.4)
    line(x,y,a,b,dark,t*.29)
    line(x-dx,y-dy,a-dx,b-dy,'#3116022b',t*.5)
  }
  // Highlights on the board edges and a dark line where layers meet.
  for(const [x,y,a,b] of [[0,0,t,0],[0,0,0,t],[w,0,w-t,0],[0,h,0,h-t]]){
    const g=c.createLinearGradient(x,y,a,b)
    g.addColorStop(0,'#2d170584');g.addColorStop(.18,'#17080033');g.addColorStop(.46,'#fff7d343');g.addColorStop(1,'#fff0c000')
    c.fillStyle=g
    c.fillRect(Math.min(x,a),Math.min(y,b),Math.abs(a-x)||w,Math.abs(b-y)||h)
  }
  const kind=structure()
  if(kind===0){
    if(i<2&&!split){
      if(state.dims[0]>=state.dims[1])seam(0,h*.5,w,h*.5)
      else seam(w*.5,0,w*.5,h)
    }
    return
  }
  if(kind===3){
    if(i>1&&!split){
      const y=h*rimDepth()/state.dims[2]
      const g=c.createLinearGradient(0,y,0,y+2*t)
      g.addColorStop(0,'#391c0077');g.addColorStop(1,'#391c0000')
      c.fillStyle=g;c.fillRect(0,y,w,2*t);seam(0,y,w,y)
    }
    return
  }
  if(kind===4)return
  if(i===0){
    for(const x of [t*1.04,w-t*1.04])seam(x,0,x,h)
    seam(t,.986*h,w-t,.986*h)
    if(kind===2&&/со прозорец|да,? прозорец/i.test(state.questions[2][2])){
      c.strokeStyle='#ffffff9a';c.lineWidth=t*.48;c.strokeRect(.16*w,.17*h,.68*w,.66*h)
    }
  }
  if(i===2){
    const mid=w/2,r=Math.min(.063*w,.151*h),top=t*.69
    for(const x of [t*.8,w-t*.8])seam(x,top,x,h)
    c.beginPath();c.moveTo(0,0);c.lineTo(0,top);c.lineTo(mid-r,top);c.arc(mid,top,r,Math.PI,0,true)
    c.lineTo(w,top);c.lineTo(w,0)
    const lip=c.createLinearGradient(0,0,0,r+top)
    lip.addColorStop(0,'#fff5b644');lip.addColorStop(1,'#3a130039');c.fillStyle=lip;c.fill()
    for(const [off,color,th] of [[.48,light,.57],[0,dark,.46],[-.27,'#421c0066',.4]]){
      c.beginPath();c.moveTo(0,top+t*off);c.lineTo(mid-r,top+t*off);c.arc(mid,top+t*off,r,Math.PI,0,true);c.lineTo(w,top+t*off)
      c.lineWidth=t*th;c.strokeStyle=color;c.stroke()
    }
  }else if(i>2){
    seam(0,t*.78,w,t*.78)
    if(i!==3)seam(i===5?t*.9:w-t*.9,t*.78,i===5?t*.9:w-t*.9,h)
    if(kind===1&&i>2){
      c.fillStyle=dark
      for(const x of [.18,.82]){c.beginPath();c.arc(x*w,h*.45,Math.min(w*.06,h*.095),0,Math.PI*2);c.fill()}
    }
  }
}
function faceMatrix(m,w,h,z,cx,cy){
  return new DOMMatrix([m.m11,m.m12,m.m21,m.m22,cx+m.m31*z,cy+m.m32*z]).translate(-w/2,-h/2)
}
function paint3D(i,m,scale,cx,cy){
  if(m.m33<1e-5)return
  const f=frames[i],w=state.dims[f.u]*scale,h=state.dims[f.v]*scale
  const a=faceMatrix(m,w,h,state.dims[f.depth]*scale/2,cx,cy)
  ctx.save();ctx.transform(a.a,a.b,a.c,a.d,a.e,a.f)
  exterior(i,m,w,h,a)
  ctx.restore()
}
function exterior(i,m,w,h,a,clip=null){
  ctx.fillStyle=state.faces[i].bg||state.base
  ctx.fillRect(-.34,-.34,w+.68,h+.68)
  ctx.beginPath();ctx.rect(0,0,w,h);ctx.clip()
  texturedFace(i,w,h,a,clip)
  const shade=clamp(.108+.146*m.m32+.048*m.m31-.079*m.m33,-.09,.31)
  ctx.fillStyle=shade<0?'rgba(255,245,210,'+(-shade)+')':'rgba(118,48,0,'+shade+')'
  ctx.fillRect(0,0,w,h)
  ctx.globalAlpha=[.72,.45,.25,.16][state.spec.finish];ctx.fillStyle=ctx.createPattern(fiber,'repeat');ctx.fillRect(0,0,w,h);ctx.globalAlpha=1
  if(state.spec.finish===2){
    const gleam=ctx.createLinearGradient(0,0,w,h),mid=.5+m.m31*.26
    gleam.addColorStop(mid-.2,'#ffffff00');gleam.addColorStop(mid,'#ffffff54');gleam.addColorStop(mid+.2,'#ffffff00')
    ctx.fillStyle=gleam;ctx.fillRect(0,0,w,h)
  }
  windowPreview(i,w,h)
  construction(ctx,i,w,h,!!clip)
}
function shadow(cx,cy,scale,bw,bh,opacity=1){
  // Fade the footprint at the horizon instead of switching shadow types.
  const bottom=frames[1],m=camera.multiply(bottom.frame)
  const w=state.dims[0]*scale,h=state.dims[1]*scale
  const a=faceMatrix(m,w,h,state.dims[2]*scale/2,cx,cy)
  const size=Math.min(bw,bh),weight=clamp(-m.m33*3,0,1)*clamp(m.m32*3,0,1)
  if(weight<1){
    ctx.save();ctx.globalAlpha=(1-weight)*opacity
    ctx.translate(cx,cy+bh*.485);ctx.scale(Math.max(.1,bw*.58),Math.max(.1,size*.065))
    const g=ctx.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,'#29201532');g.addColorStop(1,'#20150500')
    ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore()
  }
  if(!weight)return
  ctx.save();ctx.globalAlpha=opacity;ctx.beginPath()
  for(const [x,y] of [[0,0],[w,0],[w,h],[0,h]]){
    const p=new DOMPoint(x,y).matrixTransform(a);ctx.lineTo(p.x,p.y)
  }
  ctx.closePath()
  for(const [blur,offset,alpha] of [[.045,.03,.19],[.012,.009,.27]]){
    ctx.shadowBlur=Math.min(95,blur*size*ratio)
    ctx.shadowColor='rgba(40,24,9,'+alpha*weight+')'
    ctx.shadowOffsetX=offset*size*ratio*.6;ctx.shadowOffsetY=offset*size*ratio
    ctx.fillStyle='#614627';ctx.fill()
  }
  ctx.restore()
}
let ratio
let cleanRender=false
function draw(){
  if(spinning&&!flat&&!net&&!dialog.open&&!document.hidden){
    const now=performance.now()
    orbit.yaw=(orbit.yaw+Math.min(60,now-lastSpin)*.035)%360;lastSpin=now
    redraw()
  }
  const w=canvas.clientWidth,h=canvas.clientHeight
  if(!w||!h)return
  ratio=Math.min(2.5,Math.max(devicePixelRatio,1.75))
  if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(h*ratio)){
    artCache=[];canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio)
  }
  ctx.setTransform(ratio,0,0,ratio,0,0)
  ctx.clearRect(0,0,w,h);targets=[];panels=[];grips=[]
  if(!cleanRender)advancePose()
  camera=new DOMMatrix().rotate(orbit.pitch,0,0).rotate(0,orbit.yaw,0)
  clearTimeout(viewTimer);viewTimer=setTimeout(saveOrbit,100)
  stage.style.backgroundColor=state.scene
  $('scale').textContent=zoom+'%';$('zoomOut').disabled=zoom<=35;$('zoomIn').disabled=zoom>=400
  const [a,b,c]=state.dims,m=camera,f=frames[flat?flatSide:active]
  const bw=flat?state.dims[f.u]:Math.abs(m.m11)*a+Math.abs(m.m21)*c+Math.abs(m.m31)*b
  const bh=flat?state.dims[f.v]:Math.abs(m.m12)*a+Math.abs(m.m22)*c+Math.abs(m.m32)*b
  const top=$('mode').offsetTop+$('mode').offsetHeight+(w<560?32:0), bottom=blend($('sides').offsetTop,$('netNote').offsetTop,pose.sheet)
  const pad=Math.min(h*.056,50),mobile=w<=550
  const fitWidth=mobile?Math.min(w-98,w*.78):w*(flat?.90:.775)
  // The diagonal bounds every angle. Never refit to the changing silhouette.
  const diagonal=Math.hypot(a,b,c)
  const available=Math.max(32,bottom-top-(flat?1.5*pad:24))
  const fit=flat?Math.min(fitWidth/bw,available/bh):Math.min(mobile?fitWidth:w*.88,available)/diagonal
  if(!flat&&(motion||pose.lid||pose.sheet)){
    drawAssembly(w,top,bottom,available,mobile?fitWidth:w*.88,fit)
    if(!cleanRender){if(!motion)drawSelection();viewExtras()}
    return
  }
  const scale=Math.max(.0001,fit)*zoom/100
  const ww=bw*scale,hh=bh*scale
  const limitX=Math.max(0,((flat?ww:diagonal*scale)-w*.73)/2)
  const limitY=Math.max(0,((flat?hh:diagonal*scale)-available*.8)/2)
  pan.x=clamp(pan.x,-limitX,limitX);pan.y=clamp(pan.y,-limitY,limitY)
  const cx=w/2+pan.x,cy=(top+bottom)/2+pan.y
  if(!flat){
    shadow(cx,cy,scale,ww,hh)
    frames.forEach((item,i)=>paint3D(i,m.multiply(item.frame),scale,cx,cy))
  }else{
    const matrix=new DOMMatrix().translate(cx-ww/2,cy-hh/2)
    ctx.save();ctx.translate(matrix.e,matrix.f)
    ctx.shadowColor='#151a2329';ctx.shadowBlur=22;ctx.shadowOffsetY=7
    ctx.fillStyle=surfaces()[flatSide].bg||baseColor();ctx.fillRect(0,0,ww,hh);ctx.shadowColor='transparent'
    ctx.beginPath();ctx.rect(0,0,ww,hh);ctx.clip()
    paintSurface(ctx,flatSide,ww,hh,matrix)
    faceDivisions(flatSide,ww,hh)
    if(!cleanRender&&guides)guideRect(ctx,flatSide,ww,hh)
    ctx.restore()
  }
  if(!cleanRender){drawSelection();viewExtras()}
}
const pointers=new Map()
let drag,pinch
function point(e){
  const r=canvas.getBoundingClientRect()
  return new DOMPoint(e.clientX-r.left,e.clientY-r.top)
}
function distance(){
  const [a,b]=pointers.values()
  return Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))
}
function hit(p){
  const panel=panelAt(p)
  for(let i=targets.length-1;i>=0;i--){
    const t=targets[i],q=p.matrixTransform(t.local)
    if(t.panel===panel&&Math.abs(q.x)<=t.g.width/2&&Math.abs(q.y)<=t.g.height/2)return t
  }
}
function gripAt(p,touch=false){
  let nearest,dist=Infinity
  for(const g of grips){
    const d=Math.hypot(g.x-p.x,g.y-p.y)
    if(d<dist&&d<(touch?15:g.action==='rotate'?12:6.5)){
      nearest=g;dist=d
    }
  }
  return nearest
}
function selectArt(i,l){
  active=i
  if(l)selected[i]=l.id
  if(tab!=='design')selectTab('design')
  else faceUI()
  viewUI();redraw()
}
// Handle touch directly on the canvas so a completed drag cannot turn
// into a synthetic click on the controls or leave the text keyboard open.
canvas.addEventListener('touchstart',e=>e.preventDefault(),{passive:false})
canvas.onpointerdown=e=>{
  if(e.button!==0&&e.button!==2||motion)return
  stopSpin()
  canvas.focus({preventScroll:true})
  const p=point(e)
  canvas.setPointerCapture(e.pointerId)
  pointers.set(e.pointerId,p)
  if(pointers.size>1){highlightTile(null);pinch={start:distance(),zoom};drag=null;endGroup();return}
  drag={id:e.pointerId,start:p,pan:e.button===2||spaceHeld||e.shiftKey||flat||net||e.altKey,origin:{...pan},pitch:orbit.pitch,yaw:orbit.yaw}
  const over=hit(p)
  // On a narrow, foreshortened strip the touch padding on a resize
  // handle can cover most of the artwork. Reserve its interior for moving.
  const grip=gripAt(p,e.pointerType==='touch'&&!over)
  if(e.button===2||spaceHeld||e.altKey||e.shiftKey&&grip?.action!=='rotate')return
  const t=grip?.t||over
  if(!t){canvas.style.cursor='grabbing';return}
  // Keep the original grab point and dimensions for the entire gesture.
  const q=p.matrixTransform(t.inverse)
  const dx=q.x-t.g.x,dy=q.y-t.g.y
  const radius=Math.hypot(p.x-t.project.e,p.y-t.project.f)
  Object.assign(drag,{t,lastPanel:t.panel,action:grip?.action||'move',dx,dy,radius,size:t.layer.size,rotation:t.layer.rotation})
  drag.resize=grip?.resize
  if(t.layer.band){
    drag.band={x:t.layer.x,y:t.layer.y,span:t.layer.span,natural:t.layer.natural}
    if(drag.resize&&t.i>=2){
      const wall=bandWall(t.layer,t.i,inside),{w,h}=faceSize(wall)
      if(bandPieces(t.layer,t.i,wall,inside).some(g=>coversVertex(g,w,h)))drag.cornerBase=wall
    }
    bandFocus={id:t.layer.id,wall:t.panel.i}
  }
  endGroup()
  selectArt(t.i,t.layer)
  canvas.style.cursor=grip?gripCursor(grip):'move'
}
function place(l,x,y,w,h){
  l.x=clamp(100*x/w,0,100)
  l.y=clamp(100*y/h,0,100)
}
function gripCursor(grip){
  if(grip.action==='rotate')return 'crosshair'
  if(grip.resize){
    const {sx,sy}=grip.resize
    return !sx?'ns-resize':!sy?'ew-resize':sx===sy?'nwse-resize':'nesw-resize'
  }
  const angle=Math.atan2(grip.y-grip.center.y,grip.x-grip.center.x)
  return ['ew-resize','nwse-resize','ns-resize','nesw-resize'][(Math.round(angle*4/Math.PI)+4)%4]
}
function hover(p){
  const grip=gripAt(p)
  canvas.style.cursor=grip?gripCursor(grip):hit(p)?'move':'grab'
}
canvas.onpointermove=e=>{
  const p=point(e)
  if(!pointers.has(e.pointerId)){
    hover(p)
    return
  }
  pointers.set(e.pointerId,p)
  if(pointers.size>=2&&pinch){magnify(pinch.zoom*distance()/pinch.start);return}
  if(drag?.id!==e.pointerId)return
  const {t,start,dx,dy}=drag
  const deltaX=p.x-start.x,deltaY=p.y-start.y
  if(!drag.moved&&Math.hypot(deltaX,deltaY)<3)return
  drag.moved=true
  if(t){
    const {layer:l,g}=t
    if(!face().layers.includes(l))return
    if(!l.band&&l.kind==='image'&&drag.action!=='rotate'){
      change('drag'+l.id,()=>makeBand(l,t.i))
      drag.band={x:l.x,y:l.y,span:l.span,natural:l.natural}
      faceUI()
    }
    if(drag.resize){resizeBand(p);return}
    if(drag.action==='move'){
      const tile=tileUnder(e)
      highlightTile(tile)
      if(!tile){if(l.band)dragBand(p);else{moveAcross(p);sliderUI()}}
      return
    }
    const local=p.matrixTransform(t.inverse)
    change('drag'+l.id,()=>{
      const x=local.x-g.x,y=local.y-g.y
      if(drag.action==='size'){
        // Uniform scale from the projected centre avoids amplifying tiny
        // pointer movements along the depth axis of an oblique face.
        const r=Math.hypot(p.x-t.project.e,p.y-t.project.f)
        l.size=clamp(Math.round(drag.size*r/Math.max(1,drag.radius)),1,100)
      }else{
        let angle=drag.rotation+(Math.atan2(y,x)-Math.atan2(dy,dx))*180/Math.PI
        if(e.shiftKey)angle=Math.round(angle/15)*15
        l.rotation=Math.round((angle+540)%360-180)
      }
    })
    sliderUI()
  }else if(drag.pan){
    pan.x=drag.origin.x+deltaX;pan.y=drag.origin.y+deltaY;redraw()
  }else{
    const sensitivity=clamp(310/canvas.clientWidth,.24,.55)
    turn(drag.pitch-deltaY*sensitivity,drag.yaw+deltaX*sensitivity)
  }
}
canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{
  pointers.delete(e.pointerId)
  if(drag?.id===e.pointerId){
    if(drag.action==='move'){
      if(e.type==='pointerup'&&drag.moved&&tileUnder(e))dropOnTile(tileUnder(e))
      highlightTile(null)
    }
    if(e.type==='pointerup'&&!drag.moved&&(!drag.pan||net)&&!flat&&!drag.t){
      const panel=panelAt(drag.start)
      if(panel?.inside&&panel.i>=0){switchSurface(panel.reverse,false);selectArt(panel.i)}
      else if(panel&&!panel.inside)selectArt(panel.i)
    }
    drag=null;endGroup();saveOrbit()
  }
  if(pointers.size<2)pinch=null
  if(!pointers.size)hover(point(e))
}
canvas.onwheel=e=>{e.preventDefault();if(drag)return;magnify(zoom-Math.sign(e.deltaY)*10)}
canvas.onkeydown=e=>{
  const step={ArrowLeft:[0,-10],ArrowRight:[0,10],ArrowUp:[10,0],ArrowDown:[-10,0]}[e.key]
  if(!step)return
  e.preventDefault()
  const l=currentLayer()
  if((flat||net)&&tab==='design'&&l&&!e.altKey){
    change('nudge'+l.id,()=>{
      const n=e.shiftKey?1:.1
      const x=l.x+step[1]*n,y=l.y-step[0]*n
      l.x=l.band&&active>=2?circular(x,100):l.band?clamp(x,-50,150):clamp(x,0,100)
      l.y=l.band?clamp(y,-50,150):clamp(y,0,100)
      if(l.band&&l.hinge<0)l.hinge=0
    })
    sliderUI()
  }else if(flat||net||e.shiftKey){pan.x+=step[1]*2;pan.y-=step[0]*2;redraw()}
  else turn(orbit.pitch+step[0],orbit.yaw+step[1])
}
