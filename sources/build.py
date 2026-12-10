#!/usr/bin/env python3
"""Build the site (../index.html) from the sources in this folder.

    python3 build.py              -> ../index.html (next to this folder, ready for GitHub Pages)
    python3 build.py out.html     -> another file

The page is index.html (page.html with style.css + theme-mc.css, js/*.js in name order, icons.js and worker.js, the
search engine run as a Web Worker) and, next to it, the parts the browser keeps between versions:
  gen.js        the world generator, wasm/finder.wasm gzipped (the page unzips it)
  lang/<code>.js  the texts of each language (made by i18n/build_js.py), only the one in use is loaded
  sw.js, manifest.webmanifest, icon-192.png, icon-512.png   the app (install, offline), from app/
  fonts/        the fonts (woff2) and their licences, copied from fonts/
"""
import base64, glob, gzip, hashlib, os, shutil, sys

HERE = os.path.dirname(os.path.abspath(__file__))
def read(p): return open(os.path.join(HERE, p), encoding='utf-8').read()

def build(out, raw_wasm=False):
    page = read('page.html')
    js = ''.join(read(p) for p in sorted(os.path.relpath(f, HERE) for f in glob.glob(os.path.join(HERE, 'js', '*.js'))))
    worker, icons = read('worker.js'), read('icons.js')
    for name, text in (('worker.js', worker), ('icons.js', icons), ('js', js)):
        assert '</script' not in text, name + ' must not contain </script'
    wasm = open(os.path.join(HERE, 'wasm', 'finder.wasm'), 'rb').read()
    if not raw_wasm: wasm = gzip.compress(wasm, 9, mtime=0)   # the page unzips it (DecompressionStream)
    for marker, text in (('/*STYLE*/', read('style.css') + '\n' + read('theme-mc.css')), ('/*SCRIPT*/', js), ('/*WORKER*/', worker), ('/*ICONS*/', icons)):
        assert page.count(marker) == 1, marker
        page = page.replace(marker, text)
    # the parts kept apart, named with a version so a browser fetches them again only when they change
    outdir = os.path.dirname(os.path.abspath(out))
    gen = 'var WASM_B64 = "' + base64.b64encode(wasm).decode() + '";\n'
    packs = {os.path.basename(p): read(os.path.relpath(p, HERE)) for p in sorted(glob.glob(os.path.join(HERE, 'lang', '*.js')))}
    assert packs, 'lang/*.js missing: run i18n/build_js.py'
    open(os.path.join(outdir, 'gen.js'), 'w', encoding='utf-8').write(gen)
    os.makedirs(os.path.join(outdir, 'lang'), exist_ok=True)
    for name, text in packs.items(): open(os.path.join(outdir, 'lang', name), 'w', encoding='utf-8').write(text)
    ver = {m: hashlib.md5(t.encode()).hexdigest()[:10] for m, t in (('__GEN_V__', gen), ('__LANG_V__', ''.join(packs.values())))}
    for marker, v in ver.items():
        assert page.count(marker) >= 1, marker
        page = page.replace(marker, v)
    head = ('<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n'
            '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n')
    cut = page.index('</style>') + len('</style>')
    html = (head + page[:cut] + '\n<style>:root{padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)} '
            'body{margin:0} img{max-width:100%}</style>\n</head>\n<body>\n' + page[cut:] + '\n</body>\n</html>\n')
    open(out, 'w', encoding='utf-8').write(html)
    # the app: its worker carries this build's versions (a new worker, so a new set of kept files, at each change)
    for name in ('manifest.webmanifest', 'icon-192.png', 'icon-512.png'): shutil.copyfile(os.path.join(HERE, 'app', name), os.path.join(outdir, name))
    fonts = sorted(os.listdir(os.path.join(HERE, 'fonts')))
    os.makedirs(os.path.join(outdir, 'fonts'), exist_ok=True)
    for name in fonts: shutil.copyfile(os.path.join(HERE, 'fonts', name), os.path.join(outdir, 'fonts', name))
    appb = b''.join(open(os.path.join(HERE, 'app', n), 'rb').read() for n in ('manifest.webmanifest', 'icon-192.png', 'icon-512.png'))
    appb += b''.join(open(os.path.join(HERE, 'fonts', n), 'rb').read() for n in fonts)
    sw = read('app/sw.js').replace('__SITE_V__', hashlib.md5(html.encode() + appb).hexdigest()[:10])
    sw = sw.replace("'__FONTS__'", ', '.join(repr('fonts/' + n) for n in fonts if n.endswith('.woff2')))
    for marker, v in ver.items(): sw = sw.replace(marker, v)
    open(os.path.join(outdir, 'sw.js'), 'w', encoding='utf-8').write(sw)
    print(f'{out}: {len(html.encode()):,} bytes, gen.js {len(gen):,}, lang/ {sum(len(t.encode()) for t in packs.values()):,}')

if __name__ == '__main__':
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    build(args[0] if args else os.path.join(HERE, '..', 'index.html'), raw_wasm='--raw-wasm' in sys.argv)
