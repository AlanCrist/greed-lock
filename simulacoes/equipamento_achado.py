"""Efeito, na economia, de achar equipamento no hotel e vendê-lo por 1/3 do preço (D-171).

Parte da economia com arma de fogo e supõe que todo equipamento achado é vendido.
"""
import sys
from multiprocessing import Pool

import armas_de_fogo as a
import profundidade as p
import quartos as f

# (espaço, preço na loja em C, B e A)
PECAS = {'Arma': ((1, 3), (450, 2400, 9000)), 'Arma de fogo': ((2, 1), (450, 2400, 9000)),
         'Proteção': ((2, 2), (450, 2400, 9000)), 'Mochila': ((2, 2), (400, 2200, 8500)),
         'Ferramenta': ((1, 2), (200, 1000, 3500))}
NIVEL = [(75, 22, 3), (45, 45, 10), (20, 50, 30), (20, 50, 30)]   # C, B e A por profundidade
ORIG = p.pick


def rodar(arg):
    chance, quem = arg

    def pick(r, w):
        # os sorteios de ZW são os itens espalhados; quartos com chave e cofres não mudam
        for z, pesos in enumerate(p.ZW):
            if w is pesos and r.random() < chance:
                nome = r.choice(list(PECAS))
                espaco, preco = PECAS[nome]
                return (nome, '', '', espaco, r.choices(preco, NIVEL[z])[0] / 3)
        return ORIG(r, w)
    p.pick = pick
    linha = a.progresso((a.PRECO, .9, quem))
    p.pick = ORIG
    return f'achar {100*chance:.0f}% | {linha}'


if __name__ == '__main__':
    with Pool(6) as pool:
        for l in pool.map(rodar, [(c, w) for c in (0, .03, .06) for w in f.WHO], chunksize=1):
            print(l)
