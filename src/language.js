// Translate editor-owned labels before mounting. User strings, artwork,
// filenames and imported project data never pass through this dictionary.
const translations=/*ENGLISH*/
const original=document.querySelector('#workspace').cloneNode(true)
const sample='data:image/png;base64,__SONNE__'
const pdfModules=/*PDFJS*/
let pdfLibrary
function mountEditor(english,session){
  const locale=english?'en-US':'mk-MK'
  const T=key=>english?translations[key]??key:key
  const listeners=new AbortController()
  const listen=(target,type,handler)=>target.addEventListener(type,handler,{signal:listeners.signal})
  document.documentElement.lang=english?'en':'mk'
  document.title=T('Кутија — 3D дизајнер')
  const root=original.cloneNode(true)
  if(english){
    const nodes=document.createTreeWalker(root,NodeFilter.SHOW_TEXT)
    while(nodes.nextNode()){
      const node=nodes.currentNode,key=node.data.trim()
      if(key)node.data=node.data.replace(key,T(key))
    }
    for(const node of root.querySelectorAll('[title],[aria-label],[placeholder]')){
      for(const attr of ['title','aria-label','placeholder'])if(node.hasAttribute(attr))node.setAttribute(attr,T(node.getAttribute(attr)))
    }
    root.querySelector('h1').lastChild.textContent='Kutija'
  }
  document.querySelector('#workspace').replaceWith(root)
  const observer=new ResizeObserver(redraw)
  /*EDITOR*/
  const language=$('language')
  language.querySelector('span').textContent=english?'МК':'EN'
  language.title=english?'Македонски':'English'
  language.setAttribute('aria-label',language.title)
  language.onclick=()=>{
    if(!ready||uploading||validating||pointers.size||$('addBasket').disabled){toast(T('Почекај да се вчитаат сликите.'));return}
    if(!validateNumbers()){selectTab('box');return}
    if(motion)pose=motion.to
    observersOff()
    mountEditor(!english,{state,active,inside,flat,net,opened,pose,orbit,zoom,pan,direct,flatSide,
      db,saveError,queuedMedia,guides,images,sources,past,future,selected,tab,basket,
      measurements:$('dimensions').checked,inset:$('inset').checked,
      expanded:stage.classList.contains('full'),scroll:$('inspector').scrollTop})
  }
  function observersOff(){
    listeners.abort();observer.disconnect();stopSpin()
    cancelAnimationFrame(frameId)
    for(const timer of [viewTimer,toastTimer,cleanupTimer])clearTimeout(timer)
  }
}
mountEditor(document.documentElement.lang==='en')
