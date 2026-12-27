from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
CATALOGO = RAIZ / 'docs' / 'catalogo' / 'hotel.md'
SAIDA = Path(__file__).resolve().parent / 'saida'
SAIDA.mkdir(exist_ok=True)
