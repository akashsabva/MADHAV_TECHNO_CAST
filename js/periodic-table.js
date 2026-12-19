/* ============================================================
   PERIODIC TABLE – Madhav Techno Cast
   Element data: PubChem, U.S. National Library of Medicine
   (public domain). Melting/boiling points are converted from K.
   ============================================================ */
(function () {
  'use strict';

  var grid = document.getElementById('pt-grid');
  if (!grid) return;

  /* [0 z, 1 symbol, 2 name, 3 atomic mass, 4 electron configuration,
      5 electronegativity, 6 atomic radius (pm), 7 ionisation energy (eV),
      8 electron affinity (eV), 9 oxidation states, 10 standard state,
      11 melting point (K), 12 boiling point (K), 13 density (g/cm3),
      14 category, 15 year discovered] */
  var DATA = [[1,"H","Hydrogen","1.0080","1s1","2.2","120","13.598","0.754","+1, -1","Gas","13.81","20.28","0.00008988","nonmetal","1766"],[2,"He","Helium","4.00260","1s2","","140","24.587","","0","Gas","0.95","4.22","0.0001785","noble","1868"],[3,"Li","Lithium","7.0","[He]2s1","0.98","182","5.392","0.618","+1","Solid","453.65","1615","0.534","alkali","1817"],[4,"Be","Beryllium","9.012183","[He]2s2","1.57","153","9.323","","+2","Solid","1560","2744","1.85","alkaline","1798"],[5,"B","Boron","10.81","[He]2s2 2p1","2.04","192","8.298","0.277","+3","Solid","2348","4273","2.37","metalloid","1808"],[6,"C","Carbon","12.011","[He]2s2 2p2","2.55","170","11.260","1.263","+4, +2, -4","Solid","3823","4098","2.2670","nonmetal","Ancient"],[7,"N","Nitrogen","14.007","[He] 2s2 2p3","3.04","155","14.534","","+5, +4, +3, +2, +1, -1, -2, -3","Gas","63.15","77.36","0.0012506","nonmetal","1772"],[8,"O","Oxygen","15.999","[He]2s2 2p4","3.44","152","13.618","1.461","-2","Gas","54.36","90.2","0.001429","nonmetal","1774"],[9,"F","Fluorine","18.99840316","[He]2s2 2p5","3.98","135","17.423","3.339","-1","Gas","53.53","85.03","0.001696","halogen","1670"],[10,"Ne","Neon","20.180","[He]2s2 2p6","","154","21.565","","0","Gas","24.56","27.07","0.0008999","noble","1898"],[11,"Na","Sodium","22.9897693","[Ne]3s1","0.93","227","5.139","0.548","+1","Solid","370.95","1156","0.97","alkali","1807"],[12,"Mg","Magnesium","24.305","[Ne]3s2","1.31","173","7.646","","+2","Solid","923","1363","1.74","alkaline","1808"],[13,"Al","Aluminium","26.981538","[Ne]3s2 3p1","1.61","184","5.986","0.441","+3","Solid","933.437","2792","2.70","post","Ancient"],[14,"Si","Silicon","28.085","[Ne]3s2 3p2","1.9","210","8.152","1.385","+4, +2, -4","Solid","1687","3538","2.3296","metalloid","1854"],[15,"P","Phosphorus","30.97376200","[Ne]3s2 3p3","2.19","180","10.487","0.746","+5, +3, -3","Solid","317.3","553.65","1.82","nonmetal","1669"],[16,"S","Sulfur","32.07","[Ne]3s2 3p4","2.58","180","10.360","2.077","+6, +4, -2","Solid","388.36","717.75","2.067","nonmetal","Ancient"],[17,"Cl","Chlorine","35.45","[Ne]3s2 3p5","3.16","175","12.968","3.617","+7, +5, +1, -1","Gas","171.65","239.11","0.003214","halogen","1774"],[18,"Ar","Argon","39.9","[Ne]3s2 3p6","","188","15.760","","0","Gas","83.8","87.3","0.0017837","noble","1894"],[19,"K","Potassium","39.0983","[Ar]4s1","0.82","275","4.341","0.501","+1","Solid","336.53","1032","0.89","alkali","1807"],[20,"Ca","Calcium","40.08","[Ar]4s2","1","231","6.113","","+2","Solid","1115","1757","1.54","alkaline","Ancient"],[21,"Sc","Scandium","44.95591","[Ar]4s2 3d1","1.36","211","6.561","0.188","+3","Solid","1814","3109","2.99","transition","1879"],[22,"Ti","Titanium","47.867","[Ar]4s2 3d2","1.54","187","6.828","0.079","+4, +3, +2","Solid","1941","3560","4.5","transition","1791"],[23,"V","Vanadium","50.9415","[Ar]4s2 3d3","1.63","179","6.746","0.525","+5, +4, +3, +2","Solid","2183","3680","6.0","transition","1801"],[24,"Cr","Chromium","51.996","[Ar]3d5 4s1","1.66","189","6.767","0.666","+6, +3, +2","Solid","2180","2944","7.15","transition","1797"],[25,"Mn","Manganese","54.93804","[Ar]4s2 3d5","1.55","197","7.434","","+7, +4, +3, +2","Solid","1519","2334","7.3","transition","1774"],[26,"Fe","Iron","55.84","[Ar]4s2 3d6","1.83","194","7.902","0.163","+3, +2","Solid","1811","3134","7.874","transition","Ancient"],[27,"Co","Cobalt","58.93319","[Ar]4s2 3d7","1.88","192","7.881","0.661","+3, +2","Solid","1768","3200","8.86","transition","1735"],[28,"Ni","Nickel","58.693","[Ar]4s2 3d8","1.91","163","7.640","1.156","+3, +2","Solid","1728","3186","8.912","transition","1751"],[29,"Cu","Copper","63.55","[Ar]4s1 3d10","1.9","140","7.726","1.228","+2, +1","Solid","1357.77","2835","8.933","transition","Ancient"],[30,"Zn","Zinc","65.4","[Ar]4s2 3d10","1.65","139","9.394","","+2","Solid","692.68","1180","7.134","transition","1746"],[31,"Ga","Gallium","69.723","[Ar]4s2 3d10 4p1","1.81","187","5.999","0.3","+3","Solid","302.91","2477","5.91","post","1875"],[32,"Ge","Germanium","72.63","[Ar]4s2 3d10 4p2","2.01","211","7.900","1.35","+4, +2","Solid","1211.4","3106","5.323","metalloid","1886"],[33,"As","Arsenic","74.92159","[Ar]4s2 3d10 4p3","2.18","185","9.815","0.81","+5, +3, -3","Solid","1090","887","5.776","metalloid","Ancient"],[34,"Se","Selenium","78.97","[Ar]4s2 3d10 4p4","2.55","190","9.752","2.021","+6, +4, -2","Solid","493.65","958","4.809","nonmetal","1817"],[35,"Br","Bromine","79.90","[Ar]4s2 3d10 4p5","2.96","183","11.814","3.365","+5, +1, -1","Liquid","265.95","331.95","3.11","halogen","1826"],[36,"Kr","Krypton","83.80","[Ar]4s2 3d10 4p6","3","202","14.000","","0","Gas","115.79","119.93","0.003733","noble","1898"],[37,"Rb","Rubidium","85.468","[Kr]5s1","0.82","303","4.177","0.468","+1","Solid","312.46","961","1.53","alkali","1861"],[38,"Sr","Strontium","87.62","[Kr]5s2","0.95","249","5.695","","+2","Solid","1050","1655","2.64","alkaline","1790"],[39,"Y","Yttrium","88.90584","[Kr]5s2 4d1","1.22","219","6.217","0.307","+3","Solid","1795","3618","4.47","transition","1794"],[40,"Zr","Zirconium","91.22","[Kr]5s2 4d2","1.33","186","6.634","0.426","+4","Solid","2128","4682","6.52","transition","1789"],[41,"Nb","Niobium","92.90637","[Kr]5s1 4d4","1.6","207","6.759","0.893","+5, +3","Solid","2750","5017","8.57","transition","1801"],[42,"Mo","Molybdenum","95.95","[Kr]5s1 4d5","2.16","209","7.092","0.746","+6","Solid","2896","4912","10.2","transition","1778"],[43,"Tc","Technetium","96.90636","[Kr]5s2 4d5","1.9","209","7.28","0.55","+7, +6, +4","Solid","2430","4538","11","transition","1937"],[44,"Ru","Ruthenium","101.1","[Kr]5s1 4d7","2.2","207","7.361","1.05","+3","Solid","2607","4423","12.1","transition","1827"],[45,"Rh","Rhodium","102.9055","[Kr]5s1 4d8","2.28","195","7.459","1.137","+3","Solid","2237","3968","12.4","transition","1803"],[46,"Pd","Palladium","106.42","[Kr]4d10","2.2","202","8.337","0.557","+3, +2","Solid","1828.05","3236","12.0","transition","1803"],[47,"Ag","Silver","107.868","[Kr]5s1 4d10","1.93","172","7.576","1.302","+1","Solid","1234.93","2435","10.501","transition","Ancient"],[48,"Cd","Cadmium","112.41","[Kr]5s2 4d10","1.69","158","8.994","","+2","Solid","594.22","1040","8.69","transition","1817"],[49,"In","Indium","114.818","[Kr]5s2 4d10 5p1","1.78","193","5.786","0.3","+3","Solid","429.75","2345","7.31","post","1863"],[50,"Sn","Tin","118.71","[Kr]5s2 4d10 5p2","1.96","217","7.344","1.2","+4, +2","Solid","505.08","2875","7.287","post","Ancient"],[51,"Sb","Antimony","121.760","[Kr]5s2 4d10 5p3","2.05","206","8.64","1.07","+5, +3, -3","Solid","903.78","1860","6.685","metalloid","Ancient"],[52,"Te","Tellurium","127.6","[Kr]5s2 4d10 5p4","2.1","206","9.010","1.971","+6, +4, -2","Solid","722.66","1261","6.232","metalloid","1782"],[53,"I","Iodine","126.9045","[Kr]5s2 4d10 5p5","2.66","198","10.451","3.059","+7, +5, +1, -1","Solid","386.85","457.55","4.93","halogen","1811"],[54,"Xe","Xenon","131.29","[Kr]5s2 4d10 5p6","2.6","216","12.130","","0","Gas","161.36","165.03","0.005887","noble","1898"],[55,"Cs","Caesium","132.9054520","[Xe]6s1","0.79","343","3.894","0.472","+1","Solid","301.59","944","1.93","alkali","1860"],[56,"Ba","Barium","137.33","[Xe]6s2","0.89","268","5.212","","+2","Solid","1000","2170","3.62","alkaline","1808"],[57,"La","Lanthanum","138.9055","[Xe]6s2 5d1","1.1","240","5.577","0.5","+3","Solid","1191","3737","6.15","lanthanide","1839"],[58,"Ce","Cerium","140.116","[Xe]6s2 4f1 5d1","1.12","235","5.539","0.5","+4, +3","Solid","1071","3697","6.770","lanthanide","1803"],[59,"Pr","Praseodymium","140.90766","[Xe]6s2 4f3","1.13","239","5.464","","+3","Solid","1204","3793","6.77","lanthanide","1885"],[60,"Nd","Neodymium","144.24","[Xe]6s2 4f4","1.14","229","5.525","","+3","Solid","1294","3347","7.01","lanthanide","1885"],[61,"Pm","Promethium","144.91276","[Xe]6s2 4f5","","236","5.55","","+3","Solid","1315","3273","7.26","lanthanide","1945"],[62,"Sm","Samarium","150.4","[Xe]6s2 4f6","1.17","229","5.644","","+3, +2","Solid","1347","2067","7.52","lanthanide","1879"],[63,"Eu","Europium","151.964","[Xe]6s2 4f7","","233","5.670","","+3, +2","Solid","1095","1802","5.24","lanthanide","1901"],[64,"Gd","Gadolinium","157.25","[Xe]6s2 4f7 5d1","1.2","237","6.150","","+3","Solid","1586","3546","7.90","lanthanide","1880"],[65,"Tb","Terbium","158.92535","[Xe]6s2 4f9","","221","5.864","","+3","Solid","1629","3503","8.23","lanthanide","1843"],[66,"Dy","Dysprosium","162.500","[Xe]6s2 4f10","1.22","229","5.939","","+3","Solid","1685","2840","8.55","lanthanide","1886"],[67,"Ho","Holmium","164.93033","[Xe]6s2 4f11","1.23","216","6.022","","+3","Solid","1747","2973","8.80","lanthanide","1878"],[68,"Er","Erbium","167.26","[Xe]6s2 4f12","1.24","235","6.108","","+3","Solid","1802","3141","9.07","lanthanide","1843"],[69,"Tm","Thulium","168.93422","[Xe]6s2 4f13","1.25","227","6.184","","+3","Solid","1818","2223","9.32","lanthanide","1879"],[70,"Yb","Ytterbium","173.05","[Xe]6s2 4f14","","242","6.254","","+3, +2","Solid","1092","1469","6.90","lanthanide","1878"],[71,"Lu","Lutetium","174.9667","[Xe]6s2 4f14 5d1","1.27","221","5.426","","+3","Solid","1936","3675","9.84","lanthanide","1907"],[72,"Hf","Hafnium","178.49","[Xe]6s2 4f14 5d2","1.3","212","6.825","","+4","Solid","2506","4876","13.3","transition","1923"],[73,"Ta","Tantalum","180.9479","[Xe]6s2 4f14 5d3","1.5","217","7.89","0.322","+5","Solid","3290","5731","16.4","transition","1802"],[74,"W","Tungsten","183.84","[Xe]6s2 4f14 5d4","2.36","210","7.98","0.815","+6","Solid","3695","5828","19.3","transition","1783"],[75,"Re","Rhenium","186.207","[Xe]6s2 4f14 5d5","1.9","217","7.88","0.15","+7, +6, +4","Solid","3459","5869","20.8","transition","1925"],[76,"Os","Osmium","190.2","[Xe]6s2 4f14 5d6","2.2","216","8.7","1.1","+4, +3","Solid","3306","5285","22.57","transition","1803"],[77,"Ir","Iridium","192.22","[Xe]6s2 4f14 5d7","2.2","202","9.1","1.565","+4, +3","Solid","2719","4701","22.42","transition","1803"],[78,"Pt","Platinum","195.08","[Xe]6s1 4f14 5d9","2.28","209","9","2.128","+4, +2","Solid","2041.55","4098","21.46","transition","1735"],[79,"Au","Gold","196.96657","[Xe]6s1 4f14 5d10","2.54","166","9.226","2.309","+3, +1","Solid","1337.33","3129","19.282","transition","Ancient"],[80,"Hg","Mercury","200.59","[Xe]6s2 4f14 5d10","2","209","10.438","","+2, +1","Liquid","234.32","629.88","13.5336","transition","Ancient"],[81,"Tl","Thallium","204.383","[Xe]6s2 4f14 5d10 6p1","1.62","196","6.108","0.2","+3, +1","Solid","577","1746","11.8","post","1861"],[82,"Pb","Lead","207","[Xe]6s2 4f14 5d10 6p2","2.33","202","7.417","0.36","+4, +2","Solid","600.61","2022","11.342","post","Ancient"],[83,"Bi","Bismuth","208.98040","[Xe]6s2 4f14 5d10 6p3","2.02","207","7.289","0.946","+5, +3","Solid","544.55","1837","9.807","post","1753"],[84,"Po","Polonium","208.98243","[Xe]6s2 4f14 5d10 6p4","2","197","8.417","1.9","+4, +2","Solid","527","1235","9.32","metalloid","1898"],[85,"At","Astatine","209.98715","[Xe]6s2 4f14 5d10 6p5","2.2","202","9.5","2.8","7, 5, 3, 1, -1","Solid","575","","7","halogen","1940"],[86,"Rn","Radon","222.01758","[Xe]6s2 4f14 5d10 6p6","","220","10.745","","0","Gas","202","211.45","0.00973","noble","1900"],[87,"Fr","Francium","223.01973","[Rn]7s1","0.7","348","3.9","0.47","+1","Solid","300","","","alkali","1939"],[88,"Ra","Radium","226.02541","[Rn]7s2","0.9","283","5.279","","+2","Solid","973","1413","5","alkaline","1898"],[89,"Ac","Actinium","227.02775","[Rn]7s2 6d1","1.1","260","5.17","","+3","Solid","1324","3471","10.07","actinide","1899"],[90,"Th","Thorium","232.038","[Rn]7s2 6d2","1.3","237","6.08","","+4","Solid","2023","5061","11.72","actinide","1828"],[91,"Pa","Protactinium","231.03588","[Rn]7s2 5f2 6d1","1.5","243","5.89","","+5, +4","Solid","1845","","15.37","actinide","1913"],[92,"U","Uranium","238.0289","[Rn]7s2 5f3 6d1","1.38","240","6.194","","+6, +5, +4, +3","Solid","1408","4404","18.95","actinide","1789"],[93,"Np","Neptunium","237.048172","[Rn]7s2 5f4 6d1","1.36","221","6.266","","+6, +5, +4, +3","Solid","917","4175","20.25","actinide","1940"],[94,"Pu","Plutonium","244.06420","[Rn]7s2 5f6","1.28","243","6.06","","+6, +5, +4, +3","Solid","913","3501","19.84","actinide","1940"],[95,"Am","Americium","243.061380","[Rn]7s2 5f7","1.3","244","5.993","","+6, +5, +4, +3","Solid","1449","2284","13.69","actinide","1944"],[96,"Cm","Curium","247.07035","[Rn]7s2 5f7 6d1","1.3","245","6.02","","+3","Solid","1618","3400","13.51","actinide","1944"],[97,"Bk","Berkelium","247.07031","[Rn]7s2 5f9","1.3","244","6.23","","+4, +3","Solid","1323","","14","actinide","1949"],[98,"Cf","Californium","251.07959","[Rn]7s2 5f10","1.3","245","6.30","","+3","Solid","1173","","","actinide","1950"],[99,"Es","Einsteinium","252.0830","[Rn]7s2 5f11","1.3","245","6.42","","+3","Solid","1133","","","actinide","1952"],[100,"Fm","Fermium","257.09511","[Rn] 5f12 7s2","1.3","","6.50","","+3","Solid","1800","","","actinide","1952"],[101,"Md","Mendelevium","258.09843","[Rn]7s2 5f13","1.3","","6.58","","+3, +2","Solid","1100","","","actinide","1955"],[102,"No","Nobelium","259.10100","[Rn]7s2 5f14","1.3","","6.65","","+3, +2","Solid","1100","","","actinide","1957"],[103,"Lr","Lawrencium","266.120","[Rn]7s2 5f14 6d1","1.3","","","","+3","Solid","1900","","","actinide","1961"],[104,"Rf","Rutherfordium","267.122","[Rn]7s2 5f14 6d2","","","","","+4","Solid","","","","transition","1964"],[105,"Db","Dubnium","268.126","[Rn]7s2 5f14 6d3","","","","","5, 4, 3","Solid","","","","transition","1967"],[106,"Sg","Seaborgium","269.128","[Rn]7s2 5f14 6d4","","","","","6, 5, 4, 3, 0","Solid","","","","transition","1974"],[107,"Bh","Bohrium","270.133","[Rn]7s2 5f14 6d5","","","","","7, 5, 4, 3","Solid","","","","transition","1976"],[108,"Hs","Hassium","269.1336","[Rn]7s2 5f14 6d6","","","","","8, 6, 5, 4, 3, 2","Solid","","","","transition","1984"],[109,"Mt","Meitnerium","277.154","[Rn]7s2 5f14 6d7 (calculated)","","","","","9, 8, 6, 4, 3, 1","Solid","","","","transition","1982"],[110,"Ds","Darmstadtium","282.166","[Rn]7s2 5f14 6d8 (predicted)","","","","","8, 6, 4, 2, 0","Expected to be a Solid","","","","transition","1994"],[111,"Rg","Roentgenium","282.169","[Rn]7s2 5f14 6d9 (predicted)","","","","","5, 3, 1, -1","Expected to be a Solid","","","","transition","1994"],[112,"Cn","Copernicium","286.179","[Rn]7s2 5f14 6d10 (predicted)","","","","","2, 1, 0","Expected to be a Solid","","","","transition","1996"],[113,"Nh","Nihonium","286.182","[Rn]5f14 6d10 7s2 7p1 (predicted)","","","","","","Expected to be a Solid","","","","post","2004"],[114,"Fl","Flerovium","290.192","[Rn]7s2 7p2 5f14 6d10 (predicted)","","","","","6, 4,2, 1, 0","Expected to be a Solid","","","","post","1998"],[115,"Mc","Moscovium","290.196","[Rn]7s2 7p3 5f14 6d10 (predicted)","","","","","3, 1","Expected to be a Solid","","","","post","2003"],[116,"Lv","Livermorium","293.205","[Rn]7s2 7p4 5f14 6d10 (predicted)","","","","","+4, +2, -2","Expected to be a Solid","","","","post","2000"],[117,"Ts","Tennessine","294.211","[Rn]7s2 7p5 5f14 6d10 (predicted)","","","","","+5, +3, +1, -1","Expected to be a Solid","","","","halogen","2010"],[118,"Og","Oganesson","295.216","[Rn]7s2 7p6 5f14 6d10 (predicted)","","","","","+6, +4, +2, +1, 0, -1","Expected to be a Gas","","","","noble","2006"]];
  var CATS = {"alkali":"Alkali metal","alkaline":"Alkaline earth metal","transition":"Transition metal","post":"Post-transition metal","metalloid":"Metalloid","nonmetal":"Nonmetal","halogen":"Halogen","noble":"Noble gas","lanthanide":"Lanthanide","actinide":"Actinide"};

  var byZ = {};
  DATA.forEach(function (d) { byZ[d[0]] = d; });

  /* Casting elements: role tags and text come from the static
     "Key Elements in Steel & Iron Castings" cards on the page. */
  var CAST = {};
  Array.prototype.forEach.call(document.querySelectorAll('.pt-cast-card'), function (card) {
    CAST[card.id.replace('el-', '')] = {
      tags: card.querySelector('.pt-cast-tags').innerHTML,
      text: card.querySelector('.pt-cast-text').textContent
    };
  });

  /* ── Formatting ─────────────────────────────────────────── */
  var DASH = '–';
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function group(s) {           // "1811" -> "1,811", "-259.3" -> "−259.3"
    var p = String(s).split('.');
    p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return p.join('.').replace(/^-/, '−');
  }
  function mass(v) { return v.replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, ''); }
  function unit(v, u) { return v === '' ? DASH : group(v.indexOf('.') >= 0 ? mass(v) : v) + u; }
  function celsius(k) {         // keep the precision of the source value
    var c = parseFloat(k) - 273.15;
    return k.indexOf('.') >= 0 ? (Math.round(c * 10) / 10).toFixed(1) : String(Math.round(c));
  }
  function temp(k) { return k === '' ? DASH : group(celsius(k)) + ' °C'; }
  function tempFull(k) {
    return k === '' ? DASH : group(celsius(k)) + ' °C <span class="pt-muted">(' + group(k) + ' K)</span>';
  }
  function eneg(v) { return v === '' ? DASH : parseFloat(v).toFixed(2); }
  function state(v) {
    var m = /^Expected to be a (\w+)$/.exec(v);
    return m ? m[1] + ' <span class="pt-muted">(expected)</span>' : (v ? esc(v) : DASH);
  }
  function ox(v) { return v === '' ? DASH : esc(v).replace(/-/g, '−'); }
  function year(v) { return v === 'Ancient' ? 'Ancient times' : (v ? esc(v) : DASH); }
  function config(v) {
    if (!v) return DASH;
    var note = '', m = /\s*\((predicted|calculated)\)$/.exec(v);
    if (m) { note = ' <span class="pt-muted">(' + m[1] + ')</span>'; v = v.slice(0, m.index); }
    return esc(v.replace(/\]\s+/, ']')).replace(/([spdf])(\d+)/g, '$1<sup>$2</sup>') + note;
  }
  function prop(label, value, wide, title) {
    return '<div' + (wide ? ' class="is-wide"' : '') + '><dt>' + label + '</dt><dd' +
      (title ? ' title="' + esc(title) + '"' : '') + '>' + value + '</dd></div>';
  }
  function tile(d, tag, extra) {
    return '<' + tag + ' class="pt-tile pt-c-' + d[14] + '"' + (extra || '') + '><span class="pt-z">' + d[0] +
      '</span><span class="pt-sym">' + esc(d[1]) + '</span></' + tag + '>';
  }

  /* ── Info panel ─────────────────────────────────────────── */
  function infoHTML(d, full) {
    var cast = CAST[d[1]];
    var h = '<div class="pt-info__head">' + tile(d, 'div') +
      '<div class="pt-info__title"><p class="pt-info__name">' + esc(d[2]) + '</p>' +
      '<p class="pt-info__sub">' + esc(CATS[d[14]]) + (full ? '' : ' · ' + config(d[4])) + '</p></div>' +
      (cast ? '<a class="pt-info__more" href="#el-' + d[1] + '">Role in castings <i class="ph ph-arrow-down"></i></a>' : '') +
      '</div>';
    if (full) {
      h += '<dl class="pt-props">' +
        prop('Atomic mass', mass(d[3]) + ' u') + prop('Density', unit(d[13], ' g/cm³')) +
        prop('Melting point', tempFull(d[11])) + prop('Boiling point', tempFull(d[12])) +
        prop('Electronegativity', eneg(d[5])) + prop('Standard state', state(d[10])) +
        prop('Electron configuration', config(d[4]), true) + prop('Oxidation states', ox(d[9]), true) +
        '</dl>';
      if (cast) h += '<div class="pt-info__cast"><div class="pt-cast-tags">' + cast.tags + '</div><p>' + esc(cast.text) + '</p></div>';
    } else {
      h += '<dl class="pt-props">' +
        prop('Atomic mass', mass(d[3]) + ' u') + prop('Melting point', temp(d[11]), false, d[11] && group(d[11]) + ' K') +
        prop('Boiling point', temp(d[12]), false, d[12] && group(d[12]) + ' K') + prop('Density', unit(d[13], ' g/cm³')) +
        prop('Electronegativity', eneg(d[5])) + prop('Standard state', state(d[10])) +
        prop('Oxidation states', ox(d[9]), true) +
        '</dl>';
      h += cast
        ? '<p class="pt-info__cast">' + cast.tags + ' ' + esc(cast.text) + '</p>'
        : '<p class="pt-info__hint">Elements marked with a dot are key elements in steel and iron castings.</p>';
    }
    return h;
  }

  /* ── Table view ─────────────────────────────────────────── */
  var cells = Array.prototype.slice.call(grid.querySelectorAll('.pt-el'));
  var placeholders = Array.prototype.slice.call(grid.querySelectorAll('.pt-ph'));
  var infoGrid = document.getElementById('pt-info');
  var infoMob = document.getElementById('pt-info-m');
  var scroller = grid.parentNode;
  var cellByZ = {}, at = {};

  function posOf(z) {           // same layout as the static grid
    if (z === 1) return [1, 1];
    if (z === 2) return [1, 18];
    if (z <= 10) return [2, z <= 4 ? z - 2 : z + 8];
    if (z <= 18) return [3, z <= 12 ? z - 10 : z];
    if (z <= 36) return [4, z - 18];
    if (z <= 54) return [5, z - 36];
    if (z <= 56) return [6, z - 54];
    if (z <= 71) return [9, z - 54];
    if (z <= 86) return [6, z - 68];
    if (z <= 88) return [7, z - 86];
    if (z <= 103) return [10, z - 86];
    return [7, z - 100];
  }

  cells.forEach(function (b) {
    var z = +b.getAttribute('data-z'), p = posOf(z);
    cellByZ[z] = b;
    at[p[0] + ',' + p[1]] = b;
    b.tabIndex = -1;
  });

  var current = null;
  function select(z) {
    var d = byZ[z];
    if (!d) return;
    if (current) {
      current.classList.remove('is-selected');
      current.setAttribute('aria-pressed', 'false');
      current.tabIndex = -1;
    }
    current = cellByZ[z];
    current.classList.add('is-selected');
    current.setAttribute('aria-pressed', 'true');
    current.tabIndex = 0;
    infoGrid.innerHTML = infoHTML(d, false);
    infoMob.innerHTML = infoHTML(d, true);
  }

  function isWide() { return getComputedStyle(infoGrid).display !== 'none'; }

  grid.addEventListener('click', function (e) {
    var b = e.target.closest('.pt-el');
    if (!b) return;
    select(+b.getAttribute('data-z'));
    // small screens: the details sit under the table – bring them into view
    if (!isWide() && infoMob.getBoundingClientRect().top > window.innerHeight - 160) {
      infoMob.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  });

  grid.addEventListener('keydown', function (e) {
    var b = e.target.closest('.pt-el');
    if (!b) return;
    var p = posOf(+b.getAttribute('data-z')), r = p[0], c = p[1], t = null, i;
    switch (e.key) {
      case 'ArrowRight': for (i = c + 1; i <= 18 && !t; i++) t = at[r + ',' + i]; break;
      case 'ArrowLeft':  for (i = c - 1; i >= 1 && !t; i--) t = at[r + ',' + i]; break;
      case 'ArrowDown':  for (i = r + 1; i <= 10 && !t; i++) t = at[i + ',' + c]; break;
      case 'ArrowUp':    for (i = r - 1; i >= 1 && !t; i--) t = at[i + ',' + c]; break;
      case 'Home':       for (i = 1; i <= 18 && !t; i++) t = at[r + ',' + i]; break;
      case 'End':        for (i = 18; i >= 1 && !t; i--) t = at[r + ',' + i]; break;
      default: return;
    }
    e.preventDefault();
    if (t) { select(+t.getAttribute('data-z')); t.focus(); }
  });

  /* Highlight a category or the casting elements */
  var chips = Array.prototype.slice.call(document.querySelectorAll('.pt-toolbar .pt-chip'));
  var filter = '';
  function setFilter(f) {
    filter = filter === f ? '' : f;
    chips.forEach(function (c) { c.setAttribute('aria-pressed', String(c.getAttribute('data-filter') === filter)); });
    grid.classList.toggle('is-filtering', !!filter);
    cells.forEach(function (b) {
      var d = byZ[b.getAttribute('data-z')];
      b.classList.toggle('is-match', filter === 'cast' ? !!CAST[d[1]] : d[14] === filter);
    });
    placeholders.forEach(function (p) {
      p.classList.toggle('is-match', p.classList.contains('pt-c-' + filter));
    });
  }
  chips.forEach(function (c) {
    c.addEventListener('click', function () { setFilter(c.getAttribute('data-filter')); });
  });

  /* ── List view ──────────────────────────────────────────── */
  var search = document.getElementById('pt-search');
  var catSel = document.getElementById('pt-cat');
  var sortSel = document.getElementById('pt-sort');
  var dirBtn = document.getElementById('pt-dir');
  var countEl = document.getElementById('pt-count');
  var cardsEl = document.getElementById('pt-cards');
  var dir = 1;

  function n(v) { return v === '' ? null : parseFloat(v); }
  var SORT = {
    z: function (d) { return d[0]; },
    name: function (d) { return d[2]; },
    mass: function (d) { return n(d[3]); },
    en: function (d) { return n(d[5]); },
    mp: function (d) { return n(d[11]); },
    bp: function (d) { return n(d[12]); },
    d: function (d) { return n(d[13]); },
    y: function (d) { return d[15] === 'Ancient' ? -Infinity : n(d[15]); }
  };

  function cardHTML(d) {
    var cast = CAST[d[1]];
    return '<article class="pt-card' + (cast ? ' is-cast' : '') + '">' +
      '<div class="pt-card__head">' +
      tile(d, 'button', ' type="button" data-goto="' + d[0] + '" aria-label="Show ' + esc(d[2]) + ' in the table"') +
      '<div><p class="pt-card__name">' + esc(d[2]) + '</p><p class="pt-card__cat">' + esc(CATS[d[14]]) + '</p></div></div>' +
      '<dl class="pt-props">' +
      prop('Atomic mass', mass(d[3]) + ' u') + prop('Electronegativity', eneg(d[5])) +
      prop('Electron configuration', config(d[4]), true) +
      prop('Atomic radius', unit(d[6], ' pm')) + prop('Ionisation energy', unit(d[7], ' eV')) +
      prop('Electron affinity', unit(d[8], ' eV')) + prop('Standard state', state(d[10])) +
      prop('Oxidation states', ox(d[9]), true) +
      prop('Melting point', tempFull(d[11])) + prop('Boiling point', tempFull(d[12])) +
      prop('Density', unit(d[13], ' g/cm³')) + prop('Discovered', year(d[15])) +
      '</dl>' +
      (cast ? '<div class="pt-card__cast"><div class="pt-cast-tags">' + cast.tags + '</div><p>' + esc(cast.text) + '</p></div>' : '') +
      '</article>';
  }

  function renderList() {
    var q = search.value.trim().toLowerCase(), cat = catSel.value, get = SORT[sortSel.value] || SORT.z;
    var list = DATA.filter(function (d) {
      if (cat === 'cast' ? !CAST[d[1]] : (cat && d[14] !== cat)) return false;
      return !q || d[2].toLowerCase().indexOf(q) >= 0 || d[1].toLowerCase().indexOf(q) === 0 || String(d[0]) === q;
    });
    list.sort(function (a, b) {
      var va = get(a), vb = get(b);
      if (va === null || vb === null) return va === vb ? a[0] - b[0] : (va === null ? 1 : -1);
      var c = typeof va === 'string' ? va.localeCompare(vb) : va - vb;
      return c ? dir * c : a[0] - b[0];
    });
    cardsEl.innerHTML = list.length
      ? list.map(cardHTML).join('')
      : '<p class="pt-empty">No element matches your search.</p>';
    countEl.textContent = list.length + (list.length === 1 ? ' element' : ' elements');
  }

  search.addEventListener('input', renderList);
  catSel.addEventListener('change', renderList);
  sortSel.addEventListener('change', renderList);
  dirBtn.addEventListener('click', function () {
    dir = -dir;
    dirBtn.textContent = dir === 1 ? '↑ Ascending' : '↓ Descending';
    dirBtn.setAttribute('aria-label', 'Sort direction: ' + (dir === 1 ? 'ascending' : 'descending'));
    renderList();
  });

  /* ── Tabs ───────────────────────────────────────────────── */
  var tabs = [document.getElementById('pt-tab-table'), document.getElementById('pt-tab-list')];
  var panels = [document.getElementById('pt-panel-table'), document.getElementById('pt-panel-list')];
  var listReady = false;
  function showTab(i, focus) {
    tabs.forEach(function (t, j) {
      var on = i === j;
      t.classList.toggle('is-active', on);
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      panels[j].hidden = !on;
    });
    if (i === 1 && !listReady) { renderList(); listReady = true; }
    if (focus) tabs[i].focus();
  }
  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { showTab(i); });
    t.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); showTab(1 - i, true); }
    });
  });

  /* Element tiles in the list and in "Key Elements" open the table */
  document.addEventListener('click', function (e) {
    var g = e.target.closest('[data-goto]');
    if (!g) return;
    var z = +g.getAttribute('data-goto');
    showTab(0);
    select(z);
    if (isWide()) {
      panels[0].scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {          // centre the cell in the scrolling table and show the details under it
      scroller.scrollLeft = current.offsetLeft - (scroller.clientWidth - current.offsetWidth) / 2;
      infoMob.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
    current.focus({ preventScroll: true });
  });

  /* Show the swipe hint only when the table is wider than the screen */
  function checkScroll() {
    panels[0].classList.toggle('can-scroll', scroller.scrollWidth > scroller.clientWidth + 2);
  }
  window.addEventListener('resize', checkScroll);
  checkScroll();

  select(26);   // start with iron
})();
