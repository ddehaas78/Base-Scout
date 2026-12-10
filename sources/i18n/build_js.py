import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ui import UI
G=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'game.json')))
for k,v in UI.items(): assert len(v)==2, k
js = r'''// ---------- interface language ----------
// Every English text on the page (and in the tooltips) is swapped for the chosen language as it appears: the code
// keeps writing English, and this layer translates text nodes and title / placeholder / aria-label attributes.
// Game names (biomes, enchantments, items) come from the game's own language files; the rest is the site's text.
const LANGS = [['en', 'English'], ['fr', 'Français'], ['es', 'Español']];
const LI = { fr: 0, es: 1 };
// the chosen language's texts and game names (lowercase English name -> official name) come from lang/<code>.js, one
// small file per language made by this script: the page loads the saved one before this runs (I18N_PACKS), others
// the first time they are picked
let I18N_UI = {}, I18N_GAME = {};
const W = (...a) => a;   // [fr, es]
const WORDS = {
  here: W("ici", "aquí"),
  latest: W("le plus récent", "la más reciente"),
  near: W("près de", "cerca de"),
  at: W("à", "en"),
  spawn: W("spawn", "aparición"),
  want: W("voulu", "quiero"),
  oneIn: W("1 sur", "1 de cada"),
  structs: W("structure(s)", "estructura(s)"),
  bspots: W("repère(s) de biome", "punto(s) de bioma"),
  unique: W("(3 à 5 donnent une seule réponse)", "(3–5 dan una sola respuesta)"),
  ready: W("prêt, environ", "listo, unos"),
  loose: W("trop large(s)", "demasiado amplia(s)"),
  tapRemove: W("touche pour retirer", "toca para quitar"),
  placed: W("placé, glisse pour déplacer", "colocado, arrastra para mover"),
  long: W("longue", "larga"),
  showMore: W("Afficher {n} de plus", "Mostrar {n} más"),
  ring: W("Cercle {n} : blocs de large", "Anillo {n}: bloques de ancho"),
  fromZero: W("à {n} de 0, 0", "a {n} de 0, 0"),
  shorter: W("Plus court de {n} blocs", "Más corto en {n} bloques"),
  patch: W("Taille minimale de la zone de {b}", "Tamaño mínimo de la zona de {b}"),
  searched: W("Recherche faite jusqu'à {n} blocs d'ici.", "Buscado hasta {n} bloques de distancia."),
  notInLeft: W("pas dans {v}, exclu de la recherche", "no está en {v}, fuera de la búsqueda"),
  notInLeft2: W("Pas dans {v} : exclu de la recherche", "No está en {v}: fuera de la búsqueda"),
  noneExist: W("Rien de tout ça n'existe en {v}. Choisis une version plus récente.", "Nada de esto existe en {v}. Elige una versión más nueva."),
  leftOut: W("Exclus, pas dans {v} : {l}", "Fuera, no están en {v}: {l}"),
  problem: W("La recherche a rencontré un problème : {m}", "La búsqueda tuvo un problema: {m}"),
  closest: W("Les plus proches de {p} d'abord.", "Los más cercanos a {p} primero."),
  nowSeed: W("{s} est maintenant ton seed. Cherche dedans avec « Ce seed », ou regarde-le dans Carte du seed.", "{s} es ahora tu semilla. Búscala en «Esta semilla» o mírala en Mapa de la semilla."),
  sseedsFit: W("{n} seeds de structure correspondent à ces structures. Ajoute d'autres structures (dans d'autres régions) pour en réduire le nombre, puis relance le crack.", "{n} semillas de estructura encajan con estas estructuras. Añade más estructuras (en otras regiones) para que encajen menos y vuelve a descifrar."),
  seedsFit: W("{n} seeds correspondent. Ajoute des repères de biome (lus avec F3 en jeu) pour arriver à un seul.", "{n} semillas encajan. Añade puntos de bioma (leídos con F3 en el juego) para quedarte con una."),
  bits: W("Seulement environ {n} bits sur 48 : beaucoup de seeds de structure peuvent correspondre, et la dernière étape pourrait s'arrêter et en demander plus. Lancer le crack quand même ?", "Solo unos {n} de 48 bits: pueden encajar muchas semillas de estructura y el último paso podría pararse y pedir más. ¿Descifrar igualmente?"),
  cantRead: W("Impossible de lire {f}. Il a peut-être été déplacé ou renommé.", "No se pudo leer {f}. Puede que se haya movido o renombrado."),
  cantWrite: W("Impossible d'écrire dans {f}.", "No se pudo escribir en {f}."),
  using: W("Utilise {f}", "Usando {f}"),
  added: W("{n} seed(s) ajouté(s) depuis ce navigateur", "{n} semilla(s) añadida(s) desde este navegador"),
  readSave: W("Lecture et enregistrement dans {f}", "Leyendo y guardando en {f}"),
  needsOk: W("{f} a besoin de ton accord pour être rouvert.", "{f} necesita tu permiso para volver a abrirse."),
  inRings: W("+ {n} dans les cercles", "+ {n} en anillos"),
  Deleted: W("{x} supprimé", "{x} borrada"),
  Loaded: W("{x} chargé", "{x} cargada"),
  Saved: W("{x} enregistré", "{x} guardada"),
  savedTo: W("{x} enregistré dans {f}", "{x} guardada en {f}"),
  imported: W("{n} seed(s) importé(s)", "{n} semilla(s) importada(s)"),
  copied: W("Copié : {x}", "Copiado: {x}"),
  notNext: W("Pas dans les {n} prochains tirages.", "No está en las próximas {n} tiradas."),
  bookSlot: W("+ un livre, emplacement {n}", "+ un libro, casilla {n}"),
  cheapest: W("Le moins cher des 300 prochains : tirage {n} à", "El más barato de las próximas 300: tirada {n} a"),
  foundYou: W("Trouvé : tes tirages étaient les n° {a} à {b}. Le prochain est le tirage {c}.", "Te encontré: tus tiradas eran de la {a} a la {b}. La siguiente es la tirada {c}."),
  byPrice: W("(choisi grâce aux prix)", "(elegido por los precios)"),
  noMatchFirst: W("Aucune correspondance dans les {n} premiers tirages.", "Ninguna coincidencia en las primeras {n} tiradas."),
  stepOf: W("{n} sur 3", "{n} de 3"),
  exitGw: W("Sortie de la passerelle {n}", "Salida del nexo {n}"),
  gwOpen: W("S'ouvre après la mort n° {n} du dragon{f}. Lance une perle de l'Ender dedans pour aller en {p}.", "Se abre tras la muerte n.º {n} del dragón{f}. Lanza una perla de ender dentro para ir a {p}."),
  gwFirst: W(" (la première)", " (la primera)"),
  gwWhere: W("Là où la passerelle {n} te dépose, sur les îles extérieures. Elle se trouve en {p} sur l'île principale.", "Donde te deja el nexo {n}, en las islas exteriores. Está en {p} en la isla principal."),
  atLeast: W("Au moins {n} blocs de large", "Al menos {n} bloques de ancho"),
  wide: W("{n}+ de large", "{n}+ de ancho"),
  placesMatch: W("{n} endroits correspondent.", "{n} sitios coinciden."),
};
let uiLang = 'en';
try { uiLang = localStorage.getItem('basescout.lang') || ''; } catch {}
if (!LANGS.some(l => l[0] === uiLang)) { const n = (navigator.language || 'en').slice(0, 2); uiLang = LANGS.some(l => l[0] === n) ? n : 'en'; }
const keepCase = (src, t) => src === src.toLowerCase() && uiLang !== 'de' ? t.toLowerCase().replace(/\b(end|endu|nether|netheru|ender)\b/g, x => x[0].toUpperCase() + x.slice(1)) : t;   // "end highlands" → "hautes terres de l'End"
// translations are looked up again and again (tables redraw): remember them for the current language
const TR_CACHE = new Map();
function tr(s) {
  if (uiLang === 'en' || !s) return s;
  let t = TR_CACHE.get(s);
  if (t === undefined) { if (TR_CACHE.size > 6000) TR_CACHE.clear(); TR_CACHE.set(s, t = trRaw(s)); }
  return t;
}
function trRaw(s) {
  const i = LI[uiLang], u = I18N_UI[s];
  if (u) return u;
  const g = I18N_GAME[s.toLowerCase()];
  if (g) return keepCase(s, g);
  let m;
  const w = k => WORDS[k][i];
  if ((m = s.match(/^([\d,.]+) across$/))) return `${m[1]} ${I18N_UI.across}`;
  if ((m = s.match(/^([\d,.]+) here$/))) return `${m[1]} ${w('here')}`;
  if ((m = s.match(/^Roll (\d+)( \(the latest\))?$/))) return `${I18N_UI.Roll} ${m[1]}${m[2] ? ` (${w('latest')})` : ''}`;
  if ((m = s.match(/^roll (\d+)$/))) return `${I18N_UI.Roll.toLowerCase()} ${m[1]}`;
  if ((m = s.match(/^Roll (\d+): (.+),$/))) return `${I18N_UI.Roll} ${m[1]}${uiLang === 'fr' ? ' :' : ':'} ${tr(m[2])},`;
  if ((m = s.match(/^Show ([\d,]+) more$/))) return w('showMore').replace('{n}', m[1]);
  if ((m = s.match(/^Shorter by ([\d,]+) blocks$/))) return w('shorter').replace('{n}', m[1]);
  if ((m = s.match(/^Ring (\d): blocks across$/))) return w('ring').replace('{n}', m[1]);
  if ((m = s.match(/^(.+): tap to remove$/))) return `${tr(m[1])}${uiLang === 'fr' ? ' :' : ':'} ${w('tapRemove')}`;
  if ((m = s.match(/^(.+) \(placed, drag to move\)$/))) return `${tr(m[1])} (${w('placed')})`;
  if ((m = s.match(/^How big the (.+) patch has to be$/))) return w('patch').replace('{b}', tr(m[1]));
  if ((m = s.match(/^(.+) · ([\d,.]+) from 0, 0$/))) return `${tr(m[1])} · ${w('fromZero').replace('{n}', m[2])}`;
  if ((m = s.match(/^(near|at|spawn) (-?[\d,]+, -?[\d,]+) · (.+)$/))) return `${w(m[1])} ${m[2]} · ${tr(m[3])}`;
  if ((m = s.match(/^([\d,.]+) · want ≤ ([\d,.]+)$/))) return `${m[1]} · ${w('want')} ≤ ${m[2]}`;
  if ((m = s.match(/^· 1 in (.+)$/))) return `· ${w('oneIn')} ${m[1]}`;
  if ((m = s.match(/^(Overworld|Nether) (-?\d+ ~ -?\d+)$/))) return `${tr(m[1])} ${m[2]}`;
  if ((m = s.match(/^(\d+) structures? · (\d+) biome spots?( \(3–5 make the answer unique\))?( · ready, about (.+))?$/)))
    return `${m[1]} ${w('structs')} · ${m[2]} ${w('bspots')}${m[3] ? ' ' + w('unique') : ''}${m[4] ? ` · ${w('ready')} ${m[5]}` : ''}`;
  if ((m = s.match(/^(\d+) structures? (?:is|are) too loose$/))) return `${m[1]} ${w('structs')} ${w('loose')}`;
  if ((m = s.match(/^(.+) ([IVX]+)$/)) && I18N_GAME[m[1].toLowerCase()]) return `${tr(m[1])} ${m[2]}`;
  if ((m = s.match(/^(.+) \(long\)$/)) && I18N_GAME[m[1].toLowerCase()]) return `${tr(m[1])} (${w('long')})`;
  if ((m = s.match(/^Searched up to ([\d,]+) blocks away\.$/))) return w('searched').replace('{n}', m[1]);
  if ((m = s.match(/^(.+?) \((.+)\)$/)) && I18N_GAME[m[1].toLowerCase()]) return `${tr(m[1])} (${tr(m[2])})`;   // a game name and what tells it apart: "Enchanted Book (Mending)"
  const col = uiLang === 'fr' ? ' :' : ':', fill = (k, o) => Object.entries(o).reduce((t, [a, b]) => t.split('{' + a + '}').join(b), w(k));
  if ((m = s.match(/^(.+) \(not in ([\d.]+), left out of the search\)$/))) return `${tr(m[1])} (${fill('notInLeft', { v: m[2] })})`;
  if ((m = s.match(/^Not in ([\d.]+): left out of the search$/))) return fill('notInLeft2', { v: m[1] });
  if ((m = s.match(/^None of these exist in ([\d.]+)\. Pick a newer version\.$/))) return fill('noneExist', { v: m[1] });
  if ((m = s.match(/^Left out, not in ([\d.]+): (.+)$/))) return fill('leftOut', { v: m[1], l: m[2].split(', ').map(tr).join(', ') });
  if ((m = s.match(/^(?:Seed search|Search) hit a problem: ([\s\S]*)$/))) return fill('problem', { m: m[1] });
  if ((m = s.match(/^Closest to (-?[\d,]+, -?[\d,]+) first\.$/))) return fill('closest', { p: m[1] });
  if ((m = s.match(/^(.+) is now your seed\. Search it in "This seed", or look at it in Seed map\.$/))) return fill('nowSeed', { s: m[1] });
  if ((m = s.match(/^([\d,]+) structure seeds fit these structures\. Add more structures \(in other regions\) so fewer fit, then crack again\.$/))) return fill('sseedsFit', { n: m[1] });
  if ((m = s.match(/^([\d,]+) seeds fit\. Add biome spots \(read with F3 in game\) to narrow it down to one\.$/))) return fill('seedsFit', { n: m[1] });
  if ((m = s.match(/^Only about (\d+) of 48 bits: many structure seeds may fit, and the last step could stop and ask for more\. Crack anyway\?$/))) return fill('bits', { n: m[1] });
  if ((m = s.match(/^Couldn't read (.+)\. It may have been moved or renamed\.$/))) return fill('cantRead', { f: m[1] });
  if ((m = s.match(/^Couldn't write to (.+)\.$/))) return fill('cantWrite', { f: m[1] });
  if ((m = s.match(/^Using (.+?)(?: · added ([\d,]+) seeds? from this browser)?$/))) return fill('using', { f: m[1] }) + (m[2] ? ' · ' + fill('added', { n: m[2] }) : '');
  if ((m = s.match(/^Reading and saving to (.+)$/))) return fill('readSave', { f: m[1] });
  if ((m = s.match(/^(.+) needs your OK to be opened again\.$/))) return fill('needsOk', { f: m[1] });
  if ((m = s.match(/^\+ ([\d,]+) in rings$/))) return fill('inRings', { n: m[1] });
  if ((m = s.match(/^Saved (.+) to (.+)$/))) return fill('savedTo', { x: m[1], f: m[2] });
  if ((m = s.match(/^(Deleted|Loaded|Saved) (.+)$/))) return fill(m[1], { x: m[2] });
  if ((m = s.match(/^Imported ([\d,]+) seeds?$/))) return fill('imported', { n: m[1] });
  if ((m = s.match(/^Copied ([\s\S]+)$/))) return fill('copied', { x: m[1] });
  if ((m = s.match(/^Not in the next ([\d,]+) rolls\.$/))) return fill('notNext', { n: m[1] });
  if ((m = s.match(/^\+ a book, slot (\d)$/))) return fill('bookSlot', { n: m[1] });
  if ((m = s.match(/^Cheapest in the next 300: roll ([\d,]+) at$/))) return fill('cheapest', { n: m[1] });
  if ((m = s.match(/^\(([\d,]+) rerolls\)$/))) return `(${m[1]} ${I18N_UI.rerolls})`;
  if ((m = s.match(/^Found you: your rolls were ([\d,]+) to ([\d,]+)\. The next one is roll ([\d,]+)\.( \(picked using the prices\))?$/))) return fill('foundYou', { a: m[1], b: m[2], c: m[3] }) + (m[4] ? ' ' + w('byPrice') : '');
  if ((m = s.match(/^No match in the first ([\d,]+) rolls\.$/))) return fill('noMatchFirst', { n: m[1] });
  if ((m = s.match(/^(More than 200|[\d,]+) places match\.$/))) return fill('placesMatch', { n: tr(m[1]) });
  if ((m = s.match(/^(\d) of 3$/))) return fill('stepOf', { n: m[1] });
  if ((m = s.match(/^Exit of gateway (\d+)$/))) return fill('exitGw', { n: m[1] });
  if ((m = s.match(/^Opens after dragon kill (\d+)( \(the first one\))?\. Throw an ender pearl into it to reach (-?\d+, -?\d+)\.$/))) return fill('gwOpen', { n: m[1], f: m[2] ? w('gwFirst') : '', p: m[3] });
  if ((m = s.match(/^Where gateway (\d+) drops you, on the outer islands\. It sits at (-?\d+, -?\d+) on the main island\.$/))) return fill('gwWhere', { n: m[1], p: m[2] });
  if ((m = s.match(/^At least ([\d,]+) blocks across$/))) return fill('atLeast', { n: m[1] });
  if ((m = s.match(/^([\d,]+)\+ wide$/))) return fill('wide', { n: m[1] });
  if ((m = s.match(/^Chest (\d+): X (-?\d+), Z (-?\d+)$/))) return `${I18N_UI.Chest} ${m[1]}${col} X ${m[2]}, Z ${m[3]}`;
  // last: a known name and a number ("Pot 9", "small house 3"), then the parts of "a · b · c" one by one
  if ((m = s.match(/^(.+) (\d+)$/)) && tr(m[1]) !== m[1]) return `${tr(m[1])} ${m[2]}`;
  if (s.includes(' · ')) { const t = s.split(' · ').map(tr).join(' · '); if (t !== s) return t; }
  return s;
}
// text nodes and attributes keep their English original, so switching language (or back) always starts from it
const I18N_ORIG = new WeakMap(), I18N_ATTRS = ['title', 'placeholder', 'aria-label'];
function trNode(n) {
  const v = n.nodeValue, rec = I18N_ORIG.get(n);
  const en = rec && v === rec[1] ? rec[0] : v;
  const core = en.trim();
  if (!core || !/[A-Za-z]{2}/.test(core)) { I18N_ORIG.set(n, [en, v]); return; }
  const out = uiLang === 'en' ? en : en.replace(core, tr(core.replace(/\s+/g, ' ')));
  I18N_ORIG.set(n, [en, out]);
  if (v !== out) n.nodeValue = out;
}
function trAttrs(el) {
  let rec = I18N_ORIG.get(el); if (!rec) { rec = {}; I18N_ORIG.set(el, rec); }
  for (const a of I18N_ATTRS) {
    const v = el.getAttribute(a); if (v == null) continue;
    const en = rec[a] && v === rec[a][1] ? rec[a][0] : v, out = uiLang === 'en' ? en : tr(en.trim());
    rec[a] = [en, out]; if (v !== out) el.setAttribute(a, out);
  }
}
// inside the walker each element only needs matches(): its parents were already let through
const I18N_SKIP = 'script,style,#lang,[data-noi18n],.saved .sn';
const skipI18n = el => !el || el.closest(I18N_SKIP);
function trTree(root) {
  if (root.nodeType === 3) { if (!skipI18n(root.parentElement)) trNode(root); return; }
  if (root.nodeType !== 1 || skipI18n(root)) return;
  trAttrs(root);
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, { acceptNode: e => e.nodeType === 1 && e.matches(I18N_SKIP) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT });
  let n; while ((n = w.nextNode())) { if (n.nodeType === 3) trNode(n); else trAttrs(n); }
}
new MutationObserver(list => {
  for (const r of list) {
    if (r.type === 'characterData') { if (!skipI18n(r.target.parentElement)) trNode(r.target); }
    else if (r.type === 'attributes') { if (!skipI18n(r.target)) trAttrs(r.target); }
    else r.addedNodes.forEach(trTree);
  }
}).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: I18N_ATTRS });
function setUiLang(l) {
  const P = self.I18N_PACKS || (self.I18N_PACKS = {});
  if (l !== 'en' && !P[l]) {   // its file first
    const sc = document.createElement('script'); sc.src = 'lang/' + l + '.js?v=' + LANG_V;
    sc.onload = () => P[l] ? setUiLang(l) : sc.onerror();
    sc.onerror = () => { toast('This language could not be loaded.', 'bad'); $('lang').value = uiLang; };
    document.head.append(sc); return;
  }
  I18N_UI = l === 'en' ? {} : P[l].u; I18N_GAME = l === 'en' ? {} : P[l].g;
  uiLang = l; TR_CACHE.clear(); try { localStorage.setItem('basescout.lang', l); } catch {}
  document.documentElement.lang = l; $('lang').value = l;
  trTree(document.body);
}
$('lang').innerHTML = LANGS.map(([k, n]) => `<option value="${k}">${n}</option>`).join('');
$('lang').onchange = () => setUiLang($('lang').value);
// the Librarian keeps its own book names in English: this layer translates them with the game's names
libLang = 'en';
{ const first = uiLang; uiLang = 'en'; setUiLang(first); }   // English until its texts are in
'''
HERE = os.path.dirname(os.path.abspath(__file__))
open(os.path.join(HERE, '..', 'js', '11-i18n.js'), 'w').write(js)
# one file per language: ../lang/<code>.js (build.py puts them next to index.html)
os.makedirs(os.path.join(HERE, '..', 'lang'), exist_ok=True)
for i, code in enumerate(['fr', 'es']):   # the site's languages besides English
    pack = {'u': {k: v[i] for k, v in UI.items()}, 'g': {k: v[i] for k, v in G.items()}}
    open(os.path.join(HERE, '..', 'lang', code + '.js'), 'w').write(
        '// Base Scout: the ' + code + ' texts (made by sources/i18n/build_js.py)\n'
        '(self.I18N_PACKS || (self.I18N_PACKS = {})).' + code + ' = ' + json.dumps(pack, ensure_ascii=False, separators=(',', ':')) + ';\n')
print(len(js))
