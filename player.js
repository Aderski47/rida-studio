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
  sound.title = on ? 'Pause soundtrack' : 'Play soundtrack'
  sound.setAttribute('aria-label',sound.title)
}
// Keep the native music player intact until a running context can carry it.
let desk,radio,noise,filmPlaying=false,restoreMix
const channelNames=['films','work','photos','training','skills','contact']
function prepareRadio(){
  try{
    if(!desk)desk=new (window.AudioContext||window.webkitAudioContext)()
    if(desk.state!=='running')desk.resume().then(connectRadio).catch(()=>{})
    else connectRadio()
  }catch{} // Native playback still works without Web Audio.
}
function connectRadio(){
  if(radio||desk?.state!=='running')return
  try{
    const low=desk.createBiquadFilter(),high=desk.createBiquadFilter(),gain=desk.createGain()
    high.type='highpass'
    low.type='lowpass'
    low.Q.value=high.Q.value=.65
    low.frequency.value=Math.min(20000,desk.sampleRate*.46)
    high.frequency.value=16
    high.connect(low).connect(gain).connect(desk.destination)
    const source=desk.createMediaElementSource(music)
    source.connect(high)
    radio={source,low,high,gain}
  }catch{}
}
// Shared reception envelope. Two brief interruptions, then a slower return.
const tuning=[[0,0],[.09,.68],[.19,.39],[.28,1],[.39,.97],[.49,.5],[.57,.73],[.71,.22],[.83,.29],[1,0]]
function reception(p){
  for(let i=1;i<tuning.length;i++){
    const [at,v]=tuning[i], [last,prev]=tuning[i-1]
    if(p<=at)return prev+(v-prev)*(p-last)/(at-last)
  }
  return 0
}
function tuneAudio(start,duration,depth){
  if(!radio)return
  const ceiling=Math.min(20000,desk.sampleRate*.46)
  for(const [param,curve] of [
    [radio.low.frequency,d=>ceiling*Math.pow(1250/ceiling,d)],
    [radio.high.frequency,d=>16+700*d*d],
    [radio.gain.gain,d=>1-.995*d]
  ]){
    param.cancelScheduledValues(start)
    param.setValueAtTime(param.value,start)
    for(const [p,v] of tuning.slice(1))param.linearRampToValueAtTime(curve(v*depth),start+p*duration)
  }
}
function stopNoise(){
  if(!noise)return
  const now=desk.currentTime
  noise.gain.gain.cancelScheduledValues(now)
  noise.gain.gain.setTargetAtTime(0,now,.005)
  noise.src.stop(now+.03)
  noise=null
}
function retune(duration=.24,depth=.62,reverse=false){
  if(music.paused||music.muted||music.volume===0||filmPlaying||document.hidden||desk?.state!=='running')return
  connectRadio()
  stopNoise()
  const rate=desk.sampleRate
  const buffer=desk.createBuffer(1,Math.ceil(duration*rate),rate)
  const samples=buffer.getChannelData(0)
  let smooth=0,rumble=0,crackle=0,phase=0
  for(let i=0;i<samples.length;i++){
    const p=i/samples.length,d=reception(p)*depth
    // Filtered white noise, intermittent contact crackle and a faint sweeping carrier.
    const white=Math.random()*2-1
    smooth+=(white-smooth)*(1-Math.exp(-2*Math.PI*(2600+d*4900)/rate))
    rumble+=(smooth-rumble)*(1-Math.exp(-2*Math.PI*520/rate))
    if(Math.random()<42/rate)crackle=white
    crackle*=.86
    phase+=2*Math.PI*(560+1070*(reverse?1-p:p))/rate
    samples[i]=d*(.235*(smooth-rumble)+.115*crackle+.011*Math.sin(phase))
  }
  const src=desk.createBufferSource(),gain=desk.createGain()
  src.buffer=buffer
  src.connect(gain).connect(desk.destination)
  const start=desk.currentTime
  noise={src,gain}
  src.onended=()=>{if(noise?.src===src)noise=null;src.disconnect();gain.disconnect()}
  tuneAudio(start,duration,depth)
  src.start(start)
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
  stopNoise()
  if(radio)tuneAudio(desk.currentTime,.035,0)
  if(!music.muted)level()
}
function filmMix(state){
  filmPlaying=state
  if(state)silence()
  else level()
}
music.addEventListener('pause',silence)
music.addEventListener('waiting',silence)
music.addEventListener('volumechange',()=>{if(music.muted)silence()})
document.addEventListener('visibilitychange',()=>{
  if(document.hidden)silence()
  else if(!music.paused)prepareRadio()
})
let probeStarted=false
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
// Repeat one ridgeline in different light. Absolute cut times follow the music.
const cuts=[
  [2.17,'storm',50],[3.30,'sunbreak',50],[4.64,'contrail',50],
  [5.58,'storm',50],[6.20,'sunbreak',50],[6.62,'contrail',50],
  [7.14,'storm',50],[7.34,'contrail',50],[7.46,'sunbreak',50],
  [7.86,'storm',50],[8.70,'sunbreak',50]
]
const reel=document.querySelector('#reel')
const skip=document.querySelector('#skipReel')
let finished=false, raf, watchdog
// The dial can be scrubbed before audio permission and during the two inserts.
let frequency=96, insert=0, touchedAt=-1, lastBurst=-1
function tune(n,steps=0){
  if(insert!==n){insert=n;intro.dataset.insert=n}
  frequency=Math.min(108,Math.max(88,frequency+steps))
  intro.style.setProperty('--needle',(82-(frequency-88)*3.62)+'%')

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
    img.className=cut[1]
    img.onload=()=>cut[4]=true
    img.src='images/'+cut[1]+'.webp'
    cut[3]=img
    if(img.decode)img.decode().then(()=>cut[4]=true).catch(()=>{})
  }
}
function enterPortfolio(){
  if(finished)return
  finished=true
  if(!probeStarted)silence()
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
    // One continuous move independent of the cuts. Ease in from the full
    // photograph and settle into black just before the title moves left.
    const start=cuts[0][0],end=10.93
    const progress=Math.max(0,Math.min(1,(time-start)/(end-start)))
    const close=ease(progress**1.65)
    reel.style.setProperty('--close',close.toFixed(5))
    if(time>=10.33)intro.classList.add('closing')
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
    counter.textContent=String(i+1).padStart(2,'0')+' // '+cuts.length
  }
  function inspect(step){
    if(last<0||finished||intro.classList.contains('closing'))return
    clearTimeout(watchdog)
    if(!held)heldAt=elapsed-offset
    held=true
    hold.textContent='Resume'
    intro.classList.add('held')
    const n=Math.max(0,Math.min(cuts.length-1,last+step))
    if(step)heldAt=cuts[n][0]+.001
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

  const ease=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)}
  function travel(t){
    // Travel left across the fascia without ever reversing the dolly.
    const push=ease(t/.91)
    const slide=ease((t-1.12)/.86)
    const punch=ease((t-1.89)/.64)
    const zoom=1+push*.94+.11*t+.28*punch
    const pan=-.38*push+.69*slide-.28*punch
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
    const flight=copy.animate([{transform:'translate('+(from.left-to.left)+'px,'+(from.top-to.top)+'px) scale('+from.width/to.width+')'},{transform:'none'}],{duration:925,easing:'cubic-bezier(.64,0,.17,1)',fill:'both'})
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
    if(held){raf=requestAnimationFrame(edit);return}
    if(clock<3)travel(clock)
    if(clock<1.24){
      if(performance.now()-touchedAt>420){
        const n=clock<.82?1:2
        if(n!==insert)retune()
        tune(n,(95+clock*6.4)-frequency)
      }
    }else if(!probeStarted)plunge()
    const time=clock
    if(reduced.matches || music.paused){enterPortfolio();return}
    let i=cuts.length-1
    while(i>=0 && time<cuts[i][0])i--
    if(i>=0 && last!==i){
      transport.hidden=false
      display(i)
    }
    typeAndClose(time)
    // Hand off at full black. The entrance keeps its own clock if audio buffers.
    if(time>=11.04){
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
// Keep the screen and receiver on the same envelope, without moving the page.
const veil=document.getElementById('interference')
const raster=veil.getContext('2d')
let snowFrame,station='top',lastChange=-Infinity,scrollCue
function snow(seconds,depth,reverse){
  if(!moving||reduced.matches||!raster)return
  cancelAnimationFrame(snowFrame)
  const start=performance.now(),w=veil.width,h=veil.height
  const pixels=raster.createImageData(w,h),bytes=pixels.data
  let last=-1
  function paint(now){
    const p=Math.max(0,(now-start)/(seconds*1000))
    if(p>=1||!moving||document.hidden){veil.style.opacity=0;return}
    snowFrame=requestAnimationFrame(paint)
    const frame=Math.floor(p*seconds*30)
    if(frame===last)return
    last=frame
    const strength=reception(p)*depth
    const line=(reverse?1-p:p)*h
    for(let y=0,k=0;y<h;y++){
      const dist=Math.abs(y-line)
      const stripe=dist<3?1:dist<17 ? .4 : Math.random()<.06 ? .32 : .06
      const shift=Math.random()*50
      for(let x=0;x<w;x++){
        const v=shift+Math.random()*202
        bytes[k++]=v;bytes[k++]=v;bytes[k++]=v
        bytes[k++]=stripe*255
      }
    }
    raster.putImageData(pixels,0,0)
    veil.style.opacity=String(.78*strength)
    veil.style.backdropFilter='grayscale('+strength+') contrast('+(1+strength*.19)+')'
  }
  snowFrame=requestAnimationFrame(paint)
}
function transitionSignal(reverse,small=false){
  const now=performance.now()
  if(now-lastChange<480||document.hidden||filmPlaying||viewer.open)return
  lastChange=now
  const seconds=small ? .23 : .46,depth=small ? .61 : 1
  retune(seconds,depth,reverse)
  snow(seconds,depth,reverse)
}
function stationChange(id){
  if(!finished||station===id)return
  const reverse=channelNames.indexOf(id)<channelNames.indexOf(station)
  station=id
  transitionSignal(reverse)
}
function locate(){
  if(!finished)return
  clearTimeout(scrollCue)
  scrollCue=setTimeout(()=>{
    const atEnd=window.scrollY+innerHeight>=document.documentElement.scrollHeight-5
    const id=atEnd?'contact':channelNames.filter(k=>document.getElementById(k).getBoundingClientRect().top<innerHeight*.4).pop()
    stationChange(id||'top')
  },95)
}
window.addEventListener('scroll',locate,{passive:true})
document.querySelectorAll('a[href^="#"]').forEach(a=>a.addEventListener('click',e=>{
  if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||e.defaultPrevented)return
  const id=a.hash.slice(1)
  if(id==='top'||id==='giza'||channelNames.includes(id))stationChange(id==='giza'?'skills':id)
}))
choices.forEach((b,i)=>b.addEventListener('click',()=>{
  const previous=choices.findIndex(el=>el.getAttribute('aria-pressed')==='true')
  if(previous!==i)transitionSignal(i<previous,true)
},{capture:true}))
