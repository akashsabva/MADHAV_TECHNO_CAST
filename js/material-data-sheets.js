/* Material data sheets – search, filter and print one sheet */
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

  list.addEventListener('click', function (e) {
    var b = e.target.closest('.mds-print');
    if (!b) return;
    var card = document.getElementById(b.getAttribute('data-print'));
    var oldTitle = document.title;
    document.title = card.querySelector('.mds-card__name').textContent + ' – Material Data Sheet – Madhav Techno Cast';
    var d = document.getElementById('mds-print-date');
    if (d) d.textContent = 'Issued: ' + new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
    document.body.classList.add('mds-printing');
    card.classList.add('is-printing');
    window.print();
    setTimeout(function () {
      document.body.classList.remove('mds-printing');
      card.classList.remove('is-printing');
      document.title = oldTitle;
    }, 500);
  });

  // A shared link like material-data-sheets.html#astm-a216-wcb opens that grade even if filtered
  var h = location.hash.slice(1);
  if (h && document.getElementById(h)) { search.value = ''; apply(); }
})();
