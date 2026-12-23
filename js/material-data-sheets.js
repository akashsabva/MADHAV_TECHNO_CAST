/* Material data sheets – search and filter the grade list */
(function () {
  'use strict';
  var list = document.getElementById('mds-list');
  if (!list) return;
  var cards = Array.prototype.slice.call(list.querySelectorAll('.mds-card'));
  var groups = Array.prototype.slice.call(list.querySelectorAll('.mds-group'));
  var chips = Array.prototype.slice.call(document.querySelectorAll('.mds-chips .pt-chip'));
  var search = document.getElementById('mds-search');
  var count = document.getElementById('mds-count');
  var empty = document.getElementById('mds-empty');
  var fam = '';

  function norm(s) { return s.toLowerCase().replace(/[\s\-\/().]+/g, ''); }

  function apply() {
    var q = norm(search.value), shown = 0, seen = {};
    cards.forEach(function (c) {
      var ok = (!fam || c.getAttribute('data-fam') === fam) && (!q || norm(c.getAttribute('data-search')).indexOf(q) >= 0);
      c.hidden = !ok;
      if (ok) { shown++; seen[c.getAttribute('data-fam')] = true; }
    });
    groups.forEach(function (g) { g.hidden = !seen[g.getAttribute('data-group')]; });
    count.textContent = shown + (shown === 1 ? ' grade' : ' grades');
    empty.hidden = shown > 0;
  }

  chips.forEach(function (c) {
    c.addEventListener('click', function () {
      fam = c.getAttribute('data-fam');
      chips.forEach(function (x) { x.setAttribute('aria-pressed', String(x === c)); });
      apply();
    });
  });
  search.addEventListener('input', apply);

  // Mobile: a button in each card shows or hides its tables (CSS hides them only on small screens)
  list.classList.add('mds-js');
  function setOpen(card, open) {
    card.classList.toggle('is-open', open);
    var btn = card.querySelector('.mds-toggle');
    btn.setAttribute('aria-expanded', String(open));
    btn.querySelector('span').textContent = open ? 'Hide details' : 'Show composition & properties';
  }
  cards.forEach(function (c) {
    var body = c.querySelector('.mds-card__body');
    if (!body) return;
    body.id = c.id + '-body';
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'mds-toggle';
    btn.setAttribute('aria-controls', body.id);
    btn.innerHTML = '<span></span> <i class="ph ph-caret-down" aria-hidden="true"></i>';
    body.parentNode.insertBefore(btn, body.nextSibling);
    btn.addEventListener('click', function () { setOpen(c, !c.classList.contains('is-open')); });
    setOpen(c, false);
  });

  // A shared link like material-data-sheets.html#astm-a216-wcb opens that grade even if filtered
  var h = location.hash.slice(1);
  if (h && document.getElementById(h)) {
    search.value = ''; apply();
    var t = document.getElementById(h);
    if (t.classList.contains('mds-card')) setOpen(t, true);
  }
})();
