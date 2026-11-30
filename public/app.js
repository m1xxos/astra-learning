import { modules, sourceUrl } from './lessons.js'

const icons = {
  heart: '<path d="M20.8 4.6a5.4 5.4 0 0 0-7.6 0L12 5.8l-1.2-1.2a5.4 5.4 0 0 0-7.6 7.6l1.2 1.2L12 21l7.6-7.6 1.2-1.2a5.4 5.4 0 0 0 0-7.6Z"/>',
  up: '<path d="m6 15 6-6 6 6"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/>',
  terminal: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m7 9 3 3-3 3m6 0h4"/>',
  external: '<path d="M14 4h6v6m0-6-9 9m6 0v6a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1h6"/>',
  play: '<path d="m9 5 11 7-11 7Z" fill="currentColor" stroke="none"/>',
  pause: '<path d="M9 5v14m6-14v14"/>',
}

function icon(name) {
  return `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">${icons[name]}</svg>`
}

function make(tag, className, value) {
  const element = document.createElement(tag)
  if (className) element.className = className
  if (value) element.textContent = value
  return element
}

function button(className, label, symbol) {
  const element = make('button', className)
  element.type = 'button'
  if (symbol) element.innerHTML = icon(symbol)
  if (label) element.append(make('span', null, label))
  return element
}

const lessons = modules.flatMap((module, moduleIndex) => module.cards.map((card, cardIndex) => ({
  ...card,
  moduleIndex,
  moduleTitle: module.title,
  cardIndex,
  moduleLength: module.cards.length,
})))
const firstInModule = modules.map((_, index) => lessons.findIndex(card => card.moduleIndex === index))
const cards = []
const moduleButtons = []
const storageKey = 'astra-learning.saved.v1'
const motion = matchMedia('(prefers-reduced-motion: reduce)')
const byId = id => document.getElementById(id)
const feed = byId('feed')
const feedView = byId('feed-view')
const savedView = byId('saved-view')
const savedList = byId('saved-list')
const showFeed = byId('show-feed')
const showSaved = byId('show-saved')
const previous = byId('previous')
const next = byId('next')

let saved = new Set()
try {
  const stored = JSON.parse(localStorage.getItem(storageKey))
  if (Array.isArray(stored)) saved = new Set(stored.filter(id => lessons.some(card => card.id === id)))
} catch {
  // The feed also works when storage is unavailable.
}

let current = 0
let activeVideo = null
let frame = 0

function makeVideo(card) {
  const figure = make('div', 'visual clip')
  const video = make('video')
  video.src = `./media/${card.clip}.mp4`
  video.poster = `./media/${card.clip}.png`
  video.defaultMuted = true
  video.muted = true
  video.playsInline = true
  video.preload = 'metadata'
  video.setAttribute('aria-label', card.title)

  const toolbar = make('div', 'video-bar')
  const toggle = button('play-button', '', 'play')
  const clock = make('span', 'clip-time', '0:00 / 0:18')
  const track = make('progress', 'clip-progress')
  track.max = 18
  track.value = 0
  track.setAttribute('aria-label', 'Воспроизведение')
  const formatted = seconds => `0:${String(Math.floor(seconds)).padStart(2, '0')}`
  function update() {
    const playing = !video.paused && !video.ended
    toggle.innerHTML = icon(playing ? 'pause' : 'play')
    toggle.setAttribute('aria-label', playing ? 'Пауза' : video.ended ? 'Повторить ролик' : 'Воспроизвести ролик')
    clock.textContent = `${formatted(video.currentTime)} / ${formatted(video.duration || 18)}`
    track.max = video.duration || 18
    track.value = video.currentTime
  }
  for (const event of ['play', 'pause', 'ended', 'loadedmetadata', 'timeupdate']) video.addEventListener(event, update)
  toggle.addEventListener('click', () => {
    if (!video.paused) {
      video.pause()
      return
    }
    if (video.ended) video.currentTime = 0
    video.play().catch(() => {})
  })
  video.addEventListener('error', () => {
    toggle.disabled = true
    track.hidden = true
    clock.textContent = 'Ролик недоступен'
  })
  update()
  toolbar.append(toggle, track, clock)
  figure.append(video, toolbar)
  return { figure, video }
}

function makeExample(card) {
  const figure = make('div', 'visual example')
  const list = make('dl', 'example-list')
  for (const [label, value] of card.example) {
    const row = make('div', 'example-row')
    const entry = make('dd')
    entry.append(make('code', null, value))
    row.append(make('dt', null, label), entry)
    list.append(row)
  }
  figure.append(list)
  return figure
}

function setPressed(element, id) {
  const selected = saved.has(id)
  element.setAttribute('aria-pressed', String(selected))
  element.querySelector('span').textContent = selected ? 'Сохранено' : 'Сохранить'
}

function toggleSaved(id) {
  if (saved.has(id)) saved.delete(id)
  else saved.add(id)
  try {
    localStorage.setItem(storageKey, JSON.stringify([...saved]))
  } catch {
    byId('status').textContent = 'Изменение сохранено до закрытия страницы.'
    return
  }
  byId('status').textContent = saved.has(id) ? 'Карточка добавлена в избранное.' : 'Карточка удалена из избранного.'
}

function makeCard(card) {
  const page = make('article', 'lesson')
  const panel = make('div', 'lesson-panel')
  const heading = make('h2', null, card.title)
  heading.id = `title-${card.id}`
  heading.tabIndex = -1
  page.setAttribute('aria-labelledby', heading.id)
  const meta = make('div', 'lesson-meta')
  meta.append(make('span', null, card.moduleTitle), make('span', null, `${card.cardIndex + 1} из ${card.moduleLength}`))

  const media = card.clip ? makeVideo(card) : { figure: makeExample(card), video: null }

  const body = make('div', 'lesson-body')
  body.append(heading, make('p', null, card.description))
  const actions = make('div', 'lesson-actions')
  const source = make('a', 'source')
  source.href = sourceUrl
  source.target = '_blank'
  source.rel = 'noopener noreferrer'
  source.innerHTML = `${icon('external')}<span>Открыть оригинал</span>`
  const save = button('save', 'Сохранить', 'heart')
  save.addEventListener('click', () => {
    toggleSaved(card.id)
    updateSaved()
  })
  actions.append(source, save)
  panel.append(meta, media.figure, body, actions)
  page.append(panel)
  return { page, heading, save, video: media.video }
}

function updateSaved() {
  for (const [index, card] of lessons.entries()) setPressed(cards[index].save, card.id)
  const count = byId('saved-count')
  count.textContent = saved.size
  count.hidden = saved.size === 0
  if (savedView.hidden) return

  savedList.replaceChildren()
  if (saved.size === 0) {
    const empty = make('div', 'empty-state')
    const mark = make('div', 'empty-mark')
    mark.innerHTML = icon('heart')
    empty.append(mark, make('h3', null, 'Пока ничего нет'),
      make('p', null, 'Нажми на сердечко под карточкой, чтобы вернуться к ней позже.'))
    const back = button('save', 'Вернуться в ленту')
    back.addEventListener('click', () => openFeed(current, { focus: true }))
    empty.append(back)
    savedList.append(empty)
    return
  }

  const list = make('ul', 'saved-items')
  for (const [index, card] of lessons.entries()) {
    if (!saved.has(card.id)) continue
    const item = make('li', 'saved-item')
    const open = button('saved-open')
    open.append(make('span', 'saved-module', card.moduleTitle), make('strong', null, card.title))
    open.addEventListener('click', () => openFeed(index, { focus: true }))
    const remove = button('icon-button remove', '', 'heart')
    remove.setAttribute('aria-label', `Удалить из избранного: ${card.title}`)
    remove.addEventListener('click', () => {
      const position = [...list.children].indexOf(item)
      toggleSaved(card.id)
      updateSaved()
      const targets = savedList.querySelectorAll('.remove, .empty-state button')
      targets[Math.min(position, targets.length - 1)]?.focus()
    })
    item.append(open, remove)
    list.append(item)
  }
  savedList.append(list)
}

function syncPlayback() {
  const nextVideo = feedView.hidden || document.hidden ? null : cards[current].video
  if (nextVideo === activeVideo) return
  activeVideo?.pause()
  activeVideo = nextVideo
  if (nextVideo && !motion.matches && !nextVideo.ended) nextVideo.play().catch(() => {})
}

function select(index) {
  current = index
  const activeModule = lessons[index].moduleIndex
  moduleButtons.forEach((element, position) => element.setAttribute('aria-pressed', String(position === activeModule)))
  byId('course-position').textContent = `Карточка ${index + 1} из ${lessons.length}`
  byId('course-progress').value = index + 1
  previous.disabled = index === 0
  next.disabled = index === lessons.length - 1
  for (const [position, card] of cards.entries()) {
    if (position !== index && card.page.contains(document.activeElement)) feed.focus({ preventScroll: true })
    card.page.inert = position !== index
  }
  syncPlayback()
}

function openFeed(index = current, { focus = false, animate = false } = {}) {
  const wasHidden = feedView.hidden
  feedView.hidden = false
  savedView.hidden = true
  showSaved.removeAttribute('aria-current')
  showFeed.setAttribute('aria-current', 'page')
  const smooth = animate && !wasHidden && !motion.matches
  feed.scrollTo({ top: cards[index].page.offsetTop, behavior: smooth ? 'smooth' : 'instant' })
  if (!smooth) select(index)
  if (focus) cards[index].heading.focus({ preventScroll: true })
}

function openSaved() {
  feedView.hidden = true
  savedView.hidden = false
  showFeed.removeAttribute('aria-current')
  showSaved.setAttribute('aria-current', 'page')
  syncPlayback()
  updateSaved()
  byId('saved-title').focus({ preventScroll: true })
}

for (const element of document.querySelectorAll('[data-icon]')) element.innerHTML = icon(element.dataset.icon)
for (const card of lessons) cards.push(makeCard(card))
feed.append(...cards.map(card => card.page))

for (const [index, module] of modules.entries()) {
  const item = button('module-button', module.title, index === 0 ? 'folder' : 'terminal')
  item.addEventListener('click', () => openFeed(firstInModule[index], { focus: true }))
  byId('modules').append(item)
  moduleButtons.push(item)
}
byId('course-progress').max = lessons.length

feed.addEventListener('scroll', () => {
  if (frame) return
  frame = requestAnimationFrame(() => {
    frame = 0
    if (feedView.hidden) return
    const nearest = cards.reduce((best, card, index) =>
      Math.abs(card.page.offsetTop - feed.scrollTop) < Math.abs(cards[best].page.offsetTop - feed.scrollTop) ? index : best, current)
    if (nearest !== current) select(nearest)
  })
}, { passive: true })

function step(direction) {
  const target = current + direction
  if (target >= 0 && target < cards.length) openFeed(target, { animate: true })
}

previous.addEventListener('click', () => step(-1))
next.addEventListener('click', () => step(1))
showFeed.addEventListener('click', () => openFeed())
showSaved.addEventListener('click', openSaved)
document.addEventListener('keydown', event => {
  if (event.altKey || event.ctrlKey || event.shiftKey || event.metaKey || feedView.hidden) return
  if (event.target.closest?.('button, a, input, textarea, select, [contenteditable]')) return
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault()
    step(event.key === 'ArrowDown' ? 1 : -1)
  }
})
document.addEventListener('visibilitychange', syncPlayback)
motion.addEventListener('change', () => {
  if (motion.matches) activeVideo?.pause()
})
screen.orientation?.addEventListener('change', () => requestAnimationFrame(() => {
  if (!feedView.hidden) openFeed()
}))

updateSaved()
select(0)
