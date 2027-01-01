let visibility
let switching = false

async function switchLanguage(event) {
  if (switching) return
  const select = event.currentTarget
  const url = select.value
  select.disabled = true
  switching = true
  try {
    const response = await fetch(url)
    if (!response.ok) throw Error('Translation unavailable')
    const next = new DOMParser().parseFromString(await response.text(), 'text/html')
    const language = next.querySelector('.language')
    if (!language) throw Error('Missing language switch')

    // Match the reading position even when translated paragraphs wrap differently.
    const sections = [...document.querySelectorAll('main section')]
    const index = sections.findLastIndex(section => section.getBoundingClientRect().top <= 0)
    const box = sections[index]?.getBoundingClientRect()
    const offset = box ? -box.top / box.height : scrollY
    const questions = next.querySelectorAll('details')
    document.querySelectorAll('details').forEach((item,i) => {
      questions[i].open = item.open
    })

    history.replaceState(history.state, '', url)
    visibility?.disconnect()
    document.documentElement.lang = next.documentElement.lang
    document.title = next.title
    const metadata = 'meta[property], meta[name^="twitter:"], meta[name=description], link[rel=canonical]'
    document.head.querySelectorAll(metadata).forEach(tag => tag.remove())
    document.head.append(...next.head.querySelectorAll(metadata))
    document.body.replaceChildren(...next.body.childNodes)
    initPage()
    const target = document.querySelectorAll('main section')[index]
    const y = target ? target.offsetTop + offset * target.offsetHeight : offset
    window.scrollTo({top:y, behavior:'instant'})
    language.focus({preventScroll:true})
  } catch {
    location.assign(url)
  } finally {
    switching = false
  }
}

function initPage() {
  document.querySelector('.language').onchange = switchLanguage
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
    // Safari can focus the body mid-tap. Keep the link visible until click.
    const next = event.relatedTarget
    if (!next || next === document.body || next === menu || nav.contains(next)) return
    showMenu(false)
  })
  document.onclick = event => {
    if (!menu.contains(event.target)) showMenu(false)
  }
  document.onkeydown = event => {
    if (event.key === 'Escape' && nav.classList.contains('open')) {
      showMenu(false)
      menu.focus()
    }
  }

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
    visibility = new IntersectionObserver(([entry]) => {
      topLink.hidden = entry.isIntersecting
    })
    visibility.observe(document.querySelector('.hero'))
  }

  const status = document.querySelector('[role=status]')
  let errorTimer
  for (const button of document.querySelectorAll('.copy')) {
    let resetTimer
    button.onclick = async () => {
      clearTimeout(resetTimer)
      clearTimeout(errorTimer)
      status.textContent = ''
      const code = button.previousElementSibling
      try {
        await navigator.clipboard.writeText(code.textContent)
        button.classList.add('copied')
        resetTimer = setTimeout(() => button.classList.remove('copied'), 2000)
      } catch {
        button.classList.remove('copied')
        const range = document.createRange()
        range.selectNodeContents(code)
        window.getSelection().removeAllRanges()
        window.getSelection().addRange(range)
        status.textContent = status.dataset.failure
        errorTimer = setTimeout(() => { status.textContent = '' }, 2600)
      }
    }
  }
}

initPage()
