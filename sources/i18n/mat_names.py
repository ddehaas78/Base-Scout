#!/usr/bin/env python3
"""Names of every block and item, for the Materials tab.

    python3 i18n/mat_names.py <folder with en_us.json, fr_fr.json, …>

Writes js/14a-matnames.js (id → English name, the game's own) and adds those names to i18n/game.json
(English name → the 7 other languages), so the list shows them in the site's language.
The lang files are the game's (misode/mcmeta, tag 26.3-assets, assets/minecraft/lang).
"""
import json, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
LS = ['fr_fr', 'es_es', 'de_de', 'it_it', 'pt_br', 'pl_pl', 'nl_nl']
src = sys.argv[1]
L = {l: json.load(open(os.path.join(src, l + '.json'), encoding='utf-8')) for l in ['en_us'] + LS}
names = {}
for k, v in L['en_us'].items():
    p = k.split('.')
    if len(p) == 3 and p[0] in ('block', 'item') and p[1] == 'minecraft':
        if p[0] == 'item' or p[2] not in names: names[p[2]] = (k, v)   # an item's own name wins over its block's (e.g. seeds)
out = {i: v for i, (k, v) in sorted(names.items())}
js = os.path.join(HERE, '..', 'js', '14a-matnames.js')
with open(js, 'w', encoding='utf-8') as f:
    f.write('// every block and item: id → the game\'s English name, for the Materials tab (built by i18n/mat_names.py)\n')
    f.write('const MAT_NAMES = ' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n')
gp = os.path.join(HERE, 'game.json')
G = json.load(open(gp, encoding='utf-8'))
added = 0
for i, (k, v) in names.items():
    if v.lower() not in G:
        G[v.lower()] = [L[l].get(k, v) for l in LS]; added += 1
json.dump(G, open(gp, 'w', encoding='utf-8'), ensure_ascii=False)
print(len(out), 'names,', added, 'added to game.json,', os.path.getsize(js), 'bytes')
