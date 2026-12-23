// Opening and unfolding are independent, reversible motions. Each style
// supplies its own set of rigid panels in constructions.js.
let net=false,opened=false,pose={lid:0,sheet:0},motion=null
const smooth=t=>t*t*(3-2*t)
const blend=(a,b,t)=>a+(b-a)*t
function stopAssembly(){
  motion=null;net=opened=false;pose={lid:0,sheet:0}
}
function animateAssembly(){
  const to={lid:net||opened?1:0,sheet:net?1:0}
  const ms=to.sheet===pose.sheet?[1280,970,1450,1410,1140][structure()]:1490
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){pose=to;motion=null}
  else motion={from:{...pose},to,ms,start:performance.now()}
  viewUI();redraw()
}
function advancePose(){
  if(!motion)return
  const {from,to,start,ms}=motion
  const t=clamp((performance.now()-start)/ms,0,1)
  if(t>=1){pose=to;motion=null;return}
  const unfold=to.sheet>from.sheet,fold=to.sheet<from.sheet
  pose.lid=blend(from.lid,to.lid,unfold?Math.min(1,t*2.65):fold?Math.max(0,1-2.65*(1-t)):t)
  pose.sheet=blend(from.sheet,to.sheet,smooth(unfold?Math.max(0,(t-.32)/.68):fold?Math.min(t/.68,1):t))
  redraw()
}
function showSheet(){
  stopSpin()
  if(net&&pose.sheet===1)return
  if(!net&&!flat)saveOrbit()
  flat=false;net=true;resetZoom();animateAssembly()
}
function leaveSheet(){
  if(inside)opened=true
  net=false;zoom=orbit.zoom;pan={x:orbit.x,y:orbit.y};direct=orbit.direct
  animateAssembly()
}
function toggleLid(){
  if(flat||net)return
  opened=!opened
  animateAssembly()
}
function hinge(x,y,z,rx,rz=0){
  return new DOMMatrix().translate(x,y,z).rotate(rx,0,rz).translate(-x,-y,-z)
}
// Order hinged planes by depth where their projections actually overlap.
// Centre depth alone can paint a tall lid on top of the near wall.
function clippedPolygon(points,mask,sign){
  for(let j=0;j<4;j++){
    const p=mask[j],q=mask[(j+1)%4]
    const side=v=>sign*((q.x-p.x)*(v.y-p.y)-(q.y-p.y)*(v.x-p.x))
    const out=[]
    for(let k=0;k<points.length;k++){
      const s=points[k],t=points[(k+1)%points.length],u=side(s),v=side(t)
      if(u>=0)out.push(s)
      if((u>=0)!==(v>=0))out.push({x:blend(s.x,t.x,u/(u-v)),y:blend(s.y,t.y,u/(u-v))})
    }
    points=out
    if(points.length<3)return []
  }
  return points
}
function behind(a,b){
  const points=clippedPolygon(a.pts,b.pts,Math.sign(b.m.m33))
  const depth=(m,p)=>m.m43-((p.x-m.m41)*m.m31+(p.y-m.m42)*m.m32)/m.m33
  return points.reduce((s,p)=>s+depth(a.m,p)-depth(b.m,p),0)<-1e-5
}
function sortedParts(all){
  const remaining=all.filter(p=>Math.abs(p.m.m33)>1e-5),out=[]
  // Compute each overlap once per frame, then paint from far to near.
  const prior=new Map(remaining.map(p=>[p,new Set()]))
  for(let j=0;j<remaining.length;j++){
    const p=remaining[j]
    for(const q of remaining.slice(0,j)){
      if(p.maxX<=q.minX||q.maxX<=p.minX||p.maxY<=q.minY||q.maxY<=p.minY)continue
      if(behind(p,q))prior.get(q).add(p)
      else if(behind(q,p))prior.get(p).add(q)
    }
  }
  while(remaining.length){
    const i=remaining.findIndex(f=>!prior.get(f).size)
    const next=remaining.splice(Math.max(i,0),1)[0]
    out.push(next)
    for(const p of remaining)prior.get(p).delete(next)
  }
  return out
}
function paperPath(part,k){
  ctx.beginPath()
  for(const [x,y] of part.shape)ctx.lineTo(x*k,y*k)
  ctx.closePath()
}
function paperFill(p,w,h,inside,sheet){
  const {i,m,owner,tag}=p
  const lining=baseColor(true)
  const stock=state.faces[owner]?.bg||state.base
  ctx.fillStyle=tag==='glue'?liner():inside?lining:stock
  ctx.fillRect(0,0,w,h)
  if(sheet){
    ctx.fillStyle=tag==='overlap'?'#48413432':'#ffffff22'
    ctx.fillRect(0,0,w,h)
    if(tag==='overlap'||tag==='glue'){
      ctx.beginPath()
      for(let x=-h;x<w;x+=7){ctx.moveTo(x,h);ctx.lineTo(x+h,0)}
      ctx.strokeStyle='#4b332025';ctx.lineWidth=1;ctx.stroke()
    }
    return
  }
  const strength=inside?clamp(.23+m.m32*.21+(i===0||i<0?-.18:0),.01,.56):
    clamp(.1+m.m32*.13-(tag==='overlap'?-.1:0),0,.32)
  ctx.fillStyle='rgba(62,29,6,'+strength+')';ctx.fillRect(0,0,w,h)
  const edge=Math.min(24,Math.min(w,h)*.15)
  for(const [x,y,u,v] of [[0,h,0,h-edge],[0,0,edge,0],[w,0,w-edge,0],[0,0,0,edge]]){
    const g=ctx.createLinearGradient(x,y,u,v)
    g.addColorStop(0,inside&&i>=0?'#34190259':'#34190224');g.addColorStop(1,'#361a0100')
    ctx.fillStyle=g;ctx.fillRect(Math.min(x,u),Math.min(y,v),Math.abs(u-x)||w,Math.abs(v-y)||h)
  }
  ctx.fillStyle=ctx.createPattern(fiber,'repeat');ctx.fillRect(0,0,w,h)
}
function drawPart(p,k,cx,cy,sheet){
  const {m,i,clip}=p,w=p.w*k,h=p.h*k
  const a=new DOMMatrix([m.m11,m.m12,m.m21,m.m22,cx+m.m41*k,cy+m.m42*k])
  p.matrix=a
  ctx.save();ctx.transform(a.a,a.b,a.c,a.d,a.e,a.f)
  ctx.save();paperPath(p,k);ctx.clip()
  if(i<0){
    // Unprinted flaps and reverse faces block selection through the box.
    const matrix=a.scale(k)
    panels.push({i,w:p.w,h:p.h,matrix,inverse:matrix.inverse(),inside:true,taper:p.shape[3][0]})
    paperFill(p,w,h,m.m33<0,sheet)
  }else{
    const size=faceSize(i),full=a.translate(-clip.x*k,-clip.y*k)
    ctx.translate(-clip.x*k,-clip.y*k)
    const width=size.w*k,height=size.h*k
    if(m.m33<0){
      const flip=backTransform(i,width,height)
      ctx.transform(flip.a,flip.b,flip.c,flip.d,flip.e,flip.f)
      texturedFace(i,width,height,full.multiply(flip),backClip(i,clip),true)
      if(sheet)faceFeatures(i,width,height)
      else{
        ctx.fillStyle='rgba(45,24,9,'+clamp(.18+m.m32*.18,.02,.42)+')'
        ctx.fillRect(0,0,width,height);windowPreview(i,width,height)
      }
    }else if(sheet){
      texturedFace(i,size.w*k,size.h*k,full,clip)
      faceFeatures(i,size.w*k,size.h*k)
    }
    else exterior(i,m,size.w*k,size.h*k,full,clip)
  }
  ctx.restore()
  if(!sheet){
    paperPath(p,k)
    ctx.lineJoin='round';ctx.lineWidth=1.65;ctx.strokeStyle='#ffedcdba';ctx.stroke()
    ctx.lineWidth=.82;ctx.strokeStyle='#462a10b8';ctx.stroke()
  }
  ctx.restore()
}
function drawAssembly(w,top,bottom,available,fitWidth,fit){
  const [a,b,c]=state.dims,{sheet,lid}=pose
  const yaw=((orbit.yaw%360)+540)%360-180
  const flatPitch=[0,4].includes(structure())?0:90
  const view=new DOMMatrix().rotate(blend(orbit.pitch,flatPitch,sheet),0,0).rotate(0,yaw*(1-sheet),0)
  if(inside&&sheet)view.preMultiplySelf(new DOMMatrix().rotate(0,180*sheet,0))
  const all=parts3D(view,lid,sheet)
  const inv=view.inverse(),points=[]
  for(const p of all){
    const xs=p.pts.map(v=>v.x),ys=p.pts.map(v=>v.y)
    p.minX=Math.min(...xs);p.maxX=Math.max(...xs)
    p.minY=Math.min(...ys);p.maxY=Math.max(...ys)
    points.push(...p.pts)
  }
  const extent=(points,key)=>{
    const v=points.map(p=>p[key]),min=Math.min(...v),max=Math.max(...v)
    return {mid:(min+max)/2,length:max-min}
  }
  // Keep one scale at every orbit angle. Only unfolding changes to a
  // screen fit so a long carton strip uses the whole available width.
  const world=points.map(p=>p.matrixTransform(inv))
  const [x,y,z]=['x','y','z'].map(axis=>extent(world,axis))
  const mid=new DOMPoint(x.mid,y.mid,z.mid).matrixTransform(view)
  const openedFit=Math.min(fitWidth,available)/Math.hypot(x.length,y.length,z.length)
  const width=extent(points,'x'),height=extent(points,'y')
  const sheetFit=Math.min(fitWidth/width.length,available/height.length)
  const mix=progress(sheet,0,.78)
  const k=blend(openedFit,sheetFit,mix)*zoom/100
  const limitX=Math.max(0,(width.length*k-w*.66)/2),limitY=Math.max(0,(height.length*k-available*.65)/2)
  if(!motion){
    pan.x=clamp(pan.x,-limitX,limitX);pan.y=clamp(pan.y,-limitY,limitY)
  }
  const cx=w/2+pan.x-blend(mid.x,width.mid,mix)*k
  const cy=(top+bottom)/2+pan.y-blend(mid.y,height.mid,mix)*k
  if(!sheet){
    const bw=(Math.abs(view.m11)*a+Math.abs(view.m31)*b)*k
    const bh=(Math.abs(view.m12)*a+Math.abs(view.m22)*c+Math.abs(view.m32)*b)*k
    shadow(cx,cy,k,bw,bh)
    const footprint=all.find(p=>p.footprint)?.footprint
    if(footprint&&footprint.rest>0){
      const offset=new DOMPoint(footprint.x,0,footprint.z).matrixTransform(view)
      shadow(cx+offset.x*k,cy+offset.y*k,k,bw,bh,footprint.rest)
    }
  }
  for(const p of sortedParts(all))drawPart(p,k,cx,cy,sheet===1)
  if(sheet===1&&!cleanRender)sheetDetails(all,k)
}
// Single-face editing keeps the entire design aligned across a split.
// Indicate the same joins that will separate in the opened view.
function faceFeatures(i,w,h){
  windowPreview(i,w,h)
  const kind=structure()
  ctx.save()
  ctx.strokeStyle='#563e26';ctx.lineWidth=1.12
  if(kind===1&&i>2){
    ctx.fillStyle='#f8f8f2'
    for(const x of [.18,.82]){
      ctx.beginPath();ctx.arc(x*w,h*.45,Math.min(w*.06,h*.095),0,Math.PI*2);ctx.fill();ctx.stroke()
    }
  }
  if(kind===2&&i===0&&/со прозорец|да,? прозорец/i.test(state.questions[2][2])){
    ctx.strokeRect(.16*w,.17*h,.68*w,.66*h)
  }
  ctx.restore()
}
function faceDivisions(i,w,h){
  faceFeatures(i,w,h)
  const kind=structure()
  ctx.beginPath()
  if(kind===0&&i<2){
    if(state.dims[0]>=state.dims[1]){ctx.moveTo(0,h/2);ctx.lineTo(w,h/2)}
    else{ctx.moveTo(w/2,0);ctx.lineTo(w/2,h)}
  }else if(kind===3&&i>=2){
    const y=h*rimDepth()/state.dims[2]
    ctx.moveTo(0,y);ctx.lineTo(w,y)
  }else return
  ctx.strokeStyle='#ffffffe3';ctx.lineWidth=2.5;ctx.stroke()
  ctx.setLineDash([7,4]);ctx.strokeStyle='#4e392b';ctx.lineWidth=1.2;ctx.stroke()
}
// Cut and fold paths are taken from the same part vertices as the solid.
// Draw guides last, so adjacent pieces never erase a crease.
function sheetDetails(all,k){
  const cuts=[],folds=[]
  for(const p of all){
    const {pts,shape,matrix,tag}=p
    if(!matrix)continue
    const corners=shape.map(([x,y])=>new DOMPoint(x*k,y*k).matrixTransform(matrix))
    for(let j=0;j<pts.length;j++){
      const edge='trbl'[j]
      if(tag==='overlap'&&edge==='b'||tag==='tray'&&edge==='t')continue
      const line=[corners[j],corners[(j+1)%4]]
      if(p.folds.includes(edge))folds.push(line)
      else cuts.push(line)
    }
  }
  function stroke(lines,color,size,dash){
    ctx.lineWidth=size;ctx.strokeStyle=color;ctx.setLineDash(dash)
    ctx.beginPath()
    for(const [p,q] of lines){ctx.moveTo(p.x,p.y);ctx.lineTo(q.x,q.y)}
    ctx.stroke()
  }
  ctx.save()
  if(guides){
    if(state.spec.bleed)stroke(cuts,'#eb528d77',Math.max(1,state.spec.bleed*2*k),[])
    for(const p of all)if(p.tag==='glue'&&p.matrix){
      const m=p.matrix
      ctx.save();ctx.transform(m.a,m.b,m.c,m.d,m.e,m.f)
      ctx.beginPath()
      for(const [x,y] of p.shape)ctx.lineTo(x*k,y*k)
      ctx.closePath();ctx.fillStyle='#ffad2380';ctx.fill();ctx.restore()
    }
    for(const p of all)if(p.i>=0){
      ctx.save()
      const m=p.matrix
      ctx.transform(m.a,m.b,m.c,m.d,m.e,m.f)
      guideRect(ctx,p.i,p.w*k,p.h*k,k)
      ctx.restore()
    }
  }
  stroke(cuts,'#fff9efc2',2.65,[])
  stroke(cuts,'#402e1ce0',1.1,[])
  stroke(folds,'#fff9e8',2.1,[])
  stroke(folds,'#453621',1.22,[5,4])
  ctx.setLineDash([])
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='600 12px "Segoe UI", sans-serif'
  for(const p of all){
    const {i,w,h,matrix,tag}=p
    if(!matrix||i<0)continue
    const center=new DOMPoint(w*k/2,h*k/2).matrixTransform(matrix)
    const cx=center.x,cy=center.y,width=(p.maxX-p.minX)*k,height=(p.maxY-p.minY)*k
    if(tab==='design'&&active===i&&Math.min(width,height)>5){
      ctx.lineWidth=2;ctx.strokeStyle='#ff5514';ctx.strokeRect(cx-width/2+2,cy-height/2+2,width-4,height-4)
    }
    if(targets.some(t=>t.panel.i===i)||surfaces()[i].checks)continue
    const name=p.label??frames[i].name
    const tw=ctx.measureText(name).width
    if(!name||width<tw+6||height<18)continue
    const tile=Math.min(width-4,tw+18),hh=Math.min(24,height-4)
    ctx.beginPath();ctx.roundRect(cx-tile/2,cy-hh/2,tile,hh,5)
    ctx.fillStyle='rgba(255,255,255,.8)';ctx.fill()
    ctx.fillStyle='#3c3227';ctx.fillText(name,cx,cy+.5)
  }
  ctx.restore()
}
