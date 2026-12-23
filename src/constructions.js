// All parts share millimetre coordinates. A printed part can use a window
// on one of the six logical faces. A carton seam divides a single print
// between two moving flaps, and a gift lid takes its band of side artwork.
const progress=(v,lo,hi)=>smooth(clamp((v-lo)/(hi-lo),0,1))
const tabFactor=()=>state.spec.tabScale/100
const rimDepth=()=>tabFactor()*Math.min(state.dims[2]*.31,state.dims[0]*.23,state.dims[1]*.28)
function parts3D(view,lid,sheet){
  const [a,b,h]=state.dims,kind=structure(),all=[]
  const I=new DOMMatrix(),walls=[2,3,4,5]
  const rim=rimDepth(),clearance=Math.min(a,b,h)*.009
  function add(i,m,w,h,props={}){
    const part={i,m,w,h,folds:'',...props}
    all.push(part)
    return part
  }
  function facePanel(i,joint=I,rect,props={}){
    const f=frames[i],size=faceSize(i)
    const [x,y,w,h]=rect||[0,0,size.w,size.h]
    const m=joint.multiply(f.frame).translate(x-size.w/2,y-size.h/2,state.dims[f.depth]/2)
    return add(i,m,w,h,{clip:{x,y,w,h},...props})
  }
  // x runs along the hinge, y runs towards the free edge. Positive
  // fold angles tuck the flap into the box. Zero lays it out for cutting.
  function flap(parent,edge,depth,angle,props={}){
    const {w,h,m}=parent
    const [x,y,rz,length]={
      t:[w,0,180,w],b:[0,h,0,w],l:[0,0,90,h],r:[w,h,-90,h]
    }[edge]
    const shift=(props.clear||0)*(1-sheet)
    const base=m.translate(x,y,0).rotate(rz).translate(0,-shift,0).rotate(-angle,0,0)
    return add(-1,base,length,depth,{folds:'t',taper:.14,owner:parent.i,...props})
  }
  function tabPair(parent,length,angle){
    for(const e of ['l','r'])flap(parent,e,length,angle,{clear:clearance,taper:.23})
  }
  // Slotted and tuck-end cartons start as a strip of four walls.
  // Unseal the glue joint, flatten the ends, then straighten the strip.
  function strip(){
    const fan=progress(sheet,.13,1)
    const bend=(x,z,angle)=>I.translate(x,0,z).rotate(0,angle*fan,0).translate(-x,0,-z)
    const right=bend(a/2,b/2,-90)
    const body={
      2:facePanel(2,I,null,{folds:'tblr'}),
      3:facePanel(3,right.multiply(bend(a/2,-b/2,-90)),null,{folds:'tb'}),
      4:facePanel(4,bend(-a/2,b/2,90),null,{folds:'tb'}),
      5:facePanel(5,right,null,{folds:'tbr'})
    }
    flap(body[3],'r',tabFactor()*Math.min(22,a*.12,b*.15),90*(1-fan),{clear:clearance,taper:.36,tag:'glue'})
    const release=progress(sheet,0,.52)
    const hingeAt=(wall,top,deg)=>{
      const y=top?-h/2:h/2
      const angle=deg*(top?1:-1)*([2,4].includes(wall)?-1:1)
      const pivot=wall<4?hinge(0,y,wall===2?b/2:-b/2,angle):
        hinge(wall===4?-a/2:a/2,y,0,0,angle)
      // Apply the wall's rotation about its own vertical crease.
      const base=frames[wall].frame.translate(-body[wall].w/2,-h/2,state.dims[frames[wall].depth]/2)
      return body[wall].m.multiply(base.inverse()).multiply(pivot)
    }
    if(kind===0){
      const across=a>=b,long=across?[2,3]:[4,5],short=across?[4,5]:[2,3]
      const length=Math.min(a,b)/2
      for(const i of [0,1]){
        const top=i===0
        for(const wall of long){
          const near=wall===long[0]
          const start=(across?(near===top):!near)?length:0
          const rect=across?[0,start,a,length]:[start,0,length,b]
          const open=top?(near?122:136)*progress(lid,near?0:.05,near?.53:.59):0
          const pivot=hingeAt(wall,top,blend(open,90,release))
          facePanel(i,pivot,rect,{label:(top?T('Горе'):T('Долу'))+' · '+frames[wall].name.toLowerCase()})
        }
        for(const wall of short){
          const open=top?149*progress(lid,.44,.99):0
          flap(body[wall],top?'t':'b',length,blend(90-open,0,release),
            {clear:clearance*(1-release),taper:0,tag:'dust'})
        }
      }
    }else{
      // Both tuck styles keep the small flaps beneath the closing tongues.
      const straight=state.spec.straightTuck
      body[2].folds=straight?'lr':'blr';body[3].folds=straight?'tb':'t'
      for(const i of [0,1]){
        const top=i===0
        const angle=blend(top?115*progress(lid,.10,.79):0,90,release)
        const cover=facePanel(i,hingeAt(top||straight?3:2,top,angle))
        flap(cover,!top&&straight?'t':'b',tabFactor()*Math.min(a*.16,h*.35,b*.3),
          90*(1-(top?progress(lid,0,.38):release)),{taper:.21,tag:'tuck'})
        for(const j of [4,5]){
          const open=top?127*progress(lid,.47,1):0
          flap(body[j],top?'t':'b',Math.min(b*.43,a*.46),blend(90-open,0,release),
            {clear:clearance*(1-release),taper:.18,tag:'dust'})
        }
      }
    }
  }
  // The tray's four bottom edges are fixed hinges. A cake carton opens
  // its front after the lid clears; a pizza tray keeps its front upright.
  function tray(){
    const gift=kind===3,cake=kind===2
    const fold=progress(sheet,.08,1)
    const openFront=cake?progress(lid,.56,1):0
    const bend=90*fold
    const back=hinge(0,h/2,-b/2,bend)
    const joints={
      2:hinge(0,h/2,b/2,-90*blend(openFront,1,fold)),3:back,
      4:hinge(-a/2,h/2,0,0,-bend),5:hinge(a/2,h/2,0,0,bend)
    }
    const body={}
    facePanel(1,I,null,{folds:'tblr'})
    for(const i of walls){
      const width=faceSize(i).w
      if(gift){
        // The upper strip of the tray is normally hidden under the cap.
        const panel=facePanel(i,joints[i],[0,rim,width,h-rim],{tag:'tray'})
        const m=panel.m.translate(0,-rim,-clearance*(1-fold))
        add(-1,m,width,rim,{owner:i,tag:'overlap'})
        body[i]={i,m,w:width,h}
      }else body[i]=facePanel(i,joints[i])
    }
    const tabs=tabFactor()*Math.min(h*.49,a*.19,b*.24)
    if(gift){
      for(const i of [2,3])tabPair(body[i],tabs,90*(1-progress(sheet,0,.74)))
      liftOff(fold)
      return
    }
    const swing=(cake?118:109)*progress(lid,.02,cake?.63:1)
    const cover=facePanel(0,back.multiply(hinge(0,-h/2,-b/2,blend(swing,90,fold))),null,{folds:'t'})
    const tongue=blend(90,cake?10:38,progress(lid,0,.5))*(1-fold)
    flap(cover,'b',tabFactor()*Math.min(h*.8,b*.19,a*.18),tongue,{taper:.34,tag:'tuck'})
    tabPair(body[2],tabs,90*(1-Math.max(progress(sheet,0,.73),cake?progress(lid,.54,.88):0)))
    tabPair(body[3],tabs,90*(1-progress(sheet,0,.73)))
    for(const i of [4,5]){
      if(cake){
        flap(body[i],'t',Math.min(a*.38,b*.38),blend(90,-36,progress(lid,.27,.73))*(1-fold),
          {taper:.22,clear:clearance*(1-fold),tag:'dust'})
      }else{
        flap(cover,i===4?'l':'r',Math.min(h*.84,a*.25,b*.22),
          (90-16*lid)*(1-fold),{taper:.38,clear:clearance*(1-fold),tag:'wing'})
        // Roll-in wall retainer on either side of the pizza tray.
        flap(body[i],'t',Math.min(h*.94,a*.45),179*(1-progress(sheet,.04,.91)),
          {taper:.08,clear:clearance*(1-fold),tag:'return'})
      }
    }
  }
  function liftOff(fold){
    // Lift vertically clear of the rim before sliding the separate lid
    // aside. Flatten its skirt relative to the lid, not to the base.
    const up=progress(lid,0,.32),aside=progress(lid,.29,.78)
    const gap=Math.min(a,b)*.26
    const x=blend(-(a+gap)*aside,-a-h-rim-gap,fold)
    const rest=progress(lid,.76,1)
    const raised=-h/2-(rim+Math.min(a,b)*.34)*up
    const y=blend(blend(raised,h/2-rim,rest),h/2,fold)
    const z=b*.09*aside*(1-fold)
    const lift=I.translate(x,y,z).rotate(180*fold,0,0).translate(0,h/2,0)
    const bend=90*fold
    const joints={
      2:hinge(0,-h/2,b/2,bend),3:hinge(0,-h/2,-b/2,-bend),
      4:hinge(-a/2,-h/2,0,0,bend),5:hinge(a/2,-h/2,0,0,-bend)
    }
    facePanel(0,lift,null,{folds:'tblr',tag:'cap',footprint:{x,z,rest}})
    for(const i of walls){
      const panel=facePanel(i,lift.multiply(joints[i]),[0,0,faceSize(i).w,rim],{tag:'skirt',label:''})
      if(i<4)tabPair(panel,rim*.68,90*(1-progress(sheet,0,.78)))
    }
  }
  if(kind===0||kind===4)strip()
  else tray()
  return all.map(p=>{
    const m=view.multiply(p.m),{w,h}=p
    const inset=Math.min(w*.24,h*(p.taper||0))
    const shape=[[0,0],[w,0],[w-inset,h],[inset,h]]
    const pts=shape.map(([x,y])=>new DOMPoint(x,y).matrixTransform(m))
    return {...p,m,pts,shape}
  })
}
