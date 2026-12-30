const videos = document.querySelectorAll('main video')
let active
function closePlayer() {
  if (active) active.frame.replaceWith(active.link)
  active = null
}
for (const link of document.querySelectorAll('[data-video]')) {
  link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    videos.forEach(v=>v.pause())
    closePlayer()
    const frame = document.createElement('iframe')
    frame.title = link.getAttribute('aria-label')
    frame.allowFullscreen = true
    frame.referrerPolicy = 'origin'
    frame.src = 'https://www.youtube-nocookie.com/embed/' + link.dataset.video + '?playsinline=1&rel=0'
    link.replaceWith(frame)
    active = {frame,link}
    frame.focus()
  })
}
videos.forEach(v=>v.addEventListener('play',()=>{
  closePlayer()
  videos.forEach(other=>{if(other!==v) other.pause()})
}))

const viewer=document.querySelector('dialog')
const shots=[...document.querySelectorAll('.gallery a')]
let current=0, startX
function showShot(n) {
 current=(n+shots.length)%shots.length
 const shot=shots[current], picture=viewer.querySelector('img')
 picture.src=shot.href
 picture.alt=shot.firstElementChild.alt
 viewer.querySelector('span').textContent=shot.nextElementSibling.innerText.replace(/\n/g,'  ')
}
if(viewer.showModal) shots.forEach((shot,i)=>shot.onclick=e=>{
 if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return
 e.preventDefault()
 showShot(i)
 viewer.showModal()
})
const arrows=viewer.querySelectorAll('div button')
arrows[0].onclick=()=>showShot(current-1)
arrows[1].onclick=()=>showShot(current+1)
viewer.onkeydown=e=>{
 if(e.key==='ArrowRight')showShot(current+1)
 if(e.key==='ArrowLeft')showShot(current-1)
}
viewer.ontouchstart=e=>startX=e.touches[0].clientX
viewer.ontouchend=e=>{
 const dx=e.changedTouches[0].clientX-startX
 if(Math.abs(dx)>60)showShot(current-Math.sign(dx))
}
const $=sel=>document.querySelector(sel)
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const compact=matchMedia('(max-width: 800px), (pointer: coarse)')
const portrait=matchMedia('(orientation: portrait)')
const screenLayer=$('.screen'), toggle=$('#motion'), booth=$('.booth'), dial=$('#dial'), set=$('.set')
const angles=$('#angles'), stage=$('#studio')
let moving=!reduced.matches, media, useImage=false
function stopBackground(){
 const prev=media
 media=null
 if(prev){prev.remove();if(prev.tagName==='VIDEO')prev.pause()}
}
function fallback(v){
 if(v!==media||document.hidden)return
 useImage=true
 stopBackground()
 runBackground()
}
function runBackground(){
 if(!moving||document.hidden){stopBackground();return}
 if(media)return
 if(compact.matches||useImage||navigator.maxTouchPoints>0){
  const pic=new Image()
  media=pic
  pic.alt=''
  pic.className='moving'
  pic.onload=()=>pic.classList.add('ready')
  pic.src=portrait.matches?'images/horizon-mobile.webp?v=9':'images/horizon-wide.webp?v=9'
  screenLayer.append(pic)
  return
 }
 const vid=document.createElement('video')
 media=vid
 vid.muted=vid.defaultMuted=vid.loop=vid.playsInline=true
 vid.disablePictureInPicture=true
 vid.tabIndex=-1
 vid.className='moving'
 vid.onplaying=()=>vid.classList.add('ready')
 vid.onpause=vid.onerror=()=>fallback(vid)
 vid.src='horizon.mp4?v=9'
 screenLayer.append(vid)
 vid.play().catch(()=>fallback(vid))
 setTimeout(()=>{if(media===vid&&!vid.classList.contains('ready'))fallback(vid)},10000)
}
const sheet=new Image()
sheet.onload=()=>{
 angles.style.backgroundImage='url("images/angles.webp")'
 $('.turntable').classList.add('loaded')
}
sheet.onerror=()=>{$('.scale').hidden=true;$('.tuning label').hidden=true}
sheet.src='images/angles.webp'
function view(n){
 const value=Math.max(0,Math.min(12,Math.round(n)))
 dial.value=value
 angles.style.backgroundPosition=(value%5*25)+'% '+(Math.floor(value/5)*50)+'%'
 booth.style.setProperty('--lamp',(36+value*28/12)+'%')
 booth.style.setProperty('--read',(5+value*7.5)+'%')
 dial.setAttribute('aria-valuetext',Math.round(6.4+value*3.61)+' degrees')
}
view(6)
dial.oninput=()=>view(+dial.value)
function track(e){
 if(e.target.closest('a,input,label,.scale')||(!moving&&e.buttons===0))return
 const pos=e.clientX/booth.clientWidth
 view((pos-.14)*12/.72)
}
booth.addEventListener('pointermove',track,{passive:true})
booth.addEventListener('pointerdown',track,{passive:true})
for(const a of shots)a.addEventListener('pointermove',e=>{
 const rect=a.getBoundingClientRect()
 a.style.setProperty('--x',e.clientX-rect.left+'px')
 a.style.setProperty('--y',e.clientY-rect.top+'px')
})
const clamp=x=>Math.min(1,Math.max(0,x))
let pending=false
function paint(){
 pending=false
 const y=scrollY,h=booth.offsetHeight
 const p=moving?clamp(y/Math.max(1,stage.offsetHeight-h)):0
 const dim=clamp((y-stage.offsetHeight)/(innerHeight*.74))
 screenLayer.style.setProperty('--dim',(.04+.62*dim).toFixed(3))
 booth.style.opacity=moving?1-clamp((y/h-.16)/.84):1
 booth.inert=y>h*.98
 set.style.transform='scale('+(1+p*.34)+')'
 $('.tuning').style.transform='translate(-50%,'+p*45+'px)'
 if(y>=0&&p<1&&moving)view(6+6*p)
}
function update(){
 document.documentElement.classList.toggle('reactive',moving)
 toggle.hidden=false
 toggle.textContent=moving?'Ⅱ':'▶'
 toggle.title=moving?'Pause motion':'Resume motion'
 toggle.setAttribute('aria-label',toggle.title)
 runBackground()
 paint()
}
toggle.onclick=()=>{moving=!moving;update()}
portrait.addEventListener('change',()=>{if(media&&media.tagName==='IMG'){stopBackground();runBackground()}})
reduced.addEventListener('change',()=>{moving=!reduced.matches;update()})
document.addEventListener('visibilitychange',runBackground)
addEventListener('scroll',()=>{if(!pending){pending=true;requestAnimationFrame(paint)}},{passive:true})
addEventListener('resize',paint)
update()
