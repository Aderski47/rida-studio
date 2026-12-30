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
const background=document.getElementById('background')
const toggle=document.getElementById('motion')
const screenLayer=document.querySelector('.screen')
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
let requested=!reduced.matches
background.muted=true
toggle.hidden=false
function syncMotion(){
 const moving=!background.paused && !background.ended
 toggle.textContent=moving?'Ⅱ':'▶'
 toggle.title=moving?'Pause background video':'Play background video'
 toggle.setAttribute('aria-label',toggle.title)
}
function updateMotion(){
 if(requested&&!document.hidden)background.play().catch(syncMotion)
 else background.pause()
 syncMotion()
}
toggle.onclick=()=>{requested=background.paused;updateMotion()}
background.addEventListener('play',syncMotion)
background.addEventListener('pause',syncMotion)
background.addEventListener('error',()=>{background.hidden=true;toggle.hidden=true})
reduced.addEventListener('change',()=>{requested=!reduced.matches;updateMotion()})
document.addEventListener('visibilitychange',updateMotion)
updateMotion()
function dim(){
 const amount=Math.min(1,Math.max(0,window.scrollY/(window.innerHeight*.74)))
 screenLayer.style.setProperty('--dim',(.04+.62*amount).toFixed(3))
}
window.addEventListener('scroll',dim,{passive:true})
window.addEventListener('resize',dim)
dim()
