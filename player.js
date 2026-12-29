const video = document.querySelector('video')
const radio = document.querySelector('audio')
let active
function closePlayer() {
  if (active) active.frame.replaceWith(active.link)
  active = null
}
for (const link of document.querySelectorAll('[data-video]')) {
  link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    video.pause()
    radio.pause()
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
video.addEventListener('play', () => { radio.pause(); closePlayer() })
radio.addEventListener('play', () => { video.pause(); closePlayer() })
