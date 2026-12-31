"""Gera a pasta que vai para a hospedagem. Uso: python3 iphone/gerar.py <pasta de saída> [loja]
A loja separa os dados no banco: "principal" (padrão) ou "teste". Precisa de Pillow e de `npm install && npm run build` em nuvem/."""
import json, shutil, sys
from pathlib import Path
from PIL import Image

RAIZ = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(RAIZ))
from fontes import com_fontes

saida = Path(sys.argv[1])
loja = sys.argv[2] if len(sys.argv) > 2 else 'principal'
assert loja in ('principal', 'teste')
nome = 'Café Paulo' if loja == 'principal' else 'Café TESTE'
(saida / 'fontes').mkdir(parents=True, exist_ok=True)
for f in (RAIZ / 'fontes').glob('*'):
    if f.suffix in ('.woff2', '.txt'):
        shutil.copy(f, saida / 'fontes')

CABECA = f'''<script>window.LOJA='{loja}'</script>
<script src="nuvem.js"></script>
<link rel="manifest" href="manifest.webmanifest">
<link rel="apple-touch-icon" href="icone-180.png">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="{nome}">
<meta name="apple-mobile-web-app-status-bar-style" content="default">
<meta name="robots" content="noindex">
</head>'''
html = com_fontes((RAIZ / 'www/index.html').read_text(encoding='utf-8'))
html = html.replace('</head>', CABECA, 1)
corpo, fim = html.rsplit('</body>', 1)
(saida / 'index.html').write_text(corpo + (RAIZ / 'iphone/guia.html').read_text(encoding='utf-8') + '</body>' + fim, encoding='utf-8')
shutil.copy(RAIZ / 'iphone/sw.js', saida)
shutil.copy(RAIZ / 'nuvem/saida/nuvem.js', saida)

for t in (180, 512):
    Image.open(RAIZ / 'assets/icon-only.png').convert('RGB').resize((t, t), Image.LANCZOS).save(saida / f'icone-{t}.png')
(saida / 'manifest.webmanifest').write_text(json.dumps({
    'name': 'Controle de Café', 'short_name': nome, 'lang': 'pt-BR',
    'start_url': './', 'scope': './', 'display': 'standalone',
    'background_color': '#F4ECDD', 'theme_color': '#F4ECDD',
    'icons': [{'src': 'icone-512.png', 'sizes': '512x512', 'type': 'image/png'}]}, ensure_ascii=False, indent=2), encoding='utf-8')
