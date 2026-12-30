const menu = document.querySelector('.menu')
const nav = document.querySelector('nav')
function showMenu(open) {
  menu.setAttribute('aria-expanded', String(open))
  nav.classList.toggle('open', open)
}
menu.onclick = () => {
  showMenu(!nav.classList.contains('open'))
  if (nav.classList.contains('open')) nav.firstElementChild.focus()
}
nav.addEventListener('focusout', event => {
  if (event.relatedTarget && !nav.contains(event.relatedTarget) && event.relatedTarget !== menu) {
    showMenu(false)
  }
})
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) showMenu(false)
})
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    showMenu(false)
    menu.focus()
  }
})
const language = document.querySelector('.language')
const languagePath = language.pathname
function keepSection() {
  language.href = languagePath + location.hash
}
keepSection()
window.addEventListener('hashchange', keepSection)

const dialog = document.querySelector('#character')
const roles = [...document.querySelectorAll('.gallery .role')]
let selected = 0
function showRole(i) {
  selected = (i + roles.length) % roles.length
  const template = document.getElementById(roles[selected].dataset.code)
  dialog.querySelector('[aria-live]').replaceChildren(template.content.cloneNode(true))
  if (!dialog.open) dialog.showModal()
}
for (const button of document.querySelectorAll('.role')) {
  button.onclick = () => showRole(roles.findIndex(role => role.dataset.code === button.dataset.code))
}
dialog.querySelector('.controls a').onclick = () => dialog.close()
dialog.querySelector('.controls button:first-child').onclick = () => showRole(selected-1)
dialog.querySelector('.controls button:last-child').onclick = () => showRole(selected+1)
dialog.onkeydown = event => {
  if (event.key === 'ArrowLeft') showRole(selected-1)
  if (event.key === 'ArrowRight') showRole(selected+1)
}

const preview = document.querySelector('#preview')
const links = document.querySelectorAll('.showcase .actions a')
for (const link of document.querySelectorAll('[data-preview]')) {
  link.onclick = event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    const card = link.href === links[1].href
    const img = preview.querySelector('img')
    img.src = link.href
    img.alt = document.querySelector('.prints').children[Number(card)].firstElementChild.alt
    preview.querySelector('h2').textContent = links[Number(card)].textContent
    preview.querySelector('a').hidden = !card
    preview.classList.toggle('comic', card)
    preview.showModal()
    preview.scrollTop = 0
    preview.scrollLeft = 0
  }
}
for (const modal of [dialog, preview]) {
  modal.querySelector('.x').onclick = () => modal.close()
  modal.onclick = event => {
    if (event.target !== modal) return
    const box = modal.getBoundingClientRect()
    if (event.clientX < box.left || event.clientX > box.right ||
        event.clientY < box.top || event.clientY > box.bottom) modal.close()
  }
}

const topLink = document.querySelector('.to-top')
if ('IntersectionObserver' in window) {
  const visibility = new IntersectionObserver(([entry]) => {
    topLink.hidden = entry.isIntersecting
  })
  visibility.observe(document.querySelector('.hero'))
}

const status = document.querySelector('[role=status]')
let timer
for (const button of document.querySelectorAll('.copy')) {
  button.onclick = async () => {
    const code = button.previousElementSibling
    try {
      await navigator.clipboard.writeText(code.textContent)
      status.textContent = status.dataset.success
    } catch {
      const range = document.createRange()
      range.selectNodeContents(code)
      window.getSelection().removeAllRanges()
      window.getSelection().addRange(range)
      status.textContent = status.dataset.failure
    }
    clearTimeout(timer)
    timer = setTimeout(() => { status.textContent = '' }, 2600)
  }
}
