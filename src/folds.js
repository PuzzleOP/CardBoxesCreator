// Artwork space is measured in millimetres. A crossing uses the same rigid
// transform for printing, the selection, and the point under the cursor.
function faceSize(i,dims=state.dims){
  const {u,v}=frames[i]
  return {w:dims[u],h:dims[v]}
}
// Horizontal panels are viewed across their front hinge. Keep the lid
// message upright when it opens and the floor readable from above.
function backTransform(i,w,h){
  return i<2?new DOMMatrix().translate(0,h).scale(1,-1):new DOMMatrix().translate(w,0).scale(-1,1)
}
function backClip(i,clip){
  const {w,h}=faceSize(i)
  return i<2?{...clip,y:h-clip.y-clip.h}:{...clip,x:w-clip.x-clip.w}
}
function direction(i,j,reverse){
  const a=frames[i].frame,b=frames[j].frame
  return [(reverse&&i>=2?-1:1)*Math.round(a.m11*b.m31+a.m12*b.m32+a.m13*b.m33),
    (reverse&&i<2?-1:1)*Math.round(a.m21*b.m31+a.m22*b.m32+a.m23*b.m33)]
}
function seamMap(i,j,reverse=inside){
  if(i===j)return new DOMMatrix()
  const [ax,ay]=direction(i,j,reverse),[bx,by]=direction(j,i,reverse)
  if(!ax&&!ay)return null // opposite faces share no edge
  const a=faceSize(i),b=faceSize(j)
  const angle=Math.round((Math.atan2(-by,-bx)-Math.atan2(ay,ax))*2/Math.PI)*90
  return new DOMMatrix().translate(b.w*(1+bx)/2,b.h*(1+by)/2)
    .rotate(angle).translate(-a.w*(1+ax)/2,-a.h*(1+ay)/2)
}
// Separating axes of the print and destination rectangles. A rotated
// corner can miss a face even when its bounding rectangle intersects it.
function overlaps(g,map,w,h){
  const m=map.translate(g.x,g.y).rotate(g.angle*180/Math.PI)
  const x=m.e-w/2,y=m.f-h/2
  return [[1,0],[0,1],[m.a,m.b],[m.c,m.d]].every(([u,v])=>
    2*Math.abs(x*u+y*v)+1e-7 < w*Math.abs(u)+h*Math.abs(v)+
      g.width*Math.abs(m.a*u+m.b*v)+g.height*Math.abs(m.c*u+m.d*v))
}
function printLayers(c,i,reverse=inside){
  const {w,h}=faceSize(i),list=[]
  // Spillovers sit below the receiving face's own stack. Keep exactly
  // one editable layer in its owner's history and portable project.
  for(const source of [...frames.keys()].filter(j=>j!==i).concat(i)){
    const map=seamMap(source,i,reverse)
    const size=faceSize(source)
    for(const layer of surfaces(reverse)[source].layers){
      if(!layer.visible||layer.opacity===0)continue
      if(layer.band){
        const projection=bandProjection(layer,source,i,reverse)
        if(projection)list.push({source,layer,g:projection.pieces[0],...projection})
        continue
      }
      if(!map)continue
      const g=layout(c,layer,size.w,size.h)
      if(g&&(source===i||overlaps(g,map,w,h)))list.push({source,layer,g,map})
    }
  }
  return list
}
function addTargets(list,i,matrix,width,height,clip=null){
  const {w,h}=faceSize(i)
  const m=matrix.scale(width/w,height/h)
  const panel={i,w,h,matrix:m,inverse:m.inverse(),inside:false,clip}
  panels.push(panel)
  for(const {source,layer,g:primary,pieces,map} of list)for(const g of pieces||[primary]){
    if(clip&&!overlaps(g,new DOMMatrix().translate(-clip.x,-clip.y).multiply(map),clip.w,clip.h))continue
    const base=m.multiply(map)
    const local=base.translate(g.x,g.y).rotate(layer.rotation)
    targets.push({i:source,layer,g,panel,map,...faceSize(source),
      inverse:base.inverse(),project:local,local:local.inverse()})
  }
}
function containsPoint({w,h,clip,taper=0},{x,y},epsilon=0){
  if(clip)return containsPoint(clip,{x:x-clip.x,y:y-clip.y},epsilon)
  if(taper&&(x<taper*y/h-epsilon||x>w-taper*y/h+epsilon))return false
  return x>=-epsilon&&x<=w+epsilon&&y>=-epsilon&&y<=h+epsilon
}
function panelAt(p){
  for(let j=panels.length-1;j>=0;j--){
    const panel=panels[j]
    if(containsPoint(panel,p.matrixTransform(panel.inverse),.00001))return panel
  }
}
function fitArtwork(l,factor,w,h){
  return Math.min(100,100*factor/layout(ctx,{...l,size:100},w,h).factor)
}
function moveLayer(l,i){
  if(i===active)return
  const index=face().layers.indexOf(l)
  face().layers.splice(index,1)
  selected[active]=null;active=i;face().layers.push(l);selected[i]=l.id
}
function tileUnder(e){
  if(net)return null
  return document.elementFromPoint(e.clientX,e.clientY)?.closest('#sides button')||null
}
function highlightTile(b){
  const prev=$('sides').querySelector('.dropHere')
  if(prev!==b){prev?.classList.remove('dropHere');b?.classList.add('dropHere')}
}
function dropOnTile(b){
  const i=[...$('sides').children].indexOf(b),{t,rotation}=drag,l=t.layer
  if(i<0||!face().layers.includes(l))return
  change('drag'+l.id,()=>{
    Object.assign(l,{x:l.band&&i>=2?0:50,y:50,rotation})
    transferImage(l,i)
    moveLayer(l,i)
  })
  frontOn(i,true)
}
function moveAcross(p){
  const {t,dx,dy}=drag,l=t.layer
  const over=panelAt(p)
  let dest=over
  if(!dest||dest.inside||flat)dest=drag.lastPanel
  else drag.lastPanel=dest
  const from=active
  let i=dest.i
  const local=p.matrixTransform(dest.inverse)
  let angle=l.rotation
  const seam=seamMap(from,i)
  if(seam)angle+=Math.round(Math.atan2(seam.b,seam.a)*180/Math.PI)
  const a=(angle-drag.rotation)*Math.PI/180
  const size=faceSize(i)
  let center=new DOMPoint(local.x-dx*Math.cos(a)+dy*Math.sin(a),
    local.y-dx*Math.sin(a)-dy*Math.cos(a))
  // A grab on the far half of a folded print only changes ownership once
  // its centre crosses the seam. The first pixels of motion never snap.
  if(seam&&from!==i){
    const prev=center.matrixTransform(seam.inverse())
    if(containsPoint(faceSize(from),prev)){
      i=from;center=prev
    }
  }
  // When the cursor trails the centre, fold the leading half first.
  if(!flat&&over===dest&&from===i&&dest.i===i&&!containsPoint(size,center)){
    for(const other of panels){
      if(other.inside||other.i===i)continue
      const map=seamMap(i,other.i)
      if(!map)continue
      const folded=center.matrixTransform(map)
      if(!containsPoint(other,folded))continue
      angle+=Math.round(Math.atan2(map.b,map.a)*180/Math.PI)
      center=folded;i=other.i
      break
    }
  }
  change('drag'+l.id,()=>{
    if(from!==i){
      moveLayer(l,i)
      l.rotation=((angle+900)%360)-180
    }
    const {w,h}=faceSize(i)
    place(l,center.x,center.y,w,h)
  })
  if(from!==i){faceUI();viewUI()}
}
