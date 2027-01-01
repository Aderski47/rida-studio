// Keep one soundtrack independent of the scrolling hero and motion preference.
const music = document.querySelector('#soundtrack')
const sound = document.querySelector('#sound')
let playing = false, failed = false
function soundState(){
  const on = playing && !music.paused && !music.error
  sound.querySelector('i').textContent=on?'Ⅱ':'▶'
  const label=on?'Pause':failed?'Retry':'Radio'
  sound.setAttribute('aria-pressed',String(on))
  sound.querySelector('span').textContent = label
  sound.title = on ? 'Pause radio' : 'Play radio'
  sound.setAttribute('aria-label',sound.title)
}
// Keep the native music player intact until a running context can carry it.
let desk,radio,noise,filmPlaying=false,restoreMix
const channelNames=['camera','editing','vfx','photos','work','training','contact']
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
// Shared reception envelope. Irregular dropout, sometimes followed by a faint echo.
let tuning=[[0,0],[.09,.68],[.19,.39],[.28,1],[.39,.97],[.49,.5],[.57,.73],[.71,.22],[.83,.29],[1,0]]
function varyReception(){
  const peak=.22+Math.random()*.36
  const echo=Math.random()<.45 ? .12 : .3+Math.random()*.41
  tuning=[[0,0],[peak*.47,Math.random()*.5],[peak,1],[peak+.09,.24],[peak+.17,echo],[1,0]]
}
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
function retune(duration=.12+Math.random()*.1,depth=.18+Math.random()*.17,reverse=false){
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
    if(Math.random()<23/rate)crackle=white
    crackle*=.86
    phase+=2*Math.PI*(560+1070*(reverse?1-p:p))/rate
    samples[i]=d*(.115*(smooth-rumble)+.055*crackle+.002*Math.sin(phase))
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
document.querySelectorAll(".play img").forEach(img=>{const fallback=()=>img.classList.add("missing");img.addEventListener("error",fallback);if(img.complete&&!img.naturalWidth)fallback()})
const finished=true
const air=document.querySelector('#air')
const sig=document.querySelector('.autograph')
const sequence=['images/receiver.webp','images/storm.webp','images/contrail.webp','images/sunbreak.webp']
let tick
function clearAir(){
 clearTimeout(tick)
 air.classList.remove('on')
 sig.classList.remove('signing')
 const lens=air.querySelector('video')
 if(lens)lens.pause()
}
function playAir(){
 clearAir()
 if(!moving||reduced.matches||window.scrollY>innerHeight*.55)return
 let i=0
 function next(){
  if(i===sequence.length){clearAir();return}
  const img=new Image()
  img.alt=''
  img.onload=()=>{
    if(music.paused||!moving||window.scrollY>innerHeight*.55)return
    air.textContent='';air.appendChild(img)
    air.classList.add('on')
    if(i===1){
      tick=setTimeout(()=>{
        const lens=document.createElement('video')
        lens.muted=true
        lens.playsInline=true
        lens.src=selectVideo(lens,'probe.mp4')
        lens.onplaying=()=>{if(!music.paused&&i===1&&air.classList.contains('on')){air.textContent='';air.appendChild(lens)}}
        lens.play().catch(()=>{})
        tick=setTimeout(next,1300)
      },1150)
    }else{
      if(i===2)sig.classList.add('signing')
      tick=setTimeout(next,i===4?1400:720)
    }
  }
  img.onerror=clearAir
  img.src=sequence[i++]
 }
 next()
}
music.volume=.85
sound.hidden=false
music.addEventListener('playing',()=>{playing=true;failed=false;soundState();retune();playAir()})
music.addEventListener('pause',()=>{playing=false;soundState();clearAir()})
sound.addEventListener('click',async()=>{
 if(!music.paused){music.pause();return}
 prepareRadio()
 try{await music.play()}catch{failed=true;soundState()}
})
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

const videos = document.getElementsByClassName('local-film')
let active
function closePlayer() {
  if (active) active.frame.replaceWith(active.link)
  filmMix(false)
  active = null
}
for (const link of document.querySelectorAll('[data-video]')) {
  link.addEventListener('click', event => {
    if(location.protocol==='file:'){music.pause();return}
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    Array.from(videos).forEach(v=>v.pause())
    closePlayer()
    const frame = document.createElement('iframe')
    frame.title = link.getAttribute('aria-label')
    frame.allowFullscreen = true;frame.allow='autoplay; fullscreen; picture-in-picture'
    frame.referrerPolicy = 'origin'
    frame.id='film-'+link.dataset.video
    watchFilm(frame)
    frame.src = 'https://www.youtube-nocookie.com/embed/' + link.dataset.video + '?autoplay=1&playsinline=1&rel=0&enablejsapi=1&origin='+encodeURIComponent(location.origin)
    link.replaceWith(frame)
    active = {frame,link}
    frame.focus()
  })
}
for(const btn of document.querySelectorAll('[data-clip]')){
 btn.onclick=()=>{
  closePlayer()
  Array.from(videos).forEach(other=>other.pause())
  const v=document.createElement('video')
  v.controls=true;v.muted=true
  v.playsInline=true
  v.className='local-film'
  v.setAttribute('aria-label',btn.getAttribute('aria-label').slice(5))
  v.poster=btn.querySelector('img').src
  v.onplay=()=>{ closePlayer();Array.from(videos).forEach(el=>{if(el!==v)el.pause()}) }
  v.onerror=()=>{v.replaceWith(btn);btn.querySelector('span').textContent='Retry'}
  v.src=selectVideo(v,btn.dataset.clip)
  btn.replaceWith(v)
  v.play().catch(()=>{})
  v.focus({preventScroll:true})
 }
}
const dial=document.querySelector('.dial')
const dials=Array.from(dial.querySelectorAll('a'))
let selected=dials[0]
function tuneTo(id){
 const next=dials.find(a=>a.hash==='#'+id)
 if(next)selected=next
 dials.forEach(a=>{
  if(a===next)a.setAttribute('aria-current','location')
  else a.removeAttribute('aria-current')
 })
 dial.style.setProperty('--at',(selected.offsetLeft+selected.offsetWidth/2)+'px')
}
dial.addEventListener('keydown',e=>{
 if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return
 e.preventDefault()
 const i=dials.indexOf(e.target)
 const n=e.key==='Home'?0:e.key==='End'?2:(i+(e.key==='ArrowRight'?1:2))%3
 dials[n].focus({preventScroll:true})
 dials[n].click()
})
window.addEventListener('resize',()=>tuneTo(station))
document.fonts.ready.then(()=>tuneTo(station))
window.addEventListener('load',locate)
function selectVideo(el,url){
 return el.canPlayType('video/mp4; codecs="avc1.42E01E"')?url:url.replace('.mp4','.webm')
}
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
let moving=!reduced.matches
function update(){moving=!reduced.matches;if(!moving)clearAir()}
if(reduced.addEventListener)reduced.addEventListener('change',update)
else reduced.addListener(update)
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
  const center=.12+Math.random()*.76,drift=(reverse?-1:1)*(.04+Math.random()*.14)
  const width=2+Math.random()*8
  let last=-1
  function paint(now){
    const p=Math.max(0,(now-start)/(seconds*1000))
    if(p>=1||!moving||document.hidden){veil.style.opacity=0;return}
    snowFrame=requestAnimationFrame(paint)
    const frame=Math.floor(p*seconds*30)
    if(frame===last)return
    last=frame
    const strength=reception(p)*depth
    const line=(center+(p-.5)*drift)*h+Math.random()*5
    for(let y=0,k=0;y<h;y++){
      const dist=Math.abs(y-line)
      const stripe=(Math.random()<.023?.32:.035)+.72*Math.exp(-dist/width)*Math.random()
      const shift=Math.random()*50
      for(let x=0;x<w;x++){
        const v=shift+Math.random()*202
        bytes[k++]=v;bytes[k++]=v;bytes[k++]=v
        bytes[k++]=stripe*255
      }
    }
    raster.putImageData(pixels,0,0)
    veil.style.opacity=String(.42*strength)
    veil.style.backdropFilter='grayscale('+(strength*.38)+') contrast('+(1+strength*.08)+')'
  }
  snowFrame=requestAnimationFrame(paint)
}
function transitionSignal(reverse,small=false){
  const now=performance.now()
  if(now-lastChange<480||document.hidden||filmPlaying||viewer.open)return
  lastChange=now
  varyReception()
  const seconds=(.18+Math.random()*.22)*(small?.68:1)
  const depth=(.27+Math.random()**2*.36)*(small?.63:1)
  retune(seconds,depth,reverse)
  snow(seconds,depth,reverse)
}
function stationChange(id){
  if(!finished||station===id)return
  const reverse=channelNames.indexOf(id)<channelNames.indexOf(station)
  station=id
  tuneTo(id)
  if(dials.some(a=>a.hash==="#"+id))transitionSignal(reverse)
}
function locate(){
  if(window.scrollY>innerHeight*.55)clearAir()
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
  if(id==='top'||id==='chance'||channelNames.includes(id))stationChange(id==='chance'?'editing':id)
}))
