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

  // A shared link like material-data-sheets.html#astm-a216-wcb opens that grade even if filtered
  var h = location.hash.slice(1);
  if (h && document.getElementById(h)) { search.value = ''; apply(); }
})();
