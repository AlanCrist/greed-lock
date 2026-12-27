"""Grava em docs/imagens/ as cenas de ilustrar_estilos.sh. Precisa do Pillow."""
from pathlib import Path
from PIL import Image

AQUI = Path(__file__).parent
DESTINO = AQUI.parent / "docs" / "imagens"
CENAS = {
    "estilo-a-low-poly": "low-quente",
    "estilo-b-retro": "retro-quente",
    "estilo-c-realista": "real-quente",
    "estilo-d-quadrinho": "toon-quente",
    "luz-a-quente": "low-quente",
    "luz-b-fria": "low-fria",
    "luz-c-lanterna": "low-escura",
}


def abrir(nome):
    return Image.open(AQUI / "saida" / f"{nome}.png").convert("RGB")


for destino, origem in CENAS.items():
    abrir(origem).save(DESTINO / f"{destino}.jpg", quality=88)

for grupo in ("camera", "evitar", "arma", "combate", "casa", "lugar", "sinal", "som",
              "proporcao", "rosto", "catador", "inimigo", "figura", "epoca", "estado",
              "hud", "mapa", "marcas", "mochila", "tela"):
    for cena in sorted((AQUI / "saida").glob(f"{grupo}-*.png")):
        abrir(cena.stem).save(DESTINO / f"{cena.stem}.jpg", quality=85)

def lado_a_lado(destino, nomes, corte):
    """Junta cenas em uma faixa, com um vão preto entre elas."""
    partes = [abrir(n).crop(corte) for n in nomes]
    largura = partes[0].width + 9
    saida = Image.new("RGB", (largura * len(partes) - 9, 720))
    for i, parte in enumerate(partes):
        saida.paste(parte, (i * largura, 0))
    saida.save(DESTINO / f"{destino}.jpg", quality=88)


if (AQUI / "saida" / "sinal-auge.png").exists():
    lado_a_lado("sinal-niveis", ("sinal-calmo", "sinal-luz", "sinal-auge"), (320, 0, 954, 720))
    lado_a_lado("casa-evolucao", ("evolucao-inicio", "evolucao-completa"), (160, 0, 1120, 720))

for letra, estilo in zip("abcd", ("low", "suave", "real", "toon")):
    if (AQUI / "saida" / f"{estilo}-novo-retrato.png").exists():
        lado_a_lado(f"revisao-{letra}", (f"{estilo}-novo-corredor", f"{estilo}-novo-retrato"), (160, 0, 1120, 720))
for letra in "ab":
    if (AQUI / "saida" / f"novo-epoca-{letra}.png").exists():
        abrir(f"novo-epoca-{letra}").save(DESTINO / f"revisao-epoca-{letra}.jpg", quality=88)

# Entrada, meio e fundo lado a lado
faixa = Image.new("RGB", (1920, 720))
for i, nome in enumerate(("low-quente", "low-fria", "low-fundo")):
    faixa.paste(abrir(nome).crop((200, 0, 834, 720)), (i * 643, 0))
faixa.save(DESTINO / "luz-d-por-profundidade.jpg", quality=88)
