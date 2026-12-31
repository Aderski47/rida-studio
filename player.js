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
// Keep the music element independent of the optional Web Audio mix.
let desk, voice, hiss, onAir, noise, filmPlaying=false, restoreMix, enabled=false
const channelNames=['films','work','photos','training','skills','contact']
function prepareRadio(){
  if(!desk){
    try{
      desk=new (window.AudioContext||window.webkitAudioContext)()
      const load=url=>fetch(url).then(r=>r.arrayBuffer()).then(b=>desk.decodeAudioData(b))
      load('carriage.mp3').then(b=>voice=b).catch(()=>{})
      load('static.mp3').then(b=>hiss=b).catch(()=>{})
    }catch{return}
  }
  if(desk.state==='suspended')desk.resume().catch(()=>{})
}
function sample(buffer,offset,length,level){
  if(!buffer||desk.state!=='running'||music.paused||filmPlaying||document.hidden)return
  const src=desk.createBufferSource(),gain=desk.createGain(),now=desk.currentTime
  src.buffer=buffer
  src.connect(gain).connect(desk.destination)
  gain.gain.setValueAtTime(0,now)
  gain.gain.linearRampToValueAtTime(level,now+.025)
  gain.gain.setValueAtTime(level,now+length-.08)
  gain.gain.linearRampToValueAtTime(0,now+length)
  src.start(now,offset,length)
  return src
}
function level(){
  const vol=filmPlaying ? .065 : .85
  clearInterval(restoreMix)
  restoreMix=setInterval(()=>{
    let d=vol-music.volume
    if(Math.abs(d)<.04){clearInterval(restoreMix);music.volume=vol}
    else music.volume+=d*.24
  },28)
}
function silence(){
  onAir?.stop();noise?.stop();noise=onAir=null
  level()
}
function retune(){
  noise?.stop()
  noise=sample(hiss,Math.random()*1.5,.29,.27)
}
function filmMix(state){
  filmPlaying=state
  if(state)silence()
  else level()
}
music.addEventListener('pause',silence)
music.addEventListener('waiting',silence)
document.addEventListener('visibilitychange',()=>{if(document.hidden)silence()})
let probeStarted=false,heard=false
function broadcast(t){
  if(heard||!enabled||!voice||t<.5||t>3)return
  onAir=sample(voice,0,voice.duration,.34)
  heard=!!onAir
}
async function startMusic(auto=false){
  prepareRadio()
  failed = false
  if (music.error) music.load()
  music.muted = false
  try {
    await music.play()
    playing = !music.paused
  } catch (error) {
    if (auto && opening && error?.name==='NotAllowedError'){
      clearTimeout(loadTimer)
      pending=false
      listen.textContent='Play'
      return
    }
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
  [-.33,'storm',52],[.62,'haze',50],[1.2,'contrail',62],[1.62,'sunbreak',52],[2.14,'roofline',50],[2.46,'storm',55],[3.30,'contrail',62],
  [3.70,'roofline',50],[4.64,'sunbreak',60],[5.20,'mooring',33],
  [5.90,'aground',48],[6.36,'mooring',59],[7.14,'haze',50],
  [7.34,'contrail',55],[7.46,'storm',50],[7.86,'sunbreak',64],
  [8.7,'silhouette',53]
]
const reel=document.querySelector('#reel')
const skip=document.querySelector('#skipReel')
let finished=false, raf, watchdog
// The dial can be scrubbed before audio permission and during the two inserts.
let frequency=96, insert=0, touchedAt=-1, lastBurst=-1
function tune(n,steps=0){
  if(insert!==n){insert=n;intro.dataset.insert=n}
  frequency=Math.min(108,Math.max(88,frequency+steps))
  intro.style.setProperty('--rotation',((frequency-96)*14)+'deg')
  intro.style.setProperty('--needle',(90-(frequency-88)*4)+'%')
  document.querySelector('#mhz').textContent=frequency.toFixed(1)
}
function tuneBy(delta){
  if(finished||probeStarted||reduced.matches)return
  const t=performance.now()
  touchedAt=t
  tune(delta>0?2:1,Math.sign(delta)*Math.min(1.5,Math.abs(delta)/80))
  if(t-lastBurst>180){retune();lastBurst=t}
}
function startReceiver(auto){
  if(pending||!opening||finished)return
  pending=true
  prepareRadio()
  listen.textContent='Tuning…'
  document.querySelector('#issue').hidden=true
  loadTimer=setTimeout(audioProblem,10000)
  startMusic(auto)
}
let autoTried=false,travel=0,unveiled=false
function autoTune(){
  if(autoTried||!opening||reduced.matches||!intro.classList.contains('ready'))return
  autoTried=true
  if(unveiled)startReceiver(true)
}
function moveRadio(e){
  if(!e.isTrusted||e.pointerType!=='mouse'||!opening)return
  travel+=Math.abs(e.movementX)+Math.abs(e.movementY)
  if(travel>32)autoTune()
}
function wheelRadio(e){
  if(e.ctrlKey||!e.deltaY||!e.isTrusted)return
  tuneBy(e.deltaY)
  autoTune()
}
if(intro){
  intro.addEventListener('pointermove',moveRadio,{passive:true})
  intro.addEventListener('wheel',wheelRadio,{passive:true})
  let previous
  intro.addEventListener('touchstart',e=>{previous=e.touches[0].clientY},{passive:true})
  intro.addEventListener('touchmove',e=>{
    const y=e.touches[0].clientY
    if(Math.abs(previous-y)>5){tuneBy((previous-y)*3);previous=y;autoTune()}
  },{passive:true})
}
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
  if(!probeStarted)noise?.stop()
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
  enabled=!music.paused
  if(reduced.matches || music.paused || !reel){enterPortfolio();return}
  intro.classList.add('live')

  retune()
  skip.hidden=false
  skip.focus({preventScroll:true})
  skip.onclick=enterPortfolio
  intro.onkeydown=e=>{if(e.key==='Escape')enterPortfolio()}
  const stage=reel.querySelector('.frames'),counter=reel.querySelector('output')
  const keys=[...reel.querySelectorAll('.letters b')]
  const strikes=[7.14,7.34,7.46,7.86]
  const lens=document.querySelector('#probe')
  function plunge(){
    probeStarted=true
    intro.classList.add("crossing")
    intro.classList.add('probing')
    if(!lens?.play)return
    lens.muted=true
    lens.playbackRate=1.26
    lens.onplaying=()=>{if(music.currentTime<1.74)intro.classList.add('dive')}
    lens.play().catch(()=>{})
  }
  let typed=0
  function typeAndClose(time){
    const count=time>=8.7?5:strikes.filter(t=>time>=t).length
    if(count!==typed){
      keys.forEach((key,k)=>{
        key.classList.toggle('struck',k<count)
        key.classList.toggle('active',k===count-1 && time<8.7)
      })
      typed=count
    }
    // Narrow slowly during the cuts, then meet at the centre on the downbeat.
    const ramp=Math.max(0,Math.min(1,(time-10.78)/1.28))
    const close=.26*Math.max(0,Math.min(1,time/10.78))+.74*ramp*ramp*(3-2*ramp)
    reel.style.setProperty('--close',close.toFixed(4))
    if(time>=10.78)intro.classList.add('closing')
  }
  let last=-1
  // Freeze only the picture. The broadcast continues under a held frame.
  const transport=document.querySelector('#review')
  const hold=document.querySelector('#hold')
  let held=false,offset=0,heldAt=0
  function display(i){
    last=i
    let shot=cuts[i]
    if(!shot[4])shot=cuts.slice(0,i).reverse().find(s=>s[4])||cuts.find(s=>s[4])
    if(shot?.[4])stage.replaceChildren(shot[3])
    else stage.replaceChildren()
    const phase=i===cuts.length-1?'end':cuts[i][0]>=strikes[0]?'type':'still'
    reel.dataset.phase=held?'inspect':phase
    reel.dataset.direction=['left','right','push'][i%3]
    counter.textContent=String(i+1).padStart(2,'0')+' / '+cuts.length
  }
  function inspect(step){
    if(last<0||finished||intro.classList.contains('closing'))return
    clearTimeout(watchdog)
    if(!held)heldAt=elapsed-offset
    held=true
    hold.textContent='Resume'
    intro.classList.add('held')
    const n=Math.max(0,Math.min(cuts.length-1,last+step))
    if(step)heldAt=cuts[n][0]+2.501
    display(n)
    transport.setAttribute('aria-label','Inspecting frame '+(n+1)+' of '+cuts.length)
  }
  function toggleHold(){
    if(!held){inspect(0);return}
    offset=elapsed-heldAt
    held=false
    hold.textContent='Hold'
    intro.classList.remove('held')
    transport.setAttribute('aria-label','Montage controls')
    display(last)
    restartWatchdog()
  }
  hold.onclick=toggleHold
  document.querySelector('#backFrame').onclick=()=>inspect(-1)
  document.querySelector('#nextFrame').onclick=()=>inspect(1)
  stage.onclick=toggleHold
  intro.onkeydown=e=>{
    if(e.key==='Escape'){enterPortfolio();return}
    if(last<0||e.repeat)return
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      e.preventDefault()
      inspect(e.key==='ArrowLeft'?-1:1)
    }else if(e.code==='Space'&&e.target===skip){
      e.preventDefault()
      toggleHold()
    }
  }
  let prev=0,elapsed=0
  function restartWatchdog(){
    clearTimeout(watchdog)
    watchdog=setTimeout(enterPortfolio,18500)
  }

  const initial=insert ? 1 : 0
  const ease=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)}
  function travel(t){
    // Travel left across the fascia without ever reversing the dolly.
    const push=initial+(1-initial)*ease(t/.95)
    const slide=ease((t-1.12)/.86)
    const punch=ease((t-1.89)/.64)
    const zoom=1+push*.94+.11*t+.28*punch
    const pan=-.38*push+.66*slide-.24*punch
    intro.style.setProperty('--pan',(pan*100)+'%')
    intro.style.setProperty('--rise',(-8*push+2*slide+6*punch)+'%')
    intro.style.setProperty('--zoom',zoom)
  }
  function carryTitle(){
    const origin=reel.querySelector('.title')
    const target=document.querySelector('.identity h1')
    if(!origin.getBoundingClientRect||!target.animate){enterPortfolio();return}
    const from=origin.getBoundingClientRect()
    enterPortfolio()
    const to=target.getBoundingClientRect()
    const copy=target.cloneNode(true)
    copy.setAttribute('aria-hidden','true')
    Object.assign(copy.style,{position:'fixed',zIndex:150,pointerEvents:'none',transformOrigin:'0 0',top:to.top+'px',left:to.left+'px',width:to.width+'px',margin:'0',fontSize:getComputedStyle(target).fontSize})
    document.body.append(copy)
    target.style.visibility='hidden'
    const flight=copy.animate([{transform:'translate('+(from.left-to.left)+'px,'+(from.top-to.top)+'px) scale('+from.width/to.width+')'},{transform:'none'}],{duration:1280,easing:'cubic-bezier(.64,0,.17,1)',fill:'both'})
    function finish(){
      target.style.visibility=''
      copy.remove()
      window.removeEventListener('scroll',finish)
      window.removeEventListener('resize',finish)
    }
    flight.onfinish=flight.oncancel=finish
    window.addEventListener('scroll',finish,{once:true})
    window.addEventListener('resize',finish,{once:true})
  }
  function edit(){
    if(finished)return
    const now=music.currentTime
    elapsed+=now>=prev?now-prev:Math.max(0,(music.duration||prev)-prev+now)
    prev=now
    const clock=elapsed-offset
    broadcast(elapsed)
    if(held){raf=requestAnimationFrame(edit);return}
    if(clock<3)travel(clock)
    if(clock<1.24){
      if(performance.now()-touchedAt>420){
        const n=clock<.82?1:2
        if(n!==insert)retune()
        tune(n,(95+clock*6.4)-frequency)
      }
    }else if(!probeStarted)plunge()
    const time=clock-2.5
    if(reduced.matches || music.paused){enterPortfolio();return}
    let i=cuts.length-1
    while(i>=0 && time<cuts[i][0])i--
    if(i>=0 && last!==i){
      transport.hidden=false
      display(i)
    }
    typeAndClose(time)
    // Hand off at full black. The entrance keeps its own clock if audio buffers.
    if(time>=12.14){
      const story=document.querySelector('#story')
      story.classList.add('arriving')
      setTimeout(()=>story.classList.remove('arriving'),2600)
      carryTitle()
      return
    }
    raf=requestAnimationFrame(edit)
  }
  restartWatchdog()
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
    setTimeout(()=>{unveiled=true;if(autoTried)startReceiver(true)},2200)
  }
  if (receiver.complete) roll()
  else {
    receiver.addEventListener('load',roll,{once:true})
    receiver.addEventListener('error',roll,{once:true})
    setTimeout(roll,4500)
  }
  listen.addEventListener('click',()=>startReceiver(false))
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
  if(state===1)filmMix(true)
  if([0,2,5].includes(state))filmMix(false)
})

const videos = document.querySelectorAll('main video')
let active
function closePlayer() {
  if (active) active.frame.replaceWith(active.link)
  filmMix(false)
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
 angles.style.backgroundImage='url("images/receiver-turn.webp")'
 $('.turntable').classList.add('loaded')
}
sheet.onerror=()=>{$('.scale').hidden=true;$('.tuning label').hidden=true}
function loadAngles(){sheet.src='images/receiver-turn.webp'}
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
 dial.setAttribute('aria-valuetext',Math.round(-8.6+value*3.72)+' degrees')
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

// Reflections follow the pointer on glass controls.
for(const surface of document.querySelectorAll('#listen,.actions a,.bar,.play,.gallery a')){
  surface.addEventListener('pointermove',e=>{
    if(!moving||e.pointerType!=='mouse')return
    const r=surface.getBoundingClientRect()
    surface.style.setProperty('--glint',((e.clientX-r.left)/r.width*100).toFixed(1)+'%')
  },{passive:true})
}
// One cue after a section settles. Passing through headings never queues speech.
let station=''
function stationChange(id){
  if(!finished||filmPlaying||station===id||document.hidden)return
  station=id

  const i=channelNames.indexOf(id)
  if(i<0)return
  if(!reduced.matches){
    const veil=document.getElementById('interference')
    veil.animate([{opacity:0},{opacity:.43,transform:'translateY(-11%)'},{opacity:.12,transform:'translateY(8%)'},{opacity:0}],{duration:235,easing:'steps(5)'})
  }
  if(music.paused)return
  retune()

}
let scrollCue
function locate(){
  if(!finished)return
  clearTimeout(scrollCue)
  scrollCue=setTimeout(()=>{
    const atEnd=window.scrollY+innerHeight>=document.documentElement.scrollHeight-5
    const id=atEnd?'contact':channelNames.filter(k=>document.getElementById(k).getBoundingClientRect().top<innerHeight*.42).pop()
    stationChange(id||'top')
  },240)
}
window.addEventListener('scroll',locate,{passive:true})
document.querySelectorAll('a[href^="#"]').forEach(a=>a.addEventListener('click',e=>{
  if(!e.ctrlKey&&!e.metaKey)stationChange(a.hash.slice(1))
}))
choices.forEach(b=>b.addEventListener('click',()=>{if(!music.paused)retune()}))
