// Démo statique (GitHub Pages) : remplace le JavaScript de Next.js pour le menu et la recherche.
;(function () {
  var BASE = (document.currentScript && document.currentScript.dataset.base) || ''

  // ---- Menu : bouton mobile + sous-menus au clic / clavier
  var bouton = document.querySelector('.menu__bouton')
  var liste = document.getElementById('menu-liste')
  if (bouton && liste) {
    bouton.addEventListener('click', function () {
      var ouvert = liste.classList.toggle('est-ouvert')
      bouton.setAttribute('aria-expanded', String(ouvert))
    })
  }
  var parents = document.querySelectorAll('.menu__lien--parent')
  function fermerTout(sauf) {
    parents.forEach(function (b) {
      if (b === sauf) return
      b.parentElement.classList.remove('est-ouvert')
      b.setAttribute('aria-expanded', 'false')
    })
  }
  parents.forEach(function (b) {
    b.addEventListener('click', function (e) {
      e.stopPropagation()
      fermerTout(b)
      var ouvert = b.parentElement.classList.toggle('est-ouvert')
      b.setAttribute('aria-expanded', String(ouvert))
    })
  })
  document.addEventListener('click', function () { fermerTout(null) })
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      fermerTout(null)
      if (liste) liste.classList.remove('est-ouvert')
    }
  })

  // ---- Recherche sans serveur
  if (!/\/recherche\/?$/.test(location.pathname)) return
  var params = new URLSearchParams(location.search)
  var q = (params.get('q') || '').trim()
  var champ = document.getElementById('q')
  if (champ) champ.value = q
  if (!q) return
  var norm = function (s) {
    return (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
  }
  var mots = norm(q).split(/\s+/).filter(function (m) { return m.length > 1 })
  var form = document.querySelector('form.recherche')
  var zone = document.createElement('div')
  zone.className = 'demo-resultats'
  zone.setAttribute('role', 'status')
  if (form) form.after(zone)
  zone.textContent = 'Recherche…'
  fetch(BASE + '/search-index.json')
    .then(function (r) { return r.json() })
    .then(function (index) {
      var res = index.filter(function (it) {
        var t = norm(it.t + ' ' + it.x)
        return mots.every(function (m) { return t.indexOf(m) !== -1 })
      })
      res.sort(function (a, b) { return (b.p - a.p) || (b.d > a.d ? 1 : -1) })
      zone.innerHTML = ''
      var p = document.createElement('p')
      p.className = 'meta'
      p.textContent = res.length + ' résultat(s) pour « ' + q + ' »'
      zone.appendChild(p)
      var ul = document.createElement('ul')
      ul.className = 'demo-liste'
      res.slice(0, 100).forEach(function (it) {
        var li = document.createElement('li')
        var a = document.createElement('a')
        a.href = it.u
        a.textContent = it.t
        li.appendChild(a)
        if (it.d) {
          var d = document.createElement('span')
          d.className = 'meta'
          d.textContent = ' — ' + new Date(it.d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })
          li.appendChild(d)
        }
        var i = norm(it.x).indexOf(mots[0])
        if (i >= 0) {
          var ex = document.createElement('p')
          ex.textContent = '…' + it.x.slice(Math.max(0, i - 60), i + 140) + '…'
          li.appendChild(ex)
        }
        ul.appendChild(li)
      })
      zone.appendChild(ul)
    })
    .catch(function () { zone.textContent = 'La recherche est indisponible.' })
})()
