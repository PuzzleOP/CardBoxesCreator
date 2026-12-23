// A single image uses millimetres on either the unrolled walls or a
// horizontal face. The wall order reverses for inside printing.
function wallOrder(start,reverse){
  const ring=reverse?[2,4,3,5]:[2,5,3,4]
  const at=ring.indexOf(start)
  return ring.slice(at).concat(ring.slice(0,at))
}
const perimeter=()=>2*(state.dims[0]+state.dims[1])
const circular=(v,n)=>((v%n)+n)%n
function wallOffset(source,i,reverse){
  const order=wallOrder(source,reverse)
  return order.slice(0,order.indexOf(i)).reduce((sum,j)=>sum+faceSize(j).w,0)
}
// X is the leading edge along the perimeter for wall images. On the lid
// and bottom, X and Y are the centre as percentages of that panel.
function bandSegment(l,source,i,reverse){
  const {h}=faceSize(i),length=perimeter(),pic=logoSource(l.image)
  const width=length*(l.span??100)/100
  const height=l.natural?width*pic[4]/pic[3]:h*l.size/100
  if(source<2)return {x:faceSize(source).w*l.x/100,y:h*l.y/100,
    width,height,angle:l.rotation*Math.PI/180||0,pic,fold:true}
  const offset=wallOffset(source,i,reverse)
  const start=circular(offset-length*l.x/100,length)
  return {x:circular(width/2-start,length),y:h/2+Math.max(h,height)*(l.y-50)/100,
    width,height,angle:l.rotation*Math.PI/180||0,start,length,pic}
}
function bandPieces(l,source,i,reverse){
  const g=bandSegment(l,source,i,reverse),{w,h}=faceSize(i),parts=[]
  for(const x of [g.x-g.length,g.x,g.x+g.length]){
    const piece={...g,x}
    if(x-g.length/2>=w||x+g.length/2<=0)continue
    const intersects=g.angle?overlaps(piece,new DOMMatrix(),w,h):
      x-g.width/2<w-1e-7&&x+g.width/2>1e-7&&g.y+g.height/2>0&&g.y-g.height/2<h
    if(intersects)parts.push(piece)
  }
  return parts
}
// A flat sheet can meet a lid along only one edge without duplicating
// pixels at its corners. Use the wall under the image centre, or the
// wall whose handle the designer pulled across the fold.
function bandWall(l,source,reverse){
  if(l.hinge>=2&&bandPieces(l,source,l.hinge,reverse).length)return l.hinge
  let x=bandSegment(l,source,source,reverse).x
  for(const i of wallOrder(source,reverse)){
    x-=faceSize(i).w
    if(x<0)return i
  }
  return source
}
function bandProjection(l,source,i,reverse){
  if(i>=2&&source>=2){
    const pieces=bandPieces(l,source,i,reverse)
    if(pieces.length)return {pieces,map:new DOMMatrix()}
    return
  }
  // Preserve the clipping of older, wall-only projects until edited.
  if(source>=2&&(l.hinge??-1)<0)return
  const base=source<2?source:bandWall(l,source,reverse)
  const g=bandSegment(l,source,base,reverse)
  if(base>=2){
    if(!g.angle&&(i===0?g.y-g.height/2>=-1e-7:g.y+g.height/2<=state.dims[2]+1e-7))return
    if(g.x>(perimeter()+faceSize(base).w)/2)g.x-=perimeter()
    g.fold=true
  }
  let map=seamMap(base,i,reverse)
  if(!map){
    // A large lid print can continue down a wall and onto the floor.
    const via=l.hinge>=2?l.hinge:2
    map=seamMap(via,i,reverse).multiply(seamMap(base,via,reverse))
  }
  const {w,h}=faceSize(i)
  if(overlaps(g,map,w,h))return {pieces:[g],map}
}
function drawBand(c,l,g){
  if(!g.angle&&!g.fold){
    // The wall already has a clip. Clipping again along a fractional
    // image seam would leave a faint line of the background showing.
    c.translate(-g.start,g.y-g.height/2)
    if(g.x-g.width/2+g.start>g.length/2)c.translate(g.length,0)
    if(l.flip){c.translate(g.width,0);c.scale(-1,1)}
    c.drawImage(...g.pic,0,0,g.width,g.height)
    return
  }
  // A tall rotated image can project beyond a full revolution. Keep the
  // closest copy only where the two projections would otherwise overlap.
  if(!g.fold){
    c.beginPath();c.rect(g.x-g.length/2,0,g.length,state.dims[2]);c.clip()
  }
  c.translate(g.x,g.y);c.rotate(g.angle)
  if(l.flip)c.scale(-1,1)
  c.drawImage(...g.pic,-g.width/2,-g.height/2,g.width,g.height)
}
function fillBand(l){
  Object.assign(l,{band:true,hinge:0,natural:false,stretch:false,span:100,size:100,rotation:0,x:0,y:50})
  delete l.stretchFace
}
// A saved face image keeps its original rendering until the user moves
// or resizes it. The first gesture uses that same rectangle as its baseline.
function makeBand(l,i){
  if(l.band||l.kind!=='image')return
  const {w,h}=faceSize(i),g=layout(ctx,l,w,h)
  const length=perimeter(),width=Math.min(g.width,length)
  const natural=!l.stretch
  Object.assign(l,{band:true,hinge:0,natural,stretch:false,span:100*width/length,
    size:100*g.height/h,x:i<2?100*g.x/w:circular(100*(g.x-width/2)/length,100),
    y:i<2?100*g.y/h:50+100*(g.y-h/2)/Math.max(h,g.height)})
  delete l.stretchFace
}
function transferImage(l,i){
  if(l.kind!=='image')return
  if(!l.band)makeBand(l,i)
  else if(i<2||active<2)fitBand(l,i)
  else l.hinge=0
}
function fitBand(l,i,stretch=false){
  const {w,h}=faceSize(i),pic=logoSource(l.image)
  const width=stretch?w:.96*Math.min(w,h*pic[3]/pic[4])
  Object.assign(l,{band:true,hinge:0,natural:!stretch,stretch:false,span:100*width/perimeter(),
    size:stretch?100:100*width*pic[4]/pic[3]/h,rotation:0,x:i<2?50:50*(w-width)/perimeter(),y:50})
  delete l.stretchFace
}
function showBand(i,l){
  active=i;selected[i]=l.id
  if(flat)flatSide=i
  else if(!net&&(!panels.some(p=>p.i===i&&!p.inside)||inside))frontOn(i)
  faceUI();viewUI();redraw()
  const inspector=$('inspector')
  inspector.scrollTop+=$('layerList').getBoundingClientRect().top-inspector.getBoundingClientRect().top-$('upload').parentElement.offsetHeight-14
}
$('bandStart').onchange=e=>{
  const i=+e.target.value,l=currentLayer()
  change('',()=>{moveLayer(l,i);l.x=0;l.hinge=0})
  showBand(i,l)
}
$('bandFill').onclick=()=>{
  change('',()=>fillBand(currentLayer()));faceUI()
}
$('bandRatio').onclick=()=>{
  const l=currentLayer()
  change('',()=>{
    if(l.natural)l.size=100*bandSegment(l,active,active,inside).height/faceSize(active).h
    if(l.hinge<0)l.hinge=0
    l.natural=!l.natural
  })
  faceUI()
}
const strip=$('bandPreview')
function bandUI(l){
  const on=!!l?.band,wall=on&&active>=2
  ranges.span[0].parentElement.hidden=!on
  $('bandHint').hidden=!on
  $('artHint').hidden=on
  $('bandSettings').hidden=!on
  for(const [key,normal,band] of [['size',T('Големина'),T('Висина')],['x',T('Положба X'),T('Поместување')],['y',T('Положба Y'),T('Положба Y')]]){
    const [range,number]=ranges[key],title=on&&(key!=='x'||wall)?band:normal
    range.labels[0].textContent=title
    number.setAttribute('aria-label',title+T(' · вредност'))
  }
  ranges.size[0].parentElement.hidden=on&&l.natural
  ranges.y[0].parentElement.hidden=false
  for(const input of ranges.size)input.max=on?Math.ceil(100*unfoldedHeight()/faceSize(active).h):100
  for(const input of ranges.y){input.min=on?-50:0;input.max=on?150:100}
  for(const input of ranges.x){input.min=on&&!wall?-50:0;input.max=on&&!wall?150:100}
  if(!on)return
  $('bandSettings').querySelector('b').textContent=wall?T('Страничен преглед'):frames[active].name
  $('bandStart').parentElement.hidden=$('bandNames').hidden=strip.hidden=$('bandFill').hidden=!wall
  if(!wall)return
  const order=wallOrder(active,inside),names=$('bandNames')
  $('bandStart').replaceChildren(...[2,5,3,4].map(i=>new Option(frames[i].name,i)))
  $('bandStart').value=active
  names.replaceChildren(...order.map(i=>el('span',frames[i].name)))
  names.style.gridTemplateColumns=order.map(i=>faceSize(i).w+'fr').join(' ')
}
function bandPreview(l){
  const g=bandSegment(l,active,active,inside)
  const round=v=>Math.round(v*10)/10
  $('bandSize').textContent=round(g.width)+' × '+round(g.height)+T(' мм')
  pressed($('bandFill'),l.span===100&&l.size===100&&!l.natural&&!l.rotation)
  ranges.size[0].parentElement.hidden=l.natural
  pressed($('bandRatio'),l.natural)
  if(active<2)return
  const order=wallOrder(active,inside),h=state.dims[2],length=perimeter()
  strip.width=960;strip.height=clamp(Math.round(960*h/length),75,320)
  const c=strip.getContext('2d')
  let x=0
  for(const i of order){
    const w=faceSize(i).w,end=x+w
    c.save();c.scale(strip.width/length,strip.height/h);c.translate(x,0)
    c.fillStyle=surfaces()[i].bg||baseColor();c.fillRect(0,0,w,h)
    c.beginPath();c.rect(0,0,w,h);c.clip()
    for(const part of bandPieces(l,active,i,inside))artwork(c,l,part)
    c.restore();x=end
  }
  x=0
  for(const i of order.slice(0,-1)){
    x+=faceSize(i).w
    const pos=Math.round(x*strip.width/length)
    c.fillStyle='#0008';c.fillRect(pos-2,0,4,strip.height)
    c.fillStyle='white';c.fillRect(pos-1,0,2,strip.height)
  }
}
function shiftBand(l,start,dx,dy){
  const vertical=Math.max(state.dims[2],bandSegment(l,active,active,inside).height)
  change('drag'+l.id,()=>{
    l.hinge=0
    l.x=circular(start.x+100*dx/perimeter(),100)
    l.y=clamp(start.y+100*dy/vertical,0,100)
  })
  sliderUI()
}
function bandDelta(p){
  const {t,start}=drag
  const over=panelAt(p)
  const prev=drag.lastPanel
  if(over&&!over.inside&&over.i>=0)drag.lastPanel=over
  const dest=drag.lastPanel
  // Unfold the handle's path into the plane where resizing started.
  if(drag.foldMap||t.i<2||t.panel.i<2||dest.i<2){
    let map=drag.foldMap||t.map
    if(!drag.foldMap&&drag.wallShift)map=new DOMMatrix().translate(-drag.wallShift,0).multiply(map)
    if(prev.i!==dest.i){
      const via=prev.i<2?2:0
      const edge=seamMap(prev.i,dest.i)||seamMap(via,dest.i).multiply(seamMap(prev.i,via))
      map=edge.multiply(map)
    }
    drag.foldMap=map
    const a=start.matrixTransform(t.inverse)
    const b=p.matrixTransform(dest.inverse).matrixTransform(map.inverse())
    return {dx:b.x-a.x,dy:b.y-a.y}
  }
  const a=start.matrixTransform(t.panel.inverse),b=p.matrixTransform(dest.inverse)
  const offset=wallOffset(t.panel.i,dest.i,inside)
  let dx=offset+b.x-a.x
  // Keep the same direction when a handle passes the halfway point
  // around the box. A shortest-path delta would reverse the resize.
  const length=perimeter()
  dx+=length*Math.round(((drag.previousDx??0)-dx)/length)
  drag.previousDx=dx
  drag.wallShift=dx-b.x+a.x
  return {dx,dy:b.y-a.y}
}
function foldAngle(map){
  return Math.round(Math.atan2(map.b,map.a)*180/Math.PI)
}
function capEdge(i,p){
  const {w,h}=faceSize(i)
  const dx=p.x-clamp(p.x,0,w),dy=p.y-clamp(p.y,0,h)
  if(Math.max(Math.abs(dx),Math.abs(dy))<1e-6)return
  const alongX=Math.abs(dx)>Math.abs(dy)
  return [2,3,4,5].find(j=>{
    const [x,y]=direction(i,j,inside)
    return alongX?x===Math.sign(dx):y===Math.sign(dy)
  })
}
// Keep the same unfolded face under a print while it covers a vertex.
// Switching to the face under the cursor would turn one patch by 90°.
function coversVertex(g,w,h,dx=0,dy=0){
  const c=Math.cos(g.angle),s=Math.sin(g.angle)
  for(const x of [-g.x-dx,w-g.x-dx])for(const y of [-g.y-dy,h-g.y-dy]){
    if(Math.abs(x*c+y*s)<g.width/2&&Math.abs(y*c-x*s)<g.height/2)return true
  }
  return false
}
// The two neighbours are separated by a missing quadrant in the flat
// layout. Both approaches to that cut must give the same pointer position.
// Adjust only pointer travel near the cut, never the printed rectangle.
function cornerPointer(p,w,h){
  const sx=p.x>w/2?1:-1,sy=p.y>h/2?1:-1
  const u=sx>0?p.x-w:-p.x,v=sy>0?p.y-h:-p.y
  if(u+v<=0)return p
  const reach=Math.min(Math.max(u,v),u>v?h/2:w/2)
  const weight=clamp(1+Math.min(u,v)/reach,0,1)
  const shift=weight*(u>v?u:-v)/2
  return new DOMPoint(p.x-sx*shift,p.y+sy*shift)
}
function placeCap(l,x,y,w,h){
  // A corner can still be covered when the centre is on a neighbour.
  l.x=clamp(100*x/w,-50,150)
  l.y=clamp(100*y/h,-50,150)
}
function dragBand(p){
  const {t,lastPanel:prev}=drag,{layer:l}=t
  const over=panelAt(p)
  const dest=over&&!over.inside&&over.i>=0?over:prev
  const a=(drag.lastPointer||drag.start).matrixTransform(prev.inverse)
  const b=p.matrixTransform(dest.inverse)
  drag.lastPointer=p;drag.lastPanel=dest
  const base=active<2?active:bandWall(l,active,inside)
  const g=bandSegment(l,active,base,inside),{w,h}=faceSize(base)
  if(base>=2&&g.x>(perimeter()+w)/2)g.x-=perimeter()
  const from=seamMap(base,prev.i),to=seamMap(base,dest.i)
  let i=base,angle=l.rotation,center
  if(from&&to){
    const start=a.matrixTransform(from.inverse()),end=b.matrixTransform(to.inverse())
    const locked=coversVertex(g,w,h)
    if(locked||coversVertex(g,w,h,end.x-start.x,end.y-start.y)){
      const q=cornerPointer(start,w,h),r=cornerPointer(end,w,h)
      if(coversVertex(g,w,h,r.x-q.x,r.y-q.y))center=new DOMPoint(g.x+r.x-q.x,g.y+r.y-q.y)
    }
  }
  const pinned=!!center
  if(!pinned){
    // Carry the exact grab offset to the next face, including when
    // dragging a continuation whose owner is on the far side.
    const via=l.hinge>=2?l.hinge:2
    let before=new DOMPoint(g.x,g.y)
    if(base>=2&&prev.i>=2){
      before.x-=wallOffset(base,prev.i,inside)
      before.x+=perimeter()*Math.round((a.x-before.x)/perimeter())
    }else{
      const map=from||seamMap(via,prev.i).multiply(seamMap(base,via))
      before=before.matrixTransform(map)
      angle+=foldAngle(map)
    }
    let edge=seamMap(prev.i,dest.i)
    if(!edge&&prev.i<2)edge=seamMap(via,dest.i).multiply(seamMap(prev.i,via))
    const dx=before.x-a.x,dy=before.y-a.y
    center=new DOMPoint(b.x+dx,b.y+dy)
    if(edge){
      center=new DOMPoint(b.x+edge.a*dx+edge.c*dy,b.y+edge.b*dx+edge.d*dy)
      angle+=foldAngle(edge)
    }
    i=dest.i
  }
  let hinge=i>=2?i:0
  if(!pinned){
    if(i<2){
      const wall=capEdge(i,center)
      if(wall!==undefined){
        const edge=seamMap(i,wall)
        center=center.matrixTransform(edge);angle+=foldAngle(edge)
        i=hinge=wall
      }
    }else if(center.y<0||center.y>state.dims[2]){
      const cap=center.y<0?0:1,edge=seamMap(i,cap)
      center=center.matrixTransform(edge);angle+=foldAngle(edge)
      hinge=i;i=cap
    }
  }
  const owner=i<2?i:t.i>=2?t.i:i
  const changed=active!==owner
  bandFocus={id:l.id,wall:pinned?base:dest.i}
  change('drag'+l.id,()=>{
    if(changed)moveLayer(l,owner)
    const {w,h}=faceSize(owner)
    l.hinge=hinge
    l.rotation=circular(angle+180,360)-180
    if(changed)l.size=100*g.height/h
    if(owner<2){
      if(pinned)placeCap(l,center.x,center.y,w,h)
      else place(l,center.x,center.y,w,h)
    }else{
      const start=wallOffset(owner,i,inside)+center.x-g.width/2
      l.x=circular(100*start/perimeter(),100)
      l.y=clamp(50+100*(center.y-h/2)/Math.max(h,g.height),-50,150)
    }
  })
  if(changed){faceUI();viewUI()}else sliderUI()
}
strip.onpointerdown=e=>{
  const l=currentLayer(),start={x:l.x,y:l.y}
  strip.setPointerCapture(e.pointerId);endGroup()
  strip.onpointermove=ev=>{
    if(ev.pointerId!==e.pointerId)return
    shiftBand(l,start,(ev.clientX-e.clientX)*perimeter()/strip.clientWidth,
      (ev.clientY-e.clientY)*state.dims[2]/strip.clientHeight)
  }
}
strip.onlostpointercapture=()=>{strip.onpointermove=null;endGroup()}
// A millimetre-sized strip for laying out artwork in an external editor.
// Guides live in their own group so the designer can remove them for upload.
function downloadBandTemplate(){
  const start=active>=2?active:2
  const w=perimeter(),h=state.dims[2],marks=[]
  for(const i of wallOrder(start,inside)){
    const x=wallOffset(start,i,inside),width=faceSize(i).w
    if(x)marks.push('<path d="M'+x+' 0V'+h+'" fill="none" stroke="#1966d7" stroke-width=".2" stroke-dasharray="2 1"/>')
    marks.push('<text x="'+(x+width/2)+'" y="'+h/2+'" font-size="'+mm(Math.min(width/8,h/8,8))+'" text-anchor="middle" fill="#1966d7">'+frames[i].name+'</text>')
  }
  const svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'mm" height="'+h+'mm" viewBox="0 0 '+w+' '+h+'">'+
    '<g id="artwork"/><g id="guides-remove-before-upload">'+marks.join('')+'</g></svg>'
  download(new Blob([svg],{type:'image/svg+xml'}),'wrap-'+w+'x'+h+'mm.svg')
}

// Size handles remain reachable even when the image's actual corners are
// around the back. Use the visible footprint as a proportional control.
let bandFocus
function mainBandTarget(pieces){
  function score(t){
    const {panel,g}=t,m=panel.matrix
    const clip=panel.clip||{x:0,y:0,w:panel.w,h:panel.h}
    const extent=(a,b,c,d)=>Math.max(0,Math.min(b,d)-Math.max(a,c))
    const {x,y}=new DOMPoint(g.x,g.y).matrixTransform(t.map)
    const angle=g.angle+Math.atan2(t.map.b,t.map.a)
    const co=Math.abs(Math.cos(angle)),sn=Math.abs(Math.sin(angle))
    const dx=(g.width*co+g.height*sn)/2,dy=(g.height*co+g.width*sn)/2
    const visible=extent(clip.x,clip.x+clip.w,x-dx,x+dx)*
      extent(clip.y,clip.y+clip.h,y-dy,y+dy)
    const area=visible*Math.abs(m.a*m.d-m.b*m.c)
    if(bandFocus?.id===t.layer.id&&bandFocus.wall===panel.i&&area>400)return 1e10+area
    return area*(panel.i===active?2:1)
  }
  return pieces.reduce((best,t)=>score(t)>score(best)?t:best)
}
function drawBandHandles(t,primary,corners,boundary,handle){
  const m=t.panel.matrix
  const polygon=clippedPolygon(corners,boundary,Math.sign(m.a*m.d-m.b*m.c))
  if(!polygon.length)return
  const local=polygon.map(p=>new DOMPoint(p.x,p.y).matrixTransform(t.local))
  const xs=local.map(p=>p.x),ys=local.map(p=>p.y)
  const left=Math.min(...xs),right=Math.max(...xs),top=Math.min(...ys),bottom=Math.max(...ys)
  const w=right-left,h=bottom-top
  if(w<.001||h<.001)return
  const visible=p=>containsPoint(t.panel,p.matrixTransform(t.panel.inverse),.001)
  const add=(p,sx,sy)=>{
    if(grips.some(v=>Math.hypot(v.x-p.x,v.y-p.y)<14))return
    // When the real edge is visible, anchor the opposite image edge,
    // even if it is on a different panel or a split flap.
    const q=p.matrixTransform(t.local),{width,height}=t.g
    const edgeX=Math.abs(q.x-sx*width/2)<.001
    const edgeY=Math.abs(q.y-sy*height/2)<.001
    handle(p,'size',{sx,sy,w:edgeX?width:w,h:edgeY?height:h,
      ax:edgeX?-sx*width/2:sx>0?left:right,ay:edgeY?-sy*height/2:sy>0?top:bottom})
  }
  if(!primary){
    for(const [i,p] of corners.entries())if(visible(p))add(p,[1,-1,-1,1][i],[1,1,-1,-1][i])
    for(const [sx,sy] of [[0,-1],[0,1],[-1,0],[1,0]]){
      const p=new DOMPoint(sx*t.g.width/2,sy*t.g.height/2).matrixTransform(t.project)
      if(visible(p))add(p,sx,sy)
    }
    return
  }
  for(const [sx,sy] of [[-1,-1],[1,-1],[-1,1],[1,1],[0,-1],[0,1],[-1,0],[1,0]]){
    const p=new DOMPoint(left+(sx+1)*w/2,top+(sy+1)*h/2).matrixTransform(t.project)
    if(grips.some(g=>g.resize?.sx===sx&&g.resize?.sy===sy))continue
    if(visible(p))add(p,sx,sy)
  }
  if(!grips.length)for(const [i,p] of polygon.entries()){
    const localPoint=local[i]
    add(p,localPoint.x<(left+right)/2?-1:1,localPoint.y<(top+bottom)/2?-1:1)
  }
}
function unfoldedHeight(){
  const [w,d,h]=state.dims
  return h+2*Math.max(w,d)
}
function resizeBand(p){
  const {t,band,resize}=drag,{layer:l,g}=t
  const {sx,sy,w,h,ax,ay}=resize
  const {dx,dy}=bandDelta(p),cos=Math.cos(g.angle),sin=Math.sin(g.angle)
  const u=sx*(dx*cos+dy*sin),v=sy*(dy*cos-dx*sin)
  const cap=t.i<2,boxH=cap?state.dims[1]:state.dims[2],length=perimeter()
  const maxHeight=Math.max(g.height,unfoldedHeight())
  let scaleX=1+u/w,scaleY=1+v/h
  if(sx&&sy){
    const factor=1+(u*w+v*h)/(w*w+h*h)
    scaleX=scaleY=clamp(factor,Math.min(1,.01*length/g.width),
      Math.min(length/g.width,band.natural?Infinity:maxHeight/g.height))
  }else{
    if(sx)scaleX=clamp(scaleX,Math.min(1,.01*length/g.width),length/g.width)
    if(sy)scaleY=clamp(scaleY,Math.min(1,.01*boxH/g.height),maxHeight/g.height)
  }
  const width=g.width*scaleX,height=g.height*scaleY
  const shiftX=(1-scaleX)*ax,shiftY=(1-scaleY)*ay
  change('drag'+l.id,()=>{
    const x=shiftX*cos-shiftY*sin,y=g.y+shiftX*sin+shiftY*cos
    l.natural=band.natural&&!!(sx&&sy)
    l.span=Math.min(100,100*width/length)
    l.size=100*height/boxH
    if(drag.cornerBase!==undefined)l.hinge=drag.cornerBase
    else if(cap&&drag.lastPanel?.i>=2)l.hinge=drag.lastPanel.i
    else if(t.panel?.i>=2)l.hinge=t.panel.i
    else if(l.hinge<0)l.hinge=0
    if(cap)placeCap(l,g.x+x,y,state.dims[0],boxH)
    else{
      l.x=circular(band.x+100*((g.width-width)/2+x)/length,100)
      l.y=clamp(50+100*(y-boxH/2)/Math.max(height,boxH),-50,150)
    }
  })
  sliderUI()
}
