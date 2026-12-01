import { modules, sourceUrl } from './lessons.js'

const icons = {
  heart: '<path d="M20.8 4.6a5.4 5.4 0 0 0-7.6 0L12 5.8l-1.2-1.2a5.4 5.4 0 0 0-7.6 7.6l1.2 1.2L12 21l7.6-7.6 1.2-1.2a5.4 5.4 0 0 0 0-7.6Z"/>',
  up: '<path d="m6 15 6-6 6 6"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/>',
  terminal: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m7 9 3 3-3 3m6 0h4"/>',
  external: '<path d="M14 4h6v6m0-6-9 9m6 0v6a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1h6"/>',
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
const saveCurrent = byId('save-current')

let saved = new Set()
try {
  const stored = JSON.parse(localStorage.getItem(storageKey))
  if (Array.isArray(stored)) saved = new Set(stored.filter(id => lessons.some(card => card.id === id)))
} catch {
  // The feed also works when storage is unavailable.
}

let current = 0
let frame = 0

function makeExample(card) {
  const list = make('dl', 'example-list')
  for (const [label, value] of card.example) {
    const row = make('div', 'example-row')
    const entry = make('dd')
    entry.append(make('code', null, value))
    row.append(make('dt', null, label), entry)
    list.append(row)
  }
  return list
}

function makeParagraph(text) {
  const paragraph = make('p')
  for (const [index, part] of text.split('`').entries()) {
    paragraph.append(index % 2 === 0 ? part : make('code', null, part))
  }
  return paragraph
}

function updateSaveButton() {
  const card = lessons[current]
  const selected = saved.has(card.id)
  saveCurrent.setAttribute('aria-pressed', String(selected))
  saveCurrent.setAttribute('aria-label', `Сохранить в избранное: ${card.title}`)
  saveCurrent.title = selected ? 'Убрать из избранного' : 'Сохранить в избранное'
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

  const body = make('div', 'lesson-body')
  body.append(heading, ...card.explanation.map(makeParagraph),
    make('h3', null, 'На практике'), makeParagraph(card.practice))
  const actions = make('div', 'lesson-actions')
  const source = make('a', 'source')
  source.href = sourceUrl
  source.target = '_blank'
  source.rel = 'noopener noreferrer'
  source.innerHTML = `${icon('external')}<span>Открыть оригинал</span>`
  actions.append(source)
  const examples = make('div', 'lesson-examples')
  examples.append(makeExample(card))
  if (card.illustration) {
    const image = make('img', 'lesson-illustration')
    image.src = `./media/${card.illustration.file}`
    image.alt = card.illustration.alt
    image.width = 900
    image.height = 450
    image.decoding = 'async'
    examples.append(image)
  }
  panel.append(meta, body, examples, actions)
  page.append(panel)
  return { page, heading }
}

function updateSaved() {
  updateSaveButton()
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
      make('p', null, 'Нажми на сердечко в ленте, чтобы вернуться к карточке позже.'))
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

function select(index) {
  current = index
  updateSaveButton()
  const activeModule = lessons[index].moduleIndex
  moduleButtons.forEach((element, position) => element.setAttribute('aria-pressed', String(position === activeModule)))
  byId('course-position').textContent = `Карточка ${index + 1} из ${lessons.length}`
  byId('course-progress').value = index + 1
  previous.disabled = index === 0
  next.disabled = index === lessons.length - 1
  for (const [position, card] of cards.entries()) {
    card.page.toggleAttribute('data-current', position === index)
  }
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
    const visible = cards.findLastIndex(card => card.page.offsetTop <= feed.scrollTop + 2)
    if (visible >= 0 && visible !== current) select(visible)
  })
}, { passive: true })

function step(direction) {
  const target = current + direction
  if (target >= 0 && target < cards.length) openFeed(target, { animate: true })
}

previous.addEventListener('click', () => step(-1))
next.addEventListener('click', () => step(1))
saveCurrent.addEventListener('click', () => {
  toggleSaved(lessons[current].id)
  updateSaved()
})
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
screen.orientation?.addEventListener('change', () => requestAnimationFrame(() => {
  if (!feedView.hidden) openFeed()
}))

updateSaved()
select(0)
