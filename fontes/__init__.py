import re

LOCAL = '''<style>
@font-face{font-family:Fraunces;src:url(fontes/fraunces.woff2) format("woff2");font-weight:100 900}
@font-face{font-family:Figtree;src:url(fontes/figtree.woff2) format("woff2");font-weight:300 900}
</style>'''


def com_fontes(html):
    """Troca as fontes do Google pelas locais, para o app abrir sem internet."""
    html, n = re.subn(r'<link rel="preconnect"[^\n]*\n<link href="https://fonts\.googleapis[^\n]*', LOCAL, html)
    assert n == 1, 'as fontes do Google mudaram de lugar no index.html'
    return html
