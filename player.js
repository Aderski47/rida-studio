const videos = document.querySelectorAll('video')
let active
function closePlayer() {
  if (active) active.frame.replaceWith(active.link)
  active = null
}
for (const link of document.querySelectorAll('[data-video]')) {
  link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    quiet()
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
  quiet()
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
const radio=document.querySelector('#radio')
const receiver=document.querySelector('.receiver')
const intro=document.querySelector('#opening')
const stage=document.querySelector('.room')
const motion=matchMedia('(prefers-reduced-motion:reduce)')
const narrow=matchMedia('(max-width:700px)')
const dust=stage.querySelector('.dust')
const scene=stage.querySelector('.scene')
const title=stage.querySelector('.station-title')
const orbit=stage.querySelector('.orbit')
const floats=[...orbit.querySelectorAll('img')]
const beam=stage.querySelector('.beam')
const skip=stage.querySelector('.descend')
document.documentElement.classList.add('enhanced')
radio.controls=false
radio.volume=.3
receiver.href='#radio'
receiver.setAttribute('role','button')
receiver.setAttribute('aria-pressed','false')
document.body.append(receiver)
receiver.style.position='fixed'
let willing=true,loadingSound=false
function musicLabel(){
 const on=!radio.paused
 receiver.classList.toggle('live',on)
 receiver.setAttribute('aria-pressed',String(on))
 receiver.setAttribute('aria-label',on?'Pause radio music':'Play radio music')
 receiver.querySelector('span').textContent=on?'Pause radio':'Play radio'
}
function quiet(){
 willing=false
 radio.pause()
 musicLabel()
}
async function playRadio(){
 if(!willing||!radio.paused||loadingSound||document.hidden)return
 loadingSound=true
 try{await radio.play()}catch{if(willing)receiver.querySelector('span').textContent='Play radio'}finally{loadingSound=false;musicLabel()}
}
radio.onplay=radio.onpause=musicLabel
function toggleRadio(e){
 e.preventDefault()
 if(!radio.paused||loadingSound){quiet();return}
 videos.forEach(v=>v.pause())
 closePlayer()
 willing=true
 playRadio()
}
receiver.onclick=toggleRadio
receiver.onkeydown=e=>{if(e.key===' ')toggleRadio(e)}
const audioLink=document.querySelector('a[href="essaouira.mp3"]')
audioLink.onclick=toggleRadio
function tryScroll(e){
 if(e.target.closest?.('a,button,video,dialog')||scrollY>stage.offsetHeight*1.5)return
 if(e.type==='keydown'&&!['PageDown','ArrowDown',' '].includes(e.key))return
 playRadio()
}
for(const kind of ['wheel','touchend','keydown','click'])addEventListener(kind,tryScroll,{passive:true})
addEventListener('scroll',()=>{if(scrollY>4&&scrollY<stage.offsetHeight)playRadio()},{passive:true,once:true})
for(let n=0;n<65;n++){
 const flake=document.createElement('i')
 flake.style.cssText='left:'+Math.random()*100+'%;top:'+Math.random()*90+'%;opacity:'+Math.random()*.6+';animation-delay:-'+Math.random()*12+'s;animation-duration:'+(7+Math.random()*14)+'s'
 dust.append(flake)
}
const widePos=[[-31,-26,-10],[32,-22,9],[-27,29,7],[31,27,-7],[-8,-31,-5],[1,30,6]]
const phonePos=[[-26,-28,-12],[30,-25,11],[-29,30,6],[30,27,-8],[4,-34,4],[-1,32,6]]
const clamp=x=>Math.min(1,Math.max(0,x))
const ease=x=>{x=clamp(x);return x*x*(3-2*x)}
let queued=false,prev=-1
function paint(){
 queued=false
 const h=stage.offsetHeight
 const p=motion.matches?0:clamp(-intro.getBoundingClientRect().top/Math.max(1,intro.offsetHeight-h))
 receiver.classList.toggle('docked',scrollY>h*.75)
 if(p===prev)return
 prev=p
 const reveal=ease((p-.18)/.48)
 scene.style.opacity=1-reveal
 scene.style.transform='translateY('+(-9+p*15)+'%) scale('+(1+p*.6)+')'
 title.style.opacity=1-ease(p/.32)
 beam.style.opacity=.45*(1-reveal)
 orbit.style.opacity=reveal
 skip.textContent=p>.5?'Enter portfolio ↓':'Scroll or skip ↓'
 const pos=narrow.matches?phonePos:widePos
 floats.forEach((img,i)=>{
  const [x,y,r]=pos[i]
  const t=ease((p-.15-i*.033)/.65)
  img.style.transform='translate(-50%,-50%) translate('+x*(.24+.76*t)+'vw,'+(y*t+15*(1-t)-3*(p-.85))+'vh) rotate('+(r+(1-t)*r*2)+'deg) scale('+(.24+.76*t)+')'
 })
}
function refresh(){if(!queued){queued=true;requestAnimationFrame(paint)}}
addEventListener('scroll',refresh,{passive:true})
addEventListener('resize',()=>{prev=-1;refresh()})
motion.addEventListener('change',()=>{prev=-1;refresh()})
paint()
