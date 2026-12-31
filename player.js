// Keep one soundtrack independent of the scrolling hero and motion preference.
const music = document.querySelector('#soundtrack')
const sound = document.querySelector('#sound')
let playing = false, failed = false
function soundState(){
  const on = playing && !music.paused && !music.error
  const seconds = Math.floor(music.currentTime || 0)
  const label = on ? '0:' + String(seconds).padStart(2,'0') : failed || music.error ? 'Retry' : 'Play'
  sound.setAttribute('aria-pressed',String(on))
  sound.querySelector('span').textContent = label
  sound.title = on ? 'Pause background music' : 'Play background music'
  sound.setAttribute('aria-label',sound.title)
}
async function startMusic(){
  failed = false
  if (music.error) music.load()
  music.muted = false
  try {
    await music.play()
    playing = !music.paused
  } catch (error) {
    if (error?.name === 'AbortError') return
    failed = true
    audioProblem()
    if (failed) music.controls = true
  }
  soundState()
}
music.volume = .85
music.controls = false
music.addEventListener('playing',()=>{ playing=true; failed=false; music.controls=false; soundState() })
for (const name of ['pause','waiting','error']) music.addEventListener(name,()=>{
  playing=false
  soundState()
})
music.addEventListener('timeupdate',soundState)
sound.hidden = false
sound.addEventListener('click',()=>{
  if (!playing || music.paused || music.error) startMusic()
  else { playing=false; music.pause() }
  soundState()
})
const intro = document.querySelector('#prologue')
const listen = document.querySelector('#listen')
let opening = !!intro, pending = false, loadTimer
// In points in seconds, measured from the radio's first audio sample.
const cuts=[
  [.10,'haze',50],[.59,'mooring',30],[.79,'gulls',55],
  [1.04,'facade',54],[1.24,'roofline',50],[1.64,'reflection',50],
  [2.16,'trees',45],[2.32,'atheer',53],[2.48,'dialogue',36],
  [2.66,'sunbreak',68],[3.21,'silhouette',53]
]
const reel=document.querySelector('#reel')
const skip=document.querySelector('#skipReel')
let finished=false, raf, watchdog
function cueImages(){
  if(!reel || !opening || matchMedia('(prefers-reduced-motion: reduce)').matches)return
  for(const cut of cuts){
    if(!cut[1])continue
    const img=new Image()
    img.alt=''
    img.decoding='async'
    img.style.objectPosition=cut[2]+'% center'
    img.onload=()=>cut[4]=true
    img.src='images/'+cut[1]+'.webp'
    cut[3]=img
    if(img.decode)img.decode().then(()=>cut[4]=true).catch(()=>{})
  }
}
function enterPortfolio(){
  if(finished)return
  finished=true
  if(raf)cancelAnimationFrame(raf)
  clearTimeout(watchdog)
  intro.remove()
  runBackground()
  document.querySelector('#story').inert=false
  document.documentElement.classList.remove('tuning-in')
  sound.focus({preventScroll:true})
}
function revealStory(){
  if(!opening || !pending)return
  opening=false
  clearTimeout(loadTimer)
  if(reduced.matches || music.paused || !reel){enterPortfolio();return}
  intro.classList.add('live')
  skip.hidden=false
  skip.focus({preventScroll:true})
  skip.onclick=enterPortfolio
  intro.onkeydown=e=>{if(e.key==='Escape')enterPortfolio()}
  const stage=reel.querySelector('.frames'),counter=reel.querySelector('output')
  const keys=[...reel.querySelectorAll('.letters b')]
  const strikes=[2.16,2.32,2.48,2.66]
  let typed=0
  function typeAndClose(time){
    const count=time>=3.21?5:strikes.filter(t=>time>=t).length
    if(count!==typed){
      keys.forEach((key,k)=>{
        key.classList.toggle('struck',k<count)
        key.classList.toggle('active',k===count-1 && time<3.21)
      })
      typed=count
    }
    // Narrow slowly during the cuts, then meet at the centre on the downbeat.
    const ramp=Math.max(0,Math.min(1,(time-3.58)/.76))
    const close=.26*Math.min(1,time/3.58)+.74*ramp*ramp*(3-2*ramp)
    reel.style.setProperty('--close',close.toFixed(4))
    if(time>=3.56)intro.classList.add('closing')
  }
  let last=-1
  const start=performance.now()
  function edit(){
    if(finished)return
    const time=music.currentTime
    if(reduced.matches || music.paused || performance.now()-start>6400){enterPortfolio();return}
    let i=cuts.length-1
    while(i>=0 && time<cuts[i][0])i--
    if(i>=0 && last!==i){
      last=i
      let shot=cuts[i]
      if(shot[1] && !shot[4])shot=cuts.slice(0,i).reverse().find(s=>s[4])||cuts.find(s=>s[4])
      if(shot?.[4])stage.replaceChildren(shot[3])
      else stage.replaceChildren()
      reel.dataset.phase=i===cuts.length-1?'end':i>=6?'type':'still'
      counter.textContent=String(i+1).padStart(2,'0')+' / 11'
    }
    typeAndClose(time)
    // Hand off at full black. The entrance keeps its own clock if audio buffers.
    if(time>=4.42){
      const story=document.querySelector('#story')
      story.classList.add('arriving')
      setTimeout(()=>story.classList.remove('arriving'),2600)
      enterPortfolio()
      return
    }
    raf=requestAnimationFrame(edit)
  }
  watchdog=setTimeout(enterPortfolio,6800)
  edit()
}
function audioProblem(){
  if (!opening || !pending) return
  clearTimeout(loadTimer)
  pending=false
  music.pause()
  listen.textContent='Retry'
  document.querySelector('#issue').hidden=false
}
if (intro) {
  const receiver = document.querySelector('#receiver img')
  function roll(){
    if(intro.classList.contains('ready'))return
    intro.classList.add('ready')
    cueImages()
  }
  if (receiver.complete) roll()
  else {
    receiver.addEventListener('load',roll,{once:true})
    receiver.addEventListener('error',roll,{once:true})
    setTimeout(roll,4500)
  }
  const dust = document.querySelector('#dust')
  for(let i=0;i<64;i++){
    const speck=document.createElement('i')
    speck.style.cssText='left:'+Math.random()*100+'%;top:'+Math.random()*110+'%;opacity:'+Math.random()*.56+';animation-delay:-'+Math.random()*10+'s'
    dust.append(speck)
  }
  listen.addEventListener('click',()=>{
    if (pending || !opening) return
    pending=true
    listen.textContent='Tuning…'
    document.querySelector('#issue').hidden=true
    loadTimer=setTimeout(audioProblem,10000)
    startMusic()
  })
  music.addEventListener('playing',revealStory)
  music.addEventListener('error',audioProblem)
  document.querySelector('#silent').onclick=()=>{
    music.pause()
    pending=true
    revealStory()
  }
}
soundState()

// Lower the bed during an embedded film. The silent 3D clips need no change.
const filmOrigin='https://www.youtube-nocookie.com'
function watchFilm(frame){
  frame.addEventListener('load',()=>{
    frame.contentWindow?.postMessage(JSON.stringify({event:'listening',id:frame.id}),filmOrigin)
  })
}
window.addEventListener('message',e=>{
  if(!active || e.origin!==filmOrigin || e.source!==active.frame.contentWindow)return
  let data=e.data
  if(typeof data==='string'){try{data=JSON.parse(data)}catch{return}}
  const state=data?.event==='onStateChange'?data.info:data?.info?.playerState
  if(state===1)music.volume=.065
  if([0,2,5].includes(state))music.volume=.85
})

const videos = document.querySelectorAll('main video')
let active
function closePlayer() {
  if (active) active.frame.replaceWith(active.link)
  music.volume=.85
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
    frame.id='film-'+link.dataset.video
    watchFilm(frame)
    frame.src = 'https://www.youtube-nocookie.com/embed/' + link.dataset.video + '?playsinline=1&rel=0&enablejsapi=1&origin='+encodeURIComponent(location.origin)
    link.replaceWith(frame)
    active = {frame,link}
    frame.focus()
  })
}
videos.forEach(v=>v.addEventListener('play',()=>{
  closePlayer()
  videos.forEach(other=>{if(other!==v) other.pause()})
}))

const collections=document.querySelector('.collections')
const choices=[...collections.querySelectorAll('button')]
const panels=choices.map(button=>document.getElementById(button.getAttribute('aria-controls')))
function selectSeries(i){
 choices.forEach((button,n)=>{
  button.setAttribute('aria-pressed',String(i===n))
  panels[n].hidden=i!==n
 })
}
choices.forEach((button,i)=>button.onclick=()=>selectSeries(i))
selectSeries(0)
collections.hidden=false
const viewer=document.querySelector('dialog')
const shots=[...document.querySelectorAll('.gallery a')]
let current=0, startX
function showShot(n) {
 current=(n+shots.length)%shots.length
 const shot=shots[current], picture=viewer.querySelector('img')
 picture.src=shot.href
 picture.alt=shot.firstElementChild.alt
 viewer.querySelector('span').textContent=shot.dataset.frame
}
if(viewer.showModal) shots.forEach((shot,i)=>shot.onclick=e=>{
 if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return
 e.preventDefault()
 showShot(i)
 viewer.showModal()
})
viewer.addEventListener('close',()=>{
 const shot=shots[current]
 const index=panels.indexOf(shot.closest('.series'))
 if(index!==-1 && panels[index].hidden)selectSeries(index)
 shot.focus({preventScroll:true})
 const box=shot.getBoundingClientRect()
 if(box.bottom<70||box.top>innerHeight)shot.scrollIntoView({block:'center'})
})
const arrows=viewer.querySelectorAll(':scope > div > button')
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
const screenLayer=$('.screen'), toggle=$('#motion'), booth=$('.booth'), dial=$('#dial')
const angles=$('#angles')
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
 if((intro&&!finished)||!moving||document.hidden||!inView){stopBackground();return}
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
let inView=true
if('IntersectionObserver' in window)new IntersectionObserver(([e])=>{
 inView=e.isIntersecting
 runBackground()
},{rootMargin:'250px'}).observe(screenLayer)
const sheet=new Image()
sheet.onload=()=>{
 angles.style.backgroundImage='url("images/air-turn.webp")'
 $('.turntable').classList.add('loaded')
}
sheet.onerror=()=>{$('.scale').hidden=true;$('.tuning label').hidden=true}
function loadAngles(){sheet.src='images/air-turn.webp'}
if('IntersectionObserver' in window)new IntersectionObserver(([e],obs)=>{
 if(e.isIntersecting){loadAngles();obs.disconnect()}
},{rootMargin:'500px'}).observe(booth)
else loadAngles()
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
 const pos=(e.clientX-booth.getBoundingClientRect().left)/booth.clientWidth
 view((pos-.14)*12/.72)
}
booth.addEventListener('pointermove',track,{passive:true})
booth.addEventListener('pointerdown',track,{passive:true})
function update(){
 document.documentElement.classList.toggle('reactive',moving)
 toggle.hidden=false
 toggle.textContent=moving?'Ⅱ Pause':'▶ Motion'
 toggle.title=moving?'Pause motion':'Resume motion'
 toggle.setAttribute('aria-label',toggle.title)
 runBackground()

}
toggle.onclick=()=>{moving=!moving;update()}
portrait.addEventListener('change',()=>{if(media&&media.tagName==='IMG'){stopBackground();runBackground()}})
reduced.addEventListener('change',()=>{moving=!reduced.matches;update()})
document.addEventListener('visibilitychange',runBackground)
update()

// Keep the navigation legible as the film scrolls away.
const masthead=document.querySelector('header')
function shadeHeader(){masthead.classList.toggle('solid',window.scrollY>32)}
window.addEventListener('scroll',shadeHeader,{passive:true})
shadeHeader()
